const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

const adminOnly = async (req, res, next) => {
    const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
    if (roles[0]?.role === 'admin') next();
    else res.status(403).json({ error: 'Admin access required' });
};

// Log an activity (can be called from other routes or frontend)
router.post('/log', auth, async (req, res) => {
    try {
        const { action } = req.body;
        const id = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [id, req.user.id, action]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to log' });
    }
});

// Admin: Get all activity logs
router.get('/activity', auth, adminOnly, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT a.*, p.full_name FROM activity_logs a LEFT JOIN profiles p ON a.user_id = p.user_id ORDER BY a.created_at DESC LIMIT 50');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
});

// Admin: Get dashboard stats
router.get('/stats', auth, adminOnly, async (req, res) => {
    try {
        const [[{ total_users }]] = await db.query('SELECT COUNT(*) as total_users FROM users');
        const [[{ total_tasks }]] = await db.query('SELECT COUNT(*) as total_tasks FROM tasks');
        const [[{ completed_tasks }]] = await db.query("SELECT COUNT(*) as completed_tasks FROM tasks WHERE status = 'completed'");
        const [role_dist] = await db.query('SELECT role, COUNT(*) as count FROM user_roles GROUP BY role');
        
        const [[{ total_enrollments }]] = await db.query('SELECT COUNT(*) as total_enrollments FROM course_progress');
        
        const [[{ total_projects }]] = await db.query('SELECT COUNT(*) as total_projects FROM projects');
        const [[{ active_projects }]] = await db.query("SELECT COUNT(*) as active_projects FROM projects WHERE status = 'active'");
        
        res.json({
            total_users,
            total_tasks,
            completed_tasks,
            role_dist,
            total_enrollments,
            total_projects,
            active_projects
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// Get home summary for current user
router.get('/home-summary', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // 1. Task Stats
        const [tasks] = await db.query('SELECT status FROM tasks WHERE user_id = ?', [userId]);
        const taskStats = {
            total: tasks.length,
            completed: tasks.filter(t => t.status === 'completed').length,
            pending: tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
            delayed: tasks.filter(t => t.status === 'delayed').length
        };

        // 2. Course Stats
        const [courses] = await db.query('SELECT status FROM course_progress WHERE user_id = ?', [userId]);
        const courseStats = {
            total: courses.length,
            completed: courses.filter(c => c.status === 'completed').length
        };

        // 3. Recent Notifications
        const [notifs] = await db.query('SELECT id, title, message, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [userId]);
        const [logs] = await db.query('SELECT action as title, created_at FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [userId]);

        
        // 4. Upcoming Reminders
        const [reminders] = await db.query('SELECT * FROM reminders WHERE user_id = ? AND done = 0 AND remind_at > NOW() ORDER BY remind_at ASC LIMIT 5', [userId]);

        res.json({
            taskStats,
            courseStats,
            notifications: notifs.length > 0 ? notifs : logs.map(l => ({ id: crypto.randomUUID(), title: 'Activity', message: l.title, created_at: l.created_at })),
            reminders
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch home summary' });
    }
});

module.exports = router;
