import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as expenseService from '../services/expenseService.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/pockets/:pocketId/expenses?search=
router.get('/pockets/:pocketId/expenses', (req, res) => {
  const result = expenseService.listPocketExpenses(
    req.user.id,
    req.params.pocketId,
    req.query.search || ''
  );
  res.json(result);
});

// POST /api/pockets/:pocketId/expenses
router.post('/pockets/:pocketId/expenses', (req, res) => {
  const created = expenseService.createExpense(req.user.id, req.params.pocketId, req.body);
  res.status(201).json(created);
});

// PUT /api/expenses/:id
router.put('/expenses/:id', (req, res) => {
  const updated = expenseService.updateExpense(req.user.id, req.params.id, req.body);
  res.json(updated);
});

// DELETE /api/expenses/:id
router.delete('/expenses/:id', (req, res) => {
  const result = expenseService.deleteExpense(req.user.id, req.params.id);
  res.json(result);
});

export default router;
