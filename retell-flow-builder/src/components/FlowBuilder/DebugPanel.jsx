import React from 'react';
import { Terminal, X } from 'lucide-react';

const DebugPanel = ({ debugInfo, onClose }) => {
    if (!debugInfo) return null;

    const styles = {
        container: {
            position: 'absolute',
            bottom: '20px',
            left: '270px', // Right of sidebar
            width: '400px',
            backgroundColor: '#1e1e1e',
            color: '#d4d4d4',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            fontFamily: 'monospace',
            fontSize: '12px',
            zIndex: 100,
            overflow: 'hidden',
            border: '1px solid #333'
        },
        header: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            backgroundColor: '#252526',
            borderBottom: '1px solid #333',
        },
        title: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 'bold',
            color: '#fff'
        },
        content: {
            padding: '12px',
            maxHeight: '300px',
            overflowY: 'auto'
        },
        row: {
            marginBottom: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
        },
        label: {
            color: '#569cd6',
            fontWeight: 'bold'
        },
        value: {
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            color: '#ce9178'
        },
        closeButton: {
            background: 'none',
            border: 'none',
            color: '#d4d4d4',
            cursor: 'pointer',
            padding: '4px'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={styles.title}>
                    <Terminal size={14} />
                    LLM Router Debug
                </div>
                <button style={styles.closeButton} onClick={onClose}>
                    <X size={14} />
                </button>
            </div>
            <div style={styles.content}>
                <div style={styles.row}>
                    <span style={styles.label}>User Input:</span>
                    <span style={styles.value}>"{debugInfo.userInput}"</span>
                </div>
                <div style={styles.row}>
                    <span style={styles.label}>Current Node:</span>
                    <span style={{ ...styles.value, color: '#9cdcfe' }}>{debugInfo.currentNodeId}</span>
                </div>
                <div style={styles.row}>
                    <span style={styles.label}>LLM Selected Node:</span>
                    <span style={{ ...styles.value, color: '#4ec9b0' }}>{debugInfo.llmSelectedNodeId}</span>
                </div>
                <div style={styles.row}>
                    <span style={styles.label}>Match Found:</span>
                    <span style={{ ...styles.value, color: debugInfo.matchFound ? '#4ec9b0' : '#ce9178' }}>
                        {debugInfo.matchFound ? 'YES' : 'NO'}
                    </span>
                </div>
                <div style={styles.row}>
                    <span style={styles.label}>Global Prompt:</span>
                    <span style={styles.value}>{debugInfo.globalPrompt || '(None)'}</span>
                </div>
                <div style={styles.row}>
                    <span style={styles.label}>Node Prompt:</span>
                    <span style={styles.value}>{debugInfo.nodePrompt || '(None)'}</span>
                </div>
            </div>
        </div>
    );
};

export default DebugPanel;
