import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Wallet } from 'lucide-react';
import { authApi, getStoredToken, setStoredToken, clearStoredToken } from './api.js';
import Navbar from './components/Navbar.jsx';
import AuthPage from './components/AuthPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import PocketDetail from './components/PocketDetail.jsx';
import AdminPanel from './components/AdminPanel.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getStoredToken()));
  const [authNotice, setAuthNotice] = useState('');

  // activeView: 'dashboard' | 'detail' | 'admin'
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedPocketId, setSelectedPocketId] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // ตรวจ Session อัตโนมัติเมื่อเปิด/รีเฟรชหน้าเว็บ (เรียก GET /api/auth/me)
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    let cancelled = false;
    authApi
      .me()
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setActiveView(res.user.role === 'admin' ? 'admin' : 'dashboard');
      })
      .catch((err) => {
        if (cancelled) return;
        clearStoredToken();
        setUser(null);
        if (err.status === 403) {
          setAuthNotice(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthSuccess = (token, loggedInUser) => {
    setStoredToken(token);
    setUser(loggedInUser);
    setAuthNotice('');
    setSelectedPocketId(null);
    setActiveView(loggedInUser.role === 'admin' ? 'admin' : 'dashboard');
    notify(`ยินดีต้อนรับ, ${loggedInUser.name}`, 'success');
  };

  const handleLogout = useCallback((noticeMessage = '') => {
    clearStoredToken();
    setUser(null);
    setSelectedPocketId(null);
    setActiveView('dashboard');
    setAuthNotice(typeof noticeMessage === 'string' ? noticeMessage : '');
  }, []);

  const handleNavigate = (view) => {
    // RBAC ฝั่ง UI (ควบคู่กับ RBAC ฝั่ง Backend): กันไม่ให้ user ธรรมดาเปิดหน้า admin
    if (view === 'admin' && user?.role !== 'admin') return;
    setSelectedPocketId(null);
    setActiveView(view);
  };

  const handleSelectPocket = (pocketId) => {
    setSelectedPocketId(pocketId);
    setActiveView('detail');
  };

  // Loading Splash ระหว่างตรวจ JWT
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <span className="w-12 h-12 rounded-2xl bg-[#0F172A] flex items-center justify-center animate-pulse">
          <Wallet className="w-6 h-6 text-[#F59E0B]" />
        </span>
        <p className="text-sm font-medium text-[#64748B]">กำลังตรวจสอบสิทธิ์การใช้งาน...</p>
      </div>
    );
  }

  // ยังไม่ล็อกอิน → แสดงหน้า Login / Register
  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} initialMessage={authNotice} />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={handleNavigate}
        onLogout={() => handleLogout('')}
      />

      <main className="flex-1">
        {activeView === 'admin' && user.role === 'admin' && (
          <AdminPanel
            currentUser={user}
            onNotify={notify}
            onAuthError={(msg) => handleLogout(msg)}
          />
        )}

        {activeView === 'dashboard' && (
          <Dashboard
            onSelectPocket={handleSelectPocket}
            onNotify={notify}
            onAuthError={(msg) => handleLogout(msg)}
          />
        )}

        {activeView === 'detail' && selectedPocketId && (
          <PocketDetail
            pocketId={selectedPocketId}
            onBack={() => handleNavigate('dashboard')}
            onNotify={notify}
            onAuthError={(msg) => handleLogout(msg)}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                : 'bg-[#0F172A] border-[#1E293B] text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
