import db from './db.js';

// ล้างข้อมูลทดสอบเก่าก่อนรัน (ON DELETE CASCADE จะลบ pockets และ expenses ตามไปด้วย!)
db.exec('DELETE FROM users;');

// 1. สร้างผู้ใช้ทดสอบ 1 คน
const user = db.prepare(
  'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)'
).run('ช่างเอ', 'demo@changchui.com', 'temp_hash');

const userId = user.lastInsertRowid;

// 2. สร้างกระเป๋า 3 แบบ (ตั้งงบ / ไม่ตั้งงบ NULL / ตั้งงบแต่ยังไม่มีรายจ่าย)
const insertPocket = db.prepare(
  'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES (?, ?, ?, ?)'
);

const p1 = insertPocket.run(userId, 'งานโครงสร้าง', 'blue', 350000); // ตั้งงบ 350,000
const p2 = insertPocket.run(userId, 'งานตกแต่ง', 'purple', null);    // ไม่ตั้งงบ (NULL)
const p3 = insertPocket.run(userId, 'ค่าแรงช่าง', 'green', 180000);  // ตั้งงบ แต่ยังไม่มีรายจ่าย

// 3. เพิ่มรายจ่ายลงในกระเป๋าที่ 1 และ 2 (กระเป๋าที่ 3 ปล่อยว่างไว้ทดสอบ LEFT JOIN!)
const insertExpense = db.prepare(
  'INSERT INTO expenses (pocket_id, title, vendor, amount, date) VALUES (?, ?, ?, ?, ?)'
);

insertExpense.run(p1.lastInsertRowid, 'ปูนซีเมนต์ 200 ถุง', 'ร้านไทยวัสดุ', 27000, '2026-12-09');
insertExpense.run(p1.lastInsertRowid, 'เหล็กเส้น 12 มม.', 'ร้านสหกิจ', 85000, '2026-12-10');
insertExpense.run(p2.lastInsertRowid, 'สีทาภายใน 5 ถัง', 'โฮมโปร', 48500, '2026-12-12');

// 4. รันสูตรหัวใจของ ChangChui: LEFT JOIN + COALESCE(SUM) + GROUP BY
const rows = db.prepare(`
  SELECT
    p.id,
    p.name,
    p.budget_limit,
    COUNT(e.id) AS expense_count,
    COALESCE(SUM(e.amount), 0) AS total_spent
  FROM pockets p
  LEFT JOIN expenses e ON e.pocket_id = p.id
  WHERE p.user_id = ?
  GROUP BY p.id
  ORDER BY p.id ASC
`).all(userId);

// 5. ใช้ JS .map() คำนวณ "งบคงเหลือ" ของแต่ละกระเป๋า
const summary = rows.map((p) => ({
  กระเป๋า: p.name,
  จำนวนรายการ: p.expense_count,
  งบที่ตั้งไว้: p.budget_limit === null ? 'ไม่จำกัดงบ' : p.budget_limit,
  ใช้จ่ายสะสม: p.total_spent,
  คงเหลือ: p.budget_limit === null ? '-' : p.budget_limit - p.total_spent,
}));

console.table(summary);