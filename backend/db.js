import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

// 1. เปิด/สร้างไฟล์ฐานข้อมูล changchui.db ในโฟลเดอร์ backend/
const dbPath = fileURLToPath(new URL('./changchui.db', import.meta.url));
const db = new DatabaseSync(dbPath);

// 2. เปิดกฎ Foreign Key (จำเป็นมากสำหรับ SQLite)
db.exec('PRAGMA foreign_keys = ON;');

// 3. ตี 3 ตารางหลัก: users (รองรับ RBAC) → pockets → expenses
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at    TEXT    DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pockets (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL,
    name         TEXT    NOT NULL,
    color        TEXT    DEFAULT 'blue',
    budget_limit REAL    NULL,
    created_at   TEXT    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    pocket_id  INTEGER NOT NULL,
    title      TEXT    NOT NULL,
    vendor     TEXT    DEFAULT '',
    amount     REAL    NOT NULL CHECK (amount > 0),
    date       TEXT    NOT NULL,
    note       TEXT    DEFAULT '',
    created_at TEXT    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pocket_id) REFERENCES pockets(id) ON DELETE CASCADE
  );
`);

// 4. Safe Migration: กรณีเครื่องมี changchui.db เวอร์ชันเก่า (ก่อนมี role / is_active) ให้เพิ่มคอลัมน์ให้อัตโนมัติ
const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userCols.includes('role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
}
if (!userCols.includes('is_active')) {
  db.exec('ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1');
}

// 5. Seed บัญชี Demo (Admin + User พร้อมกระเป๋างบก่อสร้างตัวอย่าง 4 สถานะ) เฉพาะตอนที่ยังไม่มี
const seedDemoAccounts = () => {
  // 5.1 บัญชี Demo Admin
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@changchui.com');
  if (!existingAdmin) {
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)'
    ).run('แอดมินช่างชุ่ย', 'admin@changchui.com', bcrypt.hashSync('admin1234', 10), 'admin');
  }

  // 5.2 บัญชี Demo User (ช่าง/เจ้าของบ้าน) + ตัวอย่างกระเป๋าครบ 4 สถานะ
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('user@changchui.com');
  if (!existingUser) {
    const res = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)'
    ).run('ช่างเอ (โครงการบ้าน 2 ชั้น)', 'user@changchui.com', bcrypt.hashSync('demo1234', 10), 'user');

    const demoUserId = Number(res.lastInsertRowid);
    const insertPocket = db.prepare(
      'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES (?, ?, ?, ?)'
    );
    const insertExpense = db.prepare(
      'INSERT INTO expenses (pocket_id, title, vendor, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)'
    );

    // กระเป๋า 1: ปกติ (60% — Safe)
    const p1 = Number(insertPocket.run(demoUserId, 'งานโครงสร้าง', 'emerald', 350000).lastInsertRowid);
    insertExpense.run(p1, 'เหล็กเส้นข้ออ้อย 12 มม.', 'ร้านสหกิจวัสดุก่อสร้าง', 98000, '2026-12-15', 'ส่งงวดที่ 2');
    insertExpense.run(p1, 'ปูนซีเมนต์ 200 ถุง', 'ร้านไทยวัสดุ', 85000, '2026-12-12', 'ปูนโครงสร้าง');
    insertExpense.run(p1, 'ทรายหยาบ + หินคลุก 10 คิว', 'ท่าทรายลุงสม', 27000, '2026-12-09', '');

    // กระเป๋า 2: ใกล้เต็ม (88% — Warning)
    const p2 = Number(insertPocket.run(demoUserId, 'ค่าแรงช่าง', 'amber', 180000).lastInsertRowid);
    insertExpense.run(p2, 'ค่าแรงงวดที่ 1 (ฐานราก-เสา)', 'ทีมช่างสมชาย', 95000, '2026-12-10', 'ตรวจรับงานแล้ว');
    insertExpense.run(p2, 'ค่าแรงงวดที่ 2 (คาน-พื้นชั้น 2)', 'ทีมช่างสมชาย', 63000, '2026-12-16', '');

    // กระเป๋า 3: เกินงบ (110% — Over Budget)
    const p3 = Number(insertPocket.run(demoUserId, 'ระบบไฟฟ้า-ประปา', 'rose', 150000).lastInsertRowid);
    insertExpense.run(p3, 'สายไฟ + ตู้คอนซูมเมอร์ + เบรกเกอร์', 'ร้านไฟฟ้ารุ่งเรือง', 110000, '2026-12-14', 'อัปเกรดสายเมน');
    insertExpense.run(p3, 'ท่อ PVC + ปั๊มน้ำ + ถังสำรอง', 'โฮมโปร', 55000, '2026-12-17', 'เพิ่มปั๊มแรงดันคงที่');

    // กระเป๋า 4: ไม่ตั้งงบ (NULL — Unlimited สะสมยอดอย่างเดียว)
    const p4 = Number(insertPocket.run(demoUserId, 'งานตกแต่ง / จิปาถะ', 'purple', null).lastInsertRowid);
    insertExpense.run(p4, 'สีทาภายในกึ่งเงา 5 ถัง', 'โฮมโปร', 32500, '2026-12-15', 'สีขาวควันบุหรี่');
    insertExpense.run(p4, 'ค่าขนส่ง + อุปกรณ์หน้างานจิปาถะ', 'ร้านวัสดุปากซอย', 16000, '2026-12-18', '');
  }
};

seedDemoAccounts();

export default db;
