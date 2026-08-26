const axios = require('axios');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

async function routeRequest(globalPrompt, nodePrompt, userInput, availableTransitions) {
    if (!OPENAI_API_KEY) {
        console.warn('OPENAI_API_KEY not set. Cannot route via LLM.');
        return null;
    }

    if (!availableTransitions || availableTransitions.length === 0) {
        return null;
    }

    try {
        // Construct system prompt for routing
        let systemPrompt = `You are a conversation routing engine. Your task is to select the best next node based on the user's input and the available options.
        
        Global Context: ${globalPrompt || 'None'}
        Current Node Context: ${nodePrompt || 'None'}
        
        Available Next Nodes (You MUST select one of these IDs):
        ${JSON.stringify(availableTransitions.map(t => ({
            id: t.id,
            label: t.label,
            description: t.description
        })), null, 2)}
        
        CRITICAL RULES:
        1. You must return a JSON object with a single key "nextNodeId".
        2. The "nextNodeId" MUST be one of the "id" values listed in "Available Next Nodes".
        3. Do NOT invent new IDs. Do NOT return node labels or names. ONLY return the exact "id".
        4. If no node matches the user's intent, return "nextNodeId": null.
        5. Do NOT explain your reasoning. Return ONLY the JSON object.`;

        const response = await axios.post(
            OPENAI_API_URL,
            {
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userInput }
                ],
                max_tokens: 50,
                temperature: 0, // Deterministic
                response_format: { type: "json_object" }
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`
                }
            }
        );

        if (response.data && response.data.choices && response.data.choices.length > 0) {
            const content = response.data.choices[0].message.content;
            try {
                const result = JSON.parse(content);
                return result.nextNodeId;
            } catch (e) {
                console.error('Failed to parse LLM routing response:', content);
                return null;
            }
        }

        return null;
    } catch (error) {
        console.error('LLM routing error:', error.response ? error.response.data : error.message);
        return null;
    }
}

module.exports = {
    routeRequest
};
