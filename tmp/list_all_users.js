const path = require('path');
const pool = require(path.join(__dirname, '../backend/db'));

async function listUsers() {
    try {
        const [users] = await pool.execute(`
            SELECT u.email, r.role, p.full_name 
            FROM users u
            JOIN user_roles r ON u.id = r.user_id
            JOIN profiles p ON u.id = p.user_id
        `);
        console.log('--- Current Users in Database ---');
        users.forEach(u => console.log(`- [${u.role.toUpperCase()}] ${u.email} (Name: ${u.full_name})`));
        process.exit(0);
    } catch (err) {
        console.error('Error listing users:', err);
        process.exit(1);
    }
}

listUsers();
