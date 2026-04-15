const db = require('./db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        const sqlPath = path.join(__dirname, '../database/init_phases_and_messages.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        console.log('Executing full migration script...');
        await db.query(sql);
        
        console.log('✅ Database migration successful!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Migration failed:', err);
        process.exit(1);
    }
}

runMigration();
