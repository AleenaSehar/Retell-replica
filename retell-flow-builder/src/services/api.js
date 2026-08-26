// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// API helper function
const api = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
};

// Flow API methods
export const flowAPI = {
  // Get all flows
  getFlows: () => api('/flows'),
  
  // Get single flow
  getFlow: (id) => api(`/flows/${id}`),
  
  // Create new flow
  createFlow: (flowData) => api('/flows', {
    method: 'POST',
    body: JSON.stringify(flowData),
  }),
  
  // Update flow
  updateFlow: (id, flowData) => api(`/flows/${id}`, {
    method: 'PUT',
    body: JSON.stringify(flowData),
  }),
  
  // Delete flow
  deleteFlow: (id) => api(`/flows/${id}`, {
    method: 'DELETE',
  }),
};

// Node API methods
export const nodeAPI = {
  // Execute node function
  executeNode: (nodeId, data) => api(`/nodes/${nodeId}/execute`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};

export default api;