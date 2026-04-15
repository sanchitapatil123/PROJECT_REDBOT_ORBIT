const pool = require('../backend/db');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '../backend/.env' });

async function verifyAuth() {
    const email = 'admin_1@redbot.com';
    const password = 'redbot2026';
    
    try {
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            console.log(`❌ User ${email} not found`);
            process.exit(1);
        }
        
        const isMatch = await bcrypt.compare(password, users[0].password_hash);
        console.log(`Verification for ${email}: ${isMatch ? 'PASSED ✅' : 'FAILED ❌'}`);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

verifyAuth();
