const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');

// Register a new user
router.post('/register', async (req, res) => {
    try {
        const { email, password, full_name, role } = req.body;

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) return res.status(400).json({ error: 'Email already in use' });

        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Find role id
        const roleRecord = await prisma.role.findUnique({ where: { role_name: role || 'junior' } });
        if (!roleRecord) return res.status(400).json({ error: 'Invalid role' });

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                redbot_id: `redbot${Date.now().toString().slice(-6)}`, // Temporary RedBot ID
                role_id: roleRecord.id,
                profile: {
                    create: {
                        full_name: full_name || email
                    }
                }
            }
        });

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ message: 'User registered successfully', token, user: { id: user.id, email: user.email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login / Auto-Register
router.post('/login', async (req, res) => {
    try {
        let { email, redbot_id, password, full_name, role } = req.body;
        email = email?.trim()?.toLowerCase();
        redbot_id = redbot_id?.trim();
        password = password?.trim();

        console.log(`[AUTH] Login attempt for: ${email || redbot_id}`);
        
        let user;
        const userInclude = { role: true, profile: true };
        if (email) {
            user = await prisma.user.findUnique({ 
                where: { email },
                include: userInclude
            });
        } else if (redbot_id) {
            user = await prisma.user.findUnique({ 
                where: { redbot_id },
                include: userInclude
            });
        }

        if (!user) {
            // AUTO-REGISTER (If email is provided)
            if (!email) return res.status(404).json({ error: 'Account not found. Please provide an email for auto-registration.' });
            
            const hashedPassword = await bcrypt.hash(password, 10);
            const roleRecord = await prisma.role.findUnique({ where: { role_name: role || 'junior' } });
            if (!roleRecord) {
                console.error(`[AUTH] ❌ Critical Error: Role '${role || 'junior'}' not found in database.`);
                return res.status(500).json({ error: 'System roles not initialized. Contact Admin.' });
            }
            
            user = await prisma.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    redbot_id: `redbot${Date.now().toString().slice(-6)}`,
                    role_id: roleRecord.id,
                    profile: { create: { full_name: full_name || email } }
                },
                include: userInclude
            });
            console.log(`[AUTH] ✅ Auto-registration successful for: ${email}`);
        } else {
            // LOGIN ONLY
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                console.log(`[AUTH] ❌ Password mismatch for: ${email || redbot_id}`);
                return res.status(401).json({ error: 'Invalid credentials. Incorrect password.' });
            }

            console.log(`[AUTH] ✅ Password match for: ${user.email}`);

            // Update profile with the name used during login if provided
            if (full_name) {
                user.profile = await prisma.profile.upsert({
                    where: { user_id: user.id },
                    update: { full_name: full_name },
                    create: { user_id: user.id, full_name: full_name }
                });
            }
        }

        // Log Login Activity
        await prisma.loginLog.create({
            data: {
                user_id: user.id,
                login_time: new Date()
            }
        });

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ 
            token, 
            user: { 
                id: user.id, 
                email: user.email, 
                full_name: user.profile?.full_name || user.email, 
                role: user.role.role_name 
            } 
        });
    } catch (err) {
        console.error('[AUTH_ERROR]', err);
        res.status(500).json({ error: err.message });
    }
});


// Logout
router.post('/logout', auth, async (req, res) => {
    try {
        // Find last login log and update logout time
        const lastLog = await prisma.loginLog.findFirst({
            where: { user_id: req.user.id },
            orderBy: { login_time: 'desc' }
        });

        if (lastLog) {
            await prisma.loginLog.update({
                where: { id: lastLog.id },
                data: { logout_time: new Date() }
            });
        }
        res.json({ message: 'Logged out successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Logout log failed' });
    }
});

// Update Password
router.post('/update-password', auth, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const user = await prisma.user.findUnique({ where: { id: req.user.id } });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(401).json({ error: 'Current password incorrect' });

        const newHash = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: req.user.id },
            data: { password: newHash }
        });

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
