const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const axios = require('axios');
const db = require('../db');
const crypto = require('crypto');

// Get combined news (internal + external)
router.get('/', auth, async (req, res) => {
    try {
        // 1. Fetch internal news from DB
        const [internalNews] = await db.query('SELECT * FROM news ORDER BY published_at DESC LIMIT 10');
        
        // 2. Fetch external news from NewsAPI
        const queries = encodeURIComponent('technology OR software OR hardware OR industry OR business');
        const url = `https://newsapi.org/v2/everything?q=${queries}&language=en&sortBy=publishedAt&pageSize=20&apiKey=${process.env.NEWS_API_KEY}`;
        
        let externalNews = [];
        try {
            const response = await axios.get(url);
            externalNews = response.data.articles;
        } catch (apiErr) {
            console.error('External NewsAPI error', apiErr.message);
        }
        
        // 3. Format internal news to match NewsAPI structure for UI consistency
        const formattedInternal = internalNews.map(n => ({
            title: n.title,
            description: n.content,
            url: '#', // placeholder or internal link
            urlToImage: n.image_url || 'https://via.placeholder.com/400x200?text=Company+News',
            publishedAt: n.published_at,
            source: { name: 'Internal RedBot' },
            isInternal: true
        }));

        res.json([...formattedInternal, ...externalNews]);
    } catch (err) {
        console.error('News Error:', err);
        res.status(500).json({ error: 'Failed to fetch news' });
    }
});

// Publish internal news
router.post('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin only' });
        }
        const { title, content, category, image_url } = req.body;
        const id = crypto.randomUUID();
        const author_id = req.user.id;

        await db.query(
            'INSERT INTO news (id, title, content, category, image_url, author_id) VALUES (?, ?, ?, ?, ?, ?)',
            [id, title, content, category, image_url, author_id]
        );

        // Log activity
        const logId = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [logId, req.user.id, `Published new company update: ${title}`]);

        if (req.io) {
            req.io.emit('news_published', { title, content, author_id });
        }

        res.json({ message: 'News published successfully', id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to publish news' });
    }
});

module.exports = router;
