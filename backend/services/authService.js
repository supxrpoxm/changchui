import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { AppError } from '../errors/AppError.js';

const createToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const toSafeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  is_active: Boolean(user.is_active),
});

// Business Rule 1: สมัครสมาชิกสาธารณะจะได้ role = 'user' เสมอ (ห้ามรับ role จาก req.body เพื่อกันแฮกเกอร์ตั้งตัวเองเป็น admin!)
export const registerUser = ({ name, email, password }) => {
  if (!name?.trim() || !email?.trim() || !password) {
    throw new AppError(400, 'กรุณากรอกชื่อ อีเมล และรหัสผ่านให้ครบ');
  }
  if (password.length < 6) {
    throw new AppError(400, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    throw new AppError(409, 'อีเมลนี้ถูกใช้งานแล้ว');
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    "INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'user', 1)"
  ).run(name.trim(), cleanEmail, passwordHash);

  const created = db.prepare(
    'SELECT id, name, email, role, is_active FROM users WHERE id = ?'
  ).get(Number(result.lastInsertRowid));

  return {
    token: createToken(created),
    user: toSafeUser(created),
  };
};

// Business Rule 2: ตรวจรหัสผ่านด้วย bcrypt + บล็อกบัญชีที่ถูกแอดมินระงับ (is_active = 0)
export const loginUser = ({ email, password }) => {
  if (!email?.trim() || !password) {
    throw new AppError(400, 'กรุณากรอกอีเมลและรหัสผ่าน');
  }

  const cleanEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    throw new AppError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }

  if (user.is_active === 0) {
    throw new AppError(403, 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
  }

  return {
    token: createToken(user),
    user: toSafeUser(user),
  };
};

// Business Rule 3: เข้าใช้งาน Demo 1 คลิก (รองรับเฉพาะ 'user' หรือ 'admin')
export const loginDemo = (role = 'user') => {
  if (role !== 'user' && role !== 'admin') {
    throw new AppError(400, 'ประเภทบัญชี Demo ไม่ถูกต้อง (รองรับเฉพาะ user หรือ admin)');
  }

  const demoEmail = role === 'admin' ? 'admin@changchui.com' : 'user@changchui.com';
  const user = db.prepare(
    'SELECT id, name, email, role, is_active FROM users WHERE email = ?'
  ).get(demoEmail);

  if (!user) {
    throw new AppError(500, 'ไม่พบบัญชี Demo ในระบบ');
  }
  if (user.is_active === 0) {
    throw new AppError(403, 'บัญชี Demo นี้ถูกระงับอยู่ชั่วคราว');
  }

  return {
    token: createToken(user),
    user: toSafeUser(user),
  };
};
