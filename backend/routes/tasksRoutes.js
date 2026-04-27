const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all tasks (depends on role)
router.get('/', auth, async (req, res) => {
    try {
        const isAdminQuery = req.user.role === 'admin' && req.query.admin === 'true';
        
        let tasks;
        if (isAdminQuery) {
            tasks = await prisma.task.findMany({
                include: {
                    assignee: {
                        include: { profile: true }
                    }
                },
                orderBy: { created_at: 'desc' }
            });
            // Map assignee_name for compatibility
            tasks = tasks.map(t => ({
                ...t,
                assignee_name: t.assignee?.profile?.about || t.assignee?.email
            }));
        } else {
            tasks = await prisma.task.findMany({
                where: { assigned_to: req.user.id },
                orderBy: { created_at: 'desc' }
            });
        }

        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create task(s)
router.post('/', auth, async (req, res) => {
    try {
        const { 
            title, description, status, priority, deadline, 
            user_ids, 
            emergency, 
            start_date, end_date,
            timer_days, timer_hours, timer_minutes, timer_seconds,
            attachment_url,
            attachment_type
        } = req.body;
        
        const targetUserIds = Array.isArray(user_ids) ? user_ids : [user_ids || req.user.id];
        const isEmergency = emergency === true;

        const createdTasks = await Promise.all(targetUserIds.map(async (targetUserId) => {
            const task = await prisma.task.create({
                data: {
                    assigned_to: parseInt(targetUserId),
                    created_by: req.user.id,
                    title,
                    description,
                    status: status || 'pending',
                    deadline: deadline ? new Date(deadline) : null,
                    emergency: isEmergency,
                    start_date: start_date ? new Date(start_date) : null,
                    end_date: end_date ? new Date(end_date) : null,
                    timer_days: parseInt(timer_days) || 0,
                    timer_hours: parseInt(timer_hours) || 0,
                    timer_minutes: parseInt(timer_minutes) || 0,
                    timer_seconds: parseInt(timer_seconds) || 0,
                    attachment_url,
                    attachment_type: attachment_type || 'file'
                }
            });

            // Notify via Socket.io
            if (req.io) {
                req.io.emit('task_created', { id: task.id, user_id: targetUserId, title, status: task.status });
                req.io.emit(`notification_${targetUserId}`, {
                    id: crypto.randomUUID(),
                    title: isEmergency ? `EMERGENCY TASK: ${title}` : `New Task: ${title}`,
                    message: description,
                    type: isEmergency ? 'emergency' : 'task',
                    isEmergency
                });
            }
            return task.id;
        }));

        res.status(201).json({ message: 'Tasks created', ids: createdTasks });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update task status
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        const taskId = parseInt(req.params.id);
        
        const task = await prisma.task.findUnique({ where: { id: taskId } });
        if (!task) return res.status(404).json({ error: 'Not found' });

        let timeSpent = task.time_spent_minutes || 0;
        if (status === 'completed' && task.status === 'in_progress') {
            const startedAt = new Date(task.updated_at || task.created_at).getTime();
            timeSpent += Math.floor((Date.now() - startedAt) / 60000);
        }

        const updatedTask = await prisma.task.update({
            where: { id: taskId },
            data: { status, time_spent_minutes: timeSpent }
        });

        if (req.io) {
            req.io.emit('task_updated', { id: taskId, status, time_spent_minutes: timeSpent });

            if (status === 'completed' || status === 'quit' || status === 'switched') {
                const actionLabel = status.charAt(0).toUpperCase() + status.slice(1);
                
                // Add activity log
                await prisma.activityLog.create({
                    data: {
                        user_id: req.user.id,
                        action: `${actionLabel} task: ${task.title}`
                    }
                });

                req.io.emit('notification_admin', {
                    id: crypto.randomUUID(),
                    title: `Task ${actionLabel}`,
                    message: `${req.user.email} ${status}ed "${task.title}".`,
                    type: status === 'completed' ? 'success' : 'warning',
                    isEmergency: false
                });
            }
        }

        res.json({ message: 'Task updated', time_spent_minutes: timeSpent });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

// Update task reasons (Time Up / Quit / Switch)
router.patch('/:id/reason', auth, async (req, res) => {
    try {
        const { type, reason } = req.body; // type: 'quit', 'switch', 'time_up'
        const taskId = parseInt(req.params.id);
        
        const columnMap = {
            'quit': 'quit_reason',
            'switch': 'switch_reason',
            'time_up': 'time_up_reason'
        };

        const columnName = columnMap[type];
        if (!columnName) return res.status(400).json({ error: 'Invalid reason type' });

        const task = await prisma.task.update({
            where: { id: taskId },
            data: { [columnName]: reason }
        });

        if (req.io) {
            const userProfile = await prisma.profile.findUnique({ where: { user_id: req.user.id } });
            const userName = userProfile?.full_name || req.user.id;
            const taskTitle = task.title || 'Task';

            req.io.emit('notification_admin', {
                id: crypto.randomUUID(),
                title: `Task Reason: ${type.toUpperCase()}`,
                message: `${userName} provided a reason for ${type} on "${taskTitle}": ${reason}`,
                type: 'info',
                isEmergency: false,
                data: { taskId: req.params.id, userName, taskTitle, reason, type }
            });
        }

        res.json({ message: 'Reason updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Client Call
router.patch('/:id/client-call', auth, async (req, res) => {
    try {
        const { has_call } = req.body;
        const taskId = parseInt(req.params.id);

        const task = await prisma.task.update({
            where: { id: taskId },
            data: { has_client_call: !!has_call }
        });

        if (req.io) {
            const userProfile = await prisma.profile.findUnique({ where: { user_id: req.user.id } });
            const userName = userProfile?.full_name || req.user.id;
            const taskTitle = task.title || 'Task';

            req.io.emit('notification_admin', {
                id: crypto.randomUUID(),
                title: '📞 Client Call Logged',
                message: `${userName} logged a client call for "${taskTitle}".`,
                type: 'info',
                isEmergency: false,
                data: { taskId: req.params.id, userName, taskTitle }
            });
        }

        res.json({ message: 'Client call logged' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Request Extra Time
router.patch('/:id/extra-time', auth, async (req, res) => {
    try {
        const { reason } = req.body;
        const taskId = parseInt(req.params.id);

        const task = await prisma.task.update({
            where: { id: taskId },
            data: { extra_time_reason: reason }
        });

        if (req.io) {
            const userProfile = await prisma.profile.findUnique({ where: { user_id: req.user.id } });
            const userName = userProfile?.full_name || req.user.id;
            const taskTitle = task.title || 'Task';

            req.io.emit('notification_admin', {
                id: crypto.randomUUID(),
                title: '⏱️ Extra Time Requested',
                message: `${userName} is requesting extra time for "${taskTitle}": ${reason}`,
                type: 'warning',
                isEmergency: false,
                data: { taskId: req.params.id, userName, taskTitle, reason }
            });
        }

        res.json({ message: 'Extra time request submitted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
