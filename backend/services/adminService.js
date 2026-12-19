import db from '../db.js';
import { AppError } from '../errors/AppError.js';

// สถิติภาพรวมทั้งระบบสำหรับหน้า Admin Dashboard
export const getSystemStats = () => {
  const userStats = db.prepare(`
    SELECT
      COUNT(*) AS total_users,
      COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active_users,
      COALESCE(SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END), 0) AS suspended_users,
      COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0) AS admin_count
    FROM users
  `).get();

  const { total_pockets } = db.prepare('SELECT COUNT(*) AS total_pockets FROM pockets').get();
  const expenseStats = db.prepare(
    'SELECT COUNT(*) AS total_expenses, COALESCE(SUM(amount), 0) AS total_tracked_amount FROM expenses'
  ).get();

  return {
    ...userStats,
    total_pockets,
    ...expenseStats,
  };
};

// ดูรายชื่อบัญชีทั้งหมด (ห้ามส่ง password_hash ออกมาเด็ดขาด!) พร้อมจำนวนกระเป๋าและยอดใช้จ่ายรวมของแต่ละคน
export const listAllUsers = (search = '') => {
  const cleanSearch = search.trim();
  const whereClause = cleanSearch ? 'WHERE u.name LIKE ? OR u.email LIKE ?' : '';
  const params = cleanSearch ? [`%${cleanSearch}%`, `%${cleanSearch}%`] : [];

  const rows = db.prepare(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.is_active,
      u.created_at,
      COUNT(DISTINCT p.id) AS pocket_count,
      COALESCE(SUM(e.amount), 0) AS total_spent
    FROM users u
    LEFT JOIN pockets p ON p.user_id = u.id
    LEFT JOIN expenses e ON e.pocket_id = p.id
    ${whereClause}
    GROUP BY u.id
    ORDER BY u.id ASC
  `).all(...params);

  return rows.map((u) => ({
    ...u,
    is_active: Boolean(u.is_active),
  }));
};

// Business Rule: แอดมินเปลี่ยนสิทธิ์ user ↔ admin (ห้ามเปลี่ยนสิทธิ์บัญชีตัวเอง!)
export const updateUserRole = (actorAdminId, targetUserId, newRole) => {
  const targetId = Number(targetUserId);

  if (newRole !== 'user' && newRole !== 'admin') {
    throw new AppError(400, 'สิทธิ์ไม่ถูกต้อง (รองรับเฉพาะ user หรือ admin)');
  }
  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถเปลี่ยนสิทธิ์บัญชีของตัวเองได้');
  }

  const result = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(newRole, targetId);
  if (result.changes === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  const updated = db.prepare(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?'
  ).get(targetId);

  return { ...updated, is_active: Boolean(updated.is_active) };
};

// Business Rule: แอดมินระงับหรือเปิดใช้งานบัญชี (ห้ามระงับบัญชีตัวเอง!)
export const updateUserStatus = (actorAdminId, targetUserId, isActive) => {
  const targetId = Number(targetUserId);

  if (typeof isActive !== 'boolean') {
    throw new AppError(400, 'กรุณาระบุ is_active เป็น true หรือ false');
  }
  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถระงับบัญชีของตัวเองได้');
  }

  const result = db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, targetId);
  if (result.changes === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  const updated = db.prepare(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?'
  ).get(targetId);

  return { ...updated, is_active: Boolean(updated.is_active) };
};

// Business Rule: แอดมินลบบัญชีผู้ใช้ (ห้ามลบบัญชีตัวเอง! และกระเป๋า+รายจ่ายของผู้ใช้คนนั้นจะถูกลบตามอัตโนมัติ)
export const deleteUser = (actorAdminId, targetUserId) => {
  const targetId = Number(targetUserId);

  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถลบบัญชีของตัวเองได้');
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
  if (result.changes === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  return { deleted: true, id: targetId };
};
