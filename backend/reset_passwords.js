const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function resetPasswords() {
    let c;
    try {
        c = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });
        
        const hashedPw = await bcrypt.hash('password123', 10);
        await c.query('UPDATE users SET password_hash = ? WHERE email IN ("admin@redbot.com", "intern@redbot.com", "junior@redbot.com", "senior@redbot.com")', [hashedPw]);
        console.log('Passwords reset successfully.');
    } catch (err) {
        console.error(err);
    } finally {
        if (c) await c.end();
    }
}

resetPasswords();