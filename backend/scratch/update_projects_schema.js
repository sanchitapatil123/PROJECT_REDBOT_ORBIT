const pool = require('../db');
async function update() {
    try {
        console.log('--- Updating projects table schema ---');
        
        const [columns] = await pool.query('DESCRIBE projects');
        const columnNames = columns.map(c => c.Field);
        
        if (!columnNames.includes('team_id')) {
            console.log('Adding team_id...');
            await pool.query('ALTER TABLE projects ADD COLUMN team_id varchar(36) NULL AFTER user_id');
        }
        
        if (!columnNames.includes('start_date')) {
            console.log('Adding start_date...');
            await pool.query('ALTER TABLE projects ADD COLUMN start_date varchar(50) NULL AFTER team_id');
        }
        
        if (!columnNames.includes('end_date')) {
            console.log('Adding end_date...');
            await pool.query('ALTER TABLE projects ADD COLUMN end_date varchar(50) NULL AFTER start_date');
        }

        console.log('✅ Schema synchronization complete.');
        process.exit(0);
    } catch (e) {
        console.error('❌ Schema update failed:', e);
        process.exit(1);
    }
}
update();
