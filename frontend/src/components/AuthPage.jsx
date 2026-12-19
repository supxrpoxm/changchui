import { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  BellRing,
  User,
  Mail,
  Lock,
  Shield,
  HardHat,
  Eye,
  EyeOff,
  Check,
  X,
} from 'lucide-react';
import { authApi } from '../api.js';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const PASSWORD_RULES = [
  { key: 'len', label: 'อย่างน้อย 8 ตัวอักษร', test: (pw) => pw.length >= 8 && pw.length <= 72 },
  { key: 'upper', label: 'มีตัวพิมพ์ใหญ่ (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'มีตัวพิมพ์เล็ก (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { key: 'num', label: 'มีตัวเลข (0–9)', test: (pw) => /[0-9]/.test(pw) },
  { key: 'special', label: 'มีอักขระพิเศษ (!@#$...)', test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
  { key: 'nospace', label: 'ไม่มีช่องว่าง', test: (pw) => pw.length > 0 && !/\s/.test(pw) },
];

export default function AuthPage({ onAuthSuccess, initialMessage = '' }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);

  const isRegister = mode === 'register';

  const passedRulesCount = PASSWORD_RULES.filter((r) => r.test(password)).length;
  const isPasswordStrong = passedRulesCount === PASSWORD_RULES.length;
  const emailValid = EMAIL_REGEX.test(email.trim()) && !email.includes('..');
  const passwordsMatch = !confirmPassword || password === confirmPassword;

  const strengthInfo =
    passedRulesCount <= 2
      ? { label: 'อ่อน', color: '#EF4444', width: '33%' }
      : passedRulesCount < PASSWORD_RULES.length
      ? { label: 'ปานกลาง', color: '#D97706', width: '66%' }
      : { label: 'ปลอดภัยแข็งแรง', color: '#059669', width: '100%' };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      if (name.trim().length < 2) {
        setError('กรุณากรอกชื่อที่แสดงอย่างน้อย 2 ตัวอักษร');
        return;
      }
      if (!emailValid) {
        setError('รูปแบบอีเมลไม่ถูกต้อง (ตัวอย่าง: name@gmail.com)');
        return;
      }
      if (!isPasswordStrong) {
        setError('กรุณาตั้งรหัสผ่านให้ครบทุกข้อกำหนดความปลอดภัยด้านล่าง');
        return;
      }
      if (password !== confirmPassword) {
        setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
        return;
      }
    }

    setLoading(true);
    try {
      const result = isRegister
        ? await authApi.register({ name: name.trim(), email: email.trim(), password })
        : await authApi.login({ email: email.trim(), password });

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
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B] flex items-center justify-center shadow-sm">
            <Wallet className="w-6 h-6 text-[#0F172A]" />
          </span>
          <div>
            <div className="text-lg font-bold tracking-tight">ChangChui</div>
            <div className="text-xs text-[#94A3B8]">Construction Budget Pocket</div>
          </div>
        </div>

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

        <div className="text-xs text-[#64748B]">
          © 2026 ChangChui • ระบบบริหารงบประมาณงานก่อสร้าง
        </div>
      </aside>

      {/* Right Auth Card Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 bg-[#F8FAFC] lg:bg-white">
        <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-xs p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[#0F172A]">ยินดีต้อนรับสู่ ChangChui</h2>
            <p className="text-sm text-[#64748B]">
              {isRegister
                ? 'สร้างบัญชีด้วยอีเมลที่ใช้งานได้จริงและรหัสผ่านที่ปลอดภัย'
                : 'เข้าสู่ระบบเพื่อจัดการกระเป๋างบก่อสร้างของคุณ'}
            </p>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-sm font-semibold">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg transition cursor-pointer ${
                !isRegister ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg transition cursor-pointer ${
                isRegister ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B] hover:text-[#0F172A]'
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

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {isRegister && (
              <div className="space-y-1">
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

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">อีเมล</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition ${
                    isRegister && email.length > 0 && !emailValid
                      ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/15'
                      : 'border-[#E2E8F0] focus:border-[#0F172A] focus:ring-[#0F172A]/10'
                  }`}
                />
              </div>
              {isRegister && email.length > 0 && !emailValid && (
                <p className="text-[11px] text-[#B91C1C]">
                  รูปแบบอีเมลไม่ถูกต้อง (ต้องมีชื่อโดเมนจริง เช่น @gmail.com, @outlook.com)
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">รหัสผ่าน</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'ตั้งรหัสผ่านที่ปลอดภัย (เช่น MySite@2026)' : 'กรอกรหัสผ่าน'}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Live Password Security Checklist (แสดงเฉพาะโหมดสมัครสมาชิก) */}
            {isRegister && (
              <>
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#334155]">ความปลอดภัยรหัสผ่าน</span>
                    {password.length > 0 && (
                      <span className="font-semibold" style={{ color: strengthInfo.color }}>
                        {strengthInfo.label}
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: password.length === 0 ? '0%' : strengthInfo.width,
                        backgroundColor: strengthInfo.color,
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5">
                    {PASSWORD_RULES.map((rule) => {
                      const ok = rule.test(password);
                      return (
                        <div
                          key={rule.key}
                          className={`flex items-center gap-1.5 text-[11px] ${
                            ok ? 'text-[#047857] font-medium' : 'text-[#64748B]'
                          }`}
                        >
                          {ok ? (
                            <Check className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          )}
                          <span>{rule.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">ยืนยันรหัสผ่าน</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="พิมพ์รหัสผ่านอีกครั้งให้ตรงกัน"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition ${
                        !passwordsMatch
                          ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/15'
                          : 'border-[#E2E8F0] focus:border-[#0F172A] focus:ring-[#0F172A]/10'
                      }`}
                    />
                  </div>
                  {!passwordsMatch && (
                    <p className="text-[11px] text-[#B91C1C]">รหัสผ่านทั้งสองช่องยังไม่ตรงกัน</p>
                  )}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] transition cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'กำลังตรวจสอบและดำเนินการ...'
                : isRegister
                ? 'สร้างบัญชีและเริ่มใช้งาน'
                : 'เข้าสู่ระบบ'}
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
