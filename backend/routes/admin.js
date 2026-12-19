import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import * as adminService from '../services/adminService.js';

const router = express.Router();

// ด่านตรวจ 2 ชั้นชัดเจน:
// 1) requireAuth → ยืนยันตัวตนว่าล็อกอินแล้วและไม่ถูกระงับ (401/403)
// 2) requireRole('admin') → ตรวจ RBAC ว่าต้องมีสิทธิ์ admin เท่านั้น (403 Forbidden)
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats — สถิติภาพรวมระบบ
router.get('/stats', (req, res) => {
  res.json(adminService.getSystemStats());
});

// GET /api/admin/users?search= — รายชื่อบัญชีผู้ใช้ทั้งหมด
router.get('/users', (req, res) => {
  const users = adminService.listAllUsers(req.query.search || '');
  res.json({ users });
});

// PATCH /api/admin/users/:id/role — เปลี่ยนสิทธิ์ user ↔ admin
router.patch('/users/:id/role', (req, res) => {
  const updated = adminService.updateUserRole(req.user.id, req.params.id, req.body?.role);
  res.json({ user: updated });
});

// PATCH /api/admin/users/:id/status — ระงับ / เปิดใช้งานบัญชี
router.patch('/users/:id/status', (req, res) => {
  const updated = adminService.updateUserStatus(req.user.id, req.params.id, req.body?.is_active);
  res.json({ user: updated });
});

// DELETE /api/admin/users/:id — ลบบัญชีผู้ใช้
router.delete('/users/:id', (req, res) => {
  const result = adminService.deleteUser(req.user.id, req.params.id);
  res.json(result);
});

export default router;
