import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  ShieldCheck,
  FolderKanban,
  Banknote,
  Search,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../api.js';
import { formatBaht } from '../utils/format.js';
import ConfirmDialog from './ConfirmDialog.jsx';

const AVATAR_BG = [
  'bg-[#0F172A] text-white',
  'bg-[#D1FAE5] text-[#047857]',
  'bg-[#FEF3C7] text-[#B45309]',
  'bg-[#E0E7FF] text-[#4338CA]',
  'bg-[#334155] text-white',
];

export default function AdminPanel({ currentUser, onNotify, onAuthError }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const [refreshTick, setRefreshTick] = useState(0);
  const refreshAdmin = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([adminApi.stats(), adminApi.users(debouncedSearch)])
      .then(([statsRes, usersRes]) => {
        if (cancelled) return;
        setStats(statsRes);
        setUsers(usersRes.users || []);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err.message);
          return;
        }
        onNotify(err.message || 'โหลดข้อมูลผู้ดูแลระบบไม่สำเร็จ', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, refreshTick, onAuthError, onNotify]);

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setBusyId(targetUser.id);
    try {
      await adminApi.updateRole(targetUser.id, nextRole);
      onNotify(`เปลี่ยนสิทธิ์ของ ${targetUser.name} เป็น ${nextRole} แล้ว`, 'success');
      refreshAdmin();
    } catch (err) {
      onNotify(err.message || 'เปลี่ยนสิทธิ์ไม่สำเร็จ', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setBusyId(confirmState.user.id);
    try {
      if (confirmState.type === 'status') {
        await adminApi.updateStatus(confirmState.user.id, confirmState.nextActive);
        onNotify(
          confirmState.nextActive
            ? `เปิดใช้งานบัญชี ${confirmState.user.name} แล้ว`
            : `ระงับการใช้งานบัญชี ${confirmState.user.name} แล้ว`,
          'success'
        );
      } else if (confirmState.type === 'delete') {
        await adminApi.removeUser(confirmState.user.id);
        onNotify(`ลบบัญชี ${confirmState.user.name} เรียบร้อยแล้ว`, 'success');
      }
      setConfirmState(null);
      refreshAdmin();
    } catch (err) {
      onNotify(err.message || 'ดำเนินการไม่สำเร็จ', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">แผงควบคุมผู้ดูแลระบบ</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/30">
              role=&quot;admin&quot;
            </span>
          </div>
          <p className="text-sm text-[#64748B] mt-1">
            ภาพรวมผู้ใช้งาน กระเป๋างบก่อสร้าง และจัดการสิทธิ์การเข้าถึงทั้งระบบ
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAdmin}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          รีเฟรชข้อมูล
        </button>
      </div>

      {/* 4 System Stats Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-[#E2E8F0] p-5 animate-pulse space-y-3">
              <div className="h-4 w-24 bg-[#E2E8F0] rounded" />
              <div className="h-8 w-20 bg-[#E2E8F0] rounded" />
            </div>
          ))
        ) : (
          <>
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-[#64748B]">ผู้ใช้ทั้งหมด</span>
                <span className="w-9 h-9 rounded-xl bg-[#F1F5F9] text-[#334155] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-money text-[#0F172A]">
                {stats?.total_users ?? 0}
              </div>
              <div className="text-xs text-[#64748B]">บัญชีผู้ใช้งานในระบบ</div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-[#64748B]">บัญชีที่ใช้งานอยู่</span>
                <span className="w-9 h-9 rounded-xl bg-[#D1FAE5] text-[#047857] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-money text-[#047857]">
                {stats?.active_users ?? 0}
              </div>
              <div className="text-xs text-[#64748B]">
                สถานะ: Active ({stats?.suspended_users ?? 0} ถูกระงับ)
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-[#64748B]">กระเป๋างบทั้งหมด</span>
                <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                  <FolderKanban className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-money text-[#0F172A]">
                {stats?.total_pockets ?? 0}
              </div>
              <div className="text-xs text-[#64748B]">รวมทุกโครงการก่อสร้าง</div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-[#64748B]">ยอดใช้จ่ายรวมในระบบ</span>
                <span className="w-9 h-9 rounded-xl bg-[#E2E8F0] text-[#0F172A] flex items-center justify-center">
                  <Banknote className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold font-money text-[#0F172A] truncate">
                {formatBaht(stats?.total_tracked_amount || 0)}
              </div>
              <div className="text-xs text-[#64748B]">
                จาก {stats?.total_expenses ?? 0} รายการที่บันทึก
              </div>
            </div>
          </>
        )}
      </section>

      {/* User Management Table */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">ตารางจัดการผู้ใช้งานระบบ</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              สลับสิทธิ์ User ↔ Admin ระงับบัญชีชั่วคราว หรือลบบัญชีผู้ใช้ (ไม่สามารถแก้ไข/ลบบัญชีแอดมินที่ล็อกอินอยู่ได้)
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อหรืออีเมล..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0F172A] transition"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">ชื่อ</th>
                <th className="py-3.5 px-4">อีเมล</th>
                <th className="py-3.5 px-4">บทบาท</th>
                <th className="py-3.5 px-4">สถานะ</th>
                <th className="py-3.5 px-4 text-right">จำนวนกระเป๋า</th>
                <th className="py-3.5 px-5 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {users.map((u, idx) => {
                const isSelf = u.id === currentUser.id;
                const isBusy = busyId === u.id;
                const initial = (u.name || u.email || '?').trim().charAt(0).toUpperCase();
                const avatarCls = AVATAR_BG[idx % AVATAR_BG.length];

                return (
                  <tr key={u.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarCls}`}
                        >
                          {initial}
                        </span>
                        <div>
                          <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {isSelf && (
                              <span className="text-xs font-medium text-[#64748B]">(คุณ)</span>
                            )}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            ยอดสะสม {formatBaht(u.total_spent)}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-money text-xs text-[#475569]">{u.email}</td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.is_active
                            ? 'bg-[#D1FAE5] text-[#047857]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'ถูกระงับ'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right font-money font-semibold text-[#0F172A]">
                      {u.pocket_count}
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex items-center justify-end gap-2 text-xs font-semibold">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleRole(u)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          User↔Admin
                        </button>

                        {u.is_active ? (
                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() =>
                              setConfirmState({
                                type: 'status',
                                user: u,
                                nextActive: false,
                                title: `ระงับบัญชี "${u.name}"?`,
                                message: 'ผู้ใช้คนนี้จะไม่สามารถเข้าสู่ระบบหรือใช้งาน API ได้จนกว่าแอดมินจะเปิดใช้งานอีกครั้ง',
                                confirmLabel: 'ระงับบัญชี',
                                tone: 'warning',
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#B45309] hover:bg-[#FDE68A]/70 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            ระงับ
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() =>
                              setConfirmState({
                                type: 'status',
                                user: u,
                                nextActive: true,
                                title: `เปิดใช้งานบัญชี "${u.name}"?`,
                                message: 'ผู้ใช้คนนี้จะสามารถกลับมาเข้าสู่ระบบและจัดการกระเป๋างบได้ตามปกติ',
                                confirmLabel: 'เปิดใช้งาน',
                                tone: 'warning',
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#D1FAE5] border border-[#10B981]/40 text-[#047857] hover:bg-[#A7F3D0]/70 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            เปิดใช้งาน
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            setConfirmState({
                              type: 'delete',
                              user: u,
                              title: `ลบบัญชี "${u.name}" ถาวร?`,
                              message: `กระเป๋างบทั้ง ${u.pocket_count} ใบและรายจ่ายทั้งหมดของบัญชีนี้จะถูกลบถาวร ไม่สามารถกู้คืนได้`,
                              confirmLabel: 'ลบบัญชีถาวร',
                              tone: 'danger',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          ลบ
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                    ไม่พบผู้ใช้งานที่ตรงกับคำค้นหา
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'ยืนยัน'}
        tone={confirmState?.tone || 'danger'}
        loading={busyId !== null}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
