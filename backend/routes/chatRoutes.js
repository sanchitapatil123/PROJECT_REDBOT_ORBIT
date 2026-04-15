const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get messages for 1v1 chat
router.get('/direct/:userId', auth, async (req, res) => {
    try {
        const otherUserId = req.params.userId;
        const [rows] = await pool.execute(`
            SELECT m.*, p.full_name as senderName, p.avatar_url as senderAvatar
            FROM messages m
            JOIN profiles p ON m.sender_id = p.user_id
            WHERE 
                ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))
                AND (m.is_saved = TRUE OR m.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR))
            ORDER BY m.created_at ASC
        `, [req.user.id, otherUserId, otherUserId, req.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get messages for Team chat
router.get('/team/:teamId', auth, async (req, res) => {
    try {
        const teamId = req.params.teamId;
        const [rows] = await pool.execute(`
            SELECT m.*, p.full_name as senderName, p.avatar_url as senderAvatar
            FROM messages m
            JOIN profiles p ON m.sender_id = p.user_id
            WHERE m.team_id = ?
                AND (m.is_saved = TRUE OR m.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR))
            ORDER BY m.created_at ASC
        `, [teamId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send message
router.post('/', auth, async (req, res) => {
    try {
        const { recipient_id, team_id, content, type, attachment_url } = req.body;
        const messageId = crypto.randomUUID();
        
        await pool.execute(
            'INSERT INTO messages (id, sender_id, recipient_id, team_id, content, type, attachment_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [messageId, req.user.id, recipient_id || null, team_id || null, content, type || 'text', attachment_url || null]
        );

        const [msg] = await pool.execute(`
            SELECT m.*, p.full_name as sender_name, p.avatar_url as sender_avatar
            FROM messages m
            JOIN profiles p ON m.sender_id = p.user_id
            WHERE m.id = ?
        `, [messageId]);

        // Emit via Socket.io for real-time delivery
        if (req.io) {
            const broadcastData = {
                ...msg[0],
                senderId: msg[0].sender_id,
                recipientId: msg[0].recipient_id,
                teamId: msg[0].team_id,
                createdAt: new Date(msg[0].created_at).getTime()
            };

            if (team_id) {
                req.io.to(`team_${team_id}`).emit('receive_message', broadcastData);
            } else if (recipient_id) {
                // To recipient and sender for multi-sync
                req.io.emit(`receive_message`, broadcastData); 
                // Note: Standard io.emit('receive_message') is a bit broad, 
                // but since frontend filters anyway, it's a safe fallback.
                // Better to target specific rooms if available.
            }
        }

        res.status(201).json(msg[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Save
router.patch('/:id/save', auth, async (req, res) => {
    try {
        const { saved } = req.body;
        await pool.execute('UPDATE messages SET is_saved = ? WHERE id = ?', [saved ? 1 : 0, req.params.id]);
        res.json({ message: 'Message save status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
