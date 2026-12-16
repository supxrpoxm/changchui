import jwt from 'jsonwebtoken';

export const requireAuth = (req, res, next) => {
  // 1. อ่าน Header ชื่อ Authorization (หน้าตา: "Bearer eyJhbGci...")
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }

  // 2. ตัดคำว่า "Bearer " ออก ให้เหลือแค่ตัว Token
  const token = authHeader.split(' ')[1];

  try {
    // 3. ตรวจบัตรผ่านด้วยกุญแจลับจากไฟล์ .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // แปะข้อมูลเจ้าของบัตร (id, name, email) ไว้ให้ Route ถัดไปใช้
    next();             // ผ่านด่าน! เปิดประตูให้ไปทำงานต่อได้
  } catch {
    return res.status(401).json({ error: 'Token ไม่ถูกต้องหรือหมดอายุแล้ว' });
  }
};