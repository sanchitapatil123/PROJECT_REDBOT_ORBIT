const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

const adminOnly = async (req, res, next) => {
    const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
    if (roles.length > 0 && roles[0].role === 'admin') next();
    else res.status(403).json({ error: 'Admin access required' });
};

// Get all calendar events (Unified view)
router.get('/', auth, async (req, res) => {
    try {
        // 1. Custom Calendar Events
        const [customEvents] = await db.query('SELECT * FROM calendar_events');
        
        // 2. Approved Leaves
        const [leaves] = await db.query(`
            SELECT l.id, l.user_id, p.full_name as title, l.start_date as start_time, l.end_date as end_time, 
            'leave' as type, '#EF4444' as color, 'true' as is_all_day
            FROM leaves l
            JOIN profiles p ON l.user_id = p.user_id
            WHERE l.status = 'approved'
        `);

        // 3. Task Deadlines
        const [tasks] = await db.query(`
            SELECT id, user_id, title, deadline as start_time, deadline as end_time, 
            'task' as type, '#F59E0B' as color, 'false' as is_all_day
            FROM tasks
            WHERE deadline IS NOT NULL
        `);

        // Map them into a consistent format for FullCalendar
        const unifiedEvents = [
            ...customEvents.map(e => ({
                ...e,
                start: e.start_time,
                end: e.end_time,
                allDay: e.is_all_day === 1
            })),
            ...leaves.map(l => ({
                id: l.id,
                title: `Leave: ${l.title}`,
                start: l.start_time,
                end: l.end_time,
                type: 'leave',
                color: '#DC2626', // RedBot Red
                allDay: true
            })),
            ...tasks.map(t => ({
                id: t.id,
                title: `Task: ${t.title}`,
                start: t.start_time,
                end: t.end_time,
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
        const id = crypto.randomUUID();

        await db.query(
            `INSERT INTO calendar_events (id, user_id, title, description, start_time, end_time, type, color, is_all_day, location, participants) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, req.user.id, title, description, start_time, end_time, type, color || '#DC2626', is_all_day ? 1 : 0, location, JSON.stringify(participants || [])]
        );

        if (req.io) {
            req.io.emit('calendar_update', { action: 'create', eventId: id });

            const [prof] = await db.query('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
            const creatorName = prof[0]?.full_name || 'A user';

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

        res.json({ message: 'Event created', id });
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
        
        // Dynamic update query
        const fields = [];
        const values = [];
        for (const [key, value] of Object.entries(updates)) {
            if (['title', 'description', 'start_time', 'end_time', 'type', 'color', 'is_all_day', 'location'].includes(key)) {
                fields.push(`${key} = ?`);
                values.push(key === 'is_all_day' ? (value ? 1 : 0) : value);
            }
        }
        
        if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
        
        values.push(id);
        await db.query(`UPDATE calendar_events SET ${fields.join(', ')} WHERE id = ?`, values);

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
        await db.query('DELETE FROM calendar_events WHERE id = ?', [id]);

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
