const pool = require('../db');

async function checkSchema() {
    try {
        const [rows] = await pool.query('DESCRIBE users');
        console.log('--- users table ---');
        console.table(rows);

        const [projectRows] = await pool.query('DESCRIBE projects');
        console.log('--- projects table ---');
        console.table(projectRows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkSchema();
