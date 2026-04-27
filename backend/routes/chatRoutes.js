const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');

// Get messages for 1v1 chat
router.get('/direct/:userId', auth, async (req, res) => {
    try {
        const otherUserId = parseInt(req.params.userId);
        const messages = await prisma.message.findMany({
            where: {
                OR: [
                    { sender_id: req.user.id, recipient_id: otherUserId },
                    { sender_id: otherUserId, recipient_id: req.user.id }
                ]
            },
            include: {
                sender: {
                    include: { profile: true }
                }
            },
            orderBy: { created_at: 'asc' }
        });

        const formatted = messages.map(m => ({
            ...m,
            senderName: m.sender.profile?.full_name || m.sender.profile?.about || m.sender.email,
            senderAvatar: m.sender.profile?.avatar_url
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get messages for Team chat
router.get('/team/:teamId', auth, async (req, res) => {
    try {
        const teamId = parseInt(req.params.teamId);
        const messages = await prisma.message.findMany({
            where: { team_id: teamId },
            include: {
                sender: {
                    include: { profile: true }
                }
            },
            orderBy: { created_at: 'asc' }
        });

        const formatted = messages.map(m => ({
            ...m,
            senderName: m.sender.profile?.full_name || m.sender.profile?.about || m.sender.email,
            senderAvatar: m.sender.profile?.avatar_url
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send message
router.post('/', auth, async (req, res) => {
    try {
        const { recipient_id, team_id, content, type, attachment_url, attachment_name } = req.body;
        
        const message = await prisma.message.create({
            data: {
                sender_id: req.user.id,
                recipient_id: recipient_id ? parseInt(recipient_id) : null,
                team_id: team_id ? parseInt(team_id) : null,
                content,
                type: type || 'text',
                attachment_url,
                attachment_name
            },
            include: {
                sender: {
                    include: { profile: true }
                }
            }
        });

        const broadcastData = {
            ...message,
            senderName: message.sender.profile?.about || message.sender.email,
            senderAvatar: message.sender.profile?.avatar_url,
            senderId: message.sender_id,
            recipientId: message.recipient_id,
            teamId: message.team_id,
            createdAt: message.created_at.getTime()
        };

        // Emit via Socket.io for real-time delivery
        if (req.io) {
            if (team_id) {
                req.io.to(`team_${team_id}`).emit('receive_message', broadcastData);
            } else if (recipient_id) {
                req.io.to(`user_${recipient_id}`).emit('receive_message', broadcastData);
                req.io.to(`user_${req.user.id}`).emit('receive_message', broadcastData);
            }
        }

        res.status(201).json(broadcastData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Save
router.patch('/:id/save', auth, async (req, res) => {
    try {
        const { saved } = req.body;
        await prisma.message.update({
            where: { id: parseInt(req.params.id) },
            data: { is_saved: saved }
        });
        res.json({ message: 'Message save status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
