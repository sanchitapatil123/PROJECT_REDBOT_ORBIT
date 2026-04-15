const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true
});

// Test connection
pool.getConnection()
    .then(async (conn) => {
        const [db] = await conn.query('SELECT DATABASE() as name');
        console.log(`\n✅ The database connected succesfully ${db[0].name}`);
        conn.release();
    })
    .catch(err => {
        console.error('\n❌ Database Connection Failed:', err.message);
    });

module.exports = pool;
