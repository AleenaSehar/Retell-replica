/**
 * Transform internal flow data to Retell AI compatible schema
 * @param {Object} flow - The internal flow object
 * @returns {Object} - Retell AI compatible JSON
 */
function transformToRetellSchema(flow) {
    // 1. Global Prompt
    const global_prompt = flow.globalPrompt || "";

    // 2. Nodes
    const nodes = flow.nodes.map(node => {
        // Map internal types to Retell types if necessary
        // Assuming internal types 'start', 'conversation', 'end' match Retell's expectations
        // or map 'conversation' -> 'conversation' etc.

        let type = node.type;
        // Ensure type is valid for Retell (start, conversation, end)
        if (!['start', 'conversation', 'end'].includes(type)) {
            // Fallback or keep as is if custom types are supported?
            // Requirement says: "type": "start | conversation | end"
            // If we have 'transfer' or 'function', we might need to map them or exclude them.
            // For now, let's assume 'transfer' maps to 'end' or similar, OR just pass it through
            // if the user's requirement implies strict adherence.
            // Let's stick to the requirement: "type": "start | conversation | end"
            // If we have other types, we might need to default to 'conversation' or warn.
            // Given the user said "Refund / support nodes export correctly", which are likely 'conversation' nodes.
            // If we have 'transfer', let's map it to 'end' for safety or keep it if Retell supports it.
            // Re-reading requirement: "type": "start | conversation | end"
            if (type === 'transfer' || type === 'function') {
                // For now, let's map to 'conversation' to avoid breaking import, 
                // but ideally these should be supported types. 
                // Let's keep it simple and pass 'conversation' for unknown types to be safe,
                // or just pass the type and let Retell reject if invalid.
                // Safest bet based on prompt: "start | conversation | end"
                type = 'conversation';
            }
        }

        // Prompt Mapping
        // "prompt": "<node_prompt>"
        // Fallback to empty string if missing
        let prompt = "";
        if (node.data && node.data.nodePrompt) {
            prompt = node.data.nodePrompt;
        }

        return {
            id: node.id,
            type: type,
            prompt: prompt
        };
    });

    // 3. Transitions
    const transitions = flow.transitions.map(trans => {
        return {
            from: trans.from,
            to: trans.to,
            condition: trans.condition || ""
        };
    });

    return {
        global_prompt,
        nodes,
        transitions
    };
}

module.exports = {
    transformToRetellSchema,
    transformToOfficialRetellSchema
};

/**
 * Transform internal flow data to Official Retell AI Conversation Flow schema
 * @param {Object} flow - The internal flow object
 * @returns {Object} - Retell AI compatible JSON
 */
function transformToOfficialRetellSchema(flow) {
    // 1. Validate Flow
    if (!flow.nodes || flow.nodes.length === 0) {
        throw new Error("Flow must have at least one node.");
    }

    const startNode = flow.nodes.find(n => n.type === 'start');
    if (!startNode) {
        throw new Error("Flow must have a Start node.");
    }

    // 2. Map Nodes
    const functionNodes = [];
    const mappedNodes = flow.nodes.map(node => {
        // Handle Function Nodes
        if (node.type === 'function') {
            const toolId = `tool-${node.id}`;
            const functionName = node.data && node.data.title ? node.data.title : node.id;

            // Store function node info for tools array
            functionNodes.push({
                toolId,
                name: functionName,
                description: node.data && node.data.funcDescription ? node.data.funcDescription : 'Placeholder tool for Retell AI compatibility'
            });

            // Map Edges (Transitions)
            const nodeTransitions = flow.transitions.filter(t => t.from === node.id);
            const edges = nodeTransitions.map((t, index) => {
                let prompt = t.condition;
                if (!prompt) {
                    prompt = "default";
                }
                return {
                    id: `edge-${node.id}-${index}`,
                    destination_node_id: t.to,
                    transition_condition: {
                        type: "prompt",
                        prompt: prompt
                    }
                };
            });

            // Validate Edges
            edges.forEach(edge => {
                if (!flow.nodes.some(n => n.id === edge.destination_node_id)) {
                    throw new Error(`Edge from ${node.id} points to non-existent node ${edge.destination_node_id}`);
                }
            });

            // Return function node with Retell schema
            return {
                id: node.id,
                type: 'function',
                name: functionName,
                tool_id: toolId,
                tool_type: 'custom',
                wait_for_result: true,
                speak_during_execution: false,
                edges: edges,
                display_position: {
                    x: node.x || 0,
                    y: node.y || 0
                }
            };
        }

        // Handle Conversation/End Nodes
        let type = 'conversation'; // Default
        if (node.type === 'end') {
            type = 'end';
        }

        // Map Instruction / Prompt
        let instruction = {
            type: "prompt",
            text: node.data && node.data.nodePrompt ? node.data.nodePrompt : (node.data && node.data.message ? node.data.message : node.message)
        };

        // Add name field
        const name = node.data && node.data.title ? node.data.title : (node.label || node.id);

        // If it's the start node, enforce static_text
        if (node.id === startNode.id) {
            instruction.type = "static_text";
        } else {
            instruction.type = "prompt";
        }

        // Map Edges (Transitions)
        const nodeTransitions = flow.transitions.filter(t => t.from === node.id);
        const edges = nodeTransitions.map((t, index) => {
            let prompt = t.condition;
            if (!prompt) {
                prompt = "default";
            }
            return {
                id: `edge-${node.id}-${index}`,
                destination_node_id: t.to,
                transition_condition: {
                    type: "prompt",
                    prompt: prompt
                }
            };
        });

        // Validate Edges
        edges.forEach(edge => {
            if (!flow.nodes.some(n => n.id === edge.destination_node_id)) {
                throw new Error(`Edge from ${node.id} points to non-existent node ${edge.destination_node_id}`);
            }
        });

        return {
            id: node.id,
            type: type,
            instruction: instruction,
            edges: edges,
            display_position: {
                x: node.x || 0,
                y: node.y || 0
            },
            name: name,
            ...(node.id === startNode.id ? { start_speaker: "agent" } : {})
        };
    });

    // 3. Construct Final Object
    const conversationFlowId = `flow_${Date.now()}`;
    const exportStartId = startNode.id === 'start' ? `start-node-${Date.now()}` : startNode.id;

    // Build tools array if function nodes exist
    const tools = functionNodes.length > 0 ? functionNodes.map(fn => ({
        tool_id: fn.toolId,
        type: 'custom',
        name: fn.name,
        method: 'POST',
        url: 'https://placeholder.local/function',
        headers: {
            'Content-Type': 'application/json'
        },
        query_params: {},
        parameter_type: 'json',
        args_at_root: false,
        timeout_ms: 120000,
        description: fn.description,
        response_variables: {}
    })) : undefined;

    const conversationFlow = {
        conversation_flow_id: conversationFlowId,
        version: 0,
        global_prompt: flow.globalPrompt || "",
        start_node_id: exportStartId,
        start_speaker: "agent",
        model_choice: {
            type: "cascading",
            model: "gpt-4.1"
        },
        tool_call_strict_mode: false,
        knowledge_base_ids: [],
        kb_config: {
            top_k: 3,
            filter_score: 0.6
        },
        begin_tag_display_position: {
            x: 100,
            y: 100
        },
        ...(tools ? { tools } : {}),
        nodes: mappedNodes.map(n => {
            let newNode = { ...n };
            // Remap ID if it's the start node
            if (newNode.id === 'start') {
                newNode.id = exportStartId;
            }
            // Remap destination_node_id in edges if pointing to start node
            newNode.edges = newNode.edges.map(e => ({
                ...e,
                destination_node_id: e.destination_node_id === 'start' ? exportStartId : e.destination_node_id
            }));
            return newNode;
        })
    };

    return {
        agent_id: "",
        channel: "chat",
        last_modification_timestamp: Date.now(),
        agent_name: "Don't Tell AI",
        response_engine: {
            type: "conversation-flow",
            version: 0,
            conversation_flow_id: conversationFlowId
        },
        language: "en-US",
        data_storage_setting: "everything",
        opt_in_signed_url: false,
        version: 0,
        is_published: false,
        post_call_analysis_model: "gpt-4.1-mini",
        pii_config: {
            mode: "post_call",
            categories: []
        },
        post_chat_analysis_model: "gpt-4.1-mini",
        conversationFlow: conversationFlow
    };
}
