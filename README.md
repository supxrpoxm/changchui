# 🏗️ ChangChui — Construction Budget Pocket & Expense Tracker

ระบบบริหารและแบ่งกระเป๋างบประมาณงานก่อสร้างสไตล์ **Cloud Pocket** สำหรับช่างผู้รับเหมาและเจ้าของบ้าน ช่วยแยกงบตามหมวดงาน บันทึกค่าใช้จ่ายสะสม และแจ้งเตือนสุขภาพงบแบบเรียลไทม์ พร้อมระบบ **RBAC (User / Admin)** และการตรวจสอบความปลอดภัยระดับ Production

🔗 **Live Application:** [https://changchui.vercel.app](https://changchui.vercel.app)  
🩺 **API Health Check:** [https://changchui-api.onrender.com/api/health](https://changchui-api.onrender.com/api/health)

---

## 🎯 ปัญหาที่แก้ (Problem Statement)
เจ้าของบ้านและผู้คุมงานก่อสร้างมักจดค่าวัสดุและค่าแรงปนกันในแชทหรือกระดาษ ทำให้ไม่ทราบว่าแต่ละหมวดงาน (โครงสร้าง, ค่าแรงช่าง, ไฟฟ้า-ประปา, ตกแต่ง) ใช้เงินไปแล้วเท่าไหร่ และงบประมาณใกล้บานปลายหรือยัง

**ChangChui** แก้ปัญหานี้ด้วยการแยกหมวดค่าใช้จ่ายเป็น **กระเป๋างบ (Budget Pockets)** ที่ผู้ใช้เลือกได้อย่างอิสระว่าจะ **ตั้งวงเงินควบคุม** (พร้อมแถบสีแจ้งเตือน เขียว / เหลือง / แดง) หรือ **ไม่จำกัดงบ** เพื่อบันทึกสะสมยอดใช้จ่ายต่อเนื่อง

---

## ✨ ฟีเจอร์หลัก (Key Features)

### สำหรับผู้ใช้งานทั่วไป (`role: "user"` — ช่าง / เจ้าของบ้าน)
- **Cloud Budget Pockets:** สร้าง แก้ไข ลบ กระเป๋างบตามหมวดงานพร้อมเลือกสีประจำหมวด
- **Optional Budget Limit (`NULL`-safe):** เปิด-ปิดการตั้งวงเงินงบประมาณได้ทุกกระเป๋า
  - *ตั้งงบไว้:* คำนวณยอดใช้จ่ายสะสม งบคงเหลือ เปอร์เซ็นต์ และสถานะอัตโนมัติ (`safe <80%`, `warning 80–99%`, `over_budget ≥100%`)
  - *ไม่ตั้งงบ:* บวกยอดใช้จ่ายสะสมต่อเนื่องโดยไม่จำกัดวงเงิน
- **Expense Management:** เพิ่ม แก้ไข ลบ และค้นหารายจ่ายตามชื่อรายการ ร้านค้า หรือหมายเหตุ (Debounced `ILIKE` search)
- **Real-time Overview Dashboard:** สรุปงบที่ตั้งไว้รวม ยอดใช้จ่ายสะสมทั้งหมด และงบคงเหลือสุทธิ

### สำหรับผู้ดูแลระบบ (`role: "admin"`)
- **Admin Governance Panel:** ดูสถิติภาพรวมทั้งระบบ (ผู้ใช้ทั้งหมด, บัญชีที่ใช้งานอยู่, กระเป๋าทั้งหมด, ยอดใช้จ่ายรวม)
- **User Account Management:** ค้นหาผู้ใช้ สลับสิทธิ์ (`user ↔ admin`), ระงับ/เปิดใช้งานบัญชีแบบมีผลทันที (Live Suspension), และลบบัญชีผู้ใช้
- **Admin Self-Protection Rules:** ระบบป้องกันไม่ให้แอดมินลดสิทธิ์ ระงับ หรือลบบัญชีของตัวเองได้

### ความปลอดภัยระดับ Production (Security & Architecture)
- **Strict Email Verification:** ตรวจรูปแบบอีเมล + ตรวจ **DNS MX Record** ว่าโดเมนอีเมลมี Mail Server จริง
- **OWASP-Aligned Password Policy:** รหัสผ่าน 8–72 ตัวอักษร ต้องมีพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข อักขระพิเศษ และไม่มีช่องว่าง + เข้ารหัสด้วย `bcryptjs`
- **JWT + Live DB Verification:** ตรวจ Token และสถานะ `is_active` สดจาก PostgreSQL ทุก Request (ระงับบัญชีมีผลทันที)
- **RBAC & Data Isolation:** แยก Middleware `requireAuth` (`401/403`) และ `requireRole('admin')` (`403`) + ตรวจความเป็นเจ้าของข้อมูลทุกคำสั่ง (กันช่องโหว่ IDOR) + กำหนดบัญชี Admin ผ่าน Environment Variable (`ADMIN_EMAIL`) เท่านั้น ไม่มีรหัสผ่านฮาร์ดโค้ดในโค้ด

---

## 🏛️ System Architecture

```mermaid
flowchart LR
  User["User / Admin Browser"] --> FE["Frontend (React 19 + Vite + Tailwind v4)\nHosted on Vercel"]
  FE -->|"HTTPS REST API + JWT Bearer"| BE["Backend (Node.js + Express 5)\nHosted on Render"]
  subgraph LayeredBackend["Backend Layered Architecture"]
    BE --> MW["Middleware\nauth.js (JWT) + rbac.js (Role)"]
    MW --> RT["Routes\nauth / pockets / expenses / admin"]
    RT --> SV["Services (Business Rules)\nValidation, Budget Status, Governance"]
  end
  SV -->|"pg Pool (SSL)"| DB[("PostgreSQL\nHosted on Neon")]
```

---

## 🗄️ Database Design (ER Diagram)

```mermaid
erDiagram
  users ||--o{ pockets : owns
  pockets ||--o{ expenses : contains

  users {
    serial id PK
    text name
    text email UK
    text password_hash
    text role "user | admin"
    boolean is_active
    timestamp created_at
  }

  pockets {
    serial id PK
    int user_id FK
    text name
    text color
    double budget_limit "NULL = unlimited"
    timestamp created_at
  }

  expenses {
    serial id PK
    int pocket_id FK
    text title
    text vendor
    double amount "CHECK > 0"
    text date
    text note
    timestamp created_at
  }
```

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Lucide React |
| **Backend** | Node.js, Express 5, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv` |
| **Database** | PostgreSQL (`pg` connection pool) on **Neon** |
| **Deployment** | **Vercel** (Frontend CI/CD) + **Render** (Backend Web Service) |

---

## 📡 REST API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | ตรวจสอบสถานะ Server และ PostgreSQL |
| `POST` | `/api/auth/register` | Public | สมัครสมาชิก (ตรวจ DNS MX + Strong Password) |
| `POST` | `/api/auth/login` | Public | เข้าสู่ระบบและรับ JWT Token |
| `GET` | `/api/auth/me` | Auth | ดึงข้อมูลและสิทธิ์ปัจจุบันของผู้ใช้ |
| `GET / POST` | `/api/pockets` | Auth | ดูกระเป๋าทั้งหมดพร้อมสรุปยอด / สร้างกระเป๋าใหม่ |
| `PUT / DELETE` | `/api/pockets/:id` | Auth | แก้ไข / ลบกระเป๋า (`ON DELETE CASCADE`) |
| `GET / POST` | `/api/pockets/:pocketId/expenses` | Auth | ดูและค้นหารายจ่าย (`?search=`) / เพิ่มรายจ่าย |
| `PUT / DELETE` | `/api/expenses/:id` | Auth | แก้ไข / ลบรายการค่าใช้จ่าย |
| `GET` | `/api/admin/stats` | Admin | สถิติภาพรวมทั้งระบบ |
| `GET` | `/api/admin/users` | Admin | รายชื่อผู้ใช้ทั้งหมดและจำนวนกระเป๋า |
| `PATCH` | `/api/admin/users/:id/role` | Admin | เปลี่ยนสิทธิ์ `user ↔ admin` |
| `PATCH` | `/api/admin/users/:id/status` | Admin | ระงับ / เปิดใช้งานบัญชีผู้ใช้ |
| `DELETE` | `/api/admin/users/:id` | Admin | ลบบัญชีผู้ใช้ |

---

## 💻 การรันโปรเจกต์ในเครื่อง (Local Development)

### 1. Backend
```bash
cd backend
cp .env.example .env   # กรอก DATABASE_URL (PostgreSQL), JWT_SECRET, ADMIN_EMAIL
npm install
npm run dev            # รันที่ http://localhost:3000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3000/api
npm install
npm run dev            # รันที่ http://localhost:5173
```

---

> ดูรายละเอียดเอกสารออกแบบและ Business Rules เพิ่มเติมได้ที่ [DESIGN.md](./DESIGN.md)
