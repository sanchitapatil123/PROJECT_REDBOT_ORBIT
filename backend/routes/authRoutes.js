const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const auth = require('../middleware/auth');

// Register a new user
router.post('/register', async (req, res) => {
    try {
        const { email, password, full_name, role } = req.body;

        const [existing] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) return res.status(400).json({ error: 'Email already in use' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = crypto.randomUUID();

        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            await connection.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [userId, email, hashedPassword]);
            await connection.execute('INSERT INTO profiles (id, user_id, full_name) VALUES (UUID(), ?, ?)', [userId, full_name || email]);
            if (role) {
                await connection.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [userId, role]);
            }
            await connection.commit();

            const token = jwt.sign({ id: userId, email }, process.env.JWT_SECRET, { expiresIn: '7d' });
            res.status(201).json({ message: 'User registered successfully', token, user: { id: userId, email } });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login / Auto-Register
router.post('/login', async (req, res) => {
    try {
        let { email, password, full_name, role } = req.body;
        email = email?.trim()?.toLowerCase();
        password = password?.trim();

        console.log(`[AUTH] Login attempt for: ${email}`);
        
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        
        let userId;

        if (users.length === 0) {
            // AUTO-REGISTER
            const hashedPassword = await bcrypt.hash(password, 10);
            userId = crypto.randomUUID();

            const connection = await pool.getConnection();
            await connection.beginTransaction();
            try {
                console.log(`[AUTH] Auto-registering user: ${email} with role: ${role || 'junior'}`);
                await connection.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [userId, email, hashedPassword]);
                await connection.execute('INSERT INTO profiles (id, user_id, full_name) VALUES (UUID(), ?, ?)', [userId, full_name || email]);
                await connection.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [userId, role || 'junior']);
                await connection.commit();
                console.log(`[AUTH] ✅ Auto-registration successful for: ${email}`);
            } catch (err) {
                console.error(`[AUTH] ❌ Auto-registration failed for: ${email}`, err);
                await connection.rollback();
                throw err;
            } finally {
                connection.release();
            }
        } else {
            // LOGIN ONLY
            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            
            if (!isMatch) {
                console.log(`[AUTH] ❌ Password mismatch for: ${email}`);
                return res.status(401).json({ error: 'Invalid credentials. Incorrect password.' });
            }

            userId = user.id;
            console.log(`[AUTH] ✅ Password match for: ${email}`);
        }

        // Log Login Activity
        await pool.execute(
            'INSERT INTO activity_logs (id, user_id, email, panel_name, action) VALUES (?, ?, ?, ?, ?)',
            [crypto.randomUUID(), userId, email, 'Auth', 'LOGIN']
        );

        const token = jwt.sign({ id: userId, email }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: userId, email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Logout
router.post('/logout', auth, async (req, res) => {
    try {
        await pool.execute(
            'INSERT INTO activity_logs (id, user_id, email, panel_name, action) VALUES (?, ?, ?, ?, ?)',
            [crypto.randomUUID(), req.user.id, req.user.email, 'Auth', 'LOGOUT']
        );
        res.json({ message: 'Logged out successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Logout log failed' });
    }
});

// Update Password
router.post('/update-password', auth, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) return res.status(404).json({ error: 'User not found' });

        const isMatch = await bcrypt.compare(currentPassword, users[0].password_hash);
        if (!isMatch) return res.status(401).json({ error: 'Current password incorrect' });

        const newHash = await bcrypt.hash(newPassword, 10);
        await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
