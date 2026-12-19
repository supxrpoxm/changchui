import { useState } from 'react';
import { Wallet, CheckCircle2, BellRing, User, Mail, Lock, Shield, HardHat } from 'lucide-react';
import { authApi } from '../api.js';

export default function AuthPage({ onAuthSuccess, initialMessage = '' }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialMessage);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null); // 'user' | 'admin' | null

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result =
        mode === 'register'
          ? await authApi.register({ name, email, password })
          : await authApi.login({ email, password });

      onAuthSuccess(result.token, result.user);
    } catch (err) {
      setError(err.message || 'ไม่สามารถดำเนินการได้');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setError('');
    setDemoLoading(role);
    try {
      const result = await authApi.demo(role);
      onAuthSuccess(result.token, result.user);
    } catch (err) {
      setError(err.message || 'ไม่สามารถเข้าสู่ระบบ Demo ได้');
    } finally {
      setDemoLoading(null);
    }
  };

  const busy = loading || demoLoading !== null;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel (#0F172A Deep Navy) */}
      <aside className="lg:col-span-5 bg-[#0F172A] text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-10">
        {/* Top Brand */}
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B] flex items-center justify-center shadow-sm">
            <Wallet className="w-6 h-6 text-[#0F172A]" />
          </span>
          <div>
            <div className="text-lg font-bold tracking-tight">ChangChui</div>
            <div className="text-xs text-[#94A3B8]">Construction Budget Pocket</div>
          </div>
        </div>

        {/* Center Hero Value Prop */}
        <div className="space-y-6 my-auto">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold leading-snug tracking-tight text-white">
              แยกกระเป๋างบก่อสร้าง คุมค่าใช้จ่ายหน้างานให้ไม่บานปลาย
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              จัดการงบประมาณงานโครงสร้าง ค่าแรงช่าง ระบบไฟฟ้า-ประปา และงานตกแต่งแบบ Cloud Pocket
              เห็นยอดใช้จริงและงบคงเหลือทันที
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">แบ่งกระเป๋าตามหมวดงาน</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">
                  ตั้งวงเงินแยกแต่ละหมวด หรือเปิดแบบไม่จำกัดงบเพื่อเก็บยอดสะสม
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <BellRing className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">เตือนทันทีเมื่อใกล้เกินงบ</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">
                  แถบสีเขียว เหลือง และแดง ช่วยเช็กสุขภาพงบก่อสร้างได้ในเสี้ยววินาที
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-xs text-[#64748B]">
          © 2026 ChangChui • ระบบบริหารงบประมาณงานก่อสร้าง
        </div>
      </aside>

      {/* Right Auth Card Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 bg-[#F8FAFC] lg:bg-white">
        <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-xs p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[#0F172A]">ยินดีต้อนรับสู่ ChangChui</h2>
            <p className="text-sm text-[#64748B]">
              {mode === 'login'
                ? 'เข้าสู่ระบบเพื่อจัดการกระเป๋างบก่อสร้างของคุณ'
                : 'สร้างบัญชีฟรีเพื่อเริ่มแบ่งกระเป๋างบและจดค่าใช้จ่าย'}
            </p>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-sm font-semibold">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#334155]">ชื่อที่แสดง</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น คุณธนกร • บ้านลาดพร้าว"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">อีเมล</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@changchui.th"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">รหัสผ่าน</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] transition cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'กำลังดำเนินการ...'
                : mode === 'login'
                ? 'เข้าสู่ระบบ'
                : 'สร้างบัญชีและเริ่มใช้งาน'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-[#E2E8F0]" />
            <span className="px-3 text-xs text-[#64748B] bg-white shrink-0">หรือทดลองใช้งานทันที</span>
            <div className="w-full border-t border-[#E2E8F0]" />
          </div>

          {/* 2 RBAC Demo Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin('user')}
              className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-[#FEF3C7] border border-[#F59E0B]/50 text-[#92400E] hover:bg-[#FDE68A]/70 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <HardHat className="w-4 h-4" />
              <span>
                {demoLoading === 'user' ? 'กำลังเข้าสู่ระบบ...' : 'เข้าใช้งาน Demo (ช่าง/เจ้าของบ้าน)'}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin('admin')}
              className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Shield className="w-4 h-4 text-[#B45309]" />
              <span>
                {demoLoading === 'admin' ? 'กำลังเข้าสู่ระบบ...' : 'เข้าใช้งาน Demo (แอดมินระบบ)'}
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
