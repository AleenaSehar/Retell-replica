const axios = require('axios');

async function testStart() {
    try {
        console.log('Testing /flow/start on port 5003...');
        const response = await axios.get('http://localhost:5003/flow/start');
        console.log('Status:', response.status);
        console.log('Data:', response.data);
    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
        }
    }
}

testStart();
