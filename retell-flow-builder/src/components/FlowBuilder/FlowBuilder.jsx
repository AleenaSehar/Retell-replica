import React, { useState, useRef, useEffect } from 'react';
import { Plus, MessageSquare, Code, Phone, PhoneOff, PhoneForwarded, AlertCircle } from 'lucide-react';
import Canvas from '../canvas/Canvas';
import NodeSettingsPanel from './NodeSettingsPanel';
import AgentSettingsPanel from './AgentSettingsPanel';
import DebugPanel from './DebugPanel';

const FlowBuilder = () => {
  const [nodes, setNodes] = useState([]);
  const [connections, setConnections] = useState([]);
  const [activeNodeId, setActiveNodeId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [isTestMode, setIsTestMode] = useState(false);

  // Function Node Type Selection State
  const [showFuncTypeModal, setShowFuncTypeModal] = useState(false);
  const [pendingNodeType, setPendingNodeType] = useState(null);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [draggedNode, setDraggedNode] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const canvasRef = useRef(null);

  // UI State
  const [saveStatus, setSaveStatus] = useState(null); // 'saving', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [notification, setNotification] = useState(null); // { message: string, type: 'error' | 'success' }
  const [agentId, setAgentId] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportData, setExportData] = useState(null);
  const [runtimeContext, setRuntimeContext] = useState({ variables: {}, flags: {}, lastFunctionResult: null });

  // Agent Configuration State
  const [agentConfig, setAgentConfig] = useState({
    agentName: 'My AI Agent',
    globalPrompt: 'You are a helpful AI assistant. Be friendly and professional.',
    voice: '11labs-Adrian',
    language: 'en-US',
    responseTime: 'fast',
    temperature: 0.7,
    maxTokens: 150,
    endCallAfterSilence: 30,
    enableRecording: true,
    enableTranscription: true,
  });

  // Backend API URL - use relative path to leverage package.json proxy
  const API_BASE = '';
  const API_URL = `${API_BASE}/api`;

  // API Helper
  const apiCall = async (endpoint, method, body) => {
    try {
      const res = await fetch(`${API_BASE}/flow${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      // Check if response is not OK (4xx, 5xx errors)
      if (!res.ok) {
        const errorMsg = data.error || `HTTP ${res.status}: ${res.statusText}`;
        console.error('API Error:', errorMsg);
        showNotification(errorMsg);
        return { error: true, message: errorMsg };
      }

      return data;
    } catch (err) {
      console.error('API Error:', err);
      showNotification('API Error: ' + err.message);
      return { error: true, message: err.message };
    }
  };

  // Sync Flow JSON with Backend
  const syncFlowJson = async (currentNodes, currentConnections) => {
    console.log('[Sync] Syncing flow.json with canvas state...');
    await apiCall('/sync', 'POST', {
      nodes: currentNodes,
      transitions: currentConnections
    });
  };

  const nodeTypes = [
    { id: 'start', label: 'Start Node', icon: Phone, color: '#10b981' },
    { id: 'conversation', label: 'Conversation', icon: MessageSquare, color: '#3b82f6' },
    { id: 'transfer', label: 'Call Transfer', icon: PhoneForwarded, color: '#ec4899' },
    { id: 'function', label: 'Function', icon: Code, color: '#f59e0b' },
    { id: 'end', label: 'End Node', icon: PhoneOff, color: '#ef4444' },
  ];

  // Initialize Start and End nodes if they don't exist
  useEffect(() => {
    const hasStart = nodes.some(n => n.type === 'start');
    const hasEnd = nodes.some(n => n.type === 'end');

    if (!hasStart || !hasEnd) {
      const newNodes = [...nodes];

      if (!hasStart) {
        newNodes.push({
          id: 'start',
          type: 'start',
          label: 'Start Node',
          icon: Phone,
          color: '#10b981',
          x: 100,
          y: 100,
          data: { title: 'Start', message: 'Welcome' }
        });
      }

      if (!hasEnd) {
        newNodes.push({
          id: 'end',
          type: 'end',
          label: 'End Node',
          icon: PhoneOff,
          color: '#ef4444',
          x: 100,
          y: 500,
          data: { title: 'End', message: 'Goodbye.' }
        });
      }

      setNodes(newNodes);
      // Sync immediately after initializing default nodes
      syncFlowJson(newNodes, connections);
    } else {
      // If start/end nodes already exist (e.g. loaded from saved state or just re-render),
      // we should still sync to ensure backend matches frontend on load.
      // But be careful not to sync empty state if nodes are empty initially.
      if (nodes.length > 0) {
        syncFlowJson(nodes, connections);
      }
    }
  }, [nodes.length]); // Run when nodes length changes (initial load)

  // Global mouseup handler to ensure drag/connection states are always cleared
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setDraggedNode(null);
      setConnectingFrom(null);
      setTempConnection(null);
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, []);

  // Show notification helper
  const showNotification = (message, type = 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Save Agent Configuration to Backend/Retell AI
  const saveAgentConfiguration = async () => {
    setSaveStatus('saving');
    setErrorMessage('');

    try {
      const payload = {
        agent_name: agentConfig.agentName,
        voice_id: agentConfig.voice,
        language: agentConfig.language,
        response_engine: {
          type: 'retell-llm',
          llm_id: 'llm_a9dd5cdb7cb6097f1d45a5ce6985', // Updated to valid LLM ID
        },
        general_prompt: agentConfig.globalPrompt,
        general_tools: [],
        inbound_dynamic_variables_webhook_url: undefined,
        voice_temperature: agentConfig.temperature,
        voice_speed: 1.0,
        responsiveness: parseFloat(agentConfig.temperature),
        interruption_sensitivity: 0.5,
        enable_backchannel: true,
        backchannel_frequency: 0.9,
        backchannel_words: ['yeah', 'uh-huh'],
        reminder_trigger_ms: 10000,
        reminder_max_count: 2,
        ambient_sound: undefined,
        ambient_sound_volume: 1.0,
        language_detection_language: undefined,
        opt_out_sensitive_data_storage: !agentConfig.enableRecording,
        pronunciation_dictionary: [],
        normalize_for_speech: true,
        enable_transcription_formatting: agentConfig.enableTranscription,
        post_call_evaluation_data: undefined,
        boosted_keywords: [],
        enable_voicemail_detection: false,
        voicemail_detection_timeout_ms: 30000,
        voicemail_message: undefined,
        max_call_duration_ms: 1800000, // 30 minutes
        hangup_after_silence_ms: agentConfig.endCallAfterSilence * 1000,
        fallback_voice_ids: [],
      };

      const endpoint = agentId
        ? `${API_URL}/agents/${agentId}`
        : `${API_URL}/agents`;

      const method = agentId ? 'PATCH' : 'POST';

      const response = await fetch(endpoint, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save agent configuration');
      }

      const data = await response.json();

      if (!agentId && data.agent_id) {
        setAgentId(data.agent_id);
      }

      // ALSO SAVE GLOBAL PROMPT TO BACKEND FLOW CONFIG
      await apiCall('/config', 'POST', { globalPrompt: agentConfig.globalPrompt });

      setSaveStatus('success');
      setTimeout(() => setSaveStatus(null), 3000);

    } catch (error) {
      console.error('Error saving agent:', error);
      setSaveStatus('error');
      setErrorMessage(error.message);
      setTimeout(() => {
        setSaveStatus(null);
        setErrorMessage('');
      }, 5000);
    }
  };

  const updateAgentConfig = (field, value) => {
    setAgentConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleNodeSelect = (e, node) => {
    e.stopPropagation();
    setSelectedNodeId(node.id);
    setDraggedNode(node);

    // Calculate offset for dragging
    const rect = e.currentTarget.getBoundingClientRect();
    setOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleNodeMove = (e, canvasRef) => {
    if (draggedNode && canvasRef.current) {
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const scrollLeft = canvasRef.current.scrollLeft || 0;
      const scrollTop = canvasRef.current.scrollTop || 0;
      const newX = e.clientX - canvasRect.left + scrollLeft - offset.x;
      const newY = e.clientY - canvasRect.top + scrollTop - offset.y;

      setNodes(nodes.map(node =>
        node.id === draggedNode.id
          ? { ...node, x: newX, y: newY }
          : node
      ));
    }

    if (connectingFrom && canvasRef.current) {
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const scrollLeft = canvasRef.current.scrollLeft || 0;
      const scrollTop = canvasRef.current.scrollTop || 0;
      const mouseX = e.clientX - canvasRect.left + scrollLeft;
      const mouseY = e.clientY - canvasRect.top + scrollTop;

      const fromNode = nodes.find(n => n.id === connectingFrom);
      if (fromNode) {
        setTempConnection({
          x1: fromNode.x + 140, // Center of 280px width
          y1: fromNode.y + 100, // Bottom of node
          x2: mouseX,
          y2: mouseY,
        });
      }
    }
  };

  const handleCanvasClick = () => {
    setDraggedNode(null);
    setConnectingFrom(null);
    setTempConnection(null);
    setSelectedNodeId(null); // Unselect node when clicking empty canvas
  };

  const updateNode = async (nodeId, newData) => {
    console.log('[UpdateNode] Called with:', { nodeId, newData });

    // Update frontend state immediately for responsive UI
    setNodes(nodes.map(node =>
      node.id === nodeId
        ? { ...node, data: newData }
        : node
    ));

    // Sync to backend
    const node = nodes.find(n => n.id === nodeId);
    console.log('[UpdateNode] Found node:', node);

    if (node && (newData.message !== undefined || newData.nodePrompt !== undefined)) {
      console.log('[UpdateNode] Calling backend API:', `/node/${nodeId}`, { message: newData.message, type: node.type, nodePrompt: newData.nodePrompt });

      const res = await apiCall(`/node/${nodeId}`, 'PUT', {
        message: newData.message,
        type: node.type,
        nodePrompt: newData.nodePrompt
      });

      console.log('[UpdateNode] Backend response:', res);

      if (res && res.error) {
        console.error('Failed to update node in backend:', res.error);
        showNotification('Failed to save node changes');
      } else {
        showNotification('Node updated successfully', 'success');
      }
    } else {
      console.log('[UpdateNode] Skipping backend call - no message update');
    }
  };

  const deleteNode = (nodeId) => {
    const nodeToDelete = nodes.find(n => n.id === nodeId);

    if (nodeToDelete && (nodeToDelete.type === 'start' || nodeToDelete.type === 'end')) {
      showNotification('Start and End nodes cannot be deleted.');
      return;
    }

    const newNodes = nodes.filter(n => n.id !== nodeId);
    const newConnections = connections.filter(c => c.from !== nodeId && c.to !== nodeId);

    setNodes(newNodes);
    setConnections(newConnections);

    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }

    // Sync with backend to remove node from flow.json
    syncFlowJson(newNodes, newConnections);
  };

  const handleConnectorMouseDown = (e, nodeId) => {
    e.stopPropagation();

    const node = nodes.find(n => n.id === nodeId);
    // Enforce End node restriction: No outgoing edges
    if (node && node.type === 'end') {
      showNotification('End node cannot have outgoing transitions.');
      return;
    }

    setConnectingFrom(nodeId);
  };

  const handleConnectorMouseUp = (e, nodeId) => {
    e.stopPropagation();

    // Enforce Start node restriction: No incoming edges
    const targetNode = nodes.find(n => n.id === nodeId);
    if (targetNode && targetNode.type === 'start') {
      showNotification('Start node cannot have incoming transitions.');
      return;
    }

    if (connectingFrom && connectingFrom !== nodeId) {
      // Check for duplicate connection (same source, same target)
      const isDuplicate = connections.some(
        c => c.from === connectingFrom && c.to === nodeId
      );

      // Allow multiple outgoing edges (branching) from the same source
      // Only prevent exact duplicates
      if (!isDuplicate) {
        addTransition(connectingFrom, nodeId, 'default');
      }
    }

    setConnectingFrom(null);
    setTempConnection(null);
    setDraggedNode(null);
    setSelectedNodeId(null);
  };

  const deleteConnection = (connId) => {
    setConnections(connections.filter(c => c.id !== connId));
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const handleNodeMouseUp = () => {
    setDraggedNode(null);
    setConnectingFrom(null);
    setTempConnection(null);
  };



  // Sync on Mount (after initial nodes are set)
  useEffect(() => {
    if (nodes.length > 0) {
      // Debounce or just sync once initial load is done? 
      // Since we initialize start/end nodes, we should sync then.
      // But useEffect runs on every node change if we put [nodes] dependency.
      // We want to sync when the editor OPENS.
      // Let's just do it when we are sure we have the base nodes.
      const hasStart = nodes.some(n => n.type === 'start');
      const hasEnd = nodes.some(n => n.type === 'end');
      if (hasStart && hasEnd) {
        syncFlowJson(nodes, connections);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount (effectively) - but wait for nodes? 
  // Actually, the initial useEffect sets nodes. We should probably sync after that.
  // Better approach: Add a specific effect for syncing or call it where we change nodes.

  // Let's stick to the requirement: "Every time the flow editor is opened"
  // The first useEffect sets start/end nodes. We can add a check there.


  // Test Agent Logic
  const startTest = async () => {
    // Sync before starting test to ensure LLM has latest nodes
    await syncFlowJson(nodes, connections);

    setIsTestMode(true);
    setChatMessages([]);
    setActiveNodeId(null);
    setRuntimeContext({ variables: {}, flags: {}, lastFunctionResult: null }); // Reset runtime context

    try {
      const res = await fetch(`${API_BASE}/flow/start`);
      const startNode = await res.json();

      if (startNode && startNode.id) {
        setActiveNodeId(startNode.id);
        setChatMessages([{
          role: 'agent',
          content: startNode.message || 'Hello! (Start Node)'
        }]);

        // AUTOMATIC TRANSITION CHECK
        // If start node has an outgoing connection, trigger it immediately
        const startConnection = connections.find(c => c.from === startNode.id);
        if (startConnection) {
          console.log('[StartTest] Found automatic transition from Start node. Triggering execution...');
          // We need to wait a brief moment for state to settle, or just call execute directly
          // Using sendMessage with empty input to trigger "auto" transition
          // But sendMessage relies on activeNodeId state which might not be updated yet in this closure
          // So we pass the ID explicitly or use a timeout

          setTimeout(() => {
            sendMessage(' ', false, startNode.id); // Pass startNode.id explicitly if needed, or rely on state
          }, 500);
        }
      }
    } catch (err) {
      showNotification('Failed to start test: ' + err.message);
    }
  };

  const handleExport = async () => {
    try {
      // Sync first to ensure backend has latest state
      await syncFlowJson(nodes, connections);

      const res = await fetch(`${API_BASE}/export/retell`);
      const data = await res.json();

      if (data.error) {
        showNotification(data.error);
        return;
      }

      setExportData(data);
      setShowExportModal(true);
    } catch (err) {
      showNotification('Failed to export flow: ' + err.message);
    }
  };

  const handleOfficialExport = async () => {
    try {
      // Sync first
      await syncFlowJson(nodes, connections);

      const res = await fetch(`${API_BASE}/export/retell-official`);
      const data = await res.json();

      if (data.error) {
        showNotification(data.error);
        return;
      }

      setExportData(data);
      setShowExportModal(true);
    } catch (err) {
      showNotification('Failed to export flow: ' + err.message);
    }
  };

  const copyToClipboard = () => {
    if (!exportData) return;
    navigator.clipboard.writeText(JSON.stringify(exportData, null, 2));
    showNotification('Copied to clipboard!', 'success');
  };

  const handleDownloadJson = () => {
    if (!exportData) return;
    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `donttell-ai-agent-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const sendMessage = async (text, isVoice = false, explicitNodeId = null) => {
    // Trim whitespace from input (unless it's a space for auto-transition)
    const trimmedText = text === ' ' ? ' ' : text.trim();

    // Don't send empty messages (unless it's the special auto-transition space)
    if (!trimmedText) {
      showNotification('Please enter a message');
      return;
    }

    const currentId = explicitNodeId || activeNodeId;

    console.log('[SendMessage] User input:', trimmedText);
    console.log('[SendMessage] Current active node:', currentId);
    console.log('[SendMessage] Mode:', isVoice ? 'Voice' : 'Text');

    // Add user message (display original text) - ONLY if it's not the auto-trigger space
    if (trimmedText !== ' ') {
      setChatMessages(prev => [...prev, { role: 'user', content: trimmedText }]);
    }

    if (!currentId) {
      console.error('[SendMessage] No active node ID');
      return;
    }

    let res;
    if (isVoice) {
      try {
        const response = await fetch(`${API_BASE}/voice/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentNodeId: activeNodeId,
            userInput: trimmedText,
            voiceId: agentConfig.voice
          })
        });
        res = await response.json();
      } catch (err) {
        console.error('[SendMessage] Voice API Error:', err);
        res = { error: err.message };
      }
    } else {
      res = await apiCall('/execute', 'POST', {
        currentNodeId: currentId,
        userInput: trimmedText,
        runtimeContext: runtimeContext
      });
    }

    console.log('[SendMessage] Backend response:', res);

    // Handle error response
    if (res && res.error) {
      console.log('[SendMessage] Error from backend:', res.error);
      setChatMessages(prev => [...prev, {
        role: 'system',
        content: res.error
      }]);

      if (res.debugInfo) {
        setDebugInfo(res.debugInfo);
      }
      return;
    }

    // Handle successful transition
    if (res && (res.nextNode || res.debugInfo)) {
      if (res.debugInfo) {
        setDebugInfo(res.debugInfo);
      }

      if (res.nextNode) {
        console.log('[SendMessage] Transition successful!');
        console.log('[SendMessage] Next node:', res.nextNode.id);
        console.log('[SendMessage] Next node type:', res.nextNode.type);
        console.log('[SendMessage] Message from backend:', res.nextNode.message);

        console.log('[SendMessage] Setting activeNodeId to:', res.nextNode.id);
        setActiveNodeId(res.nextNode.id);

        // Use static message
        const messageToDisplay = res.nextNode.message || '(No message set)';
        console.log('[SendMessage] Message to display in chat:', messageToDisplay);

        setChatMessages(prev => {
          const newMessages = [...prev, {
            role: 'agent',
            content: messageToDisplay
          }];
          console.log('[SendMessage] Updated chat messages:', newMessages);
          return newMessages;
        });

        // Update runtime context if provided
        if (res.runtimeContext) {
          console.log('[SendMessage] Updating runtime context:', res.runtimeContext);
          setRuntimeContext(res.runtimeContext);
        }

        // Log function execution if it occurred
        if (res.functionExecuted) {
          console.log('[SendMessage] Function executed:', res.functionExecuted);
        }

        // Play Audio if present
        if (res.audioResponse) {
          console.log('[SendMessage] Playing audio response...');
          try {
            const audio = new Audio(`data:audio/mp3;base64,${res.audioResponse}`);
            audio.play();
          } catch (err) {
            console.error('[SendMessage] Audio playback error:', err);
          }
        }
      }
    } else {
      console.error('[SendMessage] Unexpected response format:', res);
    }
  };

  const addNode = async (type) => {
    // Prevent adding multiple start/end nodes
    if (type.id === 'start' || type.id === 'end') {
      const exists = nodes.some(n => n.type === type.id);
      if (exists) {
        showNotification(`${type.label} already exists.`);
        return;
      }
    }

    // Intercept Function Node creation
    if (type.id === 'function') {
      setPendingNodeType(type);
      setShowFuncTypeModal(true);
      return;
    }

    createNode(type);
  };

  const handleFuncTypeSelect = (subtype) => {
    if (!pendingNodeType) return;
    createNode(pendingNodeType, subtype);
    setShowFuncTypeModal(false);
    setPendingNodeType(null);
  };

  const createNode = (type, subtype = null) => {
    const newNodeId = `node-${Date.now()}`;
    let defaultMessage = 'New Message';
    let data = { title: type.label };

    if (type.id === 'conversation') {
      data.title = 'New Conversation';
      data.message = 'New Message';
    } else if (type.id === 'transfer') {
      data.message = 'Transferring call...';
    } else if (type.id === 'function') {
      data.message = 'Executing function...';
      if (subtype) {
        data.subtype = subtype;
        data.title = subtype === 'calendar_availability' ? 'Check Availability' : 'Custom Function';
      }
    }

    const newNode = {
      id: newNodeId,
      type: type.id,
      label: type.label,
      icon: type.icon,
      color: type.color,
      x: 100,
      y: 100 + nodes.length * 120,
      y: 100 + nodes.length * 120,
      data: data
    };

    // Update Frontend State
    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    showNotification(`${type.label} added successfully`, 'success');

    // Sync with Backend
    syncFlowJson(newNodes, connections);
  };

  const addTransition = async (fromId, toId, condition) => {
    const newConnection = {
      id: `conn-${Date.now()}`,
      from: fromId,
      to: toId,
      condition // Add condition to state
    };
    const newConnections = [...connections, newConnection];
    setConnections(newConnections);
    showNotification('Transition added successfully', 'success');

    // Sync with Backend
    syncFlowJson(nodes, newConnections);
  };

  const deleteTransition = async (fromId, toId, condition) => {
    const newConnections = connections.filter(c =>
      !(c.from === fromId && c.to === toId && c.condition === condition)
    );
    setConnections(newConnections);
    showNotification('Transition deleted successfully', 'success');

    // Sync with Backend
    syncFlowJson(nodes, newConnections);
  };

  const editTransition = async (oldTransition, newTransition) => {
    const newConnections = connections.map(c => {
      if (c.from === oldTransition.from && c.to === oldTransition.to && c.condition === oldTransition.condition) {
        return {
          ...c,
          from: newTransition.from,
          to: newTransition.to,
          condition: newTransition.condition
        };
      }
      return c;
    });
    setConnections(newConnections);
    showNotification('Transition updated successfully', 'success');

    // Sync with Backend
    syncFlowJson(nodes, newConnections);
  };

  // ... existing handlers ...

  return (
    <div style={styles.container}>
      {/* Left Sidebar - Node Types */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>Flow Nodes</h2>
        </div>
        <div style={styles.headerRight}>
          <button style={styles.secondaryButton} onClick={handleExport}>
            Export (Legacy)
          </button>
          <button style={{ ...styles.secondaryButton, marginTop: '8px' }} onClick={handleOfficialExport}>
            Export to Retell (Official)
          </button>
        </div>

        <div style={styles.nodeList}>
          <div style={styles.sectionHeader}>Available Nodes</div>
          {nodeTypes.map((type) => {
            const Icon = type.icon;
            return (
              <div
                key={type.id}
                style={styles.nodeTypeItem}
                onClick={() => addNode(type)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f3f4f6';
                  e.currentTarget.style.transform = 'translateX(4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f9fafb';
                  e.currentTarget.style.transform = 'translateX(0)';
                }}
              >
                <Icon size={20} color={type.color} />
                <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                  {type.label}
                </span>
                <Plus size={16} style={styles.addIcon} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div style={{
          ...styles.notification,
          backgroundColor: notification.type === 'success' ? '#d1fae5' : '#fee2e2',
          color: notification.type === 'success' ? '#065f46' : '#dc2626',
        }}>
          <AlertCircle size={16} />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Canvas */}
      <Canvas
        nodes={nodes}
        connections={connections}
        onNodeMove={handleNodeMove}
        onNodeSelect={handleNodeSelect}
        onCanvasClick={handleCanvasClick}
        onNodeMouseUp={handleNodeMouseUp}
        onConnectorMouseDown={handleConnectorMouseDown}
        onConnectorMouseUp={handleConnectorMouseUp}
        onDeleteConnection={deleteConnection}
        tempConnection={tempConnection}
        selectedNodeId={selectedNodeId}
        activeNodeId={activeNodeId} // Pass active node for highlighting
        onAddTransition={addTransition} // Pass transition creator
        transitions={connections} // Pass transitions for display
      />

      {/* Right Sidebar - Conditional Rendering */}
      {selectedNode ? (
        <NodeSettingsPanel
          selectedNode={selectedNode}
          nodes={nodes}
          transitions={connections}
          onUpdateNode={updateNode}
          onDeleteNode={deleteNode}
          onDeleteTransition={deleteTransition}
          onEditTransition={editTransition}
          onClose={() => setSelectedNodeId(null)}
        />
      ) : (
        <AgentSettingsPanel
          agentConfig={agentConfig}
          onUpdateConfig={updateAgentConfig}
          onSave={saveAgentConfiguration}
          saveStatus={saveStatus}
          errorMessage={errorMessage}
          agentId={agentId}
          // Test Agent Props
          isTestMode={isTestMode}
          onStartTest={startTest}
          chatMessages={chatMessages}
          onSendMessage={sendMessage}
        />
      )}

      {/* Debug Panel */}
      {debugInfo && (
        <DebugPanel
          debugInfo={debugInfo}
          onClose={() => setDebugInfo(null)}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Export to Retell AI</h3>
              <button onClick={() => setShowExportModal(false)} style={styles.closeButton}>×</button>
            </div>
            <div style={styles.modalBody}>
              <p style={styles.modalDescription}>
                Copy this JSON and paste it into Retell AI's flow editor.
              </p>
              <pre style={styles.jsonPre}>
                {JSON.stringify(exportData, null, 2)}
              </pre>
            </div>
            <div style={styles.modalFooter}>
              <button onClick={handleDownloadJson} style={{ ...styles.secondaryButton, marginRight: '10px' }}>
                Download JSON
              </button>
              <button onClick={copyToClipboard} style={styles.primaryButton}>
                Copy to Clipboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Function Type Selection Modal */}
      {showFuncTypeModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalContent, width: '400px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Select Function Type</h3>
              <button onClick={() => setShowFuncTypeModal(false)} style={styles.closeButton}>×</button>
            </div>
            <div style={{ ...styles.modalBody, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={() => handleFuncTypeSelect('custom')}
                style={{
                  padding: '16px',
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'all 0.2s',
                  textAlign: 'left'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              >
                <div style={{ padding: '8px', backgroundColor: '#eff6ff', borderRadius: '6px', color: '#3b82f6' }}>
                  <Code size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: '600', color: '#111827', marginBottom: '2px' }}>Custom Function</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>Configure generic HTTP requests</div>
                </div>
              </button>

              <button
                onClick={() => handleFuncTypeSelect('calendar_availability')}
                style={{
                  padding: '16px',
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'all 0.2s',
                  textAlign: 'left'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#10b981'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              >
                <div style={{ padding: '8px', backgroundColor: '#ecfdf5', borderRadius: '6px', color: '#059669' }}>
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: '600', color: '#111827', marginBottom: '2px' }}>Calendar Availability</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>Check Cal.com slots</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    backgroundColor: '#f9fafb',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    position: 'relative', // For absolute positioning of notification
  },
  sidebar: {
    width: '250px',
    backgroundColor: 'white',
    borderRight: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    zIndex: 10,
  },
  sidebarHeader: {
    padding: '20px',
    borderBottom: '1px solid #e5e7eb',
  },
  sidebarTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#111827',
    margin: 0,
  },
  headerRight: {
    display: 'flex',
    gap: '8px',
    padding: '0 16px 16px',
    borderBottom: '1px solid #e5e7eb',
  },
  nodeList: {
    padding: '16px',
  },
  sectionHeader: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '12px',
  },
  nodeTypeItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    marginBottom: '8px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  addIcon: {
    color: '#9ca3af',
    marginLeft: 'auto',
  },
  secondaryButton: {
    padding: '8px 16px',
    backgroundColor: 'white',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  primaryButton: {
    padding: '8px 16px',
    backgroundColor: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  notification: {
    position: 'absolute',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '12px 20px',
    borderRadius: '8px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    zIndex: 100,
    fontSize: '14px',
    fontWeight: '500',
    animation: 'slideDown 0.3s ease-out',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: '12px',
    width: '600px',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  modalHeader: {
    padding: '20px',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#111827',
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    color: '#6b7280',
    cursor: 'pointer',
  },
  modalBody: {
    padding: '20px',
    overflowY: 'auto',
    flex: 1,
  },
  modalDescription: {
    fontSize: '14px',
    color: '#6b7280',
    marginBottom: '12px',
  },
  jsonPre: {
    backgroundColor: '#f3f4f6',
    padding: '16px',
    borderRadius: '8px',
    fontSize: '12px',
    fontFamily: 'monospace',
    overflowX: 'auto',
    margin: 0,
    border: '1px solid #e5e7eb',
  },
  modalFooter: {
    padding: '20px',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'flex-end',
  },
};

export default FlowBuilder;