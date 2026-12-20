import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as pocketService from '../services/pocketService.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/pockets
router.get('/', async (req, res) => {
  const result = await pocketService.listUserPockets(req.user.id);
  res.json(result);
});

// POST /api/pockets
router.post('/', async (req, res) => {
  const created = await pocketService.createPocket(req.user.id, req.body);
  res.status(201).json(created);
});

// PUT /api/pockets/:id
router.put('/:id', async (req, res) => {
  const updated = await pocketService.updatePocket(req.user.id, req.params.id, req.body);
  res.json(updated);
});

// DELETE /api/pockets/:id
router.delete('/:id', async (req, res) => {
  const result = await pocketService.deletePocket(req.user.id, req.params.id);
  res.json(result);
});

export default router;
