import pool from '../db.js';
import { AppError } from '../errors/AppError.js';
import { evaluatePocketMetrics } from './pocketService.js';

const requireOwnedPocket = async (pocketId, userId) => {
  const { rows } = await pool.query(
    'SELECT * FROM pockets WHERE id = $1 AND user_id = $2',
    [pocketId, userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }
  return rows[0];
};

const requireOwnedExpense = async (expenseId, userId) => {
  const { rows } = await pool.query(
    `SELECT e.*
     FROM expenses e
     JOIN pockets p ON e.pocket_id = p.id
     WHERE e.id = $1 AND p.user_id = $2`,
    [expenseId, userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'ไม่พบรายการรายจ่ายนี้');
  }
  return rows[0];
};

const validateExpenseInput = ({ title, amount }) => {
  if (!title || !title.trim()) {
    throw new AppError(400, 'กรุณากรอกชื่อรายการ');
  }
  const numAmount = Number(amount);
  if (Number.isNaN(numAmount) || numAmount <= 0) {
    throw new AppError(400, 'จำนวนเงินต้องเป็นตัวเลขที่มากกว่า 0');
  }
  return { cleanTitle: title.trim(), numAmount };
};

export const listPocketExpenses = async (userId, pocketId, search = '') => {
  const pocket = await requireOwnedPocket(pocketId, userId);

  const statsRes = await pool.query(
    'SELECT COUNT(id)::int AS expense_count, COALESCE(SUM(amount), 0)::double precision AS total_spent FROM expenses WHERE pocket_id = $1',
    [pocket.id]
  );

  const cleanSearch = search.trim();
  let expensesRes;

  if (cleanSearch) {
    const keyword = `%${cleanSearch}%`;
    expensesRes = await pool.query(
      `SELECT * FROM expenses
       WHERE pocket_id = $1 AND (title ILIKE $2 OR vendor ILIKE $2 OR note ILIKE $2)
       ORDER BY date DESC, id DESC`,
      [pocket.id, keyword]
    );
  } else {
    expensesRes = await pool.query(
      `SELECT * FROM expenses
       WHERE pocket_id = $1
       ORDER BY date DESC, id DESC`,
      [pocket.id]
    );
  }

  return {
    pocket: evaluatePocketMetrics({ ...pocket, ...statsRes.rows[0] }),
    expenses: expensesRes.rows,
  };
};

export const createExpense = async (userId, pocketId, { title, vendor = '', amount, date, note = '' }) => {
  const pocket = await requireOwnedPocket(pocketId, userId);
  const { cleanTitle, numAmount } = validateExpenseInput({ title, amount });
  const cleanDate = date || new Date().toISOString().slice(0, 10);

  const { rows } = await pool.query(
    `INSERT INTO expenses (pocket_id, title, vendor, amount, date, note)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [pocket.id, cleanTitle, vendor.trim(), numAmount, cleanDate, note.trim()]
  );

  return rows[0];
};

export const updateExpense = async (userId, expenseId, { title, vendor = '', amount, date, note = '' }) => {
  const existing = await requireOwnedExpense(expenseId, userId);
  const { cleanTitle, numAmount } = validateExpenseInput({ title, amount });
  const cleanDate = date || existing.date;

  const { rows } = await pool.query(
    `UPDATE expenses
     SET title = $1, vendor = $2, amount = $3, date = $4, note = $5
     WHERE id = $6
     RETURNING *`,
    [cleanTitle, vendor.trim(), numAmount, cleanDate, note.trim(), existing.id]
  );

  return rows[0];
};

export const deleteExpense = async (userId, expenseId) => {
  const existing = await requireOwnedExpense(expenseId, userId);
  await pool.query('DELETE FROM expenses WHERE id = $1', [existing.id]);
  return { deleted: true, id: existing.id };
};
