const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all reminders for a user
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM reminders WHERE user_id = ? ORDER BY remind_at ASC',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch reminders' });
    }
});

// Create reminder
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, remind_at } = req.body;
        const id = crypto.randomUUID();
        await db.query(
            'INSERT INTO reminders (id, user_id, title, description, remind_at) VALUES (?, ?, ?, ?, ?)',
            [id, req.user.id, title, description, new Date(remind_at)]
        );
        res.json({ message: 'Reminder created', id });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create reminder' });
    }
});

// Update reminder (mark as done)
router.patch('/:id/done', auth, async (req, res) => {
    try {
        const { done } = req.body;
        await db.query('UPDATE reminders SET done = ? WHERE id = ? AND user_id = ?', [done, req.params.id, req.user.id]);
        res.json({ message: 'Status updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update reminder' });
    }
});

// Snooze reminder
router.patch('/:id/snooze', auth, async (req, res) => {
    try {
        const { snoozed_until } = req.body;
        await db.query('UPDATE reminders SET snoozed_until = ? WHERE id = ? AND user_id = ?', [snoozed_until, req.params.id, req.user.id]);
        res.json({ message: 'Snoozed' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to snooze' });
    }
});

// Delete reminder
router.delete('/:id', auth, async (req, res) => {
    try {
        await db.query('DELETE FROM reminders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete' });
    }
});

module.exports = router;
