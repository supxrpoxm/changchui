import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as authService from '../services/authService.js';

const router = express.Router();

// POST /api/auth/register (async เพราะตรวจ DNS MX ของโดเมนอีเมลด้วย)
router.post('/register', async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.status(201).json(result);
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const result = authService.loginUser(req.body);
  res.json(result);
});

// POST /api/auth/demo (เข้าใช้งาน Demo 1 คลิก: ส่ง { role: 'user' | 'admin' })
router.post('/demo', (req, res) => {
  const result = authService.loginDemo(req.body?.role || 'user');
  res.json(result);
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: { ...req.user, is_active: Boolean(req.user.is_active) },
  });
});

export default router;
