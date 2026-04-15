const db = require('./db');

async function migrate() {
    try {
        console.log('Running database migrations...');
        
        try {
            await db.query(`ALTER TABLE profiles ADD COLUMN banner_url TEXT AFTER avatar_url`);
            console.log('Added banner_url to profiles');
        } catch(e) { console.log('banner_url might already exist'); }

        try {
            await db.query(`ALTER TABLE project_members ADD COLUMN role VARCHAR(50) DEFAULT 'member'`);
            console.log('Added role to project_members');
        } catch(e) { console.log('role might already exist on project_members'); }

        try {
            await db.query(`ALTER TABLE messages ADD COLUMN attachment_name VARCHAR(255) NULL`);
            console.log('Added attachment_name to messages');
        } catch(e) { console.log('attachment_name might already exist'); }

        try {
            await db.query(`ALTER TABLE messages MODIFY COLUMN content TEXT NULL`);
            console.log('Modified content in messages to be NULLable');
        } catch(e) { console.log('Failed to modify content in messages:', e.message); }

        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
