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

// Get all courses (Admin sees all, Users see targeted)
router.get('/', auth, async (req, res) => {
    try {
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        const userRole = roles[0]?.role;

        let query = 'SELECT * FROM courses ORDER BY created_at DESC';
        let params = [];
        
        if (userRole !== 'admin') {
            query = 'SELECT * FROM courses WHERE JSON_CONTAINS(target_roles, ?) ORDER BY created_at DESC';
            params = [`"${userRole}"`];
        }

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch courses' });
    }
});

// Admin adds a course and optionally assigns it
router.post('/', auth, adminOnly, async (req, res) => {
    try {
        const { title, description, category, video_url, pdf_url, target_roles, assigned_user_ids } = req.body;
        const courseId = crypto.randomUUID();
        
        const [adminProfile] = await db.query('SELECT full_name FROM profiles WHERE user_id = ?', [req.user.id]);
        const adminName = adminProfile[0]?.full_name || 'Administrator';

        await db.query(
            `INSERT INTO courses (id, title, description, category, video_url, pdf_url, target_roles, created_by) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [courseId, title, description, category, video_url, pdf_url, JSON.stringify(target_roles || []), req.user.id]
        );

        // Handle Assignments
        let finalUserIds = assigned_user_ids || [];
        if (target_roles && target_roles.length > 0) {
            // Find users by roles
            const [users] = await db.query('SELECT user_id FROM user_roles WHERE role IN (?)', [target_roles]);
            finalUserIds = [...new Set([...finalUserIds, ...users.map(u => u.user_id)])];
        }

        if (finalUserIds.length > 0) {
            for (const uid of finalUserIds) {
                const progressId = crypto.randomUUID();
                await db.query(
                    'INSERT INTO course_progress (id, user_id, course_id, progress, completed) VALUES (?, ?, ?, ?, ?)',
                    [progressId, uid, courseId, 0, 0]
                );
                
                // Notification
                const notifId = crypto.randomUUID();
                await db.query(
                    'INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', 
                    [notifId, uid, `New course assigned: ${title}`]
                );

                // Real-time Notification
                if (req.io) {
                    req.io.emit(`notification_${uid}`, {
                        id: crypto.randomUUID(),
                        title: `New Training Module: ${title}`,
                        message: `${adminName} assigned a new ${category} module to your profile.`,
                        type: 'course',
                        isEmergency: false,
                        admin_name: adminName,
                        course_id: courseId,
                        timestamp: new Date().toLocaleTimeString()
                    });
                }
            }
        }

        // Log admin activity
        const logId = crypto.randomUUID();
        await db.query('INSERT INTO activity_logs (id, user_id, action) VALUES (?, ?, ?)', [logId, req.user.id, `Created and assigned course: ${title}`]);

        res.json({ message: 'Course created and assigned', id: courseId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create course' });
    }
});

// Get course progress for current user
router.get('/progress', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT cp.*, c.title, c.description, c.category, c.video_url, c.pdf_url
            FROM course_progress cp
            JOIN courses c ON cp.course_id = c.id
            WHERE cp.user_id = ?
        `, [req.user.id]);
        
        // Map to match the frontend expectations
        const mapped = rows.map(r => ({
            ...r,
            courses: {
                title: r.title,
                description: r.description,
                category: r.category,
                video_url: r.video_url,
                pdf_url: r.pdf_url
            }
        }));
        res.json(mapped);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch course progress' });
    }
});

// Update course progress/complete
router.patch('/progress/:id', auth, async (req, res) => {
    try {
        const { completed, progress } = req.body;
        await db.query(
            'UPDATE course_progress SET completed = ?, progress = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
            [completed ? 1 : 0, progress, req.params.id, req.user.id]
        );
        res.json({ message: 'Progress updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update progress' });
    }
});

module.exports = router;
