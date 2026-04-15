const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// Get current user profile
router.get('/me', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT u.id, u.email, p.full_name, p.avatar_url, p.banner_url, p.department, p.job_title, p.location, p.bio, p.phone, r.role 
            FROM users u
            LEFT JOIN profiles p ON u.id = p.user_id
            LEFT JOIN user_roles r ON u.id = r.user_id
            WHERE u.id = ?
        `, [req.user.id]);

        if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update profile
router.put('/me', auth, async (req, res) => {
    try {
        const { full_name, department, avatar_url, banner_url, bio, phone, location, job_title } = req.body;
        await pool.execute(
            'UPDATE profiles SET full_name = ?, department = ?, avatar_url = ?, banner_url = ?, bio = ?, phone = ?, location = ?, job_title = ? WHERE user_id = ?',
            [full_name, department, avatar_url, banner_url, bio, phone, location, job_title, req.user.id]
        );
        res.json({ message: 'Profile updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all users with roles (Directory access for all authenticated users)
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT u.id, u.email, p.full_name, p.department, r.role, p.avatar_url
            FROM users u
            LEFT JOIN profiles p ON u.id = p.user_id
            LEFT JOIN user_roles r ON u.id = r.user_id
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
