import jwt from 'jsonwebtoken';
import db from '../db.js';

// ชั้น Authentication (ยืนยันตัวตนเท่านั้น — ยังไม่ตัดสินสิทธิ์ Admin/User)
export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ดึงสถานะล่าสุดจาก DB เสมอ!
    // ข้อดี: ถ้าแอดมินเพิ่งระงับบัญชีหรือเปลี่ยน Role จะมีผลทันทีโดยไม่ต้องรอ Token หมดอายุ
    const user = db.prepare(
      'SELECT id, name, email, role, is_active FROM users WHERE id = ?'
    ).get(decoded.id);

    if (!user) {
      return res.status(401).json({ error: 'ไม่พบบัญชีผู้ใช้นี้แล้ว กรุณาเข้าสู่ระบบใหม่' });
    }

    if (user.is_active === 0) {
      return res.status(403).json({ error: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
    }

    req.user = user; // แปะข้อมูลล่าสุด (id, name, email, role, is_active) ไว้ให้ด่านถัดไปใช้
    next();
  } catch {
    return res.status(401).json({ error: 'Token ไม่ถูกต้องหรือหมดอายุแล้ว' });
  }
};
