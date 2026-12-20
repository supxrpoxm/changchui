import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import * as adminService from '../services/adminService.js';

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  const stats = await adminService.getSystemStats();
  res.json(stats);
});

// GET /api/admin/users?search=
router.get('/users', async (req, res) => {
  const users = await adminService.listAllUsers(req.query.search || '');
  res.json({ users });
});

// PATCH /api/admin/users/:id/role
router.patch('/users/:id/role', async (req, res) => {
  const updated = await adminService.updateUserRole(req.user.id, req.params.id, req.body?.role);
  res.json({ user: updated });
});

// PATCH /api/admin/users/:id/status
router.patch('/users/:id/status', async (req, res) => {
  const updated = await adminService.updateUserStatus(req.user.id, req.params.id, req.body?.is_active);
  res.json({ user: updated });
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  const result = await adminService.deleteUser(req.user.id, req.params.id);
  res.json(result);
});

export default router;
