const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Allow admin or team_leader for these
const leadOrAdmin = async (req, res, next) => {
    try {
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        const role = roles.length > 0 ? roles[0].role : null;
        if (role === 'admin' || role === 'team_leader') {
            next();
        } else {
            res.status(403).json({ error: 'Lead/Admin access required' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Role check failed' });
    }
};

const adminOnly = async (req, res, next) => {
    try {
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles.length > 0 && roles[0].role === 'admin') next();
        else res.status(403).json({ error: 'Admin access required' });
    } catch (err) {
        res.status(500).json({ error: 'Admin check failed' });
    }
};

// --- Profiles for Assignment (Open for all authenticated users to enable chat) ---
router.get('/profiles', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.user_id, p.full_name, p.department, r.role 
            FROM profiles p 
            JOIN user_roles r ON p.user_id = r.user_id
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// --- Departments ---
router.get('/departments', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT d.*, p.full_name as manager_name 
            FROM departments d 
            LEFT JOIN profiles p ON d.manager_id = p.user_id
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

router.post('/departments', auth, adminOnly, async (req, res) => {
    try {
        const { name, description, manager_id, status } = req.body;
        const id = crypto.randomUUID();
        await db.query(
            'INSERT INTO departments (id, name, description, manager_id, status) VALUES (?, ?, ?, ?, ?)',
            [id, name, description, manager_id || null, status || 'active']
        );
        res.json({ message: 'Department created', id });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

router.delete('/departments/:id', auth, adminOnly, async (req, res) => {
    try {
        await db.query('DELETE FROM departments WHERE id = ?', [req.params.id]);
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// --- Settings/Config ---
router.get('/config/:category', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM settings WHERE category = ?', [req.params.category]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

router.put('/config', auth, adminOnly, async (req, res) => {
    try {
        const { category, setting_key, setting_value, description } = req.body;
        await db.query(
            `INSERT INTO settings (category, setting_key, setting_value, description) 
             VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE setting_value = ?, description = ?`,
            [category, setting_key, JSON.stringify(setting_value), description, JSON.stringify(setting_value), description]
        );
        if (req.io) {
            req.io.emit('settings_update', { category, setting_key, setting_value });
        }
        res.json({ message: 'Settings updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

module.exports = router;
