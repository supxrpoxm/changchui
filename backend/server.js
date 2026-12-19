import 'dotenv/config';
import express from 'express';
import cors from 'cors';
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

// 2. Public Route (วางไว้บนสุดเสมอ!)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'ChangChui API' });
});

// 3. Feature Routes (แยกตามโดเมนชัดเจน)
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pockets', pocketRoutes);
app.use('/api', expenseRoutes);

// 4. Centralized Error Handling Middleware (ดัก Error จากชั้น Service ที่จุดเดียว!)
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' });
});

app.listen(PORT, () => {
  console.log(`🚀 ChangChui API running at http://localhost:${PORT}`);
});
