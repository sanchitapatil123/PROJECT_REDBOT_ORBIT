const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function reseed() {
    const panels = [
        { role: 'admin', prefix: 'admin', count: 10, dept: 'Management' },
        { role: 'team_leader', prefix: 'leader', count: 10, dept: 'Management' },
        { role: 'senior', prefix: 'senior', count: 10, dept: 'Technical' },
        { role: 'junior', prefix: 'junior', count: 5, dept: 'Technical' },
        { role: 'intern', prefix: 'intern', count: 5, dept: 'Technical' }
    ];
    
    const password = 'redbot@2026';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('--- Reseeding Standardized RedBot Orbit Credentials ---');

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // Clear existing user data (Caution: destructive)
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE attendance');
        await connection.execute('TRUNCATE TABLE messages');
        await connection.execute('TRUNCATE TABLE leaves');
        await connection.execute('TRUNCATE TABLE tasks');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        let redbotCounter = 1;
        for (const p of panels) {
            for (let i = 1; i <= p.count; i++) {
                const userId = crypto.randomUUID();
                const redbotId = `redbot2026${redbotCounter++}`;
                const email = `${p.prefix}_${i}@redbot.com`;
                const fullName = `${p.role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;

                // 1. Insert User
                await connection.execute(
                    'INSERT INTO users (id, redbot_id, email, password_hash) VALUES (?, ?, ?, ?)',
                    [userId, redbotId, email, hashedPassword]
                );

                // 2. Insert Role
                await connection.execute(
                    'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
                    [crypto.randomUUID(), userId, p.role]
                );

                // 3. Insert Profile
                await connection.execute(
                    'INSERT INTO profiles (id, user_id, full_name, department) VALUES (?, ?, ?, ?)',
                    [crypto.randomUUID(), userId, fullName, p.dept]
                );

                console.log(`[STABLE] Created ${p.role}: ${email} / ${redbotId} / ${password}`);
            }
        }

        await connection.commit();
        connection.release();
        console.log('\n✅ All panels reseeded with permanent credentials.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Reseed Failed:', err);
        process.exit(1);
    }
}

reseed();
