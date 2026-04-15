const pool = require('./db');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function checkAll() {
    console.log('--- SYSTEM HEALTH CHECK ---');
    console.log(`JWT_SECRET present: ${!!process.env.JWT_SECRET}`);
    
    try {
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', ['intern_1@redbot.com']);
        if (users.length === 0) {
            console.log('❌ User intern_1@redbot.com NOT found in DB');
            process.exit(1);
        }

        const user = users[0];
        console.log('✅ User intern_1@redbot.com found');
        
        const isMatch = await bcrypt.compare('redbot2026', user.password_hash);
        console.log(`✅ Password comparison match: ${isMatch}`);

        if (isMatch && process.env.JWT_SECRET) {
            console.log('🚀 SYSTEM IS READY. LOGIN SHOULD WORK.');
        } else {
            console.log('⚠️ SYSTEM HAS ISSUES.');
        }

        process.exit(0);
    } catch (err) {
        console.error('❌ Error during health check:', err);
        process.exit(1);
    }
}

checkAll();
