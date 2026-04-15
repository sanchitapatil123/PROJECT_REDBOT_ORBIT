const mysql = require('mysql2/promise');
require('dotenv').config();

async function fix() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        console.log('Fixing user_roles ENUM...');
        await connection.execute("ALTER TABLE user_roles MODIFY COLUMN role ENUM('admin', 'team_leader', 'senior', 'junior', 'intern') DEFAULT 'intern'");
        console.log('ENUM fixed successfully.');
    } catch (err) {
        console.error('Failed to fix ENUM:', err);
    } finally {
        await connection.end();
        process.exit(0);
    }
}

fix();
