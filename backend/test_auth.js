const pool = require('./db');
const bcrypt = require('bcryptjs');

async function verify() {
    try {
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', ['intern_1@redbot.com']);
        if (users.length === 0) {
            console.log('User not found');
            process.exit(0);
        }

        const user = users[0];
        const pass = 'password123';
        const match = await bcrypt.compare(pass, user.password_hash);
        
        console.log(`Email: ${user.email}`);
        console.log(`Hash in DB: ${user.password_hash}`);
        console.log(`Password: ${pass}`);
        console.log(`Match? ${match ? 'YES' : 'NO'}`);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

verify();
