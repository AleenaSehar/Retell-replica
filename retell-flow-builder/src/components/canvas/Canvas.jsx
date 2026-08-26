import React, { useRef } from 'react';
import Node from '../FlowBuilder/Node';

const Canvas = ({
    nodes,
    connections,
    onNodeMove,
    onNodeSelect,
    onCanvasClick,
    onConnectorMouseDown,
    onConnectorMouseUp,
    onDeleteConnection,
    tempConnection,
    selectedNodeId,
    onNodeMouseUp,
    activeNodeId,
    onAddTransition,
    transitions  // ← Add transitions prop
}) => {
    const canvasRef = useRef(null);

    const getConnectionPath = (fromNode, toNode) => {
        // Adjust coordinates based on node size (width 280px)
        // Input is top center, Output is bottom center
        const x1 = fromNode.x + 140; // Center of 280px width
        const y1 = fromNode.y + 100; // Approximate bottom of node (header + body)
        const x2 = toNode.x + 140;
        const y2 = toNode.y; // Top of node

        const midY = (y1 + y2) / 2;

        return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
    };

    const handleMouseMove = (e) => {
        onNodeMove(e, canvasRef);
    };

    // Calculate content dimensions based on nodes
    const getNodeBounds = () => {
        if (nodes.length === 0) return { width: '100%', height: '100%' };

        const maxX = Math.max(...nodes.map(n => n.x + 400)); // Node width ~280px + padding
        const maxY = Math.max(...nodes.map(n => n.y + 400)); // Node height ~variable + padding

        return {
            width: Math.max(maxX, 0),
            height: Math.max(maxY, 0)
        };
    };

    const contentSize = getNodeBounds();

    const styles = {
        canvas: {
            flex: 1,
            position: 'relative',
            overflow: 'auto', // Enable scrolling
            backgroundColor: '#f9fafb',
            height: '100%',
        },
        svg: {
            position: 'absolute',
            top: 0,
            left: 0,
            width: contentSize.width,
            height: contentSize.height,
            minWidth: '100%',
            minHeight: '100%',
            pointerEvents: 'none',
            zIndex: 1,
        },
        connectionPath: {
            pointerEvents: 'all',
            cursor: 'pointer',
        },
        canvasGrid: {
            width: contentSize.width,
            height: contentSize.height,
            minWidth: '100%',
            minHeight: '100%',
            backgroundImage:
                'linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            position: 'relative',
            zIndex: 2,
        },
    };

    return (
        <div
            ref={canvasRef}
            style={styles.canvas}
            onMouseMove={handleMouseMove}
            onMouseUp={onCanvasClick} // Handle dropping dragged node or clearing selection
        >
            <svg style={styles.svg}>
                {connections.map((conn) => {
                    const fromNode = nodes.find(n => n.id === conn.from);
                    const toNode = nodes.find(n => n.id === conn.to);

                    if (!fromNode || !toNode) return null;

                    const x1 = fromNode.x + 140;
                    const y1 = fromNode.y + 100;
                    const x2 = toNode.x + 140;
                    const y2 = toNode.y;
                    const midY = (y1 + y2) / 2;
                    const midX = (x1 + x2) / 2;

                    return (
                        <g key={conn.id}>
                            <path
                                d={getConnectionPath(fromNode, toNode)}
                                stroke="#3b82f6"
                                strokeWidth="2"
                                fill="none"
                            />
                            <path
                                d={getConnectionPath(fromNode, toNode)}
                                stroke="transparent"
                                strokeWidth="20"
                                fill="none"
                                style={styles.connectionPath}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.stopPropagation();
                                    onDeleteConnection(conn.id);
                                }}
                                onMouseUp={(e) => e.stopPropagation()}
                            />
                            {conn.condition && (() => {
                                const text = conn.condition;
                                // Estimate width: ~7px per char + 16px padding
                                const estimatedWidth = Math.min(text.length * 7 + 16, 150);
                                const rectWidth = estimatedWidth;
                                const rectHeight = 24;

                                return (
                                    <g
                                        transform={`translate(${midX}, ${midY})`}
                                        style={{ pointerEvents: 'none' }}
                                    >
                                        <rect
                                            x={-rectWidth / 2}
                                            y={-rectHeight / 2}
                                            width={rectWidth}
                                            height={rectHeight}
                                            rx="12"
                                            ry="12"
                                            fill="white"
                                            stroke="#e5e7eb"
                                            strokeWidth="1"
                                            filter="drop-shadow(0 1px 2px rgba(0,0,0,0.05))"
                                        />
                                        <text
                                            x="0"
                                            y="0"
                                            dy="1" // Optical vertical centering
                                            textAnchor="middle"
                                            dominantBaseline="middle"
                                            style={{
                                                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                                                fontSize: '11px',
                                                fontWeight: 500,
                                                fill: '#6b7280',
                                                pointerEvents: 'none',
                                                userSelect: 'none'
                                            }}
                                        >
                                            {text.length > 20 ? text.substring(0, 19) + '…' : text}
                                        </text>
                                    </g>
                                );
                            })()}
                        </g>
                    );
                })}

                {tempConnection && (
                    <path
                        d={`M ${tempConnection.x1} ${tempConnection.y1} L ${tempConnection.x2} ${tempConnection.y2}`}
                        stroke="#3b82f6"
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        fill="none"
                    />
                )}
            </svg>

            <div style={styles.canvasGrid}>
                {nodes.map((node) => {
                    // Filter transitions for this specific node
                    const nodeTransitions = transitions?.filter(t => t.from === node.id) || [];

                    return (
                        <Node
                            key={node.id}
                            node={node}
                            allNodes={nodes}
                            isSelected={selectedNodeId === node.id}
                            isActive={activeNodeId === node.id}
                            onMouseDown={onNodeSelect}
                            onConnectorMouseDown={onConnectorMouseDown}
                            onConnectorMouseUp={onConnectorMouseUp}
                            onNodeMouseUp={onNodeMouseUp}
                            onAddTransition={onAddTransition}
                            transitions={nodeTransitions}
                        />
                    );
                })}
            </div>
        </div>
    );
};

export default Canvas;
