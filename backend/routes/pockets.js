import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as pocketService from '../services/pocketService.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/pockets
router.get('/', (req, res) => {
  const result = pocketService.listUserPockets(req.user.id);
  res.json(result);
});

// POST /api/pockets
router.post('/', (req, res) => {
  const created = pocketService.createPocket(req.user.id, req.body);
  res.status(201).json(created);
});

// PUT /api/pockets/:id
router.put('/:id', (req, res) => {
  const updated = pocketService.updatePocket(req.user.id, req.params.id, req.body);
  res.json(updated);
});

// DELETE /api/pockets/:id
router.delete('/:id', (req, res) => {
  const result = pocketService.deletePocket(req.user.id, req.params.id);
  res.json(result);
});

export default router;
