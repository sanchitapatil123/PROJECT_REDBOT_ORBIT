const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all attendance for a user (for Calendar view)
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await db.query(
            'SELECT * FROM attendance WHERE user_id = ? ORDER BY date DESC',
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch attendance records' });
    }
});

// Check-in
router.post('/check-in', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        
        const [existing] = await db.query(
            'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
            [userId, today]
        );

        if (existing.length > 0) {
            if (existing[0].check_out_time) {
                return res.status(400).json({ error: 'You have already completed your session for today.' });
            }
            return res.status(400).json({ error: 'Already checked in' });
        }

        const id = crypto.randomUUID();
        const checkInTime = new Date();

        await db.query(
            `INSERT INTO attendance (id, user_id, date, check_in_time, status) 
             VALUES (?, ?, ?, ?, 'checked_in')`,
            [id, userId, today, checkInTime]
        );

        const newRecord = { id, user_id: userId, date: today, check_in_time: checkInTime, total_break_duration: 0, status: 'checked_in' };
        
        const logId = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [logId, userId, 'Checked in for the day']);

        if (req.io) req.io.emit('attendance_update', { userId, action: 'check-in', record: newRecord });

        res.json({ message: 'Checked in successfully', record: newRecord });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Check-in failed' });
    }
});

// Break-start
router.post('/break-start', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];
        const [existing] = await db.query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
        
        if (existing.length === 0) return res.status(400).json({ error: 'Not checked in' });
        const record = existing[0];
        if (record.status !== 'checked_in') return res.status(400).json({ error: 'Cannot start break now' });

        const breakStartTime = new Date();
        await db.query('UPDATE attendance SET break_start_time = ?, status = "on_break" WHERE id = ?', [breakStartTime, record.id]);

        const updatedRecord = { ...record, break_start_time: breakStartTime, status: 'on_break' };
        if (req.io) req.io.emit('attendance_update', { userId, action: 'break-start', record: updatedRecord });
        res.json({ message: 'Break started', record: updatedRecord });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Break start failed' });
    }
});

// Break-end
router.post('/break-end', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];
        const [existing] = await db.query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
        
        if (existing.length === 0) return res.status(400).json({ error: 'Not checked in' });
        const record = existing[0];
        if (record.status !== 'on_break' || !record.break_start_time) return res.status(400).json({ error: 'Not on break' });

        const breakEndTime = new Date();
        const breakStartTime = new Date(record.break_start_time);
        const diffSeconds = Math.floor((breakEndTime - breakStartTime) / 1000);
        const newTotal = record.total_break_duration + diffSeconds;

        await db.query('UPDATE attendance SET break_end_time = ?, total_break_duration = ?, status = "checked_in" WHERE id = ?', [breakEndTime, newTotal, record.id]);

        const updatedRecord = { ...record, break_end_time: breakEndTime, total_break_duration: newTotal, status: 'checked_in' };
        if (req.io) req.io.emit('attendance_update', { userId, action: 'break-end', record: updatedRecord });
        res.json({ message: 'Break ended', record: updatedRecord });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Break end failed' });
    }
});

// Check-out
router.post('/check-out', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];

        const [existing] = await db.query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);

        if (existing.length === 0) return res.status(400).json({ error: 'No check-in found for today' });
        
        const record = existing[0];
        if (record.check_out_time) return res.status(400).json({ error: 'Already checked out' });
        if (record.status === 'on_break') return res.status(400).json({ error: 'Please end your break before checking out' });

        const checkOutTime = new Date();
        const checkInTime = new Date(record.check_in_time);
        
        const diffMs = checkOutTime - checkInTime;
        const totalWorkingMs = diffMs - (record.total_break_duration * 1000);
        const totalHours = Math.max(0, totalWorkingMs / (1000 * 60 * 60)).toFixed(2);

        await db.query(
            `UPDATE attendance SET check_out_time = ?, total_hours = ?, status = 'present' WHERE id = ?`,
            [checkOutTime, totalHours, record.id]
        );

        const updatedRecord = { ...record, check_out_time: checkOutTime, total_hours: totalHours, status: 'present' };
        
        const logId = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [logId, userId, `Checked out (Total hours: ${totalHours})`]);

        if (req.io) req.io.emit('attendance_update', { userId, action: 'check-out', record: updatedRecord });

        res.json({ message: 'Checked out successfully', record: updatedRecord });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Check-out failed' });
    }
});

// Apply for Leave
router.post('/leave', auth, async (req, res) => {
    try {
        const { leaveType, startDate, endDate, reason } = req.body;
        const userId = req.user.id;
        const id = crypto.randomUUID();

        await db.query(
            `INSERT INTO leaves (id, user_id, leave_type, start_date, end_date, reason) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, userId, leaveType, startDate, endDate, reason]
        );

        const newLeave = { id, userId, leaveType, startDate, endDate, reason, status: 'pending' };
        
        // Log activity
        const logId = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [logId, userId, `Applied for ${leaveType} leave (${startDate} to ${endDate})`]);

        if (req.io) {
            req.io.emit('leave_update', { userId, action: 'applied', leave: newLeave });
        }

        res.json({ message: 'Leave applied successfully', leave: newLeave });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to apply leave' });
    }
});

// Get Leaves
router.get('/leaves', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await db.query(
            'SELECT * FROM leaves WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch leaves' });
    }
});

// Get all leaves for Admin
router.get('/admin/all', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        const [rows] = await db.query(
            `SELECT l.*, p.full_name as user_name 
             FROM leaves l 
             JOIN profiles p ON l.user_id = p.user_id 
             ORDER BY l.created_at DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch all leaves' });
    }
});

// Update Leave Status (Approve/Reject)
router.patch('/leaves/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        await db.query('UPDATE leaves SET status = ? WHERE id = ?', [status, id]);
        
        // If approved, optionally update attendance table for that range
        if (status === 'approved') {
            const [leave] = await db.query('SELECT * FROM leaves WHERE id = ?', [id]);
            if (leave.length > 0) {
                const { user_id, start_date, end_date } = leave[0];
                // Logic to mark as 'on_leave' in attendance table for those dates
                // Simplified: just update existing or skip insert for demo
            }
        }

        if (req.io) {
            req.io.emit('leave_status_update', { id, status });
        }

        res.json({ message: `Leave ${status} successfully` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update leave status' });
    }
});

// Get all attendance for Admin
router.get('/admin/all-attendance', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        const [rows] = await db.query(
            `SELECT a.*, p.full_name as user_name 
             FROM attendance a 
             JOIN profiles p ON a.user_id = p.user_id 
             ORDER BY a.date DESC, a.check_in_time DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch all attendance' });
    }
});

module.exports = router;
