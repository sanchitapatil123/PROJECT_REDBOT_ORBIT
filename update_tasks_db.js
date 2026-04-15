const pool = require('./backend/db');

async function run() {
    try {
        console.log("Checking and altering tasks table...");
        try {
            await pool.execute('ALTER TABLE tasks ADD COLUMN emergency BOOLEAN DEFAULT FALSE');
            console.log("Added emergency column");
        } catch(e) {
            if (e.code === 'ER_DUP_FIELDNAME') console.log("emergency column already exists");
            else throw e;
        }

        try {
            await pool.execute('ALTER TABLE tasks ADD COLUMN allocated_time_minutes INT DEFAULT NULL');
            console.log("Added allocated_time_minutes column");
        } catch(e) {
            if (e.code === 'ER_DUP_FIELDNAME') console.log("allocated_time_minutes column already exists");
            else throw e;
        }

        console.log("Tasks schema update complete.");
        process.exit(0);
    } catch(err) {
        console.error("Migration failed:", err);
        process.exit(1);
    }
}
run();
