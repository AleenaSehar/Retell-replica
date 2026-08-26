const express = require('express');
const router = express.Router();
const { loadFlow, getNextNode } = require('../flowEngine');
const { generateReply } = require('../services/llmResponseService');
const { generateSpeech } = require('../services/ttsService');

// POST /voice/execute - Execute flow step and return audio
router.post('/execute', async (req, res) => {
    const { currentNodeId, userInput, voiceId } = req.body;

    if (!currentNodeId || userInput === undefined || userInput === null) {
        return res.status(400).json({ error: 'Missing required fields: currentNodeId, userInput' });
    }

    const trimmedInput = userInput.trim();
    if (!trimmedInput) {
        return res.status(400).json({ error: 'User input cannot be empty' });
    }

    const flow = loadFlow();
    const currentNode = flow.nodes.find(n => n.id === currentNodeId);
    const nodePrompt = currentNode && currentNode.data ? currentNode.data.nodePrompt : undefined;

    // 1. Execute Routing Logic
    const nextNode = await getNextNode(currentNodeId, trimmedInput, flow.globalPrompt, nodePrompt);

    const debugInfo = {
        userInput: trimmedInput,
        currentNodeId,
        globalPrompt: flow.globalPrompt,
        nodePrompt,
        llmSelectedNodeId: nextNode ? nextNode.id : 'None (or Invalid)',
        matchFound: !!nextNode
    };

    let targetNode = nextNode;
    let isFallback = false;

    if (!targetNode) {
        console.log(`[Voice] No transition found. Falling back to LLM response for node: ${currentNodeId}`);
        targetNode = currentNode;
        isFallback = true;
    }

    // 2. Determine Text Response
    let textResponse = targetNode.data && targetNode.data.message ? targetNode.data.message : targetNode.message;

    // Generate dynamic reply if it's a conversation node OR if we are falling back
    if (targetNode.type === 'conversation' || isFallback) {
        const targetNodePrompt = targetNode.data ? targetNode.data.nodePrompt : undefined;
        textResponse = await generateReply(
            textResponse,
            [], // Chat history could be passed here if needed
            trimmedInput,
            flow.globalPrompt,
            targetNodePrompt
        );
    }

    // 3. Generate Audio
    let audioBase64 = null;
    if (voiceId) {
        const audioBuffer = await generateSpeech(textResponse, voiceId);
        if (audioBuffer) {
            audioBase64 = audioBuffer.toString('base64');
        }
    }

    // 4. Return Response
    res.json({
        nextNode: {
            ...targetNode,
            message: textResponse
        },
        audioResponse: audioBase64,
        debugInfo
    });
});

module.exports = router;
