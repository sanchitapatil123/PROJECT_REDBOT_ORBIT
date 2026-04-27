const pool = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function reseed() {
    const panels = [
        { role: 'admin', prefix: 'admin', count: 5, dept: 'Management' },
        { role: 'team_leader', prefix: 'leader', count: 5, dept: 'Management' },
        { role: 'senior', prefix: 'senior', count: 10, dept: 'Technical' },
        { role: 'junior', prefix: 'junior', count: 10, dept: 'Technical' },
        { role: 'intern', prefix: 'intern', count: 10, dept: 'Technical' }
    ];
    
    // Exact password requested by user
    const password = 'redbot@2026';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('--- Reseeding RedBot Orbit with Standardized Specs ---');
    console.log(`Password: ${password}\n`);

    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        // 1. Purge all existing data to ensure a clean state
        console.log('Purging existing data...');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
        await connection.execute('TRUNCATE TABLE user_roles');
        await connection.execute('TRUNCATE TABLE profiles');
        await connection.execute('TRUNCATE TABLE attendance');
        await connection.execute('TRUNCATE TABLE messages');
        await connection.execute('TRUNCATE TABLE leaves');
        await connection.execute('TRUNCATE TABLE tasks');
        await connection.execute('TRUNCATE TABLE projects');
        await connection.execute('TRUNCATE TABLE users');
        await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

        // 2. Generate and Insert Users
        for (const p of panels) {
            console.log(`Creating ${p.count} ${p.role} accounts...`);
            for (let i = 1; i <= p.count; i++) {
                const userId = crypto.randomUUID();
                // Pattern: prefix + number (no underscore)
                const email = `${p.prefix}${i}@redbot.com`;
                const fullName = `${p.role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;

                // Insert User
                await connection.execute(
                    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
                    [userId, email, hashedPassword]
                );

                // Insert Role
                await connection.execute(
                    'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
                    [crypto.randomUUID(), userId, p.role]
                );

                // Insert Profile
                await connection.execute(
                    'INSERT INTO profiles (id, user_id, full_name, department) VALUES (?, ?, ?, ?)',
                    [crypto.randomUUID(), userId, fullName, p.dept]
                );

                process.stdout.write('.');
            }
            console.log(`\nDONE: ${p.role}`);
        }

        await connection.commit();
        connection.release();
        console.log('\n✅ All 40 accounts created successfully with password: ' + password);
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Reseed Failed:', err);
        process.exit(1);
    }
}

reseed();
