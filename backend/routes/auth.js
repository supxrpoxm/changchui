import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// ฟังก์ชันช่วยออกบัตรผ่าน JWT Token (อายุ 7 วัน)
const createToken = (user) => {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// 1. สมัครสมาชิก: POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;

  // เช็กข้อมูลเบื้องต้น (Validation)
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อ อีเมล และรหัสผ่านให้ครบ' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
  }

  const cleanEmail = email.trim().toLowerCase();

  // เช็กว่าอีเมลนี้สมัครไปแล้วหรือยัง
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'อีเมลนี้ถูกใช้งานแล้ว' });
  }

  // เข้ารหัสรหัสผ่านก่อนเก็บลง DB (ห้ามเก็บรหัสจริงเด็ดขาด!)
  const passwordHash = bcrypt.hashSync(password, 10);

  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)'
  ).run(name.trim(), cleanEmail, passwordHash);

  const user = { id: Number(result.lastInsertRowid), name: name.trim(), email: cleanEmail };
  const token = createToken(user);

  res.status(201).json({ token, user });
});

// 2. เข้าสู่ระบบ: POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่าน' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

  // เช็กว่ามี user และรหัสผ่านตรงกับ hash ใน DB ไหม
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
  }

  const safeUser = { id: user.id, name: user.name, email: user.email };
  const token = createToken(safeUser);

  res.json({ token, user: safeUser });
});

// 3. เช็กข้อมูลตัวเอง (ต้องผ่านยาม requireAuth ก่อน!): GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;