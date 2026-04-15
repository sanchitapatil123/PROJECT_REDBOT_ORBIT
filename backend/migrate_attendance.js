const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    let c;
    try {
        c = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Migrating attendance table...');
        
        try { await c.query("ALTER TABLE attendance ADD COLUMN break_start_time TIMESTAMP NULL"); } catch(e) { console.log(e.message) }
        try { await c.query("ALTER TABLE attendance ADD COLUMN break_end_time TIMESTAMP NULL"); } catch(e) { console.log(e.message) }
        try { await c.query("ALTER TABLE attendance ADD COLUMN total_break_duration INT DEFAULT 0"); } catch(e) { console.log(e.message) }
        try { await c.query("ALTER TABLE attendance MODIFY COLUMN status ENUM('present', 'absent', 'on_leave', 'checked_in', 'on_break', 'not_checked_in') DEFAULT 'not_checked_in'"); } catch(e) { console.log(e.message) }

        console.log('Migration completed.');
    } catch (e) {
        console.error('Migration failed:', e);
    } finally {
        if (c) await c.end();
    }
}
migrate();
