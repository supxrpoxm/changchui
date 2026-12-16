import express from 'express';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

// เช็กว่ากระเป๋านี้มีอยู่จริงและเป็นของ user ที่ล็อกอินอยู่
const findOwnedPocket = (pocketId, userId) => {
  return db.prepare('SELECT * FROM pockets WHERE id = ? AND user_id = ?').get(pocketId, userId);
};

// เช็กว่ารายจ่ายนี้อยู่ในกระเป๋าของ user ที่ล็อกอินอยู่จริง (JOIN 2 ตาราง!)
const findOwnedExpense = (expenseId, userId) => {
  return db.prepare(`
    SELECT e.*
    FROM expenses e
    JOIN pockets p ON e.pocket_id = p.id
    WHERE e.id = ? AND p.user_id = ?
  `).get(expenseId, userId);
};

// 1. ดูรายจ่ายทั้งหมดในกระเป๋านั้น (+ รองรับค้นหา ?search=): GET /api/pockets/:pocketId/expenses
router.get('/pockets/:pocketId/expenses', (req, res) => {
  const pocket = findOwnedPocket(req.params.pocketId, req.user.id);
  if (!pocket) {
    return res.status(404).json({ error: 'ไม่พบกระเป๋านี้' });
  }

  // คำนวณยอดใช้จ่ายสะสมทั้งหมดของกระเป๋านี้
  const { total_spent } = db.prepare(
    'SELECT COALESCE(SUM(amount), 0) AS total_spent FROM expenses WHERE pocket_id = ?'
  ).get(pocket.id);

  // ค้นหาตามชื่อรายการหรือร้านค้า (ถ้าส่ง ?search= มา)
  const search = (req.query.search || '').trim();
  let expenses;

  if (search) {
    const keyword = `%${search}%`;
    expenses = db.prepare(`
      SELECT * FROM expenses
      WHERE pocket_id = ? AND (title LIKE ? OR vendor LIKE ?)
      ORDER BY date DESC, id DESC
    `).all(pocket.id, keyword, keyword);
  } else {
    expenses = db.prepare(`
      SELECT * FROM expenses
      WHERE pocket_id = ?
      ORDER BY date DESC, id DESC
    `).all(pocket.id);
  }

  const hasLimit = pocket.budget_limit !== null;
  res.json({
    pocket: {
      ...pocket,
      total_spent,
      remaining_budget: hasLimit ? pocket.budget_limit - total_spent : null,
      percent_used: hasLimit ? Math.round((total_spent / pocket.budget_limit) * 100) : null,
    },
    expenses,
  });
});

// 2. เพิ่มรายจ่ายใหม่ลงในกระเป๋า: POST /api/pockets/:pocketId/expenses
router.post('/pockets/:pocketId/expenses', (req, res) => {
  const pocket = findOwnedPocket(req.params.pocketId, req.user.id);
  if (!pocket) {
    return res.status(404).json({ error: 'ไม่พบกระเป๋านี้' });
  }

  const { title, vendor = '', amount, date, note = '' } = req.body;
  const numAmount = Number(amount);

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อรายการ' });
  }
  if (Number.isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'จำนวนเงินต้องมากกว่า 0' });
  }

  // ถ้าไม่ได้ส่งวันที่มา ให้ใช้วันที่ปัจจุบัน (YYYY-MM-DD)
  const cleanDate = date || new Date().toISOString().slice(0, 10);

  const result = db.prepare(`
    INSERT INTO expenses (pocket_id, title, vendor, amount, date, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(pocket.id, title.trim(), vendor.trim(), numAmount, cleanDate, note.trim());

  const created = db.prepare('SELECT * FROM expenses WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json(created);
});

// 3. แก้ไขรายจ่าย: PUT /api/expenses/:id
router.put('/expenses/:id', (req, res) => {
  const existing = findOwnedExpense(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ error: 'ไม่พบรายการรายจ่ายนี้' });
  }

  const { title, vendor = '', amount, date, note = '' } = req.body;
  const numAmount = Number(amount);

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อรายการ' });
  }
  if (Number.isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'จำนวนเงินต้องมากกว่า 0' });
  }

  const cleanDate = date || existing.date;
  db.prepare(`
    UPDATE expenses
    SET title = ?, vendor = ?, amount = ?, date = ?, note = ?
    WHERE id = ?
  `).run(title.trim(), vendor.trim(), numAmount, cleanDate, note.trim(), existing.id);

  const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(existing.id);
  res.json(updated);
});

// 4. ลบรายจ่าย: DELETE /api/expenses/:id
router.delete('/expenses/:id', (req, res) => {
  const existing = findOwnedExpense(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ error: 'ไม่พบรายการรายจ่ายนี้' });
  }

  db.prepare('DELETE FROM expenses WHERE id = ?').run(existing.id);
  res.json({ deleted: true, id: existing.id });
});

export default router;