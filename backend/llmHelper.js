const axios = require('axios');

/**
 * Call OpenAI API to generate dynamic response
 * @param {string} systemPrompt - The system prompt including node message
 * @param {string} userInput - The user's input
 * @returns {Promise<string>} - The generated LLM response
 */
async function generateLLMResponse(systemPrompt, userInput) {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        console.warn('[LLM] No OPENAI_API_KEY found in environment, skipping LLM call');
        return null;
    }

    try {
        console.log('[LLM] Calling OpenAI API...');
        console.log('[LLM] System prompt:', systemPrompt);
        console.log('[LLM] User input:', userInput);

        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-4o-mini', // Using GPT-4o-mini (cheaper than gpt-4-turbo)
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userInput
                    }
                ],
                max_tokens: 150,
                temperature: 0.7
            },
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000 // 10 second timeout
            }
        );

        const llmReply = response.data.choices[0]?.message?.content;
        console.log('[LLM] Generated response:', llmReply);

        return llmReply || null;

    } catch (error) {
        console.error('[LLM] Error calling OpenAI API:', error.message);
        if (error.response) {
            console.error('[LLM] API Error Response:', error.response.data);
        }
        // Return null on error - will fallback to static message
        return null;
    }
}

module.exports = {
    generateLLMResponse
};
