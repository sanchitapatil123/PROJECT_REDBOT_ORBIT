const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');

// Get current user profile
router.get('/me', auth, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: {
                profile: true,
                role: true
            }
        });

        if (!user) return res.status(404).json({ error: 'User not found' });
        
        // Flatten for compatibility with frontend expectations
        const response = {
            id: user.id,
            email: user.email,
            full_name: user.profile?.full_name || user.email,
            avatar_url: user.profile?.avatar_url,
            bio: user.profile?.bio,
            role: user.role.role_name
        };
        
        res.json(response);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update profile
router.put('/me', auth, async (req, res) => {
    try {
        const { full_name, bio } = req.body;
        await prisma.profile.update({
            where: { user_id: req.user.id },
            data: {
                about: full_name,
                bio: bio
            }
        });
        res.json({ message: 'Profile updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all users (Directory)
router.get('/', auth, async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            include: {
                profile: true,
                role: true
            }
        });
        
        const flattened = users.map(u => ({
            id: u.id,
            email: u.email,
            full_name: u.profile?.full_name || u.email,
            role: u.role.role_name,
            avatar_url: u.profile?.avatar_url
        }));
        
        res.json(flattened);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
