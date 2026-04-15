const path = require('path');
const pool = require(path.join(__dirname, '../backend/db'));

async function checkSchema() {
    try {
        const [columns] = await pool.execute('DESCRIBE user_roles');
        console.log('user_roles columns:');
        columns.forEach(c => console.log(`- ${c.Field}: ${c.Type}`));
        
        const [roles] = await pool.execute('SELECT DISTINCT role FROM user_roles');
        console.log('\nDistinct roles in DB:');
        roles.forEach(r => console.log(`- ${r.role}`));
        
        process.exit(0);
    } catch (err) {
        console.error('Error checking schema:', err);
        process.exit(1);
    }
}

checkSchema();
