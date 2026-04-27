const mysql = require('mysql2/promise');
require('dotenv').config();

async function check() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        const [tables] = await connection.query('SHOW TABLES');
        console.log('Tables:', tables);
        
        for (const table of tables) {
            const tableName = Object.values(table)[0];
            const [cols] = await connection.query(`DESCRIBE ${tableName}`);
            console.log(`\n--- ${tableName} ---`);
            console.log(JSON.stringify(cols, null, 2));
        }
    } catch (err) {
        console.error(err);
    } finally {
        await connection.end();
    }
}

check();
