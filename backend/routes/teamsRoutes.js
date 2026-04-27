const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');

// Get all teams for current user
router.get('/', auth, async (req, res) => {
    try {
        const teams = await prisma.team.findMany({
            where: {
                members: {
                    some: { user_id: req.user.id }
                }
            },
            include: {
                members: {
                    select: { user_id: true }
                }
            },
            orderBy: { created_at: 'desc' }
        });
        
        const formatted = teams.map(t => ({
            ...t,
            members: t.members.map(m => m.user_id)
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
        
        if (req.user.role !== 'admin' && req.user.role !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        // Sanitize and deduplicate user IDs
        const sanitizedIds = Array.isArray(user_ids) 
            ? [...new Set(user_ids.map(id => parseInt(id)).filter(id => !isNaN(id) && id !== req.user.id))]
            : [];

        const team = await prisma.team.create({
            data: {
                name,
                description,
                created_by: req.user.id,
                members: {
                    create: [
                        { user_id: req.user.id },
                        ...sanitizedIds.map(id => ({ user_id: id }))
                    ]
                }
            }
        });

        res.status(201).json(team);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get team members
router.get('/:id/members', auth, async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const members = await prisma.teamMember.findMany({
            where: { team_id: teamId },
            include: {
                user: {
                    include: {
                        profile: true,
                        role: true
                    }
                }
            }
        });

        const formatted = members.map(m => ({
            id: m.user.id,
            full_name: m.user.profile?.about || m.user.email,
            role: m.user.role.role_name,
            avatar_url: m.user.profile?.avatar_url
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Get all teams
router.get('/all', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        const teams = await prisma.team.findMany({
            include: {
                creator: {
                    include: { profile: true }
                },
                _count: {
                    select: { members: true }
                }
            },
            orderBy: { created_at: 'desc' }
        });

        const formatted = teams.map(t => ({
            ...t,
            author_name: t.creator.profile?.about || t.creator.email,
            memberCount: t._count.members
        }));

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Edit Team
router.put('/:id', auth, async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const { name, description, user_ids } = req.body;
        
        if (req.user.role !== 'admin' && req.user.role !== 'team_leader') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        // Sanitize and deduplicate user IDs
        const sanitizedIds = Array.isArray(user_ids) 
            ? [...new Set(user_ids.map(id => parseInt(id)).filter(id => !isNaN(id)))]
            : [];

        await prisma.$transaction([
            prisma.team.update({
                where: { id: teamId },
                data: { name, description }
            }),
            ...(sanitizedIds.length > 0 ? [
                prisma.teamMember.deleteMany({ where: { team_id: teamId } }),
                prisma.teamMember.createMany({
                    data: sanitizedIds.map(id => ({ team_id: teamId, user_id: id }))
                })
            ] : [])
        ]);

        res.json({ message: 'Team updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete Team
router.delete('/:id', auth, async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

        await prisma.team.delete({ where: { id: teamId } });
        res.json({ message: 'Team deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
