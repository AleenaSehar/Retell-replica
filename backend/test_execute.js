const axios = require('axios');

async function testExecute() {
    const baseUrl = 'http://localhost:5003/flow';

    // Mock data for testing
    const mockNodeWithInstruction = {
        id: 'node-instruction',
        type: 'conversation',
        message: 'This message should be ignored if instruction works',
        data: {
            nodePrompt: 'You are a pirate. Say "Arrr!"'
        }
    };

    const mockNodeWithPromptOnly = {
        id: 'node-prompt',
        type: 'conversation',
        message: 'Tell me a joke about cats',
        data: {}
    };

    // We can't easily inject nodes into the running server without using the API, 
    // but we can test the /execute endpoint if we have a valid flow.
    // However, /execute relies on `loadFlow` and existing nodes.
    // So we should probably just unit test `generateReply` logic if possible, 
    // OR we can try to use the existing start node if it has a prompt.

    // Let's try to hit /flow/execute with a known node ID if possible.
    // But we don't know the current flow state perfectly.

    // Alternatively, we can check /flow/start again, as it calls generateReply.
    // The start node usually has a message "Welcome".
    // If we change the start node's prompt via API, we can test it.

    console.log('Testing /flow/start...');
    try {
        const startRes = await axios.get(`${baseUrl}/start`);
        console.log('/flow/start response:', startRes.data.message);
    } catch (e) {
        console.error('/flow/start failed:', e.message);
    }
}

testExecute();
