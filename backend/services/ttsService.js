const axios = require('axios');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_TTS_URL = 'https://api.openai.com/v1/audio/speech';

// Map Retell/11Labs voice IDs to OpenAI voices
const VOICE_MAPPING = {
    '11labs-Adrian': 'alloy',
    '11labs-Sara': 'shimmer',
    'default': 'alloy'
};

/**
 * Generate speech from text using OpenAI TTS
 * @param {string} text - The text to convert to speech
 * @param {string} voiceId - The voice ID (e.g., '11labs-Adrian')
 * @returns {Promise<Buffer>} - The audio buffer
 */
async function generateSpeech(text, voiceId) {
    if (!OPENAI_API_KEY) {
        console.warn('OPENAI_API_KEY not set. Cannot generate speech.');
        return null;
    }

    try {
        const openaiVoice = VOICE_MAPPING[voiceId] || VOICE_MAPPING['default'];

        console.log(`[TTS] Generating speech for voice: ${voiceId} (mapped to ${openaiVoice})`);

        const response = await axios.post(
            OPENAI_TTS_URL,
            {
                model: 'tts-1',
                input: text,
                voice: openaiVoice,
                response_format: 'mp3'
            },
            {
                headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                responseType: 'arraybuffer'
            }
        );

        return Buffer.from(response.data);
    } catch (error) {
        console.error('TTS generation error:', error.response ? error.response.data : error.message);
        return null;
    }
}

module.exports = {
    generateSpeech
};
