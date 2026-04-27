const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');
const crypto = require('crypto');

const adminOnly = async (req, res, next) => {
    if (req.user.role === 'admin') next();
    else res.status(403).json({ error: 'Admin access required' });
};

// Log an activity
router.post('/log', auth, async (req, res) => {
    try {
        const { action } = req.body;
        await prisma.activityLog.create({
            data: {
                user_id: req.user.id,
                action
            }
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to log' });
    }
});

// Admin: Get all activity logs
router.get('/activity', auth, adminOnly, async (req, res) => {
    try {
        const logs = await prisma.activityLog.findMany({
            include: {
                user: {
                    include: { profile: true }
                }
            },
            orderBy: { created_at: 'desc' },
            take: 50
        });
        
        const formatted = logs.map(l => ({
            ...l,
            full_name: l.user.profile?.about || l.user.email
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
});

// Admin: Get dashboard stats
router.get('/stats', auth, adminOnly, async (req, res) => {
    try {
        const total_users = await prisma.user.count();
        const total_tasks = await prisma.task.count();
        const completed_tasks = await prisma.task.count({ where: { status: 'completed' } });
        
        const role_dist = await prisma.role.findMany({
            include: {
                _count: {
                    select: { users: true }
                }
            }
        });

        const formatted_role_dist = role_dist.map(r => ({
            role: r.name,
            count: r._count.users
        }));

        res.json({
            total_users,
            total_tasks,
            completed_tasks,
            role_dist: formatted_role_dist
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// Get home-summary for current user
router.get('/home-summary', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        // 1. Fetch Task Stats
        const tasks = await prisma.task.findMany({ where: { user_id: userId } });
        const taskStats = {
            total: tasks.length,
            completed: tasks.filter(t => t.status === 'completed').length,
            pending: tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
            delayed: tasks.filter(t => t.status === 'delayed').length
        };

        // 2. Fetch Attendance Stats (This month)
        const attendance = await prisma.attendance.findMany({
            where: {
                user_id: userId,
                date: { gte: startOfMonth }
            }
        });

        const attendanceStats = {
            totalWorkingDays: attendance.filter(a => a.status === 'present').length,
            totalHours: attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0),
            isLateCount: attendance.filter(a => a.is_late).length
        };

        // 3. Fetch Leave Stats (This month)
        const leaves = await prisma.leave.count({
            where: {
                user_id: userId,
                status: 'approved',
                start_date: { gte: startOfMonth }
            }
        });

        // 4. Fetch Notifications
        const notifications = await prisma.notification.findMany({
            where: { user_id: userId },
            orderBy: { created_at: 'desc' },
            take: 5
        });

        // 5. Fetch Reminders
        const reminders = await prisma.reminder.findMany({
            where: { user_id: userId },
            orderBy: { remind_at: 'asc' },
            take: 5
        });

        res.json({
            taskStats,
            attendanceStats,
            leavesTaken: leaves,
            notifications,
            reminders,
            courseStats: { total: 0, completed: 0 } // Placeholder for now
        });
    } catch (err) {
        console.error('[ANALYTICS_ERROR]', err);
        res.status(500).json({ error: 'Failed to fetch home summary' });
    }
});

module.exports = router;
