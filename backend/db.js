import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// 1. เปิด/สร้างไฟล์ฐานข้อมูล changchui.db ในโฟลเดอร์ backend/
const dbPath = fileURLToPath(new URL('./changchui.db', import.meta.url));
const db = new DatabaseSync(dbPath);

// 2. เปิดกฎ Foreign Key (จำเป็นมากสำหรับ SQLite)
db.exec('PRAGMA foreign_keys = ON;');

// 3. ตี 3 ตารางหลัก: users → pockets → expenses
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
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

// 4. ส่งออกตัวเชื่อม db ให้ไฟล์อื่น (เช่น Express API) import ไปใช้ต่อ
export default db;