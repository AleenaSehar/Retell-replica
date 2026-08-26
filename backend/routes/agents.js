const express = require('express');
const axios = require('axios');
const router = express.Router();

const RETELL_API_URL = 'https://api.retellai.com';
const API_KEY = process.env.RETELL_API_KEY;

// Axios instance with Retell AI configuration
const retellAPI = axios.create({
  baseURL: RETELL_API_URL,
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Better error handling
const handleRetellError = (error, res) => {
  console.error('Retell API Error:', {
    status: error.response?.status,
    statusText: error.response?.statusText,
    data: error.response?.data,
    message: error.message,
  });

  const statusCode = error.response?.status || 500;
  const errorMessage = error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    'Unknown error occurred';

  res.status(statusCode).json({
    error: errorMessage,
    details: error.response?.data,
  });
};

// POST: Create a new agent
router.post('/agents', async (req, res) => {
  try {
    console.log('📝 Creating agent with data:', JSON.stringify(req.body, null, 2));

    const agentData = req.body;

    // Validate required fields
    if (!agentData.agent_name) {
      return res.status(400).json({ error: 'Agent name is required' });
    }

    // Try different API endpoints (Retell AI might use different versions)
    // Reverting to /create-agent as /v1/agents returned 404
    const response = await retellAPI.post('/create-agent', agentData);

    console.log('✅ Agent created successfully:', response.data);
    res.status(201).json(response.data);
  } catch (error) {
    console.error('❌ Retell API Error Details:', error.response?.data);
    handleRetellError(error, res);
  }
});

// PATCH: Update an existing agent
router.patch('/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const agentData = req.body;

    console.log(`📝 Updating agent ${agentId} with data:`, JSON.stringify(agentData, null, 2));

    const response = await retellAPI.patch(`/update-agent/${agentId}`, agentData);

    console.log('✅ Agent updated successfully:', response.data);
    res.json(response.data);
  } catch (error) {
    console.error('❌ Retell API Error Details:', error.response?.data);
    handleRetellError(error, res);
  }
});

// GET: List all agents
router.get('/agents', async (req, res) => {
  try {
    const response = await retellAPI.get('/list-agents');
    res.json(response.data);
  } catch (error) {
    handleRetellError(error, res);
  }
});

// GET: Get a specific agent by ID
router.get('/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const response = await retellAPI.get(`/get-agent/${agentId}`);
    res.json(response.data);
  } catch (error) {
    handleRetellError(error, res);
  }
});

// DELETE: Delete an agent
router.delete('/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const response = await retellAPI.delete(`/delete-agent/${agentId}`);
    res.json({ message: 'Agent deleted successfully', data: response.data });
  } catch (error) {
    handleRetellError(error, res);
  }
});

// Test endpoint to verify API key
router.get('/test-connection', async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({
        error: 'API key not configured',
        configured: false
      });
    }

    // Try a simple API call to test connection
    const response = await retellAPI.get('/v1/agents');
    res.json({
      success: true,
      message: 'Connection to Retell AI successful',
      configured: true,
      agentCount: response.data?.length || 0
    });
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: error.message,
      configured: !!API_KEY,
      details: error.response?.data
    });
  }
});

module.exports = router;