import pool from '../db.js';
import { AppError } from '../errors/AppError.js';

export const getSystemStats = async () => {
  const userStatsRes = await pool.query(`
    SELECT
      COUNT(*)::int AS total_users,
      COALESCE(SUM(CASE WHEN is_active THEN 1 ELSE 0 END), 0)::int AS active_users,
      COALESCE(SUM(CASE WHEN NOT is_active THEN 1 ELSE 0 END), 0)::int AS suspended_users,
      COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0)::int AS admin_count
    FROM users
  `);

  const pocketStatsRes = await pool.query('SELECT COUNT(*)::int AS total_pockets FROM pockets');
  const expenseStatsRes = await pool.query(
    'SELECT COUNT(*)::int AS total_expenses, COALESCE(SUM(amount), 0)::double precision AS total_tracked_amount FROM expenses'
  );

  return {
    ...userStatsRes.rows[0],
    ...pocketStatsRes.rows[0],
    ...expenseStatsRes.rows[0],
  };
};

export const listAllUsers = async (search = '') => {
  const cleanSearch = search.trim();
  const whereClause = cleanSearch ? 'WHERE u.name ILIKE $1 OR u.email ILIKE $1' : '';
  const params = cleanSearch ? [`%${cleanSearch}%`] : [];

  const { rows } = await pool.query(
    `SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.is_active,
      u.created_at,
      COUNT(DISTINCT p.id)::int AS pocket_count,
      COALESCE(SUM(e.amount), 0)::double precision AS total_spent
    FROM users u
    LEFT JOIN pockets p ON p.user_id = u.id
    LEFT JOIN expenses e ON e.pocket_id = p.id
    ${whereClause}
    GROUP BY u.id
    ORDER BY u.id ASC`,
    params
  );

  return rows.map((u) => ({
    ...u,
    is_active: Boolean(u.is_active),
  }));
};

export const updateUserRole = async (actorAdminId, targetUserId, newRole) => {
  const targetId = Number(targetUserId);

  if (newRole !== 'user' && newRole !== 'admin') {
    throw new AppError(400, 'สิทธิ์ไม่ถูกต้อง (รองรับเฉพาะ user หรือ admin)');
  }
  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถเปลี่ยนสิทธิ์บัญชีของตัวเองได้');
  }

  const { rows, rowCount } = await pool.query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, is_active, created_at',
    [newRole, targetId]
  );

  if (rowCount === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  return { ...rows[0], is_active: Boolean(rows[0].is_active) };
};

export const updateUserStatus = async (actorAdminId, targetUserId, isActive) => {
  const targetId = Number(targetUserId);

  if (typeof isActive !== 'boolean') {
    throw new AppError(400, 'กรุณาระบุ is_active เป็น true หรือ false');
  }
  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถระงับบัญชีของตัวเองได้');
  }

  const { rows, rowCount } = await pool.query(
    'UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, name, email, role, is_active, created_at',
    [isActive, targetId]
  );

  if (rowCount === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  return { ...rows[0], is_active: Boolean(rows[0].is_active) };
};

export const deleteUser = async (actorAdminId, targetUserId) => {
  const targetId = Number(targetUserId);

  if (actorAdminId === targetId) {
    throw new AppError(400, 'ไม่สามารถลบบัญชีของตัวเองได้');
  }

  const result = await pool.query('DELETE FROM users WHERE id = $1', [targetId]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'ไม่พบบัญชีผู้ใช้นี้');
  }

  return { deleted: true, id: targetId };
};
