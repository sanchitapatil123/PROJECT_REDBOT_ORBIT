const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all tickets (Admin)
router.get('/admin', auth, async (req, res) => {
    try {
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

        const [rows] = await db.query(`
            SELECT t.*, p.full_name as user_name
            FROM tickets t
            LEFT JOIN profiles p ON t.user_id = p.user_id
            ORDER BY t.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch tickets' });
    }
});

// Create ticket (User)
router.post('/', auth, async (req, res) => {
    try {
        const { subject, description } = req.body;
        const id = crypto.randomUUID();
        await db.query(
            'INSERT INTO tickets (id, user_id, subject, description, status) VALUES (?, ?, ?, ?, ?)',
            [id, req.user.id, subject, description, 'open']
        );
        res.json({ message: 'Ticket created', id });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create ticket' });
    }
});

// Update ticket status (Admin)
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        await db.query('UPDATE tickets SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ message: 'Ticket status updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update ticket status' });
    }
});

module.exports = router;
