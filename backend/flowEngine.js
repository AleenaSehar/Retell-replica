const fs = require('fs');
const path = require('path');

const FLOW_FILE = path.join(__dirname, 'flow.json');

const INITIAL_FLOW = {
    nodes: [
        { id: 'start', type: 'start', message: 'Welcome' },
        { id: 'end', type: 'end', message: 'Goodbye.' }
    ],
    transitions: [],
    startNodeId: 'start'
};

const { routeRequest } = require('./services/llmRouterService');

function loadFlow() {
    console.log('[DEBUG] loadFlow called');
    try {
        if (!fs.existsSync(FLOW_FILE)) {
            saveFlow(INITIAL_FLOW);
            return INITIAL_FLOW;
        }
        const data = fs.readFileSync(FLOW_FILE, 'utf8');
        if (!data.trim()) {
            saveFlow(INITIAL_FLOW);
            return INITIAL_FLOW;
        }
        return JSON.parse(data);
    } catch (error) {
        console.error('Error loading flow:', error);
        return INITIAL_FLOW;
    }
}

function saveFlow(flow) {
    try {
        fs.writeFileSync(FLOW_FILE, JSON.stringify(flow, null, 2));
    } catch (error) {
        console.error('Error saving flow:', error);
        throw error;
    }
}

async function getNextNode(currentNodeId, userInput, globalPrompt, nodePrompt) {
    const flow = loadFlow();

    // Find transitions from the current node
    const transitions = flow.transitions.filter(t => t.from === currentNodeId);

    console.log(`[Flow] Evaluating ${transitions.length} transitions from node: ${currentNodeId}`);

    // Resolve target nodes to get their prompts/descriptions
    const availableNodes = transitions.map(t => {
        const targetNode = flow.nodes.find(n => n.id === t.to);
        return {
            id: t.to,
            // Use nodePrompt if available, otherwise message, otherwise condition
            description: (targetNode && targetNode.data && targetNode.data.nodePrompt)
                ? targetNode.data.nodePrompt
                : (targetNode ? (
                    targetNode.type === 'function'
                        ? `Execute function: ${targetNode.data?.title || 'Custom Function'}`
                        : (targetNode.data && targetNode.data.message ? targetNode.data.message : targetNode.message)
                ) : t.condition),
            label: targetNode ? (targetNode.data && targetNode.data.title ? targetNode.data.title : targetNode.id) : t.to
        };
    });

    // Use LLM Routing
    const nextNodeId = await routeRequest(globalPrompt, nodePrompt, userInput, availableNodes);

    if (nextNodeId) {
        console.log(`[Flow] LLM selected next node: ${nextNodeId}`);

        // VALIDATION: Ensure the selected node is actually in the available transitions
        const isValid = availableNodes.some(n => n.id === nextNodeId);

        if (isValid) {
            const nextNode = flow.nodes.find(n => n.id === nextNodeId);
            if (nextNode) return nextNode;
        } else {
            console.error(`[Flow] LLM returned invalid/hallucinated node ID: ${nextNodeId}. Ignoring.`);
        }
    }

    console.log('[Flow] LLM routing failed, invalid, or no match. Falling back to static logic (if any).');

    // Fallback: Static Condition Matching (Legacy)
    const normalizedInput = userInput.trim().toLowerCase();
    const match = transitions.find(t => {
        const conditionMatch = t.condition.trim().toLowerCase() === normalizedInput;
        return conditionMatch;
    });

    if (match) {
        console.log(`[Flow] Fallback matched: ${match.to}`);
        return flow.nodes.find(n => n.id === match.to) || null;
    }

    return null;
}

module.exports = {
    loadFlow,
    saveFlow,
    getNextNode
};
