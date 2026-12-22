import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from './db.js';
dotenv.config();
try {
  const name = process.env.ADMIN_NAME || 'Portal Admin';
  const email = process.env.ADMIN_EMAIL || 'admin@wanderly.com';
  const password = process.env.ADMIN_PASSWORD || 'ChangeThisAdmin123!';
  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    `INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')
     ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash), role='admin'`,
    [name, email, hash]
  );
  console.log(`Admin account ready: ${email}`);
} catch (err) {
  console.error('Admin seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
