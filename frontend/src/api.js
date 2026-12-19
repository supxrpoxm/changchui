// อ่าน URL ของ Backend จากไฟล์ frontend/.env (ตอน Deploy ค่อยเปลี่ยนเป็นลิงก์จริง!)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// ฟังก์ชันกลางสำหรับยิง API ทุกเส้น (แนบ JWT Token ให้อัตโนมัติ + ดัก Error ทีเดียว)
export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('changchui_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  // จำ JS บทที่ 4 ได้ไหม? ถ้า Backend ตอบ 400/401/404/500 ต้องเช็ก !res.ok เสมอ!
  if (!res.ok) {
    throw new Error(data.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
  }

  return data;
}