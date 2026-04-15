const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function reseed() {
    const users = [
        { email: 'admin@redbot.com', password: 'admin_password_2026', role: 'admin', fullName: 'RedBot Admin', department: 'Management' },
        { email: 'leader@redbot.com', password: 'leader_password_2026', role: 'team_leader', fullName: 'Team Leader', department: 'Engineering' },
        { email: 'senior@redbot.com', password: 'senior_password_2026', role: 'senior', fullName: 'Senior Employee', department: 'Technical' },
        { email: 'junior@redbot.com', password: 'junior_password_2026', role: 'junior', fullName: 'Junior Employee', department: 'Technical' },
        { email: 'intern@redbot.com', password: 'intern_password_2026', role: 'intern', fullName: 'Intern', department: 'Technical' }
    ];

    console.log('--- Reseeding 5 Specialized Accounts ---');

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // Clear existing data
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        for (const u of users) {
            const userId = crypto.randomUUID();
            const hashedPassword = await bcrypt.hash(u.password, 10);

            // 1. Insert User
            await connection.execute(
                'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
                [userId, u.email, hashedPassword]
            );

            // 2. Insert Role
            await connection.execute(
                'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
                [crypto.randomUUID(), userId, u.role]
            );

            // 3. Insert Profile
            await connection.execute(
                'INSERT INTO profiles (id, user_id, full_name, department) VALUES (?, ?, ?, ?)',
                [crypto.randomUUID(), userId, u.fullName, u.department]
            );

            console.log(`[RESEED] Created ${u.role}: ${u.email} / ${u.password}`);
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
