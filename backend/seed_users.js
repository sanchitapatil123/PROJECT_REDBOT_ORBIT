const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function seed() {
    const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
    const countPerRole = 10;
    const password = 'password123';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('--- Starting Enterprise Seeding (50 Users) ---');

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // Clear existing data to avoid duplicates
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        for (const role of roles) {
            for (let i = 1; i <= countPerRole; i++) {
                const userId = crypto.randomUUID();
                const email = `${role}_${i}@redbot.com`;
                const fullName = `${role.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} ${i}`;
                const department = role === 'admin' ? 'Management' : role === 'team_leader' ? 'Engineering' : 'Technical';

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

                console.log(`[SEED] Created ${role}: ${email}`);
            }
        }

        await connection.commit();
        connection.release();
        console.log('--- Seeding Completed Successfully ---');
        process.exit(0);
    } catch (err) {
        console.error('Seeding Failed:', err);
        process.exit(1);
    }
}

seed();
