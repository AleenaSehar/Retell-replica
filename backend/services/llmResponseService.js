const axios = require('axios');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

/**
 * Helper to check for availability overlap
 * Adds 'is_time_available' to runtime variables
 */
function checkAvailability(runtimeContext) {
    if (!runtimeContext || !runtimeContext.variables) return;

    const { start_time, end_time, available_slots } = runtimeContext.variables;

    // Only run if we have all necessary data
    if (start_time && end_time && Array.isArray(available_slots)) {
        try {
            const reqStart = new Date(start_time).getTime();
            const reqEnd = new Date(end_time).getTime();

            if (isNaN(reqStart) || isNaN(reqEnd)) {
                console.warn('[Availability Check] Invalid start or end time format');
                return;
            }

            let isAvailable = false;
            let matchedSlot = null;

            console.log(`[Availability Check] Checking ${start_time} to ${end_time} against ${available_slots.length} slots`);

            for (const slot of available_slots) {
                const slotStart = new Date(slot.start).getTime();
                const slotEnd = new Date(slot.end).getTime();

                // Overlap logic: reqStart < slotEnd && reqEnd > slotStart
                if (reqStart < slotEnd && reqEnd > slotStart) {
                    isAvailable = true;
                    matchedSlot = slot;
                    break; // Found a slot, no need to check further
                }
            }

            // Inject result into variables for LLM
            runtimeContext.variables.is_time_available = isAvailable;
            if (matchedSlot) {
                runtimeContext.variables.matched_slot = matchedSlot;
            }

            console.log(`[Availability Check] Result: ${isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}`);

        } catch (e) {
            console.error('[Availability Check] Error calculating overlap:', e);
        }
    }
}

async function generateReply(nodeMessage, chatHistory, userInput, globalPrompt, nodePrompt, runtimeContext) {
    if (!OPENAI_API_KEY) {
        console.warn('OPENAI_API_KEY not set. Returning static message.');
        return nodeMessage;
    }

    try {
        // Run availability check logic helper
        checkAvailability(runtimeContext);

        // 1. Construct System Prompt (Global)
        // Use globalPrompt if available, otherwise default
        const systemMessage = globalPrompt || "You are a helpful assistant.";

        // 2. Construct Node Instruction (Node Prompt)
        // The user wants the node prompt to be the primary instruction.
        // If nodePrompt is missing, we use nodeMessage as a fallback instruction, 
        // or just rely on the global prompt + user input.
        const instructionMessage = nodePrompt || nodeMessage || "";

        // Construct messages for the LLM
        const messages = [
            {
                role: 'system',
                content: systemMessage
            }
        ];

        // Clean up the instruction message (remove "Message:" prefix if present)
        let cleanInstruction = instructionMessage;
        if (typeof cleanInstruction === 'string') {
            cleanInstruction = cleanInstruction.replace(/^Message:\s*/i, '');
        }

        // Add Node Instruction as a secondary system message
        // This ensures the LLM knows what to do for this specific node
        if (cleanInstruction) {
            messages.push({
                role: 'system',
                content: `SYSTEM UPDATE: The user's request to "fetch" or "get" data has ALREADY been executed. The RESULT is provided below. You MUST use this result to answer the user. Do NOT refuse to fetch. Do NOT say you cannot access external data. The data is right here:\n\n${cleanInstruction}`
            });
        }

        // Add chat history (optional, if passed)
        if (Array.isArray(chatHistory)) {
            chatHistory.forEach(msg => {
                messages.push({
                    role: msg.role === 'agent' ? 'assistant' : 'user',
                    content: msg.content
                });
            });
        }

        // Add user's latest input
        if (userInput) {
            messages.push({ role: 'user', content: userInput });
        }

        console.log('[LLM] Sending request to OpenAI...', {
            systemMessageLength: systemMessage.length,
            instructionMessage,
            userInput
        });

        const response = await axios.post(
            OPENAI_API_URL,
            {
                model: 'gpt-4o-mini', // Fast & cheap model
                messages: messages,
                max_tokens: 150,
                temperature: 0.7
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`
                },
                timeout: 10000 // 10 second timeout
            }
        );

        if (response.data && response.data.choices && response.data.choices.length > 0) {
            console.log('[LLM] Received response from OpenAI');
            return response.data.choices[0].message.content.trim();
        }

        // Fallback ONLY if LLM returns empty response
        console.warn('[LLM] Empty response from OpenAI. Using fallback.');
        return nodeMessage;
    } catch (error) {
        console.error('LLM generation error:', error.response ? error.response.data : error.message);
        if (error.code === 'ECONNABORTED') {
            console.warn('[LLM] Request timed out. Using fallback message.');
        }
        // Fallback ONLY on error
        return nodeMessage;
    }
}

module.exports = {
    generateReply
};
