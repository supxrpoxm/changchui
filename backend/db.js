import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('กรุณาตั้งค่า DATABASE_URL ในไฟล์ .env ก่อนเริ่มใช้งาน');
}

// ถ้าต่อ Docker ในเครื่อง (localhost) ไม่ต้องใช้ SSL | ถ้าต่อ Cloud (Neon) เปิด SSL อัตโนมัติ
const isLocal =
  process.env.DATABASE_URL.includes('localhost') ||
  process.env.DATABASE_URL.includes('127.0.0.1');

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

// สร้างตารางหลัก 3 ตาราง + ตั้งค่าบัญชี Admin จริงผ่าน Environment Variables เท่านั้น (ไม่ฮาร์ดโค้ดรหัสผ่าน!)
export const initDb = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      is_active     BOOLEAN NOT NULL DEFAULT TRUE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pockets (
      id           SERIAL PRIMARY KEY,
      user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name         TEXT NOT NULL,
      color        TEXT DEFAULT 'emerald',
      budget_limit DOUBLE PRECISION NULL,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id         SERIAL PRIMARY KEY,
      pocket_id  INTEGER NOT NULL REFERENCES pockets(id) ON DELETE CASCADE,
      title      TEXT NOT NULL,
      vendor     TEXT DEFAULT '',
      amount     DOUBLE PRECISION NOT NULL CHECK (amount > 0),
      date       TEXT NOT NULL,
      note       TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await bootstrapAdminFromEnv();
};

// Production Security: สร้างหรืออัปเกรดบัญชี Admin จากตัวแปรลับใน .env / Render เท่านั้น
const bootstrapAdminFromEnv = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!adminEmail) return;

  const existing = await pool.query('SELECT id, role, is_active FROM users WHERE email = $1', [adminEmail]);

  if (existing.rows.length > 0) {
    // ถ้าเจ้าของบัญชีสมัครไว้แล้ว อัปเกรดสิทธิ์เป็น admin ให้ทันที
    if (existing.rows[0].role !== 'admin' || !existing.rows[0].is_active) {
      await pool.query(
        "UPDATE users SET role = 'admin', is_active = TRUE WHERE id = $1",
        [existing.rows[0].id]
      );
      console.log(`🛡️ Promoted ${adminEmail} to admin`);
    }
    return;
  }

  // ถ้ายังไม่มีบัญชีนี้ในระบบ และตั้ง ADMIN_PASSWORD ไว้ → สร้างบัญชีแอดมินเริ่มต้นให้ทันที
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return;

  const adminName = (process.env.ADMIN_NAME || 'ผู้ดูแลระบบ ChangChui').trim();
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role, is_active) VALUES ($1, $2, $3, 'admin', TRUE)",
    [adminName, adminEmail, bcrypt.hashSync(adminPassword, 10)]
  );
  console.log(`🛡️ Bootstrapped initial admin account: ${adminEmail}`);
};

export default pool;
