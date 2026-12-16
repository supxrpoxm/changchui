import 'dotenv/config'; // โหลดค่าจาก .env มาใส่ใน process.env
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import pocketRoutes from './routes/pockets.js'; // ← เพิ่มใต้ authRoutes
import expenseRoutes from './routes/expenses.js'; // ← เพิ่มใต้ pocketRoutes

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware พื้นฐาน (รันก่อนทุก Route)
app.use(cors());         // อนุญาตให้ Frontend คนละ Port คุยกับ Backend ได้
app.use(express.json()); // แกะ JSON ใน Request Body มาใส่ใน req.body

// เส้นทดสอบว่า Server ทำงานปกติไหม (Health Check)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'ChangChui API' });
});


app.use('/api/auth', authRoutes)
app.use('/api/pockets', pocketRoutes);          // ← เสียบสายให้ /api/pockets
app.use('/api', expenseRoutes);                   // ← เสียบสายให้ /api/pockets/:pocketId/expenses และ /api/expenses/:id


app.listen(PORT, () => {
  console.log(`🚀 ChangChui API running at http://localhost:${PORT}`);
});