import db from '../db.js';
import { AppError } from '../errors/AppError.js';
import { evaluatePocketMetrics } from './pocketService.js';

// Ownership Rule: ตรวจว่ากระเป๋านี้มีอยู่จริงและเป็นของ userId นี้
const requireOwnedPocket = (pocketId, userId) => {
  const pocket = db.prepare(
    'SELECT * FROM pockets WHERE id = ? AND user_id = ?'
  ).get(pocketId, userId);

  if (!pocket) {
    throw new AppError(404, 'ไม่พบกระเป๋านี้');
  }
  return pocket;
};

// Ownership Rule: ตรวจว่ารายจ่ายนี้อยู่ในกระเป๋าของ userId นี้จริงผ่าน JOIN
const requireOwnedExpense = (expenseId, userId) => {
  const expense = db.prepare(`
    SELECT e.*
    FROM expenses e
    JOIN pockets p ON e.pocket_id = p.id
    WHERE e.id = ? AND p.user_id = ?
  `).get(expenseId, userId);

  if (!expense) {
    throw new AppError(404, 'ไม่พบรายการรายจ่ายนี้');
  }
  return expense;
};

// Business Rule: ตรวจความถูกต้องของข้อมูลรายจ่าย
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

export const listPocketExpenses = (userId, pocketId, search = '') => {
  const pocket = requireOwnedPocket(pocketId, userId);

  const stats = db.prepare(
    'SELECT COUNT(id) AS expense_count, COALESCE(SUM(amount), 0) AS total_spent FROM expenses WHERE pocket_id = ?'
  ).get(pocket.id);

  const cleanSearch = search.trim();
  let expenses;

  if (cleanSearch) {
    const keyword = `%${cleanSearch}%`;
    expenses = db.prepare(`
      SELECT * FROM expenses
      WHERE pocket_id = ? AND (title LIKE ? OR vendor LIKE ? OR note LIKE ?)
      ORDER BY date DESC, id DESC
    `).all(pocket.id, keyword, keyword, keyword);
  } else {
    expenses = db.prepare(`
      SELECT * FROM expenses
      WHERE pocket_id = ?
      ORDER BY date DESC, id DESC
    `).all(pocket.id);
  }

  return {
    pocket: evaluatePocketMetrics({ ...pocket, ...stats }),
    expenses,
  };
};

export const createExpense = (userId, pocketId, { title, vendor = '', amount, date, note = '' }) => {
  const pocket = requireOwnedPocket(pocketId, userId);
  const { cleanTitle, numAmount } = validateExpenseInput({ title, amount });
  const cleanDate = date || new Date().toISOString().slice(0, 10);

  const result = db.prepare(`
    INSERT INTO expenses (pocket_id, title, vendor, amount, date, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(pocket.id, cleanTitle, vendor.trim(), numAmount, cleanDate, note.trim());

  return db.prepare('SELECT * FROM expenses WHERE id = ?').get(Number(result.lastInsertRowid));
};

export const updateExpense = (userId, expenseId, { title, vendor = '', amount, date, note = '' }) => {
  const existing = requireOwnedExpense(expenseId, userId);
  const { cleanTitle, numAmount } = validateExpenseInput({ title, amount });
  const cleanDate = date || existing.date;

  db.prepare(`
    UPDATE expenses
    SET title = ?, vendor = ?, amount = ?, date = ?, note = ?
    WHERE id = ?
  `).run(cleanTitle, vendor.trim(), numAmount, cleanDate, note.trim(), existing.id);

  return db.prepare('SELECT * FROM expenses WHERE id = ?').get(existing.id);
};

export const deleteExpense = (userId, expenseId) => {
  const existing = requireOwnedExpense(expenseId, userId);
  db.prepare('DELETE FROM expenses WHERE id = ?').run(existing.id);
  return { deleted: true, id: existing.id };
};
