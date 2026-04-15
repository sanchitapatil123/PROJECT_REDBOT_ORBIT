const mysql = require('mysql2/promise');
require('dotenv').config();

async function getUsers() {
    let c;
    try {
        c = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });
        
        const [rows] = await c.query('SELECT u.email, r.role FROM users u JOIN user_roles r ON u.id = r.user_id');
        console.log(rows);
    } catch (err) {
        console.error(err);
    } finally {
        if (c) await c.end();
    }
}

getUsers();
