const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all projects with progress
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT p.*, 
                (SELECT COUNT(*) FROM project_phases pp WHERE pp.project_id = p.id) as total_phases,
                (SELECT COUNT(*) FROM project_phases pp WHERE pp.project_id = p.id AND pp.status = 'done') as completed_phases
            FROM projects p
            ORDER BY p.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create new project with phases (Admin/TL only)
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, team_id, start_date, end_date, phases } = req.body;
        
        // Role check
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin' && roles[0]?.role !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const projectId = crypto.randomUUID();
        await pool.execute(
            'INSERT INTO projects (id, title, description, user_id, team_id, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [projectId, title, description, req.user.id, team_id || null, start_date || null, end_date || null]
        );

        if (Array.isArray(phases)) {
            for (const phase of phases) {
                const phaseId = crypto.randomUUID();
                await pool.execute(
                    'INSERT INTO project_phases (id, project_id, name, description, assignee_id, start_period, end_period, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [phaseId, projectId, phase.name, phase.description || null, phase.assignee_id || null, phase.start_period || null, phase.end_period || null, phase.status || 'pending']
                );
            }
        }

        res.status(201).json({ id: projectId, title });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get project phases
router.get('/:id/phases', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT pp.*, p.full_name as assignee_name, p.avatar_url as assignee_avatar
            FROM project_phases pp
            LEFT JOIN profiles p ON pp.assignee_id = p.user_id
            WHERE pp.project_id = ?
            ORDER BY pp.created_at ASC
        `, [req.params.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Phase Status (Admin/TL only)
router.patch('/phases/:id', auth, async (req, res) => {
    try {
        const { status } = req.body;
        
        // Role check
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin' && roles[0]?.role !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        await pool.execute('UPDATE project_phases SET status = ? WHERE id = ?', [status, req.params.id]);

        // Get project ID to broadcast update
        const [phase] = await pool.execute('SELECT project_id FROM project_phases WHERE id = ?', [req.params.id]);
        if (phase.length > 0) {
            const projectId = phase[0].project_id;
            if (req.io) {
                req.io.emit('project_phase_updated', { projectId, phaseId: req.params.id, status });
            }
        }

        res.json({ message: 'Phase updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Edit Project (Admin/TL only)
router.put('/:id', auth, async (req, res) => {
    try {
        const { title, description, start_date, end_date, members } = req.body;
        
        // Role check
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin' && roles[0]?.role !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        await pool.execute(
            'UPDATE projects SET title = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?',
            [title, description, start_date || null, end_date || null, req.params.id]
        );

        // Update members if present (Clear and re-insert)
        if (Array.isArray(members)) {
            await pool.execute('DELETE FROM project_members WHERE project_id = ?', [req.params.id]);
            for (const userId of members) {
                await pool.execute(
                    'INSERT INTO project_members (id, project_id, user_id) VALUES (?, ?, ?)',
                    [crypto.randomUUID(), req.params.id, userId]
                );
            }
        }

        res.json({ message: 'Project updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete Project (Admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        await pool.execute('DELETE FROM projects WHERE id = ?', [req.params.id]);
        res.json({ message: 'Project deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Sub-Phases Management
router.post('/phases/:phaseId/sub-phases', auth, async (req, res) => {
    try {
        const { title, description, start_date, end_date, assignee_id } = req.body;
        const id = crypto.randomUUID();

        await pool.execute(
            'INSERT INTO project_sub_phases (id, phase_id, title, description, start_date, end_date, assignee_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, req.params.phaseId, title, description || null, start_date || null, end_date || null, assignee_id || null]
        );

        res.status(201).json({ id, title });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/phases/:phaseId/sub-phases', auth, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT psp.*, p.full_name as assignee_name, p.avatar_url as assignee_avatar
            FROM project_sub_phases psp
            LEFT JOIN profiles p ON psp.assignee_id = p.user_id
            WHERE psp.phase_id = ?
            ORDER BY psp.created_at ASC
        `, [req.params.phaseId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
