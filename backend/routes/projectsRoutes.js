const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all projects for a user (including projects they are a member of)
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT p.*, 
             (SELECT JSON_ARRAYAGG(user_id) FROM project_members pm WHERE pm.project_id = p.id) as memberIds
             FROM projects p 
             LEFT JOIN project_members pm ON p.id = pm.project_id
             WHERE p.user_id = ? OR pm.user_id = ?
             GROUP BY p.id
             ORDER BY p.created_at DESC`,
            [req.user.id, req.user.id]
        );

        // For each project, fetch its phases and assignees
        const projectsWithPhases = [];
        for (const project of rows) {
            const [phases] = await db.query(
                `SELECT pp.*, 
                 (SELECT JSON_ARRAYAGG(user_id) FROM project_phase_assignees ppa WHERE ppa.phase_id = pp.id) as assigneeIds
                 FROM project_phases pp 
                 WHERE pp.project_id = ?
                 ORDER BY pp.created_at ASC`,
                [project.id]
            );
            
            projectsWithPhases.push({
                ...project,
                phases: phases.map(ph => ({
                    ...ph,
                    assigneeIds: typeof ph.assigneeIds === 'string' ? JSON.parse(ph.assigneeIds) : (ph.assigneeIds || [])
                })),
                memberIds: typeof project.memberIds === 'string' ? JSON.parse(project.memberIds) : (project.memberIds || [])
            });
        }

        res.json(projectsWithPhases);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
});

// Admin: Get all projects
router.get('/all', auth, async (req, res) => {
    try {
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [req.user.id]);
        if (roles[0]?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        const [rows] = await db.query(`
            SELECT p.*, prof.full_name as author_name,
            (SELECT JSON_ARRAYAGG(user_id) FROM project_members pm WHERE pm.project_id = p.id) as memberIds
            FROM projects p
            LEFT JOIN profiles prof ON p.user_id = prof.user_id
            ORDER BY p.created_at DESC
        `);

        const projectsWithPhases = [];
        for (const project of rows) {
            const [phases] = await db.query(
                `SELECT pp.*, 
                 (SELECT JSON_ARRAYAGG(user_id) FROM project_phase_assignees ppa WHERE ppa.phase_id = pp.id) as assigneeIds
                 FROM project_phases pp 
                 WHERE pp.project_id = ?
                 ORDER BY pp.created_at ASC`,
                [project.id]
            );
            projectsWithPhases.push({
                ...project,
                phases: phases.map(ph => ({
                    ...ph,
                    assigneeIds: typeof ph.assigneeIds === 'string' ? JSON.parse(ph.assigneeIds) : (ph.assigneeIds || [])
                })),
                memberIds: typeof project.memberIds === 'string' ? JSON.parse(project.memberIds) : (project.memberIds || [])
            });
        }
        res.json(projectsWithPhases);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// Create project
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, teamId, memberIds, phases, startDate, endDate } = req.body;
        const id = crypto.randomUUID();
        
        // Main project insert
        await db.query(
            `INSERT INTO projects (id, user_id, title, description, team_id, start_date, end_date, status, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [id, req.user.id, title, description || '', teamId || null, startDate || null, endDate || null, 'planning']
        );

        // Members insert
        if (Array.isArray(memberIds) && memberIds.length > 0) {
            const memberValues = memberIds.map(mId => [crypto.randomUUID(), id, mId]);
            await db.query(
                'INSERT INTO project_members (id, project_id, user_id) VALUES ?',
                [memberValues]
            );
        }

        // 3. Phases insert
        if (Array.isArray(phases) && phases.length > 0) {
            for (const ph of phases) {
                const phaseId = crypto.randomUUID();
                await db.query(
                    `INSERT INTO project_phases (id, project_id, name, description, start_period, end_period, status) 
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [phaseId, id, ph.name, ph.desc || '', ph.start || '', ph.end || '', ph.status || 'pending']
                );

                // Handle multiple assignees per phase
                if (Array.isArray(ph.assigneeIds) && ph.assigneeIds.length > 0) {
                    const assigneeValues = ph.assigneeIds.map(uId => [id, phaseId, uId]);
                    await db.query(
                        'INSERT INTO project_phase_assignees (project_id, phase_id, user_id) VALUES ?',
                        [assigneeValues]
                    );
                } else if (ph.assigneeId) { 
                    // Fallback for old single assignee format
                    await db.query(
                        'INSERT INTO project_phase_assignees (project_id, phase_id, user_id) VALUES (?, ?, ?)',
                        [id, phaseId, ph.assigneeId]
                    );
                }
            }
        }

        res.json({ message: 'Project created', id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Update phase status
router.patch('/phases/:id', auth, async (req, res) => {
    try {
        const { status } = req.body;
        await db.query('UPDATE project_phases SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ message: 'Phase updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

module.exports = router;
