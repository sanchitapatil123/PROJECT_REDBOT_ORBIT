const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');

// Get all reminders for a user
router.get('/', auth, async (req, res) => {
    try {
        const rows = await prisma.reminder.findMany({
            where: { user_id: req.user.id },
            orderBy: { remind_at: 'asc' }
        });
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch reminders' });
    }
});

// Create reminder
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, remind_at } = req.body;
        const record = await prisma.reminder.create({
            data: {
                user_id: req.user.id,
                title,
                description,
                remind_at: new Date(remind_at)
            }
        });
        res.json({ message: 'Reminder created', id: record.id });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create reminder: ' + err.message });
    }
});

// Update reminder (mark as done)
router.patch('/:id/done', auth, async (req, res) => {
    try {
        const { done } = req.body;
        await prisma.reminder.update({
            where: { id: req.params.id, user_id: req.user.id },
            data: { done }
        });
        res.json({ message: 'Status updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update reminder' });
    }
});

// Snooze reminder
router.patch('/:id/snooze', auth, async (req, res) => {
    try {
        const { snoozed_until } = req.body;
        await prisma.reminder.update({
            where: { id: req.params.id, user_id: req.user.id },
            data: { snoozed_until: new Date(snoozed_until) }
        });
        res.json({ message: 'Snoozed' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to snooze' });
    }
});

// Delete reminder
router.delete('/:id', auth, async (req, res) => {
    try {
        await prisma.reminder.delete({
            where: { id: req.params.id, user_id: req.user.id }
        });
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete' });
    }
});

module.exports = router;

