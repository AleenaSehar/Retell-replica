const express = require('express');
const router = express.Router();
const { loadFlow, saveFlow, getNextNode } = require('../flowEngine');
const { generateReply } = require('../services/llmResponseService');
const { executeFunctionNode } = require('../services/functionExecutor');

// GET /flow/config - Get global config
router.get('/config', (req, res) => {
    const flow = loadFlow();
    res.json({
        globalPrompt: flow.globalPrompt || ''
    });
});

// POST /flow/config - Update global config
router.post('/config', (req, res) => {
    const { globalPrompt } = req.body;
    const flow = loadFlow();
    flow.globalPrompt = globalPrompt;
    saveFlow(flow);
    res.json({ message: 'Config updated successfully', globalPrompt });
});

// POST /flow/sync - Sync entire flow state (nodes + transitions)
router.post('/sync', (req, res) => {
    const { nodes, transitions } = req.body;

    if (!nodes || !Array.isArray(nodes)) {
        return res.status(400).json({ error: 'Missing or invalid nodes array' });
    }

    const flow = loadFlow();

    // Preserve global config like globalPrompt and startNodeId
    const newFlow = {
        ...flow,
        nodes: nodes,
        transitions: transitions || [] // Default to empty if not provided
    };

    saveFlow(newFlow);
    console.log(`[Sync] Flow synced with ${nodes.length} nodes and ${(transitions || []).length} transitions`);

    res.json({ message: 'Flow synced successfully', count: nodes.length });
});

// GET /flow/start - Return the start node with LLM greeting
router.get('/start', async (req, res) => {
    console.log('[DEBUG] /flow/start called');
    try {
        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] /flow/start called\n`);

        // TASK 2: RESTORE AGENT CONTEXT RESOLUTION
        const agentId = req.query.agentId || 'default_agent'; // Fallback if missing
        if (!req.query.agentId) {
            console.warn('[Flow] No agentId provided in query params. Using default.');
            require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Warning: No agentId provided. Using default.\n`);
        }

        const flow = loadFlow();

        // TASK 3: LOG STATE (TEMPORARY)
        console.log('[Flow] State Check:', {
            agentId,
            hasFlow: !!flow,
            hasNodes: flow && !!flow.nodes,
            nodeCount: flow && flow.nodes ? flow.nodes.length : 0,
            startNodeId: flow && flow.startNodeId
        });

        // TASK 2: ADD DEFENSIVE GUARDS
        if (!flow) {
            console.error('[Flow] Critical: Flow object is undefined or null');
            return res.status(400).json({ error: "Invalid flow state: Flow not found" });
        }

        if (!flow.nodes || !Array.isArray(flow.nodes)) {
            console.error('[Flow] Critical: nodes array missing or invalid');
            return res.status(400).json({ error: "Invalid flow state: nodes missing" });
        }

        if (!flow.startNodeId) {
            console.error('[Flow] Critical: startNodeId missing in flow');
            return res.status(400).json({ error: "Invalid flow state: startNodeId missing" });
        }

        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Flow loaded. Start Node ID: ${flow.startNodeId}\n`);

        const startNode = flow.nodes ? flow.nodes.find(n => n.id === flow.startNodeId) : null;

        if (!startNode) {
            require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Start node NOT found\n`);
            return res.status(404).json({ error: 'Start node not found in flow nodes' });
        }
        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Start node found: ${startNode.id}. Generating reply...\n`);

        // Generate dynamic greeting
        const greeting = await generateReply(
            undefined, // Don't force "Welcome" or static message
            [],
            'Start the conversation with a natural greeting.', // User input to trigger greeting
            flow.globalPrompt,
            startNode.data ? startNode.data.nodePrompt : undefined,
            { variables: {}, flags: {}, lastFunctionResult: null } // Empty context for start
        );
        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Reply generated: ${greeting}\n`);

        res.json({
            ...startNode,
            message: greeting
        });
        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Response sent successfully.\n`);
    } catch (error) {
        console.error('Error in /flow/start:', error);
        require('fs').appendFileSync('debug_flow.log', `[${new Date().toISOString()}] Error in /flow/start: ${error.message}\n${error.stack}\n`);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
});

// POST /flow/node - Add a new node
router.post('/node', (req, res) => {
    const { id, type, message, nodePrompt } = req.body;

    if (!id || !type || !message) {
        return res.status(400).json({ error: 'Missing required fields: id, type, message' });
    }

    // Prevent overriding start or end nodes
    if (id === 'start' || id === 'end') {
        return res.status(400).json({ error: 'Cannot override fixed start or end nodes' });
    }

    const flow = loadFlow();

    // Check if node ID already exists
    if (flow.nodes.some(n => n.id === id)) {
        return res.status(400).json({ error: 'Node ID already exists' });
    }

    const newNode = {
        id,
        type,
        message,
        data: { nodePrompt, ...req.body.data } // Store nodePrompt and other data
    };
    flow.nodes.push(newNode);
    saveFlow(flow);

    res.status(201).json(newNode);
});

// PUT /flow/node/:id - Update an existing node
router.put('/node/:id', (req, res) => {
    const { id } = req.params;
    const { message, type, nodePrompt } = req.body;

    const flow = loadFlow();
    const nodeIndex = flow.nodes.findIndex(n => n.id === id);

    if (nodeIndex === -1) {
        return res.status(404).json({ error: 'Node not found' });
    }

    // Update the node's message (and optionally type)
    if (message !== undefined) {
        flow.nodes[nodeIndex].message = message;
    }
    if (type !== undefined) {
        flow.nodes[nodeIndex].type = type;
    }

    // Update nodePrompt
    if (!flow.nodes[nodeIndex].data) {
        flow.nodes[nodeIndex].data = {};
    }
    if (nodePrompt !== undefined) {
        flow.nodes[nodeIndex].data.nodePrompt = nodePrompt;
    }

    // Update other data fields (for function nodes)
    if (req.body.data) {
        flow.nodes[nodeIndex].data = {
            ...flow.nodes[nodeIndex].data,
            ...req.body.data
        };
    }

    saveFlow(flow);

    res.json(flow.nodes[nodeIndex]);
});

// POST /flow/transition - Add a transition
router.post('/transition', (req, res) => {
    const { from, to, condition } = req.body;

    if (!from || !to || condition === undefined || condition === null) {
        return res.status(400).json({ error: 'Missing required fields: from, to, condition' });
    }

    const flow = loadFlow();
    const fromNode = flow.nodes.find(n => n.id === from);
    const toNode = flow.nodes.find(n => n.id === to);

    if (!fromNode || !toNode) {
        return res.status(404).json({ error: 'Source or target node not found' });
    }

    // Rule: End node cannot have transitions OUT
    if (fromNode.type === 'end') {
        return res.status(400).json({ error: 'End node cannot have outgoing transitions' });
    }

    // Rule: Start node can have transitions OUT (allowed by default)
    // Rule: Start node cannot have transitions IN
    if (toNode.type === 'start') {
        return res.status(400).json({ error: 'Start node cannot have incoming transitions' });
    }

    const newTransition = { from, to, condition };
    flow.transitions.push(newTransition);
    saveFlow(flow);

    res.status(201).json(newTransition);
});

// DELETE /flow/transition - Delete a transition
router.delete('/transition', (req, res) => {
    const { from, to, condition } = req.body;

    if (!from || !to || condition === undefined || condition === null) {
        return res.status(400).json({ error: 'Missing required fields: from, to, condition' });
    }

    const flow = loadFlow();

    // Find the transition index
    const transitionIndex = flow.transitions.findIndex(
        t => t.from === from && t.to === to && t.condition === condition
    );

    if (transitionIndex === -1) {
        return res.status(404).json({ error: 'Transition not found' });
    }

    // Remove the transition
    flow.transitions.splice(transitionIndex, 1);
    saveFlow(flow);

    res.json({ message: 'Transition deleted successfully' });
});

// PUT /flow/transition - Update a transition
router.put('/transition', (req, res) => {
    const { old, new: newTransition } = req.body;

    if (!old || !newTransition) {
        return res.status(400).json({ error: 'Missing required fields: old, new' });
    }

    if (!old.from || !old.to || old.condition === undefined || old.condition === null) {
        return res.status(400).json({ error: 'Missing required fields in old transition' });
    }

    if (!newTransition.from || !newTransition.to || newTransition.condition === undefined || newTransition.condition === null) {
        return res.status(400).json({ error: 'Missing required fields in new transition' });
    }

    const flow = loadFlow();

    // Find the old transition
    const transitionIndex = flow.transitions.findIndex(
        t => t.from === old.from && t.to === old.to && t.condition === old.condition
    );

    if (transitionIndex === -1) {
        return res.status(404).json({ error: 'Transition not found' });
    }

    // Validate new transition nodes exist
    const fromNode = flow.nodes.find(n => n.id === newTransition.from);
    const toNode = flow.nodes.find(n => n.id === newTransition.to);

    if (!fromNode || !toNode) {
        return res.status(404).json({ error: 'Source or target node not found' });
    }

    // Apply same validation rules as POST
    if (fromNode.type === 'end') {
        return res.status(400).json({ error: 'End node cannot have outgoing transitions' });
    }

    if (toNode.type === 'start') {
        return res.status(400).json({ error: 'Start node cannot have incoming transitions' });
    }

    // Update the transition
    flow.transitions[transitionIndex] = {
        from: newTransition.from,
        to: newTransition.to,
        condition: newTransition.condition
    };

    saveFlow(flow);

    res.json(flow.transitions[transitionIndex]);
});

// POST /flow/execute - Execute flow step
router.post('/execute', async (req, res) => {
    try {
        const { currentNodeId, userInput, runtimeContext } = req.body;
        console.log('[DEBUG] /execute called with ID:', currentNodeId);

        if (!currentNodeId || userInput === undefined || userInput === null) {
            return res.status(400).json({ error: 'Missing required fields: currentNodeId, userInput' });
        }

        // Initialize runtime context if not provided
        let context = runtimeContext || { variables: {}, flags: {}, lastFunctionResult: null };

        const flow = loadFlow();
        const currentNode = flow.nodes.find(n => n.id === currentNodeId);

        // Trim input and check if empty (unless it's a Start node auto-transition)
        const trimmedInput = userInput.trim();
        const isStartNode = currentNode && currentNode.type === 'start';

        if (!trimmedInput && !isStartNode) {
            return res.status(400).json({ error: 'User input cannot be empty' });
        }
        const nodePrompt = currentNode && currentNode.data ? currentNode.data.nodePrompt : undefined;

        // PARALLEL EXECUTION: Variable Extraction & Routing
        const tasks = [];

        // Task 1: Variable Extraction (if configured)
        let extractionPromise = Promise.resolve(); // Default to resolved
        if (currentNode && currentNode.type === 'conversation' && currentNode.data && currentNode.data.captureVariable) {
            const captureConfig = currentNode.data.captureVariable;
            const varName = captureConfig.name;

            if (varName && captureConfig.source === 'user_input') {
                extractionPromise = (async () => {
                    try {
                        const currentDate = new Date().toISOString();
                        const extractionPrompt = `Current Date/Time: ${currentDate}
Extract only the ${varName} value from this user message. Return ONLY the value, nothing else.
If the variable name implies a date or time (e.g. start_time, end_time, date, time), convert it to ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ).
Use the Current Date/Time as a reference. For example, if today is 2025-12-19 and user says "20th", assume 2025-12-20.
If it's a number, return just the number.
If it's text, return just the text value.

User message: "${trimmedInput}"`;

                        const axios = require('axios');
                        const extractionResponse = await axios.post(
                            'https://api.openai.com/v1/chat/completions',
                            {
                                model: 'gpt-4o-mini',
                                messages: [
                                    { role: 'system', content: 'You extract specific values from user messages. Return ONLY the extracted value, no explanation.' },
                                    { role: 'user', content: extractionPrompt }
                                ],
                                max_tokens: 50,
                                temperature: 0
                            },
                            {
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
                                }
                            }
                        );

                        let extractedValue = extractionResponse.data.choices[0].message.content.trim();

                        // Cleanup: Remove "Extracted varName:" prefix if LLM adds it
                        const prefixRegex = new RegExp(`^Extracted\\s+${varName}:\\s*`, 'i');
                        extractedValue = extractedValue.replace(prefixRegex, '');

                        context.variables[varName] = extractedValue;
                        console.log(`[Flow] Captured variable ${varName} = ${extractedValue}`);
                    } catch (error) {
                        console.error(`[Flow] Error extracting variable:`, error.message);
                        // Fallback to capturing the entire input
                        context.variables[varName] = trimmedInput;
                        console.log(`[Flow] Captured variable ${varName} = ${trimmedInput} (fallback)`);
                    }
                })();
            }
        }

        // Task 2: Routing
        const routingPromise = getNextNode(currentNodeId, trimmedInput, flow.globalPrompt, nodePrompt);

        // Wait for both to complete
        console.log('[Flow] Executing Extraction and Routing in parallel...');
        const [_, nextNode] = await Promise.all([extractionPromise, routingPromise]);
        console.log('[Flow] Parallel execution complete.');

        // Helper for variable interpolation
        function interpolateVariables(text, variables) {
            if (!text || !variables) return text;
            return text.replace(/\{\{([^}]+)\}\}/g, (match, varName) => {
                return variables[varName] !== undefined ? variables[varName] : match;
            });
        }

        // Optimization: Skip LLM generation if nodePrompt is just a static message template
        async function getOptimizedReply(node, userInput, globalPrompt, context) {
            let nodePrompt = node.data ? node.data.nodePrompt : undefined;

            // Interpolate variables in nodePrompt
            if (nodePrompt) {
                nodePrompt = interpolateVariables(nodePrompt, context.variables);
            }

            // REMOVED OPTIMIZATION: Always call LLM as requested
            // if (nodePrompt && nodePrompt.trim().startsWith('Message:')) { ... }

            // Fallback to full LLM generation
            return await generateReply(
                node.data && node.data.message ? node.data.message : node.message,
                [],
                userInput,
                globalPrompt,
                nodePrompt,
                context
            );
        }

        // Execute transition logic (LLM Routing) - REMOVED (Handled in parallel block above)
        // const nextNode = await getNextNode(currentNodeId, trimmedInput, flow.globalPrompt, nodePrompt);

        const debugInfo = {
            userInput: trimmedInput,
            currentNodeId,
            globalPrompt: flow.globalPrompt,
            nodePrompt,
            llmSelectedNodeId: nextNode ? nextNode.id : 'None (or Invalid)',
            matchFound: !!nextNode
        };

        if (!nextNode) {
            console.log(`[Flow] No transition found. Falling back to LLM response for node: ${currentNodeId}`);

            // Fallback: Stay on current node
            const fallbackReply = await getOptimizedReply(currentNode, trimmedInput, flow.globalPrompt, context);

            return res.json({
                nextNode: {
                    ...currentNode,
                    message: fallbackReply
                },
                debugInfo: {
                    ...debugInfo,
                    fallbackTriggered: true
                }
            });
        }

        // Check if nextNode is a function node - EXECUTE ON ENTRY
        if (nextNode.type === 'function') {
            console.log(`[Flow] Function node entered: ${nextNode.id}. Executing...`);

            // Execute the function
            const executionResult = await executeFunctionNode(nextNode, context);
            context = executionResult.context;

            console.log(`[Flow] Function execution result:`, executionResult.result);

            // After execution, find the next node to transition to
            const transitionsFromFunc = flow.transitions.filter(t => t.from === nextNode.id);

            if (transitionsFromFunc.length > 0) {
                let nextNextNodeId;

                // Intelligent Routing based on Execution Result
                if (executionResult.result.success) {
                    // Look for 'success' transition, or fallback to the first one (default)
                    const successTransition = transitionsFromFunc.find(t => t.condition && t.condition.toLowerCase() === 'success');
                    nextNextNodeId = successTransition ? successTransition.to : transitionsFromFunc[0].to;
                } else {
                    // Look for 'failure' transition
                    const failureTransition = transitionsFromFunc.find(t => t.condition && t.condition.toLowerCase() === 'failure');

                    if (failureTransition) {
                        nextNextNodeId = failureTransition.to;
                        console.log(`[Flow] Function failed. Routing to failure node: ${nextNextNodeId}`);
                    } else {
                        // If no failure transition, fallback to default (but maybe log warning)
                        console.warn(`[Flow] Function failed but no failure transition found. Proceeding to default.`);
                        nextNextNodeId = transitionsFromFunc[0].to;
                    }
                }

                const nextNextNode = flow.nodes.find(n => n.id === nextNextNodeId);

                if (nextNextNode) {
                    // Update debugInfo for function transition
                    const nextNextNodePrompt = nextNextNode.data ? nextNextNode.data.nodePrompt : undefined;
                    const finalDebugInfo = {
                        ...debugInfo,
                        llmSelectedNodeId: nextNextNode.id,
                        matchFound: true,
                        nodePrompt: nextNextNodePrompt
                    };
                    console.log(`[Flow] Function Transition -> ${nextNextNode.id}, Prompt: ${nextNextNodePrompt}`);

                    // Handle the next node after function execution
                    if (nextNextNode.type === 'conversation') {
                        const dynamicReply = await getOptimizedReply(nextNextNode, trimmedInput, flow.globalPrompt, context);

                        return res.json({
                            nextNode: {
                                ...nextNextNode,
                                message: dynamicReply
                            },
                            runtimeContext: context,
                            functionExecuted: {
                                nodeId: nextNode.id,
                                result: executionResult.result
                            },
                            debugInfo: finalDebugInfo
                        });
                    } else if (nextNextNode.type === 'function') {
                        // If next node is also a function, we need to execute it too
                        // For now, return it and let the next iteration handle it
                        return res.json({
                            nextNode: nextNextNode,
                            runtimeContext: context,
                            functionExecuted: {
                                nodeId: nextNode.id,
                                result: executionResult.result
                            },
                            debugInfo: finalDebugInfo
                        });
                    } else {
                        // Other node types (end, transfer, etc.)
                        return res.json({
                            nextNode: nextNextNode,
                            runtimeContext: context,
                            functionExecuted: {
                                nodeId: nextNode.id,
                                result: executionResult.result
                            },
                            debugInfo
                        });
                    }
                }
            }

            // If no transition from function node, return error
            return res.json({
                error: 'Function node has no outgoing transitions',
                nextNode: nextNode,
                runtimeContext: context,
                debugInfo
            });
        }

        // Generate dynamic reply if it's a conversation node
        if (nextNode.type === 'conversation') {
            const dynamicReply = await getOptimizedReply(nextNode, trimmedInput, flow.globalPrompt, context);

            // Update debugInfo with nextNode details
            const nextNodePrompt = nextNode.data ? nextNode.data.nodePrompt : undefined;
            const finalDebugInfo = {
                ...debugInfo,
                llmSelectedNodeId: nextNode.id,
                matchFound: true,
                nodePrompt: nextNodePrompt // Show the prompt of the node we are transitioning TO
            };
            console.log(`[Flow] Conversation Transition -> ${nextNode.id}, Prompt: ${nextNodePrompt}`);

            // Return next node with dynamic message (don't mutate persistent state)
            return res.json({
                nextNode: {
                    ...nextNode,
                    message: dynamicReply
                },
                runtimeContext: context,
                debugInfo: finalDebugInfo
            });
        } else if (nextNode.type === 'end' || nextNode.type === 'transfer') {
            // End/Transfer nodes are terminal (or hand-offs)
            console.log(`[Flow] End/Transfer node encountered: ${nextNode.id}. Stopping flow.`);

            // Update debugInfo with nextNode details
            const nextNodePrompt = nextNode.data ? nextNode.data.nodePrompt : undefined;
            const finalDebugInfo = {
                ...debugInfo,
                llmSelectedNodeId: nextNode.id,
                matchFound: true,
                nodePrompt: nextNodePrompt // Show the prompt of the node we are transitioning TO
            };

            return res.json({
                nextNode: nextNode,
                runtimeContext: context,
                debugInfo: finalDebugInfo
            });
        }
    } catch (error) {
        console.error('[Flow] Error in /execute:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
});

module.exports = router;
