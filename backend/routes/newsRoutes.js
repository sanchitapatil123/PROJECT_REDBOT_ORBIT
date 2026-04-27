const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const axios = require('axios');
const prisma = require('../prismaClient');

// Get combined news (internal + external)
router.get('/', auth, async (req, res) => {
    try {
        // 1. Fetch internal news from DB via Prisma
        const internalNews = await prisma.news.findMany({
            orderBy: { published_at: 'desc' },
            take: 10
        });
        
        // 2. Fetch external news from NewsAPI
        const queries = encodeURIComponent('technology OR AI OR software OR hardware');
        const url = `https://newsapi.org/v2/everything?q=${queries}&language=en&sortBy=publishedAt&pageSize=20&apiKey=${process.env.NEWS_API_KEY}`;
        
        let externalNews = [];
        try {
            const response = await axios.get(url);
            if (response.data && response.data.articles) {
                externalNews = response.data.articles;
            }
        } catch (apiErr) {
            console.error('External NewsAPI error', apiErr.message);
        }
        
        // 3. Format internal news
        const formattedInternal = internalNews.map(n => ({
            title: n.title,
            description: n.content,
            url: '#',
            urlToImage: n.image_url || 'https://via.placeholder.com/400x200?text=Company+News',
            publishedAt: n.published_at,
            source: { name: 'Internal RedBot' },
            isInternal: true
        }));
 
        res.json([...formattedInternal, ...externalNews]);
    } catch (err) {
        console.error('News Error:', err);
        res.status(500).json({ error: 'Failed to fetch news feed' });
    }
});

// Publish internal news
router.post('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin authorization required' });
        }
        const { title, content, category, image_url } = req.body;

        const news = await prisma.news.create({
            data: {
                title,
                content,
                category,
                image_url,
                author_id: req.user.id
            }
        });

        // Log activity via Prisma
        await prisma.activityLog.create({
            data: {
                user_id: req.user.id,
                action: `Published new company update: ${title}`
            }
        });

        if (req.io) {
            req.io.emit('news_published', { title, content, author_id: req.user.id });
        }

        res.json({ message: 'News published successfully', id: news.id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to push news to feed' });
    }
});

module.exports = router;
