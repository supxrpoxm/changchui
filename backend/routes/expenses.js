import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as expenseService from '../services/expenseService.js';

const router = express.Router();

// ใส่ requireAuth เฉพาะเส้นของ expenses เพื่อไม่ให้ดักจับ URL /api/... ที่ไม่มีอยู่จริง (ให้ตกไป 404 แทน!)
router.get('/pockets/:pocketId/expenses', requireAuth, async (req, res) => {
  const result = await expenseService.listPocketExpenses(
    req.user.id,
    req.params.pocketId,
    req.query.search || ''
  );
  res.json(result);
});

router.post('/pockets/:pocketId/expenses', requireAuth, async (req, res) => {
  const created = await expenseService.createExpense(req.user.id, req.params.pocketId, req.body);
  res.status(201).json(created);
});

router.put('/expenses/:id', requireAuth, async (req, res) => {
  const updated = await expenseService.updateExpense(req.user.id, req.params.id, req.body);
  res.json(updated);
});

router.delete('/expenses/:id', requireAuth, async (req, res) => {
  const result = await expenseService.deleteExpense(req.user.id, req.params.id);
  res.json(result);
});

export default router;
