// ชั้น Authorization / RBAC (Role-Based Access Control)
// แยกหน้าที่ชัดเจน: requireAuth ตรวจ "คุณคือใคร?" (401) | requireRole ตรวจ "คุณมีสิทธิ์ทำสิ่งนี้ไหม?" (403)
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้ (เฉพาะผู้ดูแลระบบเท่านั้น)',
      });
    }

    next();
  };
};
