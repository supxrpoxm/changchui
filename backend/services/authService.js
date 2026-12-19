import dns from 'node:dns/promises';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { AppError } from '../errors/AppError.js';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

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

// Business Rule: ตรวจรูปแบบอีเมล + ตรวจ DNS MX Record ว่าโดเมนนั้นมีเซิร์ฟเวอร์รับอีเมลอยู่จริง!
export const validateEmailStrict = async (email) => {
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || cleanEmail.length > 254 || cleanEmail.includes('..') || !EMAIL_REGEX.test(cleanEmail)) {
    throw new AppError(400, 'รูปแบบอีเมลไม่ถูกต้อง (ตัวอย่าง: name@gmail.com)');
  }

  const domain = cleanEmail.split('@')[1];
  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      throw new AppError(400, `โดเมน "${domain}" ไม่สามารถรับอีเมลได้ กรุณาใช้อีเมลจริง`);
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    // บล็อกเฉพาะกรณี DNS ยืนยันชัดเจนว่าไม่มีโดเมนนี้หรือไม่มี Mail Server (ENOTFOUND / ENODATA)
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'ENOTIMP') {
      throw new AppError(400, `ไม่พบผู้ให้บริการอีเมล "${domain}" กรุณาใช้อีเมลที่ใช้งานได้จริง`);
    }
    // ถ้าเน็ตช้า/DNS timeout ชั่วคราว ไม่บล็อกผู้ใช้จริง
  }

  return cleanEmail;
};

// Business Rule: ข้อกำหนดความปลอดภัยรหัสผ่าน (OWASP-aligned)
// - ความยาว 8–72 ตัวอักษร, ห้ามมีช่องว่าง
// - มีตัวพิมพ์ใหญ่ (A-Z), ตัวพิมพ์เล็ก (a-z), ตัวเลข (0-9), และอักขระพิเศษอย่างน้อยอย่างละ 1 ตัว
export const validateStrongPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(400, 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร');
  }
  if (password.length > 72) {
    throw new AppError(400, 'รหัสผ่านต้องมีความยาวไม่เกิน 72 ตัวอักษร');
  }
  if (/\s/.test(password)) {
    throw new AppError(400, 'รหัสผ่านห้ามมีช่องว่าง');
  }
  if (!/[A-Z]/.test(password)) {
    throw new AppError(400, 'รหัสผ่านต้องมีตัวอักษรพิมพ์ใหญ่ (A–Z) อย่างน้อย 1 ตัว');
  }
  if (!/[a-z]/.test(password)) {
    throw new AppError(400, 'รหัสผ่านต้องมีตัวอักษรพิมพ์เล็ก (a–z) อย่างน้อย 1 ตัว');
  }
  if (!/[0-9]/.test(password)) {
    throw new AppError(400, 'รหัสผ่านต้องมีตัวเลข (0–9) อย่างน้อย 1 ตัว');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    throw new AppError(400, 'รหัสผ่านต้องมีอักขระพิเศษอย่างน้อย 1 ตัว (เช่น !@#$%^&*)');
  }
};

// Business Rule 1: สมัครสมาชิกสาธารณะ — ตรวจอีเมลจริง (MX) + รหัสผ่านแข็งแรง + บังคับ role = 'user' เสมอ
export const registerUser = async ({ name, email, password }) => {
  if (!name?.trim() || name.trim().length < 2) {
    throw new AppError(400, 'กรุณากรอกชื่อที่แสดงอย่างน้อย 2 ตัวอักษร');
  }

  const cleanEmail = await validateEmailStrict(email);
  validateStrongPassword(password);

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
