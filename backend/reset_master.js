const pool = require('./db');
const bcrypt = require('bcryptjs');

async function resetPassword() {
  const email = 'admin_123@redbot.com';
  const password = 'password123';
  const hashedPassword = await bcrypt.hash(password, 10);
  
  try {
    const [existing] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [hashedPassword, email]);
      console.log('Password updated for existing user:', email);
    } else {
      const userId = require('crypto').randomUUID();
      await pool.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [userId, email, hashedPassword]);
      await pool.execute('INSERT INTO profiles (id, user_id, full_name) VALUES (UUID(), ?, ?)', [userId, 'Master Admin']);
      await pool.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [userId, 'admin']);
      console.log('Created new master user:', email);
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    process.exit();
  }
}

resetPassword();
