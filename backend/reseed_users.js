const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function reseed() {
    const password = 'password123';
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
    
    console.log('Reseeding 50 users with password: password123');

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // Clear existing users to avoid conflicts
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        for (const role of roles) {
            for (let i = 1; i <= 10; i++) {
                const email = `${role}_${i}@redbot.com`;
                const userId = crypto.randomUUID();
                const fullName = `${role.replace('_', ' ').toUpperCase()} ${i}`;

                await connection.execute(
                    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
                    [userId, email, hashedPassword]
                );

                await connection.execute(
                    'INSERT INTO profiles (id, user_id, full_name, department) VALUES (?, ?, ?, ?)',
                    [crypto.randomUUID(), userId, fullName, 'Operations']
                );

                await connection.execute(
                    'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
                    [crypto.randomUUID(), userId, role]
                );
            }
        }

        await connection.commit();
        connection.release();
        console.log('Reseeding completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Reseed failed:', err);
        process.exit(1);
    }
}

reseed();
