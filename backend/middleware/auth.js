import jwt from 'jsonwebtoken';
import pool from '../db.js';

// ชั้น Authentication (ยืนยันตัวตนเท่านั้น — ยังไม่ตัดสินสิทธิ์ Admin/User)
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ดึงสถานะล่าสุดจาก PostgreSQL เสมอ!
    // ถ้าแอดมินเพิ่งระงับบัญชีหรือเปลี่ยน Role จะมีผลทันทีโดยไม่ต้องรอ Token หมดอายุ
    const { rows } = await pool.query(
      'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
      [decoded.id]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: 'ไม่พบบัญชีผู้ใช้นี้แล้ว กรุณาเข้าสู่ระบบใหม่' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Token ไม่ถูกต้องหรือหมดอายุแล้ว' });
  }
};
