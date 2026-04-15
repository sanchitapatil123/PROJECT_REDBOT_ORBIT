const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all tasks (depends on role)
router.get('/', auth, async (req, res) => {
    try {
        let q = 'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC';
        let params = [req.user.id];
        
        // Let admins see all tasks if they provide ?admin=true
        if (req.user.role === 'admin' && req.query.admin === 'true') {
            q = 'SELECT tasks.*, profiles.full_name as assignee_name FROM tasks LEFT JOIN profiles ON tasks.user_id = profiles.user_id ORDER BY tasks.created_at DESC';
            params = [];
        }

        const [rows] = await pool.execute(q, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create task(s)
router.post('/', auth, async (req, res) => {
    try {
        const { 
            title, description, status, priority, deadline, 
            user_ids, // Expecting an array of user_ids
            emergency, 
            start_date, end_date,
            timer_days, timer_hours, timer_minutes, timer_seconds,
            attachment_url,
            attachment_type
        } = req.body;
        
        const targetUserIds = Array.isArray(user_ids) ? user_ids : [user_ids || req.user.id];
        const isEmergency = emergency === true;
        const createdTasks = [];

        for (const targetUserId of targetUserIds) {
            const taskId = crypto.randomUUID();
            await pool.execute(
                `INSERT INTO tasks (
                    id, user_id, assigned_by, title, description, status, 
                    deadline, emergency, start_date, end_date,
                    timer_days, timer_hours, timer_minutes, timer_seconds,
                    attachment_url, attachment_type
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    taskId, targetUserId, req.user.id, title, description, status || 'pending', 
                    deadline || null, isEmergency ? 1 : 0, 
                    start_date || null, end_date || null,
                    timer_days || 0, timer_hours || 0, timer_minutes || 0, timer_seconds || 0,
                    attachment_url || null, attachment_type || 'file'
                ]
            );
            createdTasks.push(taskId);

            // Notify each person
            if (req.io) {
                req.io.emit('task_created', { id: taskId, user_id: targetUserId, title, status: status || 'pending' });
                
                req.io.emit(`notification_${targetUserId}`, {
                    id: crypto.randomUUID(),
                    title: isEmergency ? `EMERGENCY TASK: ${title}` : `New Task: ${title}`,
                    message: description,
                    type: isEmergency ? 'emergency' : 'task',
                    isEmergency
                });
            }
        }

        res.status(201).json({ message: 'Tasks created', ids: createdTasks });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update task status
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        
        const [taskData] = await pool.execute('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        if (!taskData.length) return res.status(404).json({ error: 'Not found' });
        const task = taskData[0];

        let timeSpent = task.time_spent_minutes || 0;
        if (status === 'completed' && task.status === 'in_progress') {
            const startedAt = new Date(task.updated_at || task.created_at).getTime();
            timeSpent += Math.floor((Date.now() - startedAt) / 60000);
        }

        await pool.execute('UPDATE tasks SET status = ?, time_spent_minutes = ? WHERE id = ?', [status, timeSpent, req.params.id]);

        if (req.io) {
            req.io.emit('task_updated', { id: req.params.id, status, time_spent_minutes: timeSpent });

            const [prof] = await pool.execute('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
            const userName = prof[0]?.full_name || req.user.id;

            if (status === 'completed' || status === 'quit' || status === 'switched') {
                const actionLabel = status.charAt(0).toUpperCase() + status.slice(1);
                
                await pool.execute('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [
                    crypto.randomUUID(), req.user.id, `${actionLabel} task: ${task.title}`
                ]);

                req.io.emit('notification_admin', {
                    id: crypto.randomUUID(),
                    title: `Task ${actionLabel}`,
                    message: `${userName} ${status} "${task.title}".`,
                    type: status === 'completed' ? 'success' : 'warning',
                    isEmergency: false,
                    data: { taskId: req.params.id, userName, taskTitle: task.title, status }
                });
            }
        }

        res.json({ message: 'Task updated', time_spent_minutes: timeSpent });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update task reasons (Time Up / Quit / Switch)
router.patch('/:id/reason', auth, async (req, res) => {
    try {
        const { type, reason } = req.body; // type: 'quit', 'switch', 'time_up'
        const columnMap = {
            'quit': 'quit_reason',
            'switch': 'switch_reason',
            'time_up': 'time_up_reason'
        };

        const columnName = columnMap[type];
        if (!columnName) return res.status(400).json({ error: 'Invalid reason type' });

        await pool.execute(`UPDATE tasks SET ${columnName} = ? WHERE id = ?`, [reason, req.params.id]);

        if (req.io) {
            const [taskData] = await pool.execute('SELECT title FROM tasks WHERE id = ?', [req.params.id]);
            const [prof] = await pool.execute('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
            const userName = prof[0]?.full_name || req.user.id;
            const taskTitle = taskData[0]?.title || 'Task';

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
        await pool.execute('UPDATE tasks SET has_client_call = ? WHERE id = ?', [has_call ? 1 : 0, req.params.id]);

        if (req.io) {
            const [taskData] = await pool.execute('SELECT title FROM tasks WHERE id = ?', [req.params.id]);
            const [prof] = await pool.execute('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
            const userName = prof[0]?.full_name || req.user.id;
            const taskTitle = taskData[0]?.title || 'Task';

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
        await pool.execute('UPDATE tasks SET extra_time_reason = ? WHERE id = ?', [reason, req.params.id]);

        if (req.io) {
            const [taskData] = await pool.execute('SELECT title FROM tasks WHERE id = ?', [req.params.id]);
            const [prof] = await pool.execute('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
            const userName = prof[0]?.full_name || req.user.id;
            const taskTitle = taskData[0]?.title || 'Task';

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
