const express = require('express');
const path = require('path');
const cors = require('cors');
const connectDB = require('./mongodb/connection');
const Snippet = require('./mongodb/Snippet');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Serve Static Frontend
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Routes

// 1. Get all snippets (with optional search and tag filtering)
app.get('/api/snippets', async (req, res) => {
    try {
        const { search, tag } = req.query;
        let query = {};

        if (search) {
            // "Perfect" MongoDB Search:
            // Use the text index we created
            query.$text = { $search: search };
        }

        if (tag) {
            // Filter by specific tag
            query.tags = tag;
        }

        const snippets = await Snippet.find(query).sort({ createdAt: -1 });
        res.json(snippets);
    } catch (err) {
        res.status(500).json({ error: 'Server error while fetching snippets' });
    }
});

// 2. Create a new snippet
app.post('/api/snippets', async (req, res) => {
    try {
        console.log('📥 Incoming Snippet:', req.body);
        const { title, code, programmingLanguage, tags } = req.body;
        const newSnippet = new Snippet({ title, code, programmingLanguage, tags });
        await newSnippet.save();
        console.log('✅ Snippet Saved:', newSnippet._id);
        res.status(201).json(newSnippet);
    } catch (err) {
        console.error('❌ Save Error:', err.message);
        res.status(400).json({ error: err.message });
    }
});

// 3. Get trending tags (Aggregation)
app.get('/api/tags', async (req, res) => {
    try {
        // "Perfect" MongoDB Aggregation:
        // Unwind tags array, group by tag, count, and sort
        const tags = await Snippet.aggregate([
            { $unwind: '$tags' },
            { $group: { _id: '$tags', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);
        res.json(tags);
    } catch (err) {
        res.status(500).json({ error: 'Server error while fetching tags' });
    }
});

// 4. Update a snippet
app.put('/api/snippets/:id', async (req, res) => {
    try {
        const { title, code, programmingLanguage, tags } = req.body;
        const updatedSnippet = await Snippet.findByIdAndUpdate(
            req.params.id,
            { title, code, programmingLanguage, tags },
            { new: true, runValidators: true }
        );
        res.json(updatedSnippet);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 5. Delete a snippet

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
