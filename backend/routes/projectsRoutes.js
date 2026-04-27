const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');

// Get all projects for a user
router.get('/', auth, async (req, res) => {
    try {
        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { created_by: req.user.id },
                    { members: { some: { user_id: req.user.id } } }
                ]
            },
            include: {
                members: true,
                phases: {
                    include: {
                        assignees: true
                    }
                }
            },
            orderBy: { created_at: 'desc' }
        });

        // Add computed fields for progress
        const formatted = projects.map(p => {
            const totalPhases = p.phases.length;
            const completedPhases = p.phases.filter(ph => ph.status === 'done').length;
            return {
                ...p,
                title: p.name, // compatibility
                total_phases: totalPhases,
                completed_phases: completedPhases,
                memberIds: p.members.map(m => m.user_id)
            };
        });

        res.json(formatted);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
});

// Admin: Get all projects
router.get('/all', auth, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { role: true } });
        if (user?.role?.role_name !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        const projects = await prisma.project.findMany({
            include: {
                creator: { include: { profile: true } },
                members: true,
                phases: true
            },
            orderBy: { created_at: 'desc' }
        });
        res.json(projects);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// Create project
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, teamId, memberIds, phases, startDate, endDate } = req.body;
        
        const project = await prisma.project.create({
            data: {
                name: title,
                description: description || '',
                created_by: req.user.id,
                team_id: teamId ? parseInt(teamId) : null,
                start_date: startDate ? new Date(startDate) : null,
                end_date: endDate ? new Date(endDate) : null,
                status: 'planning',
                members: {
                    create: (memberIds || []).map(mId => ({ user_id: parseInt(mId) }))
                },
                phases: {
                    create: (phases || []).map(ph => ({
                        name: ph.name,
                        description: ph.description || ph.desc || '',
                        start_period: ph.start || ph.start_period || '',
                        end_period: ph.end || ph.end_period || '',
                        status: ph.status || 'pending',
                        assignees: {
                            create: (ph.assigneeIds || []).map(uId => ({ user_id: parseInt(uId) }))
                        }
                    }))
                }
            }
        });

        res.json({ message: 'Project created', id: project.id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Update phase status
router.patch('/phases/:id', auth, async (req, res) => {
    try {
        const { status } = req.body;
        const phaseId = parseInt(req.params.id);
        
        await prisma.projectPhase.update({
            where: { id: phaseId },
            data: { status }
        });

        // Socket notification
        const phase = await prisma.projectPhase.findUnique({ where: { id: phaseId } });
        if (phase && req.io) {
            req.io.emit('project_phase_updated', { projectId: phase.project_id, phaseId, status });
        }

        res.json({ message: 'Phase updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// SUB-PHASES
router.get('/phases/:phaseId/sub-phases', auth, async (req, res) => {
    try {
        const phaseId = parseInt(req.params.phaseId);
        const subPhases = await prisma.projectSubPhase.findMany({
            where: { phase_id: phaseId },
            include: { assignee: { include: { profile: true } } },
            orderBy: { created_at: 'asc' }
        });
        res.json(subPhases);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/phases/:phaseId/sub-phases', auth, async (req, res) => {
    try {
        const phaseId = parseInt(req.params.phaseId);
        const { title, description, start_date, end_date, assignee_id } = req.body;

        const subPhase = await prisma.projectSubPhase.create({
            data: {
                phase_id: phaseId,
                title,
                description,
                start_date: start_date ? new Date(start_date) : null,
                end_date: end_date ? new Date(end_date) : null,
                assignee_id: assignee_id ? parseInt(assignee_id) : null
            }
        });

        res.status(201).json(subPhase);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.patch('/sub-phases/:id', auth, async (req, res) => {
    try {
        const { status } = req.body;
        const subPhaseId = parseInt(req.params.id);
        await prisma.projectSubPhase.update({
            where: { id: subPhaseId },
            data: { status }
        });
        res.json({ message: 'Sub-phase updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
