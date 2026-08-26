import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { retellApi } from '../services/retellApi';
import './AgentsPage.css';

import { Plus } from 'lucide-react';

const AgentsPage = () => {
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [creating, setCreating] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [agentToDelete, setAgentToDelete] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchAgents();
    }, []);

    const fetchAgents = async () => {
        try {
            const data = await retellApi.getAgents();
            setAgents(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAgent = async () => {
        setCreating(true);
        try {
            // Create a default agent structure
            const newAgent = await retellApi.createAgent({
                agent_name: `New Agent ${new Date().toLocaleTimeString()}`,
                voice_id: "11labs-Adrian", // Default voice
                response_engine: {
                    type: 'conversation-flow',
                    conversation_flow_id: 'conversation_flow_afbdb53e53a5'
                }
            });
            navigate(`/canvas?agentId=${newAgent.agent_id}`);
        } catch (err) {
            alert('Failed to create agent: ' + err.message);
            setCreating(false);
        }
    };

    const initiateDelete = (e, agent) => {
        e.stopPropagation();
        setAgentToDelete(agent);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!agentToDelete) return;

        setDeletingId(agentToDelete.agent_id);
        try {
            await retellApi.deleteAgent(agentToDelete.agent_id);
            // Optimistic update
            setAgents(agents.filter(a => a.agent_id !== agentToDelete.agent_id));
            setShowDeleteModal(false);
            setAgentToDelete(null);
        } catch (err) {
            alert('Failed to delete agent: ' + err.message);
        } finally {
            setDeletingId(null);
        }
    };

    const cancelDelete = () => {
        setShowDeleteModal(false);
        setAgentToDelete(null);
    };

    const handleAgentClick = (agentId) => {
        navigate(`/canvas?agentId=${agentId}`);
    };

    if (loading) return <div className="loading-container">Loading agents...</div>;
    if (error) return <div className="error-container">Error: {error}</div>;

    return (
        <div className="agents-page">
            <div className="agents-brand-header">
                <h1>Don't Tell AI</h1>
                <p className="agents-subheading">Design conversation flows. Let the AI handle the talking.</p>
            </div>

            <div className="agents-intro">
                <h2>Agent Configuration</h2>
                <p>
                    Agents define how your AI speaks, listens, and responds.
                    Create an agent here to start building your conversation flow on the canvas.
                </p>
            </div>

            <div className="agents-section-header">
                <h3 className="agents-section-title">Your Agents</h3>
                <button
                    className="create-agent-btn"
                    onClick={handleCreateAgent}
                    disabled={creating}
                >
                    <Plus size={16} />
                    {creating ? 'Creating...' : 'Create Agent'}
                </button>
            </div>

            {agents.length === 0 ? (
                <div className="empty-state">
                    No agents found. Create one to get started.
                </div>
            ) : (
                <div className="agents-table-container">
                    <table className="agents-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Agent ID</th>
                                <th>Voice ID</th>
                                <th>Last Modified</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {agents.map((agent) => (
                                <tr
                                    key={agent.agent_id}
                                    onClick={() => handleAgentClick(agent.agent_id)}
                                >
                                    <td className="agent-name-cell">{agent.agent_name || 'Untitled Agent'}</td>
                                    <td><span className="agent-id-cell">{agent.agent_id}</span></td>
                                    <td>{agent.voice_id || '-'}</td>
                                    <td>{agent.last_modification_timestamp ? new Date(agent.last_modification_timestamp).toLocaleString() : '-'}</td>
                                    <td>
                                        <button
                                            className="delete-btn"
                                            onClick={(e) => initiateDelete(e, agent)}
                                            disabled={deletingId === agent.agent_id}
                                        >
                                            {deletingId === agent.agent_id ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="modal-overlay" onClick={cancelDelete}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">Delete Agent</h3>
                        <p className="modal-description">
                            Are you sure you want to delete <strong>{agentToDelete?.agent_name}</strong>?
                            This action is permanent and cannot be undone.
                        </p>
                        <div className="modal-actions">
                            <button
                                className="modal-btn modal-btn-cancel"
                                onClick={cancelDelete}
                                disabled={!!deletingId}
                            >
                                Cancel
                            </button>
                            <button
                                className="modal-btn modal-btn-delete"
                                onClick={confirmDelete}
                                disabled={!!deletingId}
                            >
                                {deletingId ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AgentsPage;
