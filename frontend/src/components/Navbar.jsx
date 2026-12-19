import { Wallet, LayoutGrid, Shield, LogOut, User } from 'lucide-react';

export default function Navbar({ user, activeView, onNavigate, onLogout }) {
  const isAdmin = user?.role === 'admin';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand + Navigation Tabs */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-[#0F172A] flex items-center justify-center shadow-xs group-hover:scale-[1.03] transition-transform">
              <Wallet className="w-5 h-5 text-[#F59E0B]" />
            </span>
            <span className="text-lg font-bold tracking-tight text-[#0F172A]">ChangChui</span>
          </button>

          {/* Navigation Switcher (RBAC: แสดงแท็บผู้ดูแลระบบเฉพาะ role === 'admin') */}
          <nav className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-xs font-semibold">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeView === 'dashboard' || activeView === 'detail'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>กระเป๋างบ</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-[#B45309]" />
                <span className="hidden sm:inline">ผู้ดูแลระบบ</span>
                <span className="px-1.5 py-0.5 rounded-md text-[11px] font-bold bg-[#FEF3C7] text-[#B45309]">
                  Admin
                </span>
              </button>
            )}
          </nav>
        </div>

        {/* User Badge + Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className={`hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border ${
              isAdmin
                ? 'bg-[#FEF3C7]/70 border-[#F59E0B]/30 text-[#92400E]'
                : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]'
            }`}
          >
            {isAdmin ? (
              <Shield className="w-3.5 h-3.5 text-[#B45309]" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#64748B]" />
            )}
            <span className="max-w-[200px] truncate">
              {isAdmin ? `${user.name} • แอดมินระบบ` : `สวัสดี, ${user.name}`}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </header>
  );
}
