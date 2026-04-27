const db = require('../backend/db');

async function runMigration() {
    try {
        console.log('--- STARTING DATABASE MIGRATION ---');

        // 1. Create Messages Table
        console.log('Building Messages table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS messages (
                id VARCHAR(36) PRIMARY KEY,
                sender_id VARCHAR(36) NOT NULL,
                recipient_id VARCHAR(36) NULL,
                team_id VARCHAR(36) NULL,
                content TEXT,
                type ENUM('text', 'file', 'image', 'system') DEFAULT 'text',
                attachment_url TEXT NULL,
                attachment_name VARCHAR(255) NULL,
                is_saved BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
            )
        `);

        // 2. Create Project Phases
        console.log('Building Project Phases table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_phases (
                id VARCHAR(36) PRIMARY KEY,
                project_id VARCHAR(36) NOT NULL,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                assignee_id VARCHAR(36) NULL,
                start_period VARCHAR(50),
                end_period VARCHAR(50),
                status ENUM('pending', 'active', 'done') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        // 3. Create Phase Assignees
        console.log('Building Phase Assignees table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_phase_assignees (
                project_id VARCHAR(36) NOT NULL,
                phase_id VARCHAR(36) NOT NULL,
                user_id VARCHAR(36) NOT NULL,
                PRIMARY KEY (phase_id, user_id),
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY (phase_id) REFERENCES project_phases(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 4. Update Profiles (Add banner_url if missing)
        console.log('Checking Profiles schema...');
        const [columns] = await db.query("SHOW COLUMNS FROM profiles LIKE 'banner_url'");
        if (columns.length === 0) {
            console.log('Adding banner_url to profiles...');
            await db.query("ALTER TABLE profiles ADD COLUMN banner_url TEXT AFTER avatar_url");
        }

        // 5. Update Project Members (Add role if missing)
        console.log('Checking Project Members schema...');
        const [pmColumns] = await db.query("SHOW COLUMNS FROM project_members LIKE 'role'");
        if (pmColumns.length === 0) {
            console.log('Adding role to project_members...');
            await db.query("ALTER TABLE project_members ADD COLUMN role VARCHAR(50) DEFAULT 'member'");
        }

        console.log('--- MIGRATION COMPLETED SUCCESSFULLY ---');
        process.exit(0);
    } catch (err) {
        console.error('--- MIGRATION FAILED ---');
        console.error(err);
        process.exit(1);
    }
}

runMigration();
