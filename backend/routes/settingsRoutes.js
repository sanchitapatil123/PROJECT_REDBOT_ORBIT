const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');

// Allow admin or team_leader for these
const leadOrAdmin = async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { role: true }
        });
        if (user && (user.role.role_name === 'admin' || user.role.role_name === 'team_leader')) {
            next();
        } else {
            res.status(403).json({ error: 'Lead/Admin access required' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Role check failed' });
    }
};

const adminOnly = async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { role: true }
        });
        if (user && user.role.role_name === 'admin') next();
        else res.status(403).json({ error: 'Admin access required' });
    } catch (err) {
        res.status(500).json({ error: 'Admin check failed' });
    }
};

// --- Profiles for Assignment (Open for all authenticated users to enable chat) ---
router.get('/profiles', auth, async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            include: {
                profile: true,
                role: true
            }
        });

        const formatted = users.map(u => ({
            user_id: u.id,
            full_name: u.profile?.full_name || u.profile?.about || u.username || 'Tactical Operator',
            department: u.profile?.department || 'RedBot Unit',
            role: u.role.role_name
        }));

        res.json(formatted);
    } catch (err) {
        console.error('Profiles Fetch Error:', err);
        res.status(500).json({ error: 'Failed to fetch profiles' });
    }
});

// --- Departments (Using profiles info) ---
router.get('/departments', auth, async (req, res) => {
    try {
        const profiles = await prisma.profile.findMany({
            where: { department: { not: null } },
            distinct: ['department'],
            select: { department: true }
        });
        res.json(profiles.map(p => ({ name: p.department })));
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

// --- Settings/Config ---
router.get('/config/:category', auth, async (req, res) => {
    try {
        const settings = await prisma.setting.findUnique({
            where: { user_id: req.user.id }
        });
        res.json(settings ? [settings] : []);
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

router.put('/config', auth, adminOnly, async (req, res) => {
    try {
        const { theme, notifications } = req.body;
        const settings = await prisma.setting.upsert({
            where: { user_id: req.user.id },
            update: { theme, notifications },
            create: { user_id: req.user.id, theme, notifications }
        });
        
        if (req.io) {
            req.io.emit('settings_update', settings);
        }
        res.json({ message: 'Settings updated' });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});

module.exports = router;
