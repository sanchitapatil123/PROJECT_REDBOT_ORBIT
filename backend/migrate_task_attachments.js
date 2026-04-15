const pool = require('./db');

async function migrate() {
    try {
        console.log('Migrating tasks table to support attachments...');
        
        const [columns] = await pool.execute("SHOW COLUMNS FROM tasks");
        const columnNames = columns.map(c => c.Field);

        if (!columnNames.includes('attachment_url')) {
            await pool.execute("ALTER TABLE tasks ADD COLUMN attachment_url TEXT DEFAULT NULL");
            console.log('Added attachment_url column');
        }
        
        if (!columnNames.includes('attachment_type')) {
            await pool.execute("ALTER TABLE tasks ADD COLUMN attachment_type VARCHAR(50) DEFAULT 'file'");
            console.log('Added attachment_type column');
        }

        console.log('Migration complete!');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
