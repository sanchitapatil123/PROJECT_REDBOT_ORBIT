const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateDb() {
    let connection;
    try {
        console.log('Connecting to MySQL...');
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Fetching existing columns...');
        const [columns] = await connection.query('SHOW COLUMNS FROM tasks');
        const columnNames = columns.map(c => c.Field);

        const newColumns = [
            { name: 'start_date', type: 'DATETIME NULL' },
            { name: 'end_date', type: 'DATETIME NULL' },
            { name: 'timer_days', type: 'INT DEFAULT 0' },
            { name: 'timer_hours', type: 'INT DEFAULT 0' },
            { name: 'timer_minutes', type: 'INT DEFAULT 0' },
            { name: 'timer_seconds', type: 'INT DEFAULT 0' },
            { name: 'quit_reason', type: 'TEXT NULL' },
            { name: 'switch_reason', type: 'TEXT NULL' },
            { name: 'time_up_reason', type: 'TEXT NULL' }
        ];

        for (const col of newColumns) {
            if (!columnNames.includes(col.name)) {
                console.log(`Adding column: ${col.name}`);
                await connection.query(`ALTER TABLE tasks ADD COLUMN ${col.name} ${col.type}`);
            } else {
                console.log(`Column already exists: ${col.name}`);
            }
        }

        console.log('Updating status column type...');
        await connection.query('ALTER TABLE tasks MODIFY COLUMN status VARCHAR(50) DEFAULT "pending"');

        console.log('Database update successful!');
        process.exit(0);
    } catch (err) {
        console.error('Update failed:', err);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

updateDb();
