import pool from '../db.js';
import { AppError } from '../errors/AppError.js';

const ALLOWED_COLORS = ['emerald', 'amber', 'slate', 'blue', 'rose', 'purple'];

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
export const evaluatePocketMetrics = (pocket) => {
  const hasLimit = pocket.budget_limit !== null && pocket.budget_limit !== undefined;
  const totalSpent = Number(pocket.total_spent || 0);
  const expenseCount = Number(pocket.expense_count || 0);

  if (!hasLimit) {
    return {
      ...pocket,
      budget_limit: null,
      expense_count: expenseCount,
      total_spent: totalSpent,
      remaining_budget: null,
      percent_used: null,
      budget_status: 'unlimited',
    };
  }

  const limit = Number(pocket.budget_limit);
  const remaining = limit - totalSpent;
  const percent = Math.round((totalSpent / limit) * 100);

  let status = 'safe';
  if (totalSpent > limit) {
    status = 'over_budget';
  } else if (percent >= 80) {
    status = 'warning';
  }

  return {
    ...pocket,
    budget_limit: limit,
    expense_count: expenseCount,
    total_spent: totalSpent,
    remaining_budget: remaining,
    percent_used: percent,
    budget_status: status,
  };
};

const sanitizeColor = (color) => (ALLOWED_COLORS.includes(color) ? color : 'emerald');

export const listUserPockets = async (userId) => {
  const { rows } = await pool.query(
    `SELECT
      p.id,
      p.name,
      p.color,
      p.budget_limit,
      p.created_at,
      COUNT(e.id)::int AS expense_count,
      COALESCE(SUM(e.amount), 0)::double precision AS total_spent
    FROM pockets p
    LEFT JOIN expenses e ON e.pocket_id = p.id
    WHERE p.user_id = $1
    GROUP BY p.id
    ORDER BY p.id ASC`,
    [userId]
  );

  const pockets = rows.map(evaluatePocketMetrics);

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

export const createPocket = async (userId, { name, color = 'emerald', budget_limit = null }) => {
  if (!name || !name.trim()) {
    throw new AppError(400, 'กรุณากรอกชื่อกระเป๋า');
  }

  const parsedLimit = parseBudgetLimit(budget_limit);
  const cleanColor = sanitizeColor(color);

  const { rows } = await pool.query(
    'INSERT INTO pockets (user_id, name, color, budget_limit) VALUES ($1, $2, $3, $4) RETURNING *',
    [userId, name.trim(), cleanColor, parsedLimit]
  );

  return evaluatePocketMetrics({ ...rows[0], expense_count: 0, total_spent: 0 });
};

export const updatePocket = async (userId, pocketId, { name, color = 'emerald', budget_limit = null }) => {
  if (!name || !name.trim()) {
    throw new AppError(400, 'กรุณากรอกชื่อกระเป๋า');
  }

  const parsedLimit = parseBudgetLimit(budget_limit);
  const cleanColor = sanitizeColor(color);

  const updateRes = await pool.query(
    'UPDATE pockets SET name = $1, color = $2, budget_limit = $3 WHERE id = $4 AND user_id = $5 RETURNING id',
    [name.trim(), cleanColor, parsedLimit, pocketId, userId]
  );

  if (updateRes.rowCount === 0) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }

  const { rows } = await pool.query(
    `SELECT p.*, COUNT(e.id)::int AS expense_count, COALESCE(SUM(e.amount), 0)::double precision AS total_spent
     FROM pockets p
     LEFT JOIN expenses e ON e.pocket_id = p.id
     WHERE p.id = $1
     GROUP BY p.id`,
    [pocketId]
  );

  return evaluatePocketMetrics(rows[0]);
};

export const deletePocket = async (userId, pocketId) => {
  const result = await pool.query(
    'DELETE FROM pockets WHERE id = $1 AND user_id = $2',
    [pocketId, userId]
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }

  return { deleted: true, id: Number(pocketId) };
};
