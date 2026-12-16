import express from 'express';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// วางยามเฝ้าประตูไว้บนสุดทีเดียว → ทุกเส้นในไฟล์นี้ต้องล็อกอินก่อนทั้งหมด!
router.use(requireAuth);

// ฟังก์ชันช่วยตรวจสอบวงเงินงบ (ปล่อยว่าง/null = ไม่ตั้งงบ, ถ้าใส่เลขต้อง > 0)
const parseBudgetLimit = (value) => {
  if (value === null || value === undefined || value === '') {
    return { valid: true, value: null };
  }
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) {
    return { valid: false, error: 'งบประมาณต้องเป็นตัวเลขที่มากกว่า 0 (หรือปล่อยว่างหากไม่ตั้งงบ)' };
  }
  return { valid: true, value: num };
};

// 1. ดูทุกกระเป๋าของผู้ใช้ + คำนวณยอดสะสมและคงเหลือ: GET /api/pockets
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT
      p.id,
      p.name,
      p.color,
      p.budget_limit,
      p.created_at,
      COUNT(e.id) AS expense_count,
      COALESCE(SUM(e.amount), 0) AS total_spent
    FROM pockets p
    LEFT JOIN expenses e ON e.pocket_id = p.id
    WHERE p.user_id = ?
    GROUP BY p.id
    ORDER BY p.id ASC
  `).all(req.user.id);

  const pockets = rows.map((p) => {
    const hasLimit = p.budget_limit !== null;
    return {
      ...p,
      remaining_budget: hasLimit ? p.budget_limit - p.total_spent : null,
      percent_used: hasLimit ? Math.round((p.total_spent / p.budget_limit) * 100) : null,
    };
  });

  // คำนวณยอดรวมทั้งหมดสำหรับแสดงการ์ดด้านบนของ Dashboard
  let totalBudget = 0;
  let totalSpent = 0;
  for (const p of pockets) {
    if (p.budget_limit !== null) totalBudget += p.budget_limit;
    totalSpent += p.total_spent;
  }

  res.json({
    summary: {
      total_budget: totalBudget,
      total_spent: totalSpent,
      total_remaining: totalBudget > 0 ? totalBudget - totalSpent : null,
      pocket_count: pockets.length,
    },
    pockets,
  });
});

// 2. สร้างกระเป๋าใหม่: POST /api/pockets
router.post('/', (req, res) => {
  const { name, color = 'blue', budget_limit = null } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อกระเป๋า' });
  }

  const parsed = parseBudgetLimit(budget_limit);
  if (!parsed.valid) {
    return res.status(400).json({ error: parsed.error });
  }

  const result = db.prepare(
    'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES (?, ?, ?, ?)'
  ).run(req.user.id, name.trim(), color, parsed.value);

  const created = db.prepare('SELECT * FROM pockets WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json(created);
});

// 3. แก้ไขชื่อ / สี / วงเงินกระเป๋า: PUT /api/pockets/:id
router.put('/:id', (req, res) => {
  const { name, color = 'blue', budget_limit = null } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อกระเป๋า' });
  }

  const parsed = parseBudgetLimit(budget_limit);
  if (!parsed.valid) {
    return res.status(400).json({ error: parsed.error });
  }

  // เช็ก AND user_id = ? เสมอ เพื่อกันคนอื่นแอบแก้กระเป๋าของเรา!
  const result = db.prepare(
    'UPDATE pockets SET name = ?, color = ?, budget_limit = ? WHERE id = ? AND user_id = ?'
  ).run(name.trim(), color, parsed.value, req.params.id, req.user.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'ไม่พบกระเป๋านี้' });
  }

  const updated = db.prepare('SELECT * FROM pockets WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// 4. ลบกระเป๋า (รายจ่ายข้างในลบตามอัตโนมัติเพราะ ON DELETE CASCADE): DELETE /api/pockets/:id
router.delete('/:id', (req, res) => {
  const result = db.prepare(
    'DELETE FROM pockets WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.user.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'ไม่พบกระเป๋านี้' });
  }

  res.json({ deleted: true, id: Number(req.params.id) });
});

export default router;