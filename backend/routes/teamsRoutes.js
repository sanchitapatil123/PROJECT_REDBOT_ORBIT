const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all teams for current user
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT t.*, 
                   (SELECT JSON_ARRAYAGG(user_id) FROM team_members WHERE team_id = t.id) as members
            FROM teams t
            JOIN team_members tm ON t.id = tm.team_id
            WHERE tm.user_id = ?
            ORDER BY t.created_at DESC
        `, [req.user.id]);
        
        // Parse JSON if it's a string (depends on DB driver/version)
        const formatted = rows.map(r => ({
            ...r,
            members: typeof r.members === 'string' ? JSON.parse(r.members) : (r.members || [])
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create new team (Admin/Team Leader only)
router.post('/', auth, async (req, res) => {
    try {
        const { name, description, user_ids } = req.body;
        
        // Verify role
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        const userRole = roles[0]?.role;
        if (userRole !== 'admin' && userRole !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const teamId = crypto.randomUUID();
        await pool.execute(
            'INSERT INTO teams (id, name, description, created_by) VALUES (?, ?, ?, ?)',
            [teamId, name, description, req.user.id]
        );

        // Add creator as member
        await pool.execute('INSERT INTO team_members (team_id, user_id) VALUES (?, ?)', [teamId, req.user.id]);

        // Add other members
        if (Array.isArray(user_ids)) {
            for (const userId of user_ids) {
                if (userId !== req.user.id) {
                    await pool.execute('INSERT IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)', [teamId, userId]);
                }
            }
        }

        res.status(201).json({ id: teamId, name, description });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get team members
router.get('/:id/members', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT u.id, p.full_name, r.role, p.avatar_url, p.department
            FROM users u
            JOIN team_members tm ON u.id = tm.user_id
            LEFT JOIN profiles p ON u.id = p.user_id
            LEFT JOIN user_roles r ON u.id = r.user_id
            WHERE tm.team_id = ?
        `, [req.params.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Get all teams
router.get('/all', auth, async (req, res) => {
    try {
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        const [rows] = await pool.execute(`
            SELECT t.*, p.full_name as author_name,
                   (SELECT COUNT(*) FROM team_members WHERE team_id = t.id) as memberCount
            FROM teams t
            LEFT JOIN profiles p ON t.created_by = p.user_id
            ORDER BY t.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Edit Team (Admin/Team Leader only)
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, description, user_ids } = req.body;
        
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        const userRole = roles[0]?.role;
        if (userRole !== 'admin' && userRole !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        await pool.execute('UPDATE teams SET name = ?, description = ? WHERE id = ?', [name, description, req.params.id]);

        if (Array.isArray(user_ids)) {
            // Re-sync members: Delete and re-insert
            await pool.execute('DELETE FROM team_members WHERE team_id = ?', [req.params.id]);
            for (const userId of user_ids) {
                await pool.execute('INSERT IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)', [req.params.id, userId]);
            }
        }

        res.json({ message: 'Team updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete Team (Admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        await pool.execute('DELETE FROM teams WHERE id = ?', [req.params.id]);
        res.json({ message: 'Team deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
