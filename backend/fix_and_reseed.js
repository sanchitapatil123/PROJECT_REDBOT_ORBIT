const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

async function fixAndReseed() {
    try {
        console.log('--- Database Fix & Reseed Started ---');

        // 1. Run Schema Fix (Manually apply critical changes to DB)
        const connection = await pool.getConnection();
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        
        console.log('[SCHEMA] Updating user_roles ENUM...');
        // We use ALTER TABLE to match our schema.sql fix
        try {
            await connection.execute("ALTER TABLE user_roles MODIFY COLUMN role ENUM('junior', 'senior', 'intern', 'admin', 'team_leader') NOT NULL");
        } catch (e) {
            console.warn('[SCHEMA] user_roles update warning (might already be correct):', e.message);
        }

        console.log('[SCHEMA] Creating/Updating attendance table...');
        const schemaPath = path.join(__dirname, '../database/schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        
        // Truncate tables for a fresh start
        const tables = ['user_roles', 'profiles', 'users', 'tasks', 'activity_logs', 'attendance'];
        for (const table of tables) {
            try {
                await connection.execute(`TRUNCATE TABLE ${table}`);
                console.log(`[SEED] Truncated ${table}`);
            } catch (e) {
                console.warn(`[SEED] Could not truncate ${table}:`, e.message);
            }
        }
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        // 2. Seeding
        const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
        const usersPerRole = 3;
        const password = 'redbot2026';
        const hashedPassword = await bcrypt.hash(password, 10);

        for (const role of roles) {
            for (let i = 1; i <= usersPerRole; i++) {
                const userId = crypto.randomUUID();
                const rolePrefix = role === 'team_leader' ? 'leader' : role;
                const email = `${rolePrefix}_${i}@redbot.com`;
                const fullName = `${role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;

                await connection.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [userId, email, hashedPassword]);
                await connection.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [userId, role]);
                await connection.execute('INSERT INTO profiles (id, user_id, full_name, department) VALUES (UUID(), ?, ?, ?)', [userId, fullName, role === 'admin' ? 'Management' : 'Technical']);

                console.log(`[SEED] Created ${role}: ${email} / ${password}`);
            }
        }

        connection.release();
        console.log('--- Fix & Reseed Completed Successfully ---');
        process.exit(0);
    } catch (err) {
        console.error('Fix & Reseed Failed:', err);
        process.exit(1);
    }
}

fixAndReseed();
