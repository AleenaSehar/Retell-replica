const express = require('express');
const router = express.Router();
const { loadFlow } = require('../flowEngine');
const { transformToRetellSchema, transformToOfficialRetellSchema } = require('../services/exportService');

// GET /export/retell - Export flow to Retell AI schema (Internal/Legacy)
router.get('/retell', (req, res) => {
    try {
        const flow = loadFlow();
        const exportData = transformToRetellSchema(flow);
        res.json(exportData);
    } catch (error) {
        console.error('Export error:', error);
        res.status(500).json({ error: 'Failed to export flow' });
    }
});

// GET /export/retell-official - Export flow to Official Retell AI Conversation Flow schema
router.get('/retell-official', (req, res) => {
    try {
        const flow = loadFlow();
        const exportData = transformToOfficialRetellSchema(flow);
        res.json(exportData);
    } catch (error) {
        console.error('Export error (Official):', error);
        res.status(500).json({ error: 'Failed to export flow: ' + error.message });
    }
});

module.exports = router;
