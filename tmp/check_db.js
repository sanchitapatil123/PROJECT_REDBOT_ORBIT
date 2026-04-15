const pool = require('../backend/db');

async function checkSchema() {
    try {
        const [rows] = await pool.execute("DESCRIBE users");
        console.log('--- USERS TABLE SCHEMA ---');
        console.table(rows);
        
        const [data] = await pool.execute("SELECT email, password_hash, LENGTH(password_hash) as len FROM users LIMIT 1");
        console.log('\n--- SAMPLE DATA ---');
        console.log(data[0]);

        if (data[0] && data[0].len < 60) {
            console.log('\n⚠️ WARNING: password_hash column might be too short for Bcrypt hashes!');
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkSchema();
