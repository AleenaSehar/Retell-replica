import React, { useState, useEffect } from 'react';
import { Settings, MessageSquare, Trash2, X, Save, Edit2, ArrowRight, Check, Download, ToggleLeft, ToggleRight, AlertCircle } from 'lucide-react';

const NodeSettingsPanel = ({
    selectedNode,
    nodes = [],
    transitions = [],
    onUpdateNode,
    onDeleteNode,
    onDeleteTransition,
    onEditTransition,
    onClose
}) => {
    // Common State
    const [localTitle, setLocalTitle] = useState('');
    const [localMessage, setLocalMessage] = useState('');
    const [localNodePrompt, setLocalNodePrompt] = useState('');

    // Function Node State
    const [funcDescription, setFuncDescription] = useState('');
    const [funcMethod, setFuncMethod] = useState('GET');
    const [funcUrl, setFuncUrl] = useState('');
    const [funcHeaders, setFuncHeaders] = useState([]);
    const [funcQueryParams, setFuncQueryParams] = useState([]);
    const [funcBodyMode, setFuncBodyMode] = useState('form'); // 'form' | 'json'
    const [funcBodyParams, setFuncBodyParams] = useState([]);
    const [funcBodySchema, setFuncBodySchema] = useState('{\n  "type": "object",\n  "properties": {},\n  "required": []\n}');
    const [funcResponseVars, setFuncResponseVars] = useState([]);
    const [jsonError, setJsonError] = useState(null);
    const [funcRequestBody, setFuncRequestBody] = useState('{}');

    // Calendar Availability State
    const [calApiKey, setCalApiKey] = useState('');
    const [calEventTypeId, setCalEventTypeId] = useState('');
    const [calTimezone, setCalTimezone] = useState('Asia/Karachi');
    const [calStartTime, setCalStartTime] = useState('{{start_time}}');
    const [calEndTime, setCalEndTime] = useState('{{end_time}}');

    // Variable Capture State (for conversation nodes)
    const [captureEnabled, setCaptureEnabled] = useState(false);
    const [captureVarName, setCaptureVarName] = useState('');

    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    // Transition Editing State
    const [editingTransition, setEditingTransition] = useState(null);
    const [editCondition, setEditCondition] = useState('');
    const [editTargetId, setEditTargetId] = useState('');

    const nodeTransitions = transitions.filter(t => t.from === selectedNode?.id);

    // Initialize State
    useEffect(() => {
        if (selectedNode) {
            // Common
            setLocalTitle(selectedNode.data?.title || '');
            setLocalMessage(selectedNode.data?.message || '');
            setLocalNodePrompt(selectedNode.data?.nodePrompt || '');

            // Function Node
            if (selectedNode.type === 'function') {
                const data = selectedNode.data || {};
                setFuncDescription(data.funcDescription || '');
                setFuncMethod(data.funcMethod || 'GET');
                setFuncUrl(data.funcUrl || '');
                setFuncHeaders(data.funcHeaders || []);
                setFuncQueryParams(data.funcQueryParams || []);
                setFuncBodyMode(data.funcBodyMode || 'form');
                setFuncBodyParams(data.funcBodyParams || []);
                setFuncBodySchema(data.funcBodySchema || '{\n  "type": "object",\n  "properties": {},\n  "required": []\n}');
                setFuncResponseVars(data.funcResponseVars || []);
                setFuncRequestBody(data.funcRequestBody || '{}');
                setJsonError(null);

                // Calendar Availability
                if (data.subtype === 'calendar_availability') {
                    setCalApiKey(data.calApiKey || '');
                    setCalEventTypeId(data.calEventTypeId || '');
                    setCalTimezone(data.calTimezone || 'Asia/Karachi');
                    setCalStartTime(data.calStartTime || '{{start_time}}');
                    setCalEndTime(data.calEndTime || '{{end_time}}');
                }
            }

            // Variable Capture (for conversation nodes)
            if (selectedNode.type === 'conversation') {
                const captureVar = selectedNode.data?.captureVariable;
                if (captureVar) {
                    setCaptureEnabled(true);
                    setCaptureVarName(captureVar.name || '');
                } else {
                    setCaptureEnabled(false);
                    setCaptureVarName('');
                }
            }

            setHasChanges(false);
        }
    }, [selectedNode?.id]);

    // --- Handlers ---

    const handleCommonChange = (setter, value) => {
        setter(value);
        setHasChanges(true);
    };

    // Function Node Handlers
    const handleFuncHeaderChange = (index, field, value) => {
        const newHeaders = [...funcHeaders];
        newHeaders[index] = { ...newHeaders[index], [field]: value };
        setFuncHeaders(newHeaders);
        setHasChanges(true);
    };
    const addFuncHeader = () => {
        setFuncHeaders([...funcHeaders, { key: '', value: '' }]);
        setHasChanges(true);
    };
    const removeFuncHeader = (index) => {
        setFuncHeaders(funcHeaders.filter((_, i) => i !== index));
        setHasChanges(true);
    };

    const handleFuncParamChange = (index, field, value) => {
        const newParams = [...funcQueryParams];
        newParams[index] = { ...newParams[index], [field]: value };
        setFuncQueryParams(newParams);
        setHasChanges(true);
    };
    const addFuncParam = () => {
        setFuncQueryParams([...funcQueryParams, { key: '', value: '' }]);
        setHasChanges(true);
    };
    const removeFuncParam = (index) => {
        setFuncQueryParams(funcQueryParams.filter((_, i) => i !== index));
        setHasChanges(true);
    };

    const handleBodyParamChange = (index, field, value) => {
        const newParams = [...funcBodyParams];
        newParams[index] = { ...newParams[index], [field]: value };
        setFuncBodyParams(newParams);

        // Auto-generate JSON Schema
        const schema = {
            type: 'object',
            properties: {},
            required: []
        };
        newParams.forEach(p => {
            if (p.name) {
                schema.properties[p.name] = { type: p.type };
                if (p.required) schema.required.push(p.name);
            }
        });
        setFuncBodySchema(JSON.stringify(schema, null, 2));
        setHasChanges(true);
    };
    const addBodyParam = () => {
        setFuncBodyParams([...funcBodyParams, { name: '', type: 'string', required: false }]);
        setHasChanges(true);
    };
    const removeBodyParam = (index) => {
        const newParams = funcBodyParams.filter((_, i) => i !== index);
        setFuncBodyParams(newParams);
        // Regenerate schema
        const schema = {
            type: 'object',
            properties: {},
            required: []
        };
        newParams.forEach(p => {
            if (p.name) {
                schema.properties[p.name] = { type: p.type };
                if (p.required) schema.required.push(p.name);
            }
        });
        setFuncBodySchema(JSON.stringify(schema, null, 2));
        setHasChanges(true);
    };

    const handleJsonSchemaChange = (value) => {
        setFuncBodySchema(value);
        setHasChanges(true);
        try {
            const parsed = JSON.parse(value);
            if (parsed.type !== 'object') throw new Error('Root must be type: object');
            setJsonError(null);
        } catch (e) {
            setJsonError(e.message);
        }
    };

    const toggleBodyMode = () => {
        if (funcBodyMode === 'form') {
            setFuncBodyMode('json');
        } else {
            // Try to convert JSON back to Form
            try {
                const parsed = JSON.parse(funcBodySchema);
                const params = [];
                if (parsed.properties) {
                    Object.entries(parsed.properties).forEach(([key, val]) => {
                        params.push({
                            name: key,
                            type: val.type || 'string',
                            required: (parsed.required || []).includes(key)
                        });
                    });
                }
                setFuncBodyParams(params);
                setFuncBodyMode('form');
                setJsonError(null);
            } catch (e) {
                alert('Cannot switch to Form view: Invalid or complex JSON schema.');
            }
        }
        setHasChanges(true);
    };

    const handleResponseVarChange = (index, field, value) => {
        const newVars = [...funcResponseVars];
        newVars[index] = { ...newVars[index], [field]: value };
        setFuncResponseVars(newVars);
        setHasChanges(true);
    };
    const addResponseVar = () => {
        setFuncResponseVars([...funcResponseVars, { name: '', path: '' }]);
        setHasChanges(true);
    };
    const removeResponseVar = (index) => {
        setFuncResponseVars(funcResponseVars.filter((_, i) => i !== index));
        setHasChanges(true);
    };

    const handleUpdate = async () => {
        if (!hasChanges) return;
        if (selectedNode.type === 'function' && funcBodyMode === 'json' && jsonError) {
            alert('Please fix JSON errors before saving.');
            return;
        }

        setIsSaving(true);
        try {
            const updateData = {
                ...selectedNode.data,
                title: localTitle,
                message: localMessage.trim(),
                nodePrompt: localNodePrompt.trim(),
            };

            // Add variable capture for conversation nodes
            if (selectedNode.type === 'conversation') {
                if (captureEnabled && captureVarName.trim()) {
                    updateData.captureVariable = {
                        name: captureVarName.trim(),
                        source: 'user_input'
                    };
                } else {
                    delete updateData.captureVariable;
                }
            }

            if (selectedNode.type === 'function') {
                Object.assign(updateData, {
                    funcDescription,
                    funcMethod,
                    funcUrl,
                    funcHeaders,
                    funcQueryParams,
                    funcBodyMode,
                    funcBodyParams,
                    funcBodySchema,
                    funcResponseVars,
                    funcResponseVars,
                    funcRequestBody
                });

                // Handle Calendar Availability Logic
                if (selectedNode.data.subtype === 'calendar_availability') {
                    Object.assign(updateData, {
                        calApiKey,
                        calEventTypeId,
                        calTimezone,
                        calStartTime,
                        calEndTime,
                        // Override HTTP Config for Backend
                        funcMethod: 'POST',
                        funcUrl: 'https://api.cal.com/v1/availability',
                        funcHeaders: [
                            { key: 'Content-Type', value: 'application/json' },
                            { key: 'Authorization', value: `Bearer ${calApiKey}` }
                        ],
                        funcRequestBody: JSON.stringify({
                            eventTypeId: parseInt(calEventTypeId) || 0,
                            startTime: calStartTime,
                            endTime: calEndTime,
                            timeZone: calTimezone
                        }, null, 2),
                        // Auto-map response variable
                        funcResponseVars: [{ name: 'available_slots', path: 'slots' }]
                    });
                }
            }

            await onUpdateNode(selectedNode.id, updateData);
            setHasChanges(false);
        } catch (error) {
            console.error('Failed to update node:', error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleExportJson = () => {
        const exportData = {
            name: localTitle,
            description: funcDescription,
            type: 'function',
            http_config: {
                method: funcMethod,
                url: funcUrl,
                headers: funcHeaders.reduce((acc, h) => ({ ...acc, [h.key]: h.value }), {}),
                query_params: funcQueryParams.reduce((acc, p) => ({ ...acc, [p.key]: p.value }), {}),
                body_schema: JSON.parse(funcBodySchema),
                request_body: funcRequestBody
            },
            response_variables: funcResponseVars.reduce((acc, v) => ({ ...acc, [v.name]: v.path }), {})
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'agent-config.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // Transition Logic
    const startEditing = (t) => {
        setEditingTransition(t);
        setEditCondition(t.condition);
        setEditTargetId(t.to);
    };
    const cancelEditing = () => {
        setEditingTransition(null);
        setEditCondition('');
        setEditTargetId('');
    };
    const saveTransition = async () => {
        if (!editingTransition) return;
        await onEditTransition(editingTransition, {
            from: selectedNode.id,
            to: editTargetId,
            condition: editCondition
        });
        cancelEditing();
    };

    const styles = {
        container: { width: '350px', backgroundColor: 'white', borderLeft: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' },
        header: { padding: '20px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' },
        title: { fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 },
        content: { padding: '20px', flex: 1 },
        section: { marginBottom: '24px' },
        label: { display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' },
        input: { width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', color: '#111827', marginBottom: '8px' },
        textarea: { width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', color: '#111827', minHeight: '80px', resize: 'vertical', marginBottom: '8px' },
        select: { width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', color: '#111827', marginBottom: '8px' },
        row: { display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' },
        iconBtn: { padding: '4px', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' },
        addBtn: { fontSize: '12px', color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', padding: '0', fontWeight: '500' },
        updateButton: { width: '100%', padding: '10px', backgroundColor: hasChanges ? '#3b82f6' : '#e5e7eb', color: hasChanges ? 'white' : '#9ca3af', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: '500', cursor: hasChanges && !isSaving ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px', transition: 'all 0.2s' },
        deleteButton: { padding: '10px', backgroundColor: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%' },
        exportButton: { width: '100%', padding: '10px', backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' },
        toggleContainer: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', backgroundColor: '#f9fafb', padding: '8px', borderRadius: '6px' },
        codeEditor: { fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'pre', overflowX: 'auto', backgroundColor: '#1e293b', color: '#e2e8f0' }
    };

    if (!selectedNode) return <div style={styles.container}><div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Select a node to edit</div></div>;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Settings size={20} style={{ color: '#3b82f6' }} />
                    <h2 style={styles.title}>
                        {selectedNode.type === 'function' ? 'Function Node' : 'Node Properties'}
                    </h2>
                </div>
                <button onClick={onClose} style={styles.iconBtn}><X size={20} /></button>
            </div>

            <div style={styles.content}>
                {/* Common Title */}
                <div style={styles.section}>
                    <label style={styles.label}>Node Name</label>
                    <input type="text" value={localTitle} onChange={(e) => handleCommonChange(setLocalTitle, e.target.value)} style={styles.input} placeholder="Enter node name" />
                </div>

                {/* Function Node UI */}
                {selectedNode.type === 'function' && selectedNode.data?.subtype === 'calendar_availability' ? (
                    <>
                        <div style={{ padding: '12px', backgroundColor: '#ecfdf5', borderRadius: '6px', marginBottom: '20px', border: '1px solid #10b981', color: '#065f46', fontSize: '13px' }}>
                            <strong>📅 Calendar Availability Node</strong>
                            <p style={{ margin: '4px 0 0', opacity: 0.9 }}>
                                Checks available slots for a specific event type on Cal.com.
                            </p>
                        </div>

                        <div style={styles.section}>
                            <label style={styles.label}>Cal.com API Key</label>
                            <input type="text" value={calApiKey} onChange={(e) => handleCommonChange(setCalApiKey, e.target.value)} style={styles.input} placeholder="cal_live_..." />
                        </div>

                        <div style={styles.section}>
                            <label style={styles.label}>Event Type ID</label>
                            <input type="number" value={calEventTypeId} onChange={(e) => handleCommonChange(setCalEventTypeId, e.target.value)} style={styles.input} placeholder="e.g. 123456" />
                        </div>

                        <div style={styles.section}>
                            <label style={styles.label}>Timezone</label>
                            <input type="text" value={calTimezone} onChange={(e) => handleCommonChange(setCalTimezone, e.target.value)} style={styles.input} placeholder="Asia/Karachi" />
                        </div>

                        <div style={styles.section}>
                            <label style={styles.label}>Start Time Variable</label>
                            <input type="text" value={calStartTime} onChange={(e) => handleCommonChange(setCalStartTime, e.target.value)} style={styles.input} placeholder="{{start_time}}" />
                        </div>

                        <div style={styles.section}>
                            <label style={styles.label}>End Time Variable</label>
                            <input type="text" value={calEndTime} onChange={(e) => handleCommonChange(setCalEndTime, e.target.value)} style={styles.input} placeholder="{{end_time}}" />
                        </div>

                        <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '20px', fontStyle: 'italic' }}>
                            Output will be saved to variable: <strong>available_slots</strong>
                        </div>
                    </>
                ) : selectedNode.type === 'function' && (
                    <>
                        {/* 1. Meta Panel */}
                        <div style={styles.section}>
                            <label style={styles.label}>Description</label>
                            <textarea value={funcDescription} onChange={(e) => handleCommonChange(setFuncDescription, e.target.value)} style={styles.textarea} placeholder="Describe what this function does..." />
                        </div>

                        {/* 2. HTTP Config */}
                        <div style={styles.section}>
                            <label style={styles.label}>HTTP Configuration</label>
                            <div style={styles.row}>
                                <select value={funcMethod} onChange={(e) => handleCommonChange(setFuncMethod, e.target.value)} style={{ ...styles.select, width: '100px' }}>
                                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                                <input type="text" value={funcUrl} onChange={(e) => handleCommonChange(setFuncUrl, e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="https://api.example.com/v1/resource" />
                            </div>
                        </div>

                        {/* 3. Headers */}
                        <div style={styles.section}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <label style={{ ...styles.label, marginBottom: 0 }}>Headers</label>
                                <button onClick={addFuncHeader} style={styles.addBtn}>+ Add Header</button>
                            </div>
                            {funcHeaders.map((h, i) => (
                                <div key={i} style={styles.row}>
                                    <input type="text" value={h.key} onChange={(e) => handleFuncHeaderChange(i, 'key', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="Key" />
                                    <input type="text" value={h.value} onChange={(e) => handleFuncHeaderChange(i, 'value', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="Value" />
                                    <button onClick={() => removeFuncHeader(i)} style={{ ...styles.iconBtn, color: '#ef4444' }}><Trash2 size={14} /></button>
                                </div>
                            ))}
                        </div>

                        {/* 4. Query Params */}
                        <div style={styles.section}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <label style={{ ...styles.label, marginBottom: 0 }}>Query Parameters</label>
                                <button onClick={addFuncParam} style={styles.addBtn}>+ Add Param</button>
                            </div>
                            {funcQueryParams.map((p, i) => (
                                <div key={i} style={styles.row}>
                                    <input type="text" value={p.key} onChange={(e) => handleFuncParamChange(i, 'key', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="Key" />
                                    <input type="text" value={p.value} onChange={(e) => handleFuncParamChange(i, 'value', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="Value" />
                                    <button onClick={() => removeFuncParam(i)} style={{ ...styles.iconBtn, color: '#ef4444' }}><Trash2 size={14} /></button>
                                </div>
                            ))}
                        </div>

                        {/* 5. Body Parameters / Request Body */}
                        <div style={styles.section}>
                            <div style={styles.toggleContainer}>
                                <label style={{ ...styles.label, marginBottom: 0 }}>
                                    {['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) ? 'Request Body (JSON)' : 'Body Parameters'}
                                </label>
                                {!['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                                        <span style={{ fontWeight: funcBodyMode === 'form' ? '600' : '400' }}>Form Builder</span>
                                        <button onClick={toggleBodyMode} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex' }}>
                                            {funcBodyMode === 'form' ? <ToggleLeft size={24} color="#3b82f6" /> : <ToggleRight size={24} color="#3b82f6" />}
                                        </button>
                                        <span style={{ fontWeight: funcBodyMode === 'json' ? '600' : '400' }}>JSON Schema</span>
                                    </div>
                                )}
                            </div>

                            {(funcBodyMode === 'form' && !['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod)) ? (
                                <div>
                                    {funcBodyParams.map((p, i) => (
                                        <div key={i} style={{ ...styles.row, backgroundColor: '#f9fafb', padding: '8px', borderRadius: '6px', flexWrap: 'wrap' }}>
                                            <input type="text" value={p.name} onChange={(e) => handleBodyParamChange(i, 'name', e.target.value)} style={{ ...styles.input, width: '100%', marginBottom: '4px' }} placeholder="Parameter Name" />
                                            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                                                <select value={p.type} onChange={(e) => handleBodyParamChange(i, 'type', e.target.value)} style={{ ...styles.select, flex: 1, marginBottom: 0 }}>
                                                    <option value="string">String</option>
                                                    <option value="number">Number</option>
                                                    <option value="boolean">Boolean</option>
                                                </select>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <input type="checkbox" checked={p.required} onChange={(e) => handleBodyParamChange(i, 'required', e.target.checked)} />
                                                    <span style={{ fontSize: '12px' }}>Req</span>
                                                </div>
                                                <button onClick={() => removeBodyParam(i)} style={{ ...styles.iconBtn, color: '#ef4444' }}><Trash2 size={14} /></button>
                                            </div>
                                        </div>
                                    ))}
                                    <button onClick={addBodyParam} style={{ ...styles.addBtn, marginTop: '8px' }}>+ Add Parameter</button>
                                </div>
                            ) : (
                                <div>
                                    <textarea
                                        value={['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) ? funcRequestBody : funcBodySchema}
                                        onChange={(e) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) ? handleCommonChange(setFuncRequestBody, e.target.value) : handleJsonSchemaChange(e.target.value)}
                                        style={{ ...styles.textarea, ...styles.codeEditor, minHeight: '150px' }}
                                        placeholder={['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) ? '{\n  "key": "{{variable}}"\n}' : ''}
                                    />
                                    {['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) && (
                                        <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px', marginBottom: '4px' }}>
                                            Use {"{{variable_name}}"} to insert context variables.
                                        </div>
                                    )}
                                    {!['POST', 'PUT', 'PATCH', 'DELETE'].includes(funcMethod) && jsonError && (
                                        <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <AlertCircle size={12} /> {jsonError}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* 7. Response Variables */}
                        <div style={styles.section}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <label style={{ ...styles.label, marginBottom: 0 }}>Response Variables</label>
                                <button onClick={addResponseVar} style={styles.addBtn}>+ Add Variable</button>
                            </div>
                            {funcResponseVars.map((v, i) => (
                                <div key={i} style={styles.row}>
                                    <input type="text" value={v.name} onChange={(e) => handleResponseVarChange(i, 'name', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="Var Name" />
                                    <input type="text" value={v.path} onChange={(e) => handleResponseVarChange(i, 'path', e.target.value)} style={{ ...styles.input, marginBottom: 0 }} placeholder="$.data.id" />
                                    <button onClick={() => removeResponseVar(i)} style={{ ...styles.iconBtn, color: '#ef4444' }}><Trash2 size={14} /></button>
                                </div>
                            ))}
                        </div>

                        {/* Export Button */}
                        <button onClick={handleExportJson} style={styles.exportButton}>
                            <Download size={16} /> Export JSON
                        </button>
                    </>
                )}

                {/* Conversation Node UI */}
                {selectedNode.type === 'conversation' && (
                    <>
                        <div style={styles.section}>
                            <label style={styles.label}><MessageSquare size={14} style={{ marginRight: '6px', display: 'inline' }} />Message</label>
                            <textarea value={localMessage} onChange={(e) => handleCommonChange(setLocalMessage, e.target.value)} style={styles.textarea} placeholder="What should the agent say?" />
                        </div>
                        <div style={styles.section}>
                            <label style={styles.label}><Settings size={14} style={{ marginRight: '6px', display: 'inline' }} />Node Prompt (Context)</label>
                            <textarea value={localNodePrompt} onChange={(e) => handleCommonChange(setLocalNodePrompt, e.target.value)} style={styles.textarea} placeholder="Specific instructions for this node" />
                        </div>
                        <div style={styles.section}>
                            <label style={styles.label}>📦 Capture Variable (Optional)</label>
                            <div style={{ marginBottom: '8px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={captureEnabled}
                                        onChange={(e) => { setCaptureEnabled(e.target.checked); setHasChanges(true); }}
                                    />
                                    <span style={{ fontSize: '13px', color: '#6b7280' }}>Capture user input as variable</span>
                                </label>
                            </div>
                            {captureEnabled && (
                                <div>
                                    <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>Variable Name</label>
                                    <input
                                        type="text"
                                        value={captureVarName}
                                        onChange={(e) => { setCaptureVarName(e.target.value); setHasChanges(true); }}
                                        placeholder="e.g., order_number"
                                        style={styles.input}
                                    />
                                    <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                                        💡 This will save the user's input to use in function nodes
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Transitions Section */}
                <div style={styles.section}>
                    <label style={styles.label}>Transitions</label>
                    {nodeTransitions.length === 0 ? (
                        <div style={{ fontSize: '13px', color: '#9ca3af', fontStyle: 'italic' }}>No outgoing transitions.</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {nodeTransitions.map((t, idx) => {
                                const isEditing = editingTransition === t;
                                const targetNode = nodes.find(n => n.id === t.to);
                                if (isEditing) {
                                    return (
                                        <div key={idx} style={{ padding: '10px', backgroundColor: '#f3f4f6', borderRadius: '6px', border: '1px solid #d1d5db' }}>
                                            <div style={{ marginBottom: '8px' }}>
                                                <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>Condition</label>
                                                <input type="text" value={editCondition} onChange={(e) => setEditCondition(e.target.value)} style={{ ...styles.input, marginBottom: '8px', padding: '6px' }} />
                                            </div>
                                            <div style={{ marginBottom: '8px' }}>
                                                <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>Target Node</label>
                                                <select value={editTargetId} onChange={(e) => setEditTargetId(e.target.value)} style={{ ...styles.input, marginBottom: '8px', padding: '6px' }}>
                                                    {nodes.filter(n => n.id !== 'start' && n.id !== selectedNode.id).map(n => <option key={n.id} value={n.id}>{n.data?.title || n.label || n.id}</option>)}
                                                </select>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                <button onClick={cancelEditing} style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', background: 'white', cursor: 'pointer', fontSize: '12px' }}>Cancel</button>
                                                <button onClick={saveTransition} style={{ padding: '6px 10px', border: 'none', borderRadius: '4px', background: '#3b82f6', color: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={12} /> Save</button>
                                            </div>
                                        </div>
                                    );
                                }
                                return (
                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px', backgroundColor: '#f9fafb', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                                        <div style={{ flex: 1, overflow: 'hidden' }}>
                                            <div style={{ fontSize: '13px', fontWeight: '500', color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ backgroundColor: '#e0e7ff', color: '#4338ca', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.condition}>{t.condition}</span>
                                                <ArrowRight size={12} color="#9ca3af" />
                                                <span style={{ fontSize: '12px', color: '#4b5563', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={targetNode?.data?.title}>{targetNode?.data?.title || 'Unknown'}</span>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '4px' }}>
                                            <button onClick={() => startEditing(t)} style={styles.iconBtn} title="Edit"><Edit2 size={14} /></button>
                                            <button onClick={() => onDeleteTransition(t.from, t.to, t.condition)} style={{ ...styles.iconBtn, color: '#ef4444' }} title="Delete"><Trash2 size={14} /></button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <button style={styles.updateButton} onClick={handleUpdate} disabled={!hasChanges || isSaving}>
                    <Save size={16} /> {isSaving ? 'Updating...' : hasChanges ? 'Update Node' : 'No Changes'}
                </button>

                <button style={styles.deleteButton} onClick={() => onDeleteNode(selectedNode.id)}>
                    <Trash2 size={16} /> Delete Node
                </button>
            </div>
        </div>
    );
};

export default NodeSettingsPanel;
