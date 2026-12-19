import db from '../db.js';
import { AppError } from '../errors/AppError.js';

const ALLOWED_COLORS = ['blue', 'emerald', 'amber', 'rose', 'purple', 'slate'];

// Business Rule: วงเงินงบปล่อยว่าง/null ได้ (ไม่ตั้งงบ) แต่ถ้าตั้งงบต้องเป็นตัวเลข > 0
export const parseBudgetLimit = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) {
    throw new AppError(400, 'งบประมาณต้องเป็นตัวเลขที่มากกว่า 0 (หรือปล่อยว่างหากไม่ตั้งงบ)');
  }
  return num;
};

// Business Rule: คำนวณสถานะสุขภาพงบประมาณของแต่ละกระเป๋า
// - unlimited: ไม่ได้ตั้งงบ (budget_limit === null)
// - safe: ใช้ไปน้อยกว่า 80%
// - warning: ใช้ไป 80% - 99% (ใกล้เต็มงบ!)
// - over_budget: ใช้ไปตั้งแต่ 100% ขึ้นไป (เกินงบ!)
export const evaluatePocketMetrics = (pocket) => {
  const hasLimit = pocket.budget_limit !== null;
  const totalSpent = Number(pocket.total_spent || 0);

  if (!hasLimit) {
    return {
      ...pocket,
      total_spent: totalSpent,
      remaining_budget: null,
      percent_used: null,
      budget_status: 'unlimited',
    };
  }

  const remaining = pocket.budget_limit - totalSpent;
  const percent = Math.round((totalSpent / pocket.budget_limit) * 100);

  let status = 'safe';
  if (totalSpent > pocket.budget_limit) {
    status = 'over_budget';
  } else if (percent >= 80) {
    status = 'warning';
  }

  return {
    ...pocket,
    total_spent: totalSpent,
    remaining_budget: remaining,
    percent_used: percent,
    budget_status: status,
  };
};

const sanitizeColor = (color) => (ALLOWED_COLORS.includes(color) ? color : 'blue');

export const listUserPockets = (userId) => {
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
  `).all(userId);

  const pockets = rows.map(evaluatePocketMetrics);

  // Business Rule: สรุปยอดรวมทุกกระเป๋า + นับจำนวนกระเป๋าที่ตั้งงบและกระเป๋าที่เกินงบ
  let totalBudget = 0;
  let totalSpent = 0;
  let totalBudgetedSpent = 0;
  let budgetedCount = 0;
  let overBudgetCount = 0;
  let totalExpensesCount = 0;

  for (const p of pockets) {
    totalSpent += p.total_spent;
    totalExpensesCount += p.expense_count;
    if (p.budget_limit !== null) {
      totalBudget += p.budget_limit;
      totalBudgetedSpent += p.total_spent;
      budgetedCount += 1;
    }
    if (p.budget_status === 'over_budget') {
      overBudgetCount += 1;
    }
  }

  return {
    summary: {
      total_budget: totalBudget,
      total_spent: totalSpent,
      total_remaining: totalBudget > 0 ? totalBudget - totalBudgetedSpent : null,
      pocket_count: pockets.length,
      budgeted_pocket_count: budgetedCount,
      over_budget_count: overBudgetCount,
      expense_count: totalExpensesCount,
    },
    pockets,
  };
};

export const createPocket = (userId, { name, color = 'blue', budget_limit = null }) => {
  if (!name || !name.trim()) {
    throw new AppError(400, 'กรุณากรอกชื่อกระเป๋า');
  }

  const parsedLimit = parseBudgetLimit(budget_limit);
  const cleanColor = sanitizeColor(color);

  const result = db.prepare(
    'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES (?, ?, ?, ?)'
  ).run(userId, name.trim(), cleanColor, parsedLimit);

  const created = db.prepare('SELECT * FROM pockets WHERE id = ?').get(Number(result.lastInsertRowid));
  return evaluatePocketMetrics({ ...created, expense_count: 0, total_spent: 0 });
};

export const updatePocket = (userId, pocketId, { name, color = 'blue', budget_limit = null }) => {
  if (!name || !name.trim()) {
    throw new AppError(400, 'กรุณากรอกชื่อกระเป๋า');
  }

  const parsedLimit = parseBudgetLimit(budget_limit);
  const cleanColor = sanitizeColor(color);

  // Ownership Rule: แก้ไขได้เฉพาะกระเป๋าที่เป็นของ userId นี้เท่านั้น
  const result = db.prepare(
    'UPDATE pockets SET name = ?, color = ?, budget_limit = ? WHERE id = ? AND user_id = ?'
  ).run(name.trim(), cleanColor, parsedLimit, pocketId, userId);

  if (result.changes === 0) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }

  const updated = db.prepare(`
    SELECT p.*, COUNT(e.id) AS expense_count, COALESCE(SUM(e.amount), 0) AS total_spent
    FROM pockets p
    LEFT JOIN expenses e ON e.pocket_id = p.id
    WHERE p.id = ?
    GROUP BY p.id
  `).get(pocketId);

  return evaluatePocketMetrics(updated);
};

export const deletePocket = (userId, pocketId) => {
  const result = db.prepare(
    'DELETE FROM pockets WHERE id = ? AND user_id = ?'
  ).run(pocketId, userId);

  if (result.changes === 0) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }

  return { deleted: true, id: Number(pocketId) };
};
