const pool = require('../backend/db');
const bcrypt = require('bcryptjs');

async function verifyPassword() {
    try {
        const [rows] = await pool.execute("SELECT email, password_hash FROM users WHERE email = 'admin_1@redbot.com'");
        if (rows.length === 0) {
            console.log('User admin_1@redbot.com not found');
            process.exit(0);
        }

        const user = rows[0];
        const password = 'password123';
        const isMatch = await bcrypt.compare(password, user.password_hash);
        
        console.log(`Email: ${user.email}`);
        console.log(`Hash stored: ${user.password_hash}`);
        console.log(`Password tested: ${password}`);
        console.log(`Match? ${isMatch ? '✅ YES' : '❌ NO'}`);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

verifyPassword();
