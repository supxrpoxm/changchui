// อ่านที่อยู่ Backend จากไฟล์ frontend/.env (ตอน Deploy ขึ้น Vercel ค่อยเปลี่ยนเป็น URL ของ Render)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'changchui_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => localStorage.removeItem(TOKEN_KEY);

// ฟังก์ชันกลางยิง API ทุกเส้น (แนบ JWT Token อัตโนมัติ + ดัก Error พร้อม status code)
export async function apiRequest(path, options = {}) {
  const token = getStoredToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบว่าเปิด Backend อยู่หรือไม่');
    err.status = 0;
    throw err;
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const err = new Error(data.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    err.status = res.status;
    throw err;
  }

  return data;
}

// จัดกลุ่มคำสั่งเรียก API ตามโดเมน (ให้โค้ดใน React อ่านง่ายเหมือนภาษาคน)
export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  demo: (role) => apiRequest('/auth/demo', { method: 'POST', body: JSON.stringify({ role }) }),
  me: () => apiRequest('/auth/me'),
};

export const pocketsApi = {
  list: () => apiRequest('/pockets'),
  create: (payload) => apiRequest('/pockets', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => apiRequest(`/pockets/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/pockets/${id}`, { method: 'DELETE' }),
};

export const expensesApi = {
  list: (pocketId, search = '') => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest(`/pockets/${pocketId}/expenses${qs}`);
  },
  create: (pocketId, payload) =>
    apiRequest(`/pockets/${pocketId}/expenses`, { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) =>
    apiRequest(`/expenses/${id}`, { method: 'DELETE' }),
};

export const adminApi = {
  stats: () => apiRequest('/admin/stats'),
  users: (search = '') => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest(`/admin/users${qs}`);
  },
  updateRole: (id, role) =>
    apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  updateStatus: (id, is_active) =>
    apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ is_active }) }),
  removeUser: (id) =>
    apiRequest(`/admin/users/${id}`, { method: 'DELETE' }),
};
