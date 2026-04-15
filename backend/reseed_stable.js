const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function reseed() {
    const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
    const usersPerRole = 5;
    const password = 'redbot2026';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('--- Reseeding 25 Stable Accounts (5 per Panel) ---');

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // Clear existing user data
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        for (const role of roles) {
            for (let i = 1; i <= usersPerRole; i++) {
                const userId = crypto.randomUUID();
                const rolePrefix = role === 'team_leader' ? 'leader' : role;
                const email = `${rolePrefix}_${i}@redbot.com`;
                const fullName = `${role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;
                const department = role === 'admin' ? 'Management' : 'Technical';

                // 1. Insert User
                await connection.execute(
                    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
                    [userId, email, hashedPassword]
                );

                // 2. Insert Role
                await connection.execute(
                    'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
                    [crypto.randomUUID(), userId, role]
                );

                // 3. Insert Profile
                await connection.execute(
                    'INSERT INTO profiles (id, user_id, full_name, department) VALUES (?, ?, ?, ?)',
                    [crypto.randomUUID(), userId, fullName, department]
                );

                console.log(`[STABLE] Created ${role}: ${email} / ${password}`);
            }
        }

        await connection.commit();
        connection.release();
        console.log('--- Reseed Completed Successfully ---');
        process.exit(0);
    } catch (err) {
        console.error('Reseed Failed:', err);
        process.exit(1);
    }
}

reseed();
