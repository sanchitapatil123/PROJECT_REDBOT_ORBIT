const path = require('path');
const pool = require(path.join(__dirname, '../backend/db'));

async function checkUsers() {
    try {
        const [users] = await pool.execute('SELECT email, password_hash FROM users');
        console.log('Current users and their hashed passwords:');
        users.forEach(u => console.log(`- ${u.email}: ${u.password_hash}`));
        process.exit(0);
    } catch (err) {
        console.error('Error checking users:', err);
        process.exit(1);
    }
}

checkUsers();
