const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixDb() {
    let c;
    try {
        c = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });
        
        console.log('Fixing course_progress table...');
        try {
            await c.query("ALTER TABLE course_progress ADD COLUMN status ENUM('not_started', 'in_progress', 'completed') DEFAULT 'not_started'");
            console.log("Added 'status' column to course_progress.");
        } catch (e) {
            console.log("Status column might already exist or error:", e.message);
        }

        console.log('Fix complete.');
    } catch (err) {
        console.error('Connection failed:', err);
    } finally {
        if (c) await c.end();
    }
}

fixDb();
