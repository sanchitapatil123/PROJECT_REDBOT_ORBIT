const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all expenses for a user
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin view - Get all pending expenses
router.get('/pending', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Permission denied' });
        }
        const [rows] = await pool.execute(`
            SELECT e.*, p.full_name as requester_name
            FROM expenses e
            JOIN profiles p ON e.user_id = p.user_id
            WHERE e.status = 'pending'
            ORDER BY e.date ASC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Submit new expense
router.post('/', auth, async (req, res) => {
    try {
        const { title, category, amount, date, description, attachment_url } = req.body;
        const id = crypto.randomUUID();
        const approvalId = crypto.randomUUID();

        // 1. Create the expense record
        await pool.execute(
            'INSERT INTO expenses (id, user_id, title, category, amount, date, description, attachment_url, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, "pending")',
            [id, req.user.id, title, category, amount, date, description, attachment_url || null]
        );

        // 2. Add to approvals queue
        await pool.execute(
            'INSERT INTO approvals_queue (id, requester_id, type, reference_id, status, details) VALUES (?, ?, "expense", ?, "pending", ?)',
            [approvalId, req.user.id, id, JSON.stringify({ title, category, amount, date, description, attachment_url })]
        );

        res.status(201).json({ id, message: 'Expense submitted for approval' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update status (Admin only)
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        await pool.execute('UPDATE expenses SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ message: 'Expense status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
