const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function reset() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
        for (const role of roles) {
            const email = `${role}@redbot.com`;
            const hashedPw = await bcrypt.hash('password123', 10);
            
            console.log(`Resetting ${email}...`);
            // Update password
            await connection.execute('UPDATE users SET password_hash = ? WHERE email = ?', [hashedPw, email]);
            
            // Ensure role is correct
            const [user] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
            if (user.length > 0) {
                await connection.execute('UPDATE user_roles SET role = ? WHERE user_id = ?', [role, user[0].id]);
                console.log(`${email} updated to role: ${role} and password: password123`);
            }
        }
    } catch (err) {
        console.error('Reset failed:', err);
    } finally {
        await connection.end();
        process.exit(0);
    }
}

reset();
