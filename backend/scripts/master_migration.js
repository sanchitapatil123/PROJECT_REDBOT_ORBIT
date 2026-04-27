const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
    });

    try {
        console.log('Starting master migration...');

        // 1. activity_logs
        console.log('Syncing activity_logs...');
        const logCols = ['email', 'panel_name', 'details'];
        for (const col of logCols) {
            try {
                const type = col === 'details' ? 'TEXT' : 'VARCHAR(255)';
                await connection.query(`ALTER TABLE activity_logs ADD COLUMN ${col} ${type}`);
                console.log(`Added ${col} to activity_logs`);
            } catch (e) {
                console.log(`${col} likely already exists in activity_logs`);
            }
        }

        // 2. profiles
        console.log('Syncing profiles...');
        try {
            await connection.query(`ALTER TABLE profiles ADD COLUMN last_seen TIMESTAMP NULL`);
            console.log('Added last_seen to profiles');
        } catch (e) {
            console.log('last_seen likely already exists in profiles');
        }

        // 3. calendar_events
        console.log('Syncing calendar_events...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS calendar_events (
                id VARCHAR(36) PRIMARY KEY,
                user_id INT NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                start_time DATETIME NOT NULL,
                end_time DATETIME NOT NULL,
                type ENUM('meeting', 'task', 'reminder', 'leave') DEFAULT 'meeting',
                color VARCHAR(50) DEFAULT '#DC2626',
                is_all_day BOOLEAN DEFAULT FALSE,
                location VARCHAR(255),
                participants JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);
        
        const calCols = [
            { name: 'description', type: 'TEXT' },
            { name: 'type', type: "ENUM('meeting', 'task', 'reminder', 'leave') DEFAULT 'meeting'" },
            { name: 'color', type: "VARCHAR(50) DEFAULT '#DC2626'" },
            { name: 'is_all_day', type: 'BOOLEAN DEFAULT FALSE' },
            { name: 'location', type: 'VARCHAR(255)' },
            { name: 'participants', type: 'JSON' }
        ];
        for (const col of calCols) {
            try {
                await connection.query(`ALTER TABLE calendar_events ADD COLUMN ${col.name} ${col.type}`);
                console.log(`Added ${col.name} to calendar_events`);
            } catch (e) {
                console.log(`${col.name} likely already exists in calendar_events`);
            }
        }

        // 4. leaves
        console.log('Syncing leaves...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS leaves (
                id VARCHAR(36) PRIMARY KEY,
                user_id INT NOT NULL,
                leave_type VARCHAR(100) NOT NULL,
                start_date DATE NOT NULL,
                end_date DATE NOT NULL,
                reason TEXT,
                status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        console.log('Migration completed successfully!');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        await connection.end();
    }
}

migrate();
