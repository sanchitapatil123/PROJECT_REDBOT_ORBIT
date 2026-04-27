const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');
const crypto = require('crypto');

const adminOnly = async (req, res, next) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { role: true }
    });
    if (user && user.role.role_name === 'admin') next();
    else res.status(403).json({ error: 'Admin access required' });
};

// Get all calendar events (Unified view)
router.get('/', auth, async (req, res) => {
    try {
        // 1. Custom Calendar Events
        const customEvents = await prisma.calendarEvent.findMany();
        
        // 2. Approved Leaves
        const leaves = await prisma.leave.findMany({
            where: { status: 'approved' },
            include: {
                user: {
                    include: { profile: true }
                }
            }
        });

        // 3. Task Deadlines
        const tasks = await prisma.task.findMany({
            where: {
                deadline: { not: null }
            }
        });

        // Map them into a consistent format for FullCalendar
        const unifiedEvents = [
            ...customEvents.map(e => ({
                id: e.id,
                title: e.title,
                description: e.description,
                start: e.start_time || e.start_datetime,
                end: e.end_time || e.end_datetime,
                type: e.event_type || 'event',
                color: e.color || '#DC2626',
                allDay: e.is_all_day
            })),
            ...leaves.map(l => ({
                id: l.id,
                title: `Leave: ${l.user.profile?.full_name || 'User'}`,
                start: l.start_date,
                end: l.end_date,
                type: 'leave',
                color: '#DC2626', // RedBot Red
                allDay: true
            })),
            ...tasks.map(t => ({
                id: t.id,
                title: `Task: ${t.title}`,
                start: t.deadline,
                end: t.deadline,
                type: 'task',
                color: '#991B1B', // Dark Red
                allDay: false
            }))
        ];

        res.json(unifiedEvents);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch calendar events' });
    }
});

// Admin & Employees: Create Event
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, start_time, end_time, type, color, is_all_day, location, participants } = req.body;

        const event = await prisma.calendarEvent.create({
            data: {
                user_id: req.user.id,
                title,
                description,
                start_time: new Date(start_time),
                end_time: new Date(end_time),
                event_type: type,
                color: color || '#DC2626',
                is_all_day: !!is_all_day,
                location,
                participants: JSON.stringify(participants || [])
            }
        });

        if (req.io) {
            req.io.emit('calendar_update', { action: 'create', eventId: event.id });

            const profile = await prisma.profile.findUnique({
                where: { user_id: req.user.id }
            });
            const creatorName = profile?.full_name || 'A user';

            if (type === 'meeting') {
                // Global broadcast
                req.io.emit('notification_all', {
                    id: crypto.randomUUID(),
                    title: `New Team Meeting: ${title}`,
                    message: `Scheduled from ${new Date(start_time).toLocaleString()} to ${new Date(end_time).toLocaleString()} by ${creatorName}.`,
                    type: 'info',
                    isEmergency: false
                });
            } else {
                // Personal confirmation
                req.io.emit(`notification_${req.user.id}`, {
                    id: crypto.randomUUID(),
                    title: `Your ${type} was scheduled`,
                    message: `${title} is booked starting ${new Date(start_time).toLocaleString()}.`,
                    type: 'success',
                    isEmergency: false
                });
            }
        }

        res.json({ message: 'Event created', id: event.id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create event' });
    }
});

// Admin & Employees: Update Event
router.patch('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        
        const data = {};
        const allowedFields = ['title', 'description', 'start_time', 'end_time', 'type', 'color', 'is_all_day', 'location'];
        
        for (const field of allowedFields) {
            if (updates[field] !== undefined) {
                if (field === 'start_time' || field === 'end_time') {
                    data[field] = new Date(updates[field]);
                } else {
                    data[field] = updates[field];
                }
            }
        }
        
        if (Object.keys(data).length === 0) return res.status(400).json({ error: 'No valid fields provided' });
        
        await prisma.calendarEvent.update({
            where: { id: parseInt(id) },
            data
        });

        if (req.io) {
            req.io.emit('calendar_update', { action: 'update', eventId: id });
        }

        res.json({ message: 'Event updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update event' });
    }
});

// Admin & Employees: Delete Event
router.delete('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.calendarEvent.delete({
            where: { id: parseInt(id) }
        });

        if (req.io) {
            req.io.emit('calendar_update', { action: 'delete', eventId: id });
        }

        res.json({ message: 'Event deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete event' });
    }
});

module.exports = router;
