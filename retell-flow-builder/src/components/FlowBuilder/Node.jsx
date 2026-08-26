import { MessageSquare, Phone, PhoneForwarded, Code, PhoneOff, Plus, X, Check } from 'lucide-react';
import { useState } from 'react';

const Node = ({
    node,
    isSelected,
    isActive,
    onMouseDown,
    onConnectorMouseDown,
    onConnectorMouseUp,
    onNodeMouseUp,
    onAddTransition,
    allNodes,
    transitions  // ← Add transitions prop
}) => {
    const Icon = node.icon || MessageSquare;
    const [showTransitionForm, setShowTransitionForm] = useState(false);
    const [transitionCondition, setTransitionCondition] = useState('');
    const [targetNodeId, setTargetNodeId] = useState('');

    const handleAddTransition = (e) => {
        e.stopPropagation();
        if (transitionCondition && targetNodeId) {
            onAddTransition(node.id, targetNodeId, transitionCondition);
            setShowTransitionForm(false);
            setTransitionCondition('');
            setTargetNodeId('');
        }
    };

    const styles = {
        node: {
            position: 'absolute',
            width: '280px',
            backgroundColor: 'white',
            border: `2px solid ${isActive ? '#10b981' : isSelected ? node.color || '#3b82f6' : '#e5e7eb'}`,
            borderRadius: '12px',
            boxShadow: isActive
                ? '0 0 0 4px rgba(16, 185, 129, 0.2)'
                : isSelected
                    ? `0 0 0 2px ${node.color || '#3b82f6'}40`
                    : '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            cursor: 'grab',
            transition: 'all 0.2s',
            left: `${node.x}px`,
            top: `${node.y}px`,
            zIndex: isSelected || isActive ? 10 : 1,
            transform: isActive ? 'scale(1.02)' : 'scale(1)',
        },
        header: {
            padding: '12px 16px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: isActive ? '#ecfdf5' : '#f9fafb',
            borderTopLeftRadius: '10px',
            borderTopRightRadius: '10px',
            position: 'relative',
        },
        title: {
            fontSize: '14px',
            fontWeight: '600',
            color: '#111827',
            margin: 0,
        },
        body: {
            padding: '16px',
        },
        message: {
            fontSize: '13px',
            color: '#4b5563',
            lineHeight: '1.5',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: '20px',
        },
        connectorInput: {
            position: 'absolute',
            top: '-6px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '12px',
            height: '12px',
            backgroundColor: '#fff',
            border: '2px solid #9ca3af',
            borderRadius: '50%',
            zIndex: 20,
            cursor: 'crosshair',
        },
        connectorOutput: {
            position: 'absolute',
            bottom: '-6px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '12px',
            height: '12px',
            backgroundColor: '#fff',
            border: '2px solid #3b82f6',
            borderRadius: '50%',
            zIndex: 20,
            cursor: 'crosshair',
        },
        addButton: {
            position: 'absolute',
            right: '8px',
            top: '8px',
            padding: '4px',
            borderRadius: '4px',
            cursor: 'pointer',
            color: '#6b7280',
            backgroundColor: 'transparent',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ':hover': {
                backgroundColor: '#e5e7eb',
            }
        },
        popover: {
            position: 'absolute',
            top: '100%',
            right: '-20px',
            width: '240px',
            backgroundColor: 'white',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e5e7eb',
            padding: '12px',
            zIndex: 30,
            marginTop: '8px',
        },
        popoverInput: {
            width: '100%',
            padding: '8px',
            marginBottom: '8px',
            border: '1px solid #d1d5db',
            borderRadius: '4px',
            fontSize: '12px',
        },
        popoverSelect: {
            width: '100%',
            padding: '8px',
            marginBottom: '8px',
            border: '1px solid #d1d5db',
            borderRadius: '4px',
            fontSize: '12px',
        },
        popoverActions: {
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
        },
        popoverButton: {
            padding: '4px 8px',
            borderRadius: '4px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
        },
        transitionsContainer: {
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid #e5e7eb',
        },
        transitionsLabel: {
            fontSize: '11px',
            fontWeight: '600',
            color: '#6b7280',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '6px',
        },
        transitionChip: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            backgroundColor: '#f3f4f6',
            borderRadius: '4px',
            fontSize: '11px',
            color: '#374151',
            marginRight: '4px',
            marginBottom: '4px',
        },
        transitionArrow: {
            color: '#9ca3af',
            fontSize: '10px',
        }
    };

    return (
        <div
            style={styles.node}
            onMouseDown={(e) => onMouseDown(e, node)}
            onMouseUp={(e) => {
                e.stopPropagation();
                onNodeMouseUp();
            }}
        >
            {/* Input Connector */}
            <div
                style={styles.connectorInput}
                onMouseUp={(e) => onConnectorMouseUp(e, node.id)}
            />

            {/* Header */}
            <div style={styles.header}>
                <Icon size={16} color={node.color || '#3b82f6'} />
                <h3 style={styles.title}>{node.data?.title || node.label}</h3>

                {/* Add Transition Button */}
                {node.type !== 'end' && onAddTransition && (
                    <button
                        style={styles.addButton}
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowTransitionForm(!showTransitionForm);
                        }}
                        title="Add Transition"
                    >
                        <Plus size={14} />
                    </button>
                )}

                {/* Transition Form Popover */}
                {showTransitionForm && (
                    <div
                        style={styles.popover}
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600' }}>Add Transition</h4>
                        <input
                            type="text"
                            placeholder="Condition (e.g., 'yes')"
                            value={transitionCondition}
                            onChange={(e) => setTransitionCondition(e.target.value)}
                            style={styles.popoverInput}
                        />
                        <select
                            value={targetNodeId}
                            onChange={(e) => setTargetNodeId(e.target.value)}
                            style={styles.popoverSelect}
                        >
                            <option value="">Select Target Node</option>
                            {allNodes && allNodes
                                .filter(n => n.id !== node.id && n.type !== 'start')
                                .map(n => (
                                    <option key={n.id} value={n.id}>
                                        {n.data?.title || n.label}
                                    </option>
                                ))
                            }
                        </select>
                        <div style={styles.popoverActions}>
                            <button
                                onClick={() => setShowTransitionForm(false)}
                                style={{ ...styles.popoverButton, backgroundColor: '#f3f4f6', color: '#374151' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddTransition}
                                style={{ ...styles.popoverButton, backgroundColor: '#3b82f6', color: 'white' }}
                                disabled={!transitionCondition || !targetNodeId}
                            >
                                Add
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Body */}
            <div style={styles.body}>
                <div style={styles.message}>
                    {node.data?.message || <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>No message set</span>}
                </div>

                {/* Display outgoing transitions */}
                {transitions && transitions.length > 0 && (
                    <div style={styles.transitionsContainer}>
                        <div style={styles.transitionsLabel}>Conditions:</div>
                        {transitions.map((trans, idx) => {
                            const targetNode = allNodes?.find(n => n.id === trans.to);
                            const targetLabel = targetNode?.data?.title || targetNode?.label || trans.to;
                            return (
                                <div key={idx} style={styles.transitionChip}>
                                    <span>"{trans.condition}"</span>
                                    <span style={styles.transitionArrow}>→</span>
                                    <span>{targetLabel}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Output Connector - Hidden for End Node */}
            {node.type !== 'end' && (
                <div
                    style={styles.connectorOutput}
                    onMouseDown={(e) => onConnectorMouseDown(e, node.id)}
                />
            )}
        </div>
    );
};

export default Node;
