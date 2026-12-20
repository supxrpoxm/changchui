import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as expenseService from '../services/expenseService.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/pockets/:pocketId/expenses?search=
router.get('/pockets/:pocketId/expenses', async (req, res) => {
  const result = await expenseService.listPocketExpenses(
    req.user.id,
    req.params.pocketId,
    req.query.search || ''
  );
  res.json(result);
});

// POST /api/pockets/:pocketId/expenses
router.post('/pockets/:pocketId/expenses', async (req, res) => {
  const created = await expenseService.createExpense(req.user.id, req.params.pocketId, req.body);
  res.status(201).json(created);
});

// PUT /api/expenses/:id
router.put('/expenses/:id', async (req, res) => {
  const updated = await expenseService.updateExpense(req.user.id, req.params.id, req.body);
  res.json(updated);
});

// DELETE /api/expenses/:id
router.delete('/expenses/:id', async (req, res) => {
  const result = await expenseService.deleteExpense(req.user.id, req.params.id);
  res.json(result);
});

export default router;
