const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Fetch notifications
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// Create notification (Admin or System)
router.post('/', auth, async (req, res) => {
    try {
        const { user_id, title, message, type } = req.body;
        const id = crypto.randomUUID();
        
        await db.query(
            'INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
            [id, user_id, title, message, type || 'info']
        );
        
        // Emit to the specific user via global io (if they are online, DashboardLayout will catch it)
        if (req.io) {
            req.io.emit(`notification_${user_id}`, { id, title, message, type, isEmergency: type === 'emergency' });
        }
        
        res.json({ message: 'Notification sent' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to send notification' });
    }
});

// Mark as read
router.patch('/:id/read', auth, async (req, res) => {
    try {
        await db.query('UPDATE notifications SET \`read\` = TRUE WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'Marked as read' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

module.exports = router;
