import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pool, { initDb } from './db.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import pocketRoutes from './routes/pockets.js';
import expenseRoutes from './routes/expenses.js';
import { AppError } from './errors/AppError.js';

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Global Middleware (รองรับกำหนด CORS_ORIGIN ตอน Deploy จริงบน Production)
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : true;
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// 2. Public Route (เช็กทั้ง Server และ PostgreSQL Connection!)
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', app: 'ChangChui API', database: 'postgresql' });
});

// 3. Feature Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pockets', pocketRoutes);
app.use('/api', expenseRoutes);

// 3.5 JSON 404 Handler สำหรับ API Endpoint ที่ไม่มีอยู่จริง
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'ไม่พบ API Endpoint ที่ร้องขอ' });
});

// 4. Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  // กรณีส่ง ID ที่ไม่ใช่ตัวเลขมาใน PostgreSQL (เช่น /api/pockets/abc → error code 22P02)
  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'รูปแบบข้อมูลหรือรหัสอ้างอิงไม่ถูกต้อง' });
  }
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' });
});

// เริ่มสร้างตาราง PostgreSQL ให้พร้อมก่อนเปิดรับ Request!
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 ChangChui API (PostgreSQL) running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to initialize PostgreSQL database:', err);
    process.exit(1);
  });
