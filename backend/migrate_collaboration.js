const pool = require('./db');

async function migrate() {
    console.log('--- STARTING COLLABORATION SUITE MIGRATION ---');

    try {
        const connection = await pool.getConnection();

        // 1. Add last_seen to profiles
        try {
            await connection.execute('ALTER TABLE profiles ADD COLUMN last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
            console.log('✅ Added last_seen to profiles');
        } catch (e) { console.log('ℹ️ last_seen already exists or error:', e.message); }

        // 2. Add is_read and team_id to messages
        try {
            await connection.execute('ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT 0');
            await connection.execute('ALTER TABLE messages ADD COLUMN team_id VARCHAR(36) NULL');
            console.log('✅ Updated messages table');
        } catch (e) { console.log('ℹ️ messages updates already exist or error:', e.message); }

        // 3. Create project_sub_phases
        try {
            await connection.execute(`
                CREATE TABLE IF NOT EXISTS project_sub_phases (
                    id VARCHAR(36) PRIMARY KEY,
                    phase_id VARCHAR(36) NOT NULL,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    start_date DATETIME,
                    end_date DATETIME,
                    assignee_id VARCHAR(36),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (phase_id) REFERENCES project_phases(id) ON DELETE CASCADE,
                    FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL
                )
            `);
            console.log('✅ Created project_sub_phases table');
        } catch (e) { console.log('❌ Failed to create sub_phases:', e.message); }

        connection.release();
        console.log('--- MIGRATION COMPLETED ---');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
