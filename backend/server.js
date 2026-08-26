require('dotenv').config(); // Load environment variables from .env file

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const flowRoutes = require('./routes/flow');
const agentRoutes = require('./routes/agents');
const voiceRoutes = require('./routes/voice');
const exportRoutes = require('./routes/export');

const app = express();
const PORT = process.env.PORT || 5003;

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(bodyParser.json());

// Routes
app.use('/flow', flowRoutes);
app.use('/api', agentRoutes);
app.use('/voice', voiceRoutes);
app.use('/export', exportRoutes);

// --- DEMO API (In-Memory) ---
let demoItems = [
    { id: 1, name: "Apple", color: "Red" },
    { id: 2, name: "Banana", color: "Yellow" }
];

// GET /demo/items - List all items
app.get('/demo/items', (req, res) => {
    res.json(demoItems);
});

// POST /demo/items - Add new item
app.post('/demo/items', (req, res) => {
    const newItem = {
        id: demoItems.length + 1,
        name: req.body.name || "Unknown",
        color: req.body.color || "Unknown"
    };
    demoItems.push(newItem);
    console.log('[DemoAPI] Added item:', newItem);
    res.status(201).json(newItem);
});

// PUT /demo/items/:id - Replace item
app.put('/demo/items/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const index = demoItems.findIndex(i => i.id === id);
    if (index !== -1) {
        demoItems[index] = { id, ...req.body };
        console.log('[DemoAPI] Replaced item:', demoItems[index]);
        res.json(demoItems[index]);
    } else {
        res.status(404).json({ error: "Item not found" });
    }
});

// PATCH /demo/items/:id - Update item
app.patch('/demo/items/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const item = demoItems.find(i => i.id === id);
    if (item) {
        Object.assign(item, req.body);
        console.log('[DemoAPI] Updated item:', item);
        res.json(item);
    } else {
        res.status(404).json({ error: "Item not found" });
    }
});

// DELETE /demo/items/:id - Delete item
app.delete('/demo/items/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const initialLength = demoItems.length;
    demoItems = demoItems.filter(i => i.id !== id);
    if (demoItems.length < initialLength) {
        console.log('[DemoAPI] Deleted item:', id);
        res.json({ success: true, message: `Item ${id} deleted` });
    } else {
        res.status(404).json({ error: "Item not found" });
    }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Demo API available at http://localhost:${PORT}/demo/items`);
});