import React from 'react';
import { Settings, MessageSquare, Mic, Globe, Clock, Sliders, Save, AlertCircle, CheckCircle } from 'lucide-react';

const AgentSettingsPanel = ({
    agentConfig,
    onUpdateConfig,
    onSave,
    saveStatus,
    errorMessage,
    agentId,
    isTestMode,
    onStartTest,
    chatMessages,
    onSendMessage
}) => {
    const [activeTab, setActiveTab] = React.useState('config'); // 'config' | 'test'
    const [inputMessage, setInputMessage] = React.useState('');
    const [chatMode, setChatMode] = React.useState('text'); // 'text' | 'voice'
    const [isListening, setIsListening] = React.useState(false);
    const chatEndRef = React.useRef(null);
    const recognitionRef = React.useRef(null);

    // Initialize Speech Recognition
    React.useEffect(() => {
        if ('webkitSpeechRecognition' in window) {
            const recognition = new window.webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';

            recognition.onstart = () => setIsListening(true);
            recognition.onend = () => setIsListening(false);

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                if (transcript) {
                    onSendMessage(transcript, true); // isVoice = true
                }
            };

            recognition.onerror = (event) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
            };

            recognitionRef.current = recognition;
        }
    }, [onSendMessage]);

    const toggleListening = () => {
        if (!recognitionRef.current) {
            alert('Speech recognition not supported in this browser.');
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
        } else {
            try {
                recognitionRef.current.start();
            } catch (err) {
                console.error('Speech recognition start error:', err);
                // If already started, just set state to true
                if (err.name === 'InvalidStateError') {
                    setIsListening(true);
                }
            }
        }
    };

    React.useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!inputMessage.trim()) return;
        onSendMessage(inputMessage, false); // isVoice = false
        setInputMessage('');
    };

    const voiceOptions = [
        { value: '11labs-Adrian', label: 'Adrian (Male)' },
        { value: '11labs-Sara', label: 'Sara (Female)' },
    ];

    const languageOptions = [
        { value: 'en-US', label: 'English (US)' },
        { value: 'en-GB', label: 'English (UK)' },
        { value: 'es-ES', label: 'Spanish (Spain)' },
        { value: 'fr-FR', label: 'French' },
        { value: 'de-DE', label: 'German' },
        { value: 'it-IT', label: 'Italian' },
        { value: 'pt-BR', label: 'Portuguese (Brazil)' },
    ];

    const styles = {
        container: {
            width: '350px',
            backgroundColor: 'white',
            borderLeft: '1px solid #e5e7eb',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflowY: 'auto',
        },
        header: {
            padding: '20px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
        },
        title: {
            fontSize: '18px',
            fontWeight: '600',
            color: '#111827',
            margin: 0,
        },
        tabs: {
            display: 'flex',
            borderBottom: '1px solid #e5e7eb',
        },
        tab: {
            flex: 1,
            padding: '12px',
            textAlign: 'center',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            color: '#6b7280',
            borderBottom: '2px solid transparent',
            transition: 'all 0.2s',
        },
        activeTab: {
            color: '#3b82f6',
            borderBottom: '2px solid #3b82f6',
        },
        content: {
            padding: '20px',
            flex: 1,
            overflowY: 'auto',
        },
        // ... existing styles ...
        chatContainer: {
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
        },
        chatMessages: {
            flex: 1,
            overflowY: 'auto',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
        },
        messageBubble: {
            maxWidth: '80%',
            padding: '10px 14px',
            borderRadius: '12px',
            fontSize: '14px',
            lineHeight: '1.4',
        },
        agentMessage: {
            alignSelf: 'flex-start',
            backgroundColor: '#f3f4f6',
            color: '#1f2937',
            borderBottomLeftRadius: '2px',
        },
        userMessage: {
            alignSelf: 'flex-end',
            backgroundColor: '#3b82f6',
            color: 'white',
            borderBottomRightRadius: '2px',
        },
        systemMessage: {
            alignSelf: 'center',
            fontSize: '12px',
            color: '#9ca3af',
            fontStyle: 'italic',
        },
        chatInputArea: {
            padding: '16px',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            gap: '8px',
        },
        chatInput: {
            flex: 1,
            padding: '10px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
        },
        sendButton: {
            padding: '10px 16px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
        },
        startTestButton: {
            width: '100%',
            padding: '12px',
            backgroundColor: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            marginBottom: '16px',
        },
        section: {
            marginBottom: '24px',
            paddingBottom: '24px',
            borderBottom: '1px solid #f3f4f6',
        },
        label: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#374151',
            marginBottom: '8px',
        },
        input: {
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            color: '#111827',
            transition: 'all 0.2s',
        },
        textarea: {
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            color: '#111827',
            fontFamily: 'inherit',
            resize: 'vertical',
            transition: 'all 0.2s',
            minHeight: '100px',
        },
        select: {
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            color: '#111827',
            backgroundColor: 'white',
            cursor: 'pointer',
            transition: 'all 0.2s',
        },
        helperText: {
            display: 'block',
            fontSize: '12px',
            color: '#9ca3af',
            marginTop: '6px',
        },
        advancedHeader: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#374151',
            marginBottom: '16px',
        },
        sliderSection: {
            marginBottom: '16px',
        },
        sliderLabel: {
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: '#6b7280',
            marginBottom: '8px',
        },
        sliderValue: {
            fontWeight: '600',
            color: '#3b82f6',
        },
        slider: {
            width: '100%',
            height: '6px',
            borderRadius: '3px',
            outline: 'none',
            cursor: 'pointer',
        },
        toggleItem: {
            marginBottom: '12px',
        },
        toggleLabel: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            color: '#374151',
            cursor: 'pointer',
            userSelect: 'none',
        },
        checkbox: {
            width: '18px',
            height: '18px',
            cursor: 'pointer',
        },
        saveButton: {
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '12px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'background-color 0.2s',
            marginTop: '8px',
        },
        successBanner: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            backgroundColor: '#d1fae5',
            color: '#065f46',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: '500',
        },
        errorBanner: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: '500',
        },
        agentIdBadge: {
            marginLeft: 'auto',
            padding: '4px 8px',
            backgroundColor: '#047857',
            color: 'white',
            borderRadius: '4px',
            fontSize: '12px',
            fontWeight: '600',
        },
        spinner: {
            width: '16px',
            height: '16px',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            borderTop: '2px solid white',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
        },
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <Settings size={20} style={{ color: '#3b82f6' }} />
                <h2 style={styles.title}>Agent Settings</h2>
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                <div
                    style={{ ...styles.tab, ...(activeTab === 'config' ? styles.activeTab : {}) }}
                    onClick={() => setActiveTab('config')}
                >
                    Configuration
                </div>
                <div
                    style={{ ...styles.tab, ...(activeTab === 'test' ? styles.activeTab : {}) }}
                    onClick={() => setActiveTab('test')}
                >
                    Test Agent
                </div>
            </div>

            {activeTab === 'config' ? (
                <div style={styles.content}>
                    {/* Status Messages */}
                    {saveStatus === 'success' && (
                        <div style={styles.successBanner}>
                            <CheckCircle size={16} />
                            <span>Agent saved successfully!</span>
                            {agentId && <span style={styles.agentIdBadge}>ID: {agentId.slice(0, 8)}...</span>}
                        </div>
                    )}

                    {saveStatus === 'error' && (
                        <div style={styles.errorBanner}>
                            <AlertCircle size={16} />
                            <span>{errorMessage || 'Failed to save agent'}</span>
                        </div>
                    )}

                    {/* Agent Name */}
                    <div style={styles.section}>
                        <label style={styles.label}>
                            <Globe size={16} />
                            Agent Name
                        </label>
                        <input
                            type="text"
                            value={agentConfig.agentName}
                            onChange={(e) => onUpdateConfig('agentName', e.target.value)}
                            style={styles.input}
                            placeholder="Enter agent name"
                        />
                    </div>

                    {/* Global Prompt */}
                    <div style={styles.section}>
                        <label style={styles.label}>
                            <MessageSquare size={16} />
                            Global Prompt
                        </label>
                        <textarea
                            value={agentConfig.globalPrompt}
                            onChange={(e) => onUpdateConfig('globalPrompt', e.target.value)}
                            style={styles.textarea}
                            placeholder="Enter the system prompt for your agent"
                            rows={6}
                        />
                        <span style={styles.helperText}>
                            This prompt defines your agent's personality and behavior
                        </span>
                    </div>

                    {/* Voice Selection */}
                    <div style={styles.section}>
                        <label style={styles.label}>
                            <Mic size={16} />
                            Voice
                        </label>
                        <select
                            value={agentConfig.voice}
                            onChange={(e) => onUpdateConfig('voice', e.target.value)}
                            style={styles.select}
                        >
                            {voiceOptions.map(voice => (
                                <option key={voice.value} value={voice.value}>
                                    {voice.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Language */}
                    <div style={styles.section}>
                        <label style={styles.label}>
                            <Globe size={16} />
                            Language
                        </label>
                        <select
                            value={agentConfig.language}
                            onChange={(e) => onUpdateConfig('language', e.target.value)}
                            style={styles.select}
                        >
                            {languageOptions.map(lang => (
                                <option key={lang.value} value={lang.value}>
                                    {lang.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Advanced Settings */}
                    <div style={styles.section}>
                        <div style={styles.advancedHeader}>
                            <Sliders size={16} />
                            <span>Advanced Settings</span>
                        </div>

                        {/* Temperature */}
                        <div style={styles.sliderSection}>
                            <div style={styles.sliderLabel}>
                                <span>Temperature</span>
                                <span style={styles.sliderValue}>{agentConfig.temperature}</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={agentConfig.temperature}
                                onChange={(e) => onUpdateConfig('temperature', parseFloat(e.target.value))}
                                style={styles.slider}
                            />
                            <span style={styles.helperText}>
                                Higher values make output more random
                            </span>
                        </div>

                        {/* Max Tokens */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={styles.label}>Max Response Tokens</label>
                            <input
                                type="number"
                                value={agentConfig.maxTokens}
                                onChange={(e) => onUpdateConfig('maxTokens', parseInt(e.target.value))}
                                style={styles.input}
                                min="50"
                                max="500"
                            />
                        </div>

                        {/* End Call After Silence */}
                        <div>
                            <label style={styles.label}>
                                <Clock size={14} style={{ marginRight: '6px' }} />
                                End Call After Silence (seconds)
                            </label>
                            <input
                                type="number"
                                value={agentConfig.endCallAfterSilence}
                                onChange={(e) => onUpdateConfig('endCallAfterSilence', parseInt(e.target.value))}
                                style={styles.input}
                                min="10"
                                max="120"
                            />
                        </div>
                    </div>

                    {/* Toggle Settings */}
                    <div style={styles.section}>
                        <div style={styles.toggleItem}>
                            <label style={styles.toggleLabel}>
                                <input
                                    type="checkbox"
                                    checked={agentConfig.enableRecording}
                                    onChange={(e) => onUpdateConfig('enableRecording', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                Enable Call Recording
                            </label>
                        </div>

                        <div style={styles.toggleItem}>
                            <label style={styles.toggleLabel}>
                                <input
                                    type="checkbox"
                                    checked={agentConfig.enableTranscription}
                                    onChange={(e) => onUpdateConfig('enableTranscription', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                Enable Live Transcription
                            </label>
                        </div>
                    </div>

                    {/* Save Button */}
                    <button
                        style={{
                            ...styles.saveButton,
                            opacity: saveStatus === 'saving' ? 0.6 : 1,
                            cursor: saveStatus === 'saving' ? 'not-allowed' : 'pointer',
                        }}
                        onClick={onSave}
                        disabled={saveStatus === 'saving'}
                    >
                        {saveStatus === 'saving' ? (
                            <>
                                <div style={styles.spinner} />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={16} />
                                Save Agent Configuration
                            </>
                        )}
                    </button>
                </div>
            ) : (
                // Test Agent Tab
                <div style={styles.chatContainer}>
                    <div style={{ padding: '20px', borderBottom: '1px solid #e5e7eb' }}>
                        <button style={styles.startTestButton} onClick={onStartTest}>
                            Start New Test
                        </button>

                        {/* Chat Mode Toggle */}
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '10px' }}>
                            <button
                                onClick={() => setChatMode('text')}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    border: '1px solid #e5e7eb',
                                    backgroundColor: chatMode === 'text' ? '#3b82f6' : 'white',
                                    color: chatMode === 'text' ? 'white' : '#6b7280',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500'
                                }}
                            >
                                Text Chat
                            </button>
                            <button
                                onClick={() => setChatMode('voice')}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    border: '1px solid #e5e7eb',
                                    backgroundColor: chatMode === 'voice' ? '#3b82f6' : 'white',
                                    color: chatMode === 'voice' ? 'white' : '#6b7280',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500'
                                }}
                            >
                                Voice Chat
                            </button>
                        </div>
                    </div>

                    <div style={styles.chatMessages}>
                        {chatMessages.length === 0 ? (
                            <div style={{ textAlign: 'center', color: '#9ca3af', marginTop: '20px' }}>
                                Click "Start New Test" to begin
                            </div>
                        ) : (
                            chatMessages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    style={{
                                        ...styles.messageBubble,
                                        ...(msg.role === 'agent' ? styles.agentMessage :
                                            msg.role === 'user' ? styles.userMessage : styles.systemMessage)
                                    }}
                                >
                                    {msg.content}
                                </div>
                            ))
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    {chatMode === 'text' ? (
                        <form style={styles.chatInputArea} onSubmit={handleSendMessage}>
                            <input
                                type="text"
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                placeholder="Type a message..."
                                style={styles.chatInput}
                                disabled={!isTestMode}
                            />
                            <button
                                type="submit"
                                style={{ ...styles.sendButton, opacity: !isTestMode ? 0.5 : 1 }}
                                disabled={!isTestMode}
                            >
                                Send
                            </button>
                        </form>
                    ) : (
                        <div style={{ ...styles.chatInputArea, justifyContent: 'center', alignItems: 'center', flexDirection: 'column' }}>
                            <button
                                onClick={toggleListening}
                                disabled={!isTestMode}
                                style={{
                                    width: '60px',
                                    height: '60px',
                                    borderRadius: '50%',
                                    backgroundColor: isListening ? '#ef4444' : '#3b82f6',
                                    color: 'white',
                                    border: 'none',
                                    cursor: isTestMode ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    opacity: !isTestMode ? 0.5 : 1,
                                    boxShadow: isListening ? '0 0 0 4px rgba(239, 68, 68, 0.3)' : 'none',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <Mic size={24} />
                            </button>
                            <span style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
                                {isListening ? 'Listening...' : 'Click to Speak'}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AgentSettingsPanel;
