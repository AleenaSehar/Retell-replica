require('dotenv').config();
const axios = require('axios');

const API_KEY = process.env.RETELL_API_KEY;
const RETELL_API_URL = 'https://api.retellai.com';

console.log('Testing with API URL:', RETELL_API_URL);
if (!API_KEY) {
    console.error('API Key not found in .env');
    process.exit(1);
}

const retellAPI = axios.create({
    baseURL: RETELL_API_URL,
    headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
    },
});

const payload = {
    "agent_name": "Debugging Agent " + new Date().toISOString(),
    "voice_id": "11labs-Adrian",
    "response_engine": {
        "type": "retell-llm",
        "llm_id": "llm_a9dd5cdb7cb6097f1d45a5ce6985"
    }
};

async function testEndpoint(endpoint) {
    console.log(`\n----------------------------------------`);
    console.log(`Testing endpoint: POST ${endpoint}`);
    try {
        const response = await retellAPI.post(endpoint, payload);
        console.log(`✅ Success on ${endpoint}:`, response.status);
        console.log('Data:', JSON.stringify(response.data, null, 2));
        return response.data;
    } catch (error) {
        console.error(`❌ Error on ${endpoint}:`);
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Message:', error.message);
        }
        return null;
    }
}

async function run() {
    console.log('Using payload:', JSON.stringify(payload, null, 2));

    // Test the standard endpoint first
    await testEndpoint('/v1/agents');

    // Test the legacy endpoint acting up
    await testEndpoint('/create-agent');

    // Test list agents to verify base URL and auth
    await retellAPI.get('/list-agents')
        .then(res => {
            console.log('✅ Success on /list-agents:', res.status);
            if (res.data && res.data.length > 0) {
                console.log('Sample Agent Structure:', JSON.stringify(res.data[0], null, 2));
            } else {
                console.log('No existing agents found.');
            }
        })
        .catch(err => {
            console.error('❌ Error on /list-agents:', err.response ? err.response.status : err.message);
        });

    // Try to get the specific LLM
    const llmId = "llm_a9dd5cdb7cb6097f1d45a5ce6985";
    await retellAPI.get(`/get-llm/${llmId}`)
        .then(res => console.log(`✅ Success on /get-llm/${llmId}:`, res.status))
        .catch(err => {
            console.error(`❌ Error on /get-llm/${llmId}:`, err.response ? JSON.stringify(err.response.data) : err.message);
            if (err.response && err.response.status === 404) console.log('LLM ID not found');
        });

    // Try to list LLMs
    await retellAPI.get('/list-llms')
        .then(res => console.log('✅ Success on /list-llms:', res.status, res.data.length))
        .catch(err => console.error('❌ Error on /list-llms:', err.response ? err.response.status : err.message));

    // Test creating an agent with a known VALID conversation flow (from previous list-agents output)
    // Replace this ID with one that actually exists if the previous run showed one.
    // I saw "conversation_flow_afbdb53e53a5" in the previous output.
    const knownFlowId = "conversation_flow_afbdb53e53a5";
    const flowPayload = {
        "agent_name": "Flow Test Agent " + new Date().getTime(),
        "voice_id": "11labs-Adrian",
        "response_engine": {
            "type": "conversation-flow",
            "conversation_flow_id": knownFlowId
        }
    };

    console.log('\n----------------------------------------');
    console.log('Testing /create-agent with known VALID conversation flow ID:', knownFlowId);
    await retellAPI.post('/create-agent', flowPayload)
        .then(res => console.log('✅ Success creating Flow Agent:', res.data.agent_id))
        .catch(err => {
            console.error('❌ Error creating Flow Agent:', err.response ? JSON.stringify(err.response.data) : err.message);
        });

    // Test retell_llm (underscore) just in case
    const underscorePayload = {
        "agent_name": "Underscore Test Agent " + new Date().getTime(),
        "voice_id": "11labs-Adrian",
        "response_engine": {
            "type": "retell_llm", // Try underscore
            "llm_id": "llm_a9dd5cdb7cb6097f1d45a5ce6985"
        }
    };
    console.log('\n----------------------------------------');
    console.log('Testing /create-agent with retell_llm (underscore):');
    await retellAPI.post('/create-agent', underscorePayload)
        .then(res => console.log('✅ Success creating Underscore Agent:', res.data.agent_id))
        .catch(err => {
            console.error('❌ Error creating Underscore Agent:', err.response ? JSON.stringify(err.response.data) : err.message);
        });
}

run();
