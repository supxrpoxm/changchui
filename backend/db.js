import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('กรุณาตั้งค่า DATABASE_URL ในไฟล์ .env ก่อนเริ่มใช้งาน');
}

// ถ้าต่อ Docker ในเครื่อง (localhost) ไม่ต้องใช้ SSL | ถ้าต่อ Cloud (Neon) เปิด SSL อัตโนมัติ!
const isLocal =
  process.env.DATABASE_URL.includes('localhost') ||
  process.env.DATABASE_URL.includes('127.0.0.1');

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

// ฟังก์ชันสร้าง 3 ตาราง + ใส่บัญชี Demo บน PostgreSQL (เรียกครั้งเดียวตอนสตาร์ท Server)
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

  await seedDemoAccounts();
};

const seedDemoAccounts = async () => {
  // 1. บัญชี Demo Admin
  const adminCheck = await pool.query('SELECT id FROM users WHERE email = $1', ['admin@changchui.com']);
  if (adminCheck.rows.length === 0) {
    await pool.query(
      'INSERT INTO users (name, email, password_hash, role, is_active) VALUES ($1, $2, $3, $4, TRUE)',
      ['แอดมินช่างชุ่ย', 'admin@changchui.com', bcrypt.hashSync('admin1234', 10), 'admin']
    );
  }

  // 2. บัญชี Demo User + กระเป๋างบก่อสร้าง 4 สถานะ
  const userCheck = await pool.query('SELECT id FROM users WHERE email = $1', ['user@changchui.com']);
  if (userCheck.rows.length === 0) {
    const userRes = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, is_active) VALUES ($1, $2, $3, $4, TRUE) RETURNING id',
      ['ช่างเอ (โครงการบ้าน 2 ชั้น)', 'user@changchui.com', bcrypt.hashSync('demo1234', 10), 'user']
    );
    const demoUserId = userRes.rows[0].id;

    const addPocket = async (name, color, limit) => {
      const r = await pool.query(
        'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES ($1, $2, $3, $4) RETURNING id',
        [demoUserId, name, color, limit]
      );
      return r.rows[0].id;
    };

    const addExpense = (pocketId, title, vendor, amount, date, note) =>
      pool.query(
        'INSERT INTO expenses (pocket_id, title, vendor, amount, date, note) VALUES ($1, $2, $3, $4, $5, $6)',
        [pocketId, title, vendor, amount, date, note]
      );

    const p1 = await addPocket('งานโครงสร้าง', 'emerald', 350000);
    await addExpense(p1, 'เหล็กเส้นข้ออ้อย 12 มม.', 'ร้านสหกิจวัสดุก่อสร้าง', 98000, '2026-12-15', 'ส่งงวดที่ 2');
    await addExpense(p1, 'ปูนซีเมนต์ 200 ถุง', 'ร้านไทยวัสดุ', 85000, '2026-12-12', 'ปูนโครงสร้าง');
    await addExpense(p1, 'ทรายหยาบ + หินคลุก 10 คิว', 'ท่าทรายลุงสม', 27000, '2026-12-09', '');

    const p2 = await addPocket('ค่าแรงช่าง', 'amber', 180000);
    await addExpense(p2, 'ค่าแรงงวดที่ 1 (ฐานราก-เสา)', 'ทีมช่างสมชาย', 95000, '2026-12-10', 'ตรวจรับงานแล้ว');
    await addExpense(p2, 'ค่าแรงงวดที่ 2 (คาน-พื้นชั้น 2)', 'ทีมช่างสมชาย', 63000, '2026-12-16', '');

    const p3 = await addPocket('ระบบไฟฟ้า-ประปา', 'rose', 150000);
    await addExpense(p3, 'สายไฟ + ตู้คอนซูมเมอร์ + เบรกเกอร์', 'ร้านไฟฟ้ารุ่งเรือง', 110000, '2026-12-14', 'อัปเกรดสายเมน');
    await addExpense(p3, 'ท่อ PVC + ปั๊มน้ำ + ถังสำรอง', 'โฮมโปร', 55000, '2026-12-17', 'เพิ่มปั๊มแรงดันคงที่');

    const p4 = await addPocket('งานตกแต่ง / จิปาถะ', 'purple', null);
    await addExpense(p4, 'สีทาภายในกึ่งเงา 5 ถัง', 'โฮมโปร', 32500, '2026-12-15', 'สีขาวควันบุหรี่');
    await addExpense(p4, 'ค่าขนส่ง + อุปกรณ์หน้างานจิปาถะ', 'ร้านวัสดุปากซอย', 16000, '2026-12-18', '');
  }
};

export default pool;