const API_BASE_URL = `http://${window.location.hostname}:5003/api`;

export const retellApi = {
    getAgents: async () => {
        const response = await fetch(`${API_BASE_URL}/agents`);
        if (!response.ok) throw new Error('Failed to fetch agents');
        return response.json();
    },

    createAgent: async (agentData) => {
        const response = await fetch(`${API_BASE_URL}/agents`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(agentData),
        });
        if (!response.ok) throw new Error('Failed to create agent');
        return response.json();
    },

    getAgent: async (agentId) => {
        const response = await fetch(`${API_BASE_URL}/agents/${agentId}`);
        if (!response.ok) throw new Error('Failed to fetch agent');
        return response.json();
    },

    deleteAgent: async (agentId) => {
        const response = await fetch(`${API_BASE_URL}/agents/${agentId}`, {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete agent');
        return response.json();
    }
};
