const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    let connection;
    try {
        console.log('--- Migrating Tasks Table for Timers and Attachments ---');
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        const columnsToAdd = [
            'ALTER TABLE tasks ADD COLUMN emergency BOOLEAN DEFAULT FALSE',
            'ALTER TABLE tasks ADD COLUMN start_date DATETIME NULL',
            'ALTER TABLE tasks ADD COLUMN end_date DATETIME NULL',
            'ALTER TABLE tasks ADD COLUMN timer_days INT DEFAULT 0',
            'ALTER TABLE tasks ADD COLUMN timer_hours INT DEFAULT 0',
            'ALTER TABLE tasks ADD COLUMN timer_minutes INT DEFAULT 0',
            'ALTER TABLE tasks ADD COLUMN timer_seconds INT DEFAULT 0',
            'ALTER TABLE tasks ADD COLUMN attachment_url TEXT NULL',
            'ALTER TABLE tasks ADD COLUMN attachment_type VARCHAR(50) DEFAULT "file"',
            'ALTER TABLE tasks ADD COLUMN switch_reason TEXT NULL',
            'ALTER TABLE tasks ADD COLUMN quit_reason TEXT NULL',
            'ALTER TABLE tasks ADD COLUMN time_up_reason TEXT NULL'
        ];

        for (const sql of columnsToAdd) {
            try {
                await connection.query(sql);
                console.log(`Executed: ${sql}`);
            } catch (err) {
                console.log(`Note: skipping ${sql.split(' ').pop()} (already exists or error: ${err.code})`);
            }
        }

        console.log('✅ Migration Successful!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Migration Failed:', err);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

migrate();
