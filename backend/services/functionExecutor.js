/**
 * Function Node Executor Service
 * Handles execution of function nodes when they are entered during runtime
 */

/**
 * Execute a function node
 * @param {Object} node - The function node to execute
 * @param {Object} runtimeContext - Current runtime context
 * @returns {Promise<Object>} - Updated runtime context and execution result
 */
async function executeFunctionNode(node, runtimeContext = { variables: {}, flags: {}, lastFunctionResult: null }) {
    console.log(`[FunctionExecutor] ===== EXECUTING FUNCTION NODE: ${node.id} =====`);
    console.log(`[FunctionExecutor] Node type: ${node.type}`);
    console.log(`[FunctionExecutor] Node data keys:`, Object.keys(node.data || {}));
    console.log(`[FunctionExecutor] Full node data:`, JSON.stringify(node.data, null, 2));
    console.log(`[FunctionExecutor] Runtime context variables:`, runtimeContext.variables);

    // Build function configuration from node data
    // Support multiple formats: functionConfig, or direct fields from UI
    let functionConfig = null;

    // Format 1: node.data.functionConfig (programmatic)
    if (node.data && node.data.functionConfig) {
        functionConfig = node.data.functionConfig;
        console.log(`[FunctionExecutor] Using functionConfig from node.data`);
    }
    // Format 2: UI fields (funcUrl, funcMethod, etc.)
    else if (node.data && (node.data.funcUrl || node.data.url)) {
        console.log(`[FunctionExecutor] Building config from UI fields`);

        // Convert headers array to object
        const headers = {};
        if (node.data.funcHeaders && Array.isArray(node.data.funcHeaders)) {
            node.data.funcHeaders.forEach(h => {
                if (h.key && h.value) {
                    headers[h.key] = h.value;
                }
            });
        }

        // Convert query params array to object
        const query_params = {};
        if (node.data.funcQueryParams && Array.isArray(node.data.funcQueryParams)) {
            node.data.funcQueryParams.forEach(p => {
                if (p.key && p.value) {
                    query_params[p.key] = p.value;
                }
            });
        }

        // Convert response variables array to object
        const response_variables = {};
        if (node.data.funcResponseVars && Array.isArray(node.data.funcResponseVars)) {
            node.data.funcResponseVars.forEach(v => {
                if (v.name) {
                    response_variables[v.name] = v.path || '';
                }
            });
        }

        // Parse body schema
        let body_schema = {};
        if (node.data.funcBodySchema) {
            try {
                body_schema = typeof node.data.funcBodySchema === 'string'
                    ? JSON.parse(node.data.funcBodySchema)
                    : node.data.funcBodySchema;
            } catch (e) {
                console.warn('[FunctionExecutor] Failed to parse funcBodySchema:', e);
            }
        }

        functionConfig = {
            type: 'http_request',
            method: (node.data.funcMethod || 'GET').toUpperCase(),
            url: node.data.funcUrl || node.data.url,
            headers,
            query_params,
            body_schema,
            request_body: node.data.funcRequestBody || '{}',
            response_variables,
            timeout_ms: 30000
        };

        console.log(`[FunctionExecutor] Built config:`, JSON.stringify(functionConfig, null, 2));
    }

    if (!functionConfig) {
        console.error(`[FunctionExecutor] ❌ NO CONFIGURATION FOUND`);
        console.error(`[FunctionExecutor] Node data:`, node.data);
        return {
            context: runtimeContext,
            result: {
                success: false,
                error: 'No function configuration found. Add funcUrl to node.data or functionConfig.'
            }
        };
    }

    console.log(`[FunctionExecutor] Config type: ${functionConfig.type}`);
    console.log(`[FunctionExecutor] Config method: ${functionConfig.method}`);
    console.log(`[FunctionExecutor] Config URL: ${functionConfig.url}`);

    let result = null;

    try {
        // Execute based on type
        if (functionConfig.type === 'http_request' || functionConfig.type === 'get_request') {
            result = await executeHttpRequest(functionConfig, runtimeContext);
        } else if (functionConfig.type === 'delay') {
            result = await executeDelay(functionConfig);
        } else if (functionConfig.type === 'set_variable') {
            result = await executeSetVariable(functionConfig, runtimeContext);
        } else {
            console.warn(`[FunctionExecutor] Unknown function type: ${functionConfig.type}`);
            result = { success: false, error: `Unknown function type: ${functionConfig.type}` };
        }

        // Update runtime context
        runtimeContext.lastFunctionResult = result;
        runtimeContext.function_result = result;

        console.log(`[FunctionExecutor] ✅ Function executed successfully`);
        console.log(`[FunctionExecutor] Result:`, JSON.stringify(result, null, 2));
        console.log(`[FunctionExecutor] Updated context variables:`, runtimeContext.variables);

        return {
            context: runtimeContext,
            result: result
        };

    } catch (error) {
        console.error(`[FunctionExecutor] ❌ Error executing function:`, error);
        return {
            context: runtimeContext,
            result: { success: false, error: error.message }
        };
    }
}

/**
 * Execute delay function
 */
async function executeDelay(config) {
    const delayMs = config.delay_ms || 0;
    console.log(`[FunctionExecutor] Delaying for ${delayMs}ms`);
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return {
        success: true,
        type: 'delay',
        delay_ms: delayMs,
        message: `Delayed for ${delayMs}ms`
    };
}

/**
 * Execute set_variable function
 */
async function executeSetVariable(config, runtimeContext) {
    const { key, value } = config;
    if (!key) {
        throw new Error('Variable key is required');
    }
    console.log(`[FunctionExecutor] Setting variable ${key} = ${value}`);
    runtimeContext.variables[key] = value;
    return {
        success: true,
        type: 'set_variable',
        key: key,
        value: value,
        message: `Set ${key} = ${value}`
    };
}

/**
 * Execute HTTP request (GET/POST/PUT/PATCH/DELETE)
 */
async function executeHttpRequest(config, runtimeContext) {
    const { url, method, headers, query_params, body_schema, request_body, response_variables, timeout_ms } = config;

    if (!url) {
        throw new Error('URL is required for HTTP request');
    }

    const httpMethod = (method || 'GET').toUpperCase();
    console.log(`[FunctionExecutor] 🌐 Preparing ${httpMethod} request`);

    // Replace placeholders in URL
    let finalUrl = url;
    const placeholderRegex = /\{([^}]+)\}/g;
    const matches = url.match(placeholderRegex);

    if (matches) {
        console.log(`[FunctionExecutor] Found placeholders:`, matches);
        matches.forEach(match => {
            const varName = match.slice(1, -1);
            const varValue = runtimeContext.variables[varName];

            if (varValue !== undefined && varValue !== null) {
                finalUrl = finalUrl.replace(match, encodeURIComponent(varValue));
                console.log(`[FunctionExecutor] Replaced ${match} with "${varValue}"`);
            } else {
                console.warn(`[FunctionExecutor] ⚠️  Variable ${varName} not found in context`);
            }
        });
    }

    // Append query parameters
    const urlObj = new URL(finalUrl);
    if (query_params) {
        Object.entries(query_params).forEach(([key, value]) => {
            // Interpolate variables in query params too
            let paramValue = value;
            const paramMatches = value.match(/\{\{([^}]+)\}\}/g);
            if (paramMatches) {
                paramMatches.forEach(match => {
                    const varName = match.slice(2, -2);
                    const varValue = runtimeContext.variables[varName] || '';
                    paramValue = paramValue.replace(match, varValue);
                });
            }
            urlObj.searchParams.append(key, paramValue);
        });
    }
    finalUrl = urlObj.toString();

    console.log(`[FunctionExecutor] Final URL: ${finalUrl}`);
    console.log(`[FunctionExecutor] Headers:`, headers);

    try {
        const fetchOptions = {
            method: httpMethod,
            headers: headers || {}
        };

        // Add body for POST/PUT/PATCH/DELETE
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(httpMethod)) {
            // Priority 1: Raw JSON body with interpolation
            if (request_body && request_body !== '{}') {
                let bodyStr = request_body;

                // Interpolate {{variables}} in body
                const bodyMatches = bodyStr.match(/\{\{([^}]+)\}\}/g);
                if (bodyMatches) {
                    bodyMatches.forEach(match => {
                        const varName = match.slice(2, -2);
                        // Get variable value, default to empty string if missing
                        // Handle different types if needed, but for string replacement we use string
                        let varValue = runtimeContext.variables[varName];

                        // If variable is missing, warn but don't crash
                        if (varValue === undefined) {
                            console.warn(`[FunctionExecutor] ⚠️ Variable {{${varName}}} not found for body interpolation`);
                            varValue = "";
                        }

                        // If inserting into a JSON string, we might need to be careful about quotes
                        // For now, simple string replacement
                        bodyStr = bodyStr.replace(match, varValue);
                    });
                }

                try {
                    // Validate JSON
                    JSON.parse(bodyStr);
                    fetchOptions.body = bodyStr;
                    fetchOptions.headers['Content-Type'] = 'application/json';
                    console.log(`[FunctionExecutor] Using raw request body:`, bodyStr);
                } catch (e) {
                    console.error(`[FunctionExecutor] Invalid JSON in request body after interpolation:`, e);
                    throw new Error('Invalid JSON in request body');
                }
            }
            // Priority 2: Schema-based body (legacy/fallback)
            else if (body_schema && body_schema.properties) {
                const requestBody = {};
                Object.entries(body_schema.properties).forEach(([key, propDef]) => {
                    if (runtimeContext.variables[key] !== undefined) {
                        requestBody[key] = runtimeContext.variables[key];
                    } else if (propDef.default !== undefined) {
                        requestBody[key] = propDef.default;
                    }
                });
                fetchOptions.body = JSON.stringify(requestBody);
                fetchOptions.headers['Content-Type'] = 'application/json';
                console.log(`[FunctionExecutor] Using schema-based request body:`, requestBody);
            }
        }

        // Set timeout
        const timeoutMs = timeout_ms || 30000;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        fetchOptions.signal = controller.signal;

        console.log(`[FunctionExecutor] 🚀 Sending ${httpMethod} request...`);
        const response = await fetch(finalUrl, fetchOptions);
        clearTimeout(timeoutId);

        console.log(`[FunctionExecutor] Response status: ${response.status}`);

        // Parse response
        let responseData;
        const contentType = response.headers.get('content-type');
        const textData = await response.text(); // Read text first

        try {
            if (contentType && contentType.includes('application/json')) {
                responseData = JSON.parse(textData);
            } else {
                // Try to parse as JSON anyway if it looks like it
                if (textData.trim().startsWith('{') || textData.trim().startsWith('[')) {
                    try {
                        responseData = JSON.parse(textData);
                        console.log('[FunctionExecutor] Parsed response as JSON despite missing header');
                    } catch (e) {
                        responseData = textData;
                    }
                } else {
                    responseData = textData;
                }
            }
        } catch (e) {
            console.warn('[FunctionExecutor] Failed to parse response:', e);
            responseData = textData;
        }

        console.log(`[FunctionExecutor] Response data:`, typeof responseData === 'object' ? JSON.stringify(responseData, null, 2) : responseData);

        // Map response variables to context
        if (response.ok && response_variables && typeof responseData === 'object') {
            console.log(`[FunctionExecutor] Mapping response variables...`);

            Object.entries(response_variables).forEach(([varName, jsonPath]) => {
                if (!jsonPath || jsonPath === '') {
                    runtimeContext.variables[varName] = responseData;
                    console.log(`[FunctionExecutor] ✓ Mapped entire response to "${varName}"`);
                } else {
                    const value = extractJsonPath(responseData, jsonPath);
                    if (value !== undefined) {
                        runtimeContext.variables[varName] = value;
                        console.log(`[FunctionExecutor] ✓ Mapped ${jsonPath} to "${varName}":`, value);
                    } else {
                        console.warn(`[FunctionExecutor] ⚠️ Failed to map ${jsonPath} to "${varName}". Path not found in response.`);
                    }
                }
            });
        }

        if (response.ok) {
            return {
                success: true,
                type: 'http_request',
                method: httpMethod,
                status: response.status,
                data: responseData,
                url: finalUrl,
                message: `${httpMethod} request succeeded`
            };
        } else {
            return {
                success: false,
                error: 'API error',
                type: 'http_request',
                method: httpMethod,
                status: response.status,
                data: responseData,
                url: finalUrl,
                message: `${httpMethod} request failed with status ${response.status}`
            };
        }

    } catch (error) {
        console.error(`[FunctionExecutor] ❌ HTTP request error:`, error);

        if (error.name === 'AbortError') {
            return {
                success: false,
                error: 'Timeout',
                type: 'http_request',
                method: httpMethod,
                url: finalUrl,
                message: `Request timed out`
            };
        }

        return {
            success: false,
            error: 'Network error',
            type: 'http_request',
            method: httpMethod,
            url: finalUrl,
            message: error.message || 'Network error occurred'
        };
    }
}

/**
 * Extract value from object using JSON path
 */
function extractJsonPath(obj, path) {
    if (!path) return obj;

    const parts = path.split('.');
    let current = obj;

    for (const part of parts) {
        const arrayMatch = part.match(/^(\w+)\[(\d+)\]$/);
        if (arrayMatch) {
            const [, key, index] = arrayMatch;
            current = current[key];
            if (Array.isArray(current)) {
                current = current[parseInt(index)];
            }
        } else {
            current = current[part];
        }

        if (current === undefined) {
            return undefined;
        }
    }

    return current;
}

module.exports = {
    executeFunctionNode
};
