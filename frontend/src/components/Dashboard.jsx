import { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  Receipt,
  TrendingUp,
  Plus,
  ArrowRight,
  AlertTriangle,
  Building2,
  FolderPlus,
} from 'lucide-react';
import { pocketsApi } from '../api.js';
import { formatBaht, getPocketColor } from '../utils/format.js';
import PocketModal from './PocketModal.jsx';

const STATUS_BADGE = {
  safe: {
    label: (pct) => `ปลอดภัย ${pct}%`,
    cls: 'bg-[#D1FAE5] text-[#047857]',
    barColor: '#059669',
  },
  warning: {
    label: (pct) => `ใกล้เต็มงบ ${pct}%`,
    cls: 'bg-[#FEF3C7] text-[#B45309]',
    barColor: '#D97706',
  },
  over_budget: {
    label: (pct) => `เกินงบ ${pct}%`,
    cls: 'bg-[#FEE2E2] text-[#B91C1C]',
    barColor: '#EF4444',
  },
  unlimited: {
    label: () => 'ไม่จำกัดงบ',
    cls: 'bg-[#F1F5F9] text-[#475569]',
    barColor: '#64748B',
  },
};

export default function Dashboard({ onSelectPocket, onNotify, onAuthError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  const refreshPockets = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    pocketsApi
      .list()
      .then((res) => {
        if (cancelled) return;
        setError('');
        setData(res);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err.message);
          return;
        }
        setError(err.message || 'โหลดข้อมูลกระเป๋างบไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick, onAuthError]);

  const handleCreatePocket = async (payload) => {
    await pocketsApi.create(payload);
    onNotify('สร้างกระเป๋างบใหม่เรียบร้อยแล้ว', 'success');
    refreshPockets();
  };

  const summary = data?.summary;
  const pockets = data?.pockets || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
      {error && (
        <div className="px-4 py-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-sm font-medium text-[#B91C1C] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={refreshPockets}
            className="px-3 py-1 rounded-lg bg-white text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] cursor-pointer"
          >
            ลองใหม่
          </button>
        </div>
      )}

      {/* Top 3 KPI Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-[#E2E8F0] p-5 animate-pulse space-y-3">
              <div className="h-4 w-28 bg-[#E2E8F0] rounded" />
              <div className="h-8 w-40 bg-[#E2E8F0] rounded" />
              <div className="h-3 w-36 bg-[#F1F5F9] rounded" />
            </div>
          ))
        ) : (
          <>
            {/* KPI 1: Total Budget */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#64748B]">งบที่ตั้งไว้รวม</span>
                <span className="w-9 h-9 rounded-xl bg-[#F1F5F9] text-[#334155] flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-money text-[#0F172A]">
                {formatBaht(summary?.total_budget || 0)}
              </div>
              <div className="text-xs text-[#64748B]">
                รวม {summary?.budgeted_pocket_count || 0} กระเป๋าที่ตั้งวงเงินงบประมาณ
              </div>
            </div>

            {/* KPI 2: Total Spent */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#64748B]">ใช้จ่ายสะสมทั้งหมด</span>
                <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-money text-[#0F172A]">
                {formatBaht(summary?.total_spent || 0)}
              </div>
              <div className="text-xs text-[#64748B]">
                รวมยอดใช้จ่ายทุกกระเป๋า ({summary?.pocket_count || 0} หมวดงาน • {summary?.expense_count || 0} รายการ)
              </div>
            </div>

            {/* KPI 3: Remaining Budget */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#64748B]">งบคงเหลือสุทธิ</span>
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    summary?.total_remaining !== null && summary?.total_remaining < 0
                      ? 'bg-[#FEE2E2] text-[#B91C1C]'
                      : 'bg-[#D1FAE5] text-[#047857]'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div
                className={`text-2xl sm:text-3xl font-bold font-money ${
                  summary?.total_remaining === null
                    ? 'text-[#64748B]'
                    : summary.total_remaining < 0
                    ? 'text-[#B91C1C]'
                    : 'text-[#047857]'
                }`}
              >
                {summary?.total_remaining === null
                  ? '—'
                  : summary.total_remaining < 0
                  ? `-${formatBaht(Math.abs(summary.total_remaining))}`
                  : formatBaht(summary.total_remaining)}
              </div>
              <div className="text-xs text-[#64748B]">
                {summary?.total_remaining === null
                  ? 'ยังไม่มีกระเป๋าที่ตั้งวงเงินงบ'
                  : 'จากกระเป๋าที่ตั้งวงเงิน (ไม่รวมกระเป๋าไม่จำกัดงบ)'}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Pockets Section Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">กระเป๋างบก่อสร้าง</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              เลือกกระเป๋าเพื่อดูรายการค่าใช้จ่ายหรือบันทึกรายการใหม่
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] shadow-2xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>สร้างกระเป๋าใหม่</span>
          </button>
        </div>

        {/* Pockets Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-[#E2E8F0] p-5 animate-pulse space-y-4">
                <div className="flex justify-between">
                  <div className="h-10 w-44 bg-[#E2E8F0] rounded-xl" />
                  <div className="h-6 w-20 bg-[#F1F5F9] rounded-full" />
                </div>
                <div className="h-3 w-full bg-[#F1F5F9] rounded-full" />
                <div className="h-4 w-32 bg-[#E2E8F0] rounded" />
              </div>
            ))}
          </div>
        ) : pockets.length === 0 ? (
          /* Clean Empty State for New Users */
          <div className="rounded-2xl bg-white border border-dashed border-[#CBD5E1] p-10 sm:p-14 text-center space-y-4">
            <span className="w-14 h-14 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
              <FolderPlus className="w-7 h-7" />
            </span>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-[#0F172A]">ยังไม่มีกระเป๋างบก่อสร้าง</h2>
              <p className="text-sm text-[#64748B]">
                เริ่มสร้างกระเป๋าแรกของคุณได้เลย เช่น &ldquo;งานโครงสร้าง&rdquo;, &ldquo;ค่าแรงช่าง&rdquo; หรือ &ldquo;งานตกแต่ง&rdquo;
                โดยเลือกได้ว่าจะตั้งวงเงินหรือจดสะสมอย่างเดียว
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>สร้างกระเป๋าใบแรก</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pockets.map((pocket) => {
              const colorObj = getPocketColor(pocket.color);
              const badge = STATUS_BADGE[pocket.budget_status] || STATUS_BADGE.safe;
              const isOver = pocket.budget_status === 'over_budget';
              const isUnlimited = pocket.budget_status === 'unlimited';
              const barPercent = isUnlimited ? 0 : Math.min(100, Math.max(0, pocket.percent_used || 0));

              return (
                <button
                  key={pocket.id}
                  type="button"
                  onClick={() => onSelectPocket(pocket.id)}
                  className={`text-left rounded-2xl bg-white p-5 sm:p-6 transition-all cursor-pointer group hover:-translate-y-0.5 hover:shadow-md ${
                    isOver
                      ? 'border border-[#FCA5A5] ring-1 ring-[#FEE2E2]'
                      : 'border border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 shadow-2xs"
                        style={{ backgroundColor: colorObj.hex }}
                      >
                        <Building2 className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#0F172A] truncate group-hover:text-[#0F172A]">
                          {pocket.name}
                        </h3>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          {pocket.expense_count} รายการ •{' '}
                          {isUnlimited ? 'เก็บยอดสะสมต่อเนื่อง' : 'ควบคุมงบประมาณ'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${badge.cls}`}
                    >
                      {badge.label(pocket.percent_used)}
                    </span>
                  </div>

                  {/* Card Body: Unlimited vs Budgeted */}
                  {isUnlimited ? (
                    <div className="mt-5 space-y-3">
                      <div className="rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] px-4 py-3.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#64748B]">ยอดใช้จ่ายสะสม</span>
                        <span className="text-xl font-bold font-money text-[#0F172A]">
                          {formatBaht(pocket.total_spent)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#64748B]">ไม่มีวงเงินจำกัด</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#334155] group-hover:translate-x-0.5 transition-transform">
                          ดูรายละเอียด <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <div className="text-[#64748B]">
                          ใช้ไป{' '}
                          <strong
                            className={`text-sm font-money ${
                              isOver ? 'text-[#B91C1C]' : 'text-[#0F172A]'
                            }`}
                          >
                            {formatBaht(pocket.total_spent)}
                          </strong>{' '}
                          <span className="font-money text-[#64748B]">
                            / {formatBaht(pocket.budget_limit)}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${barPercent}%`,
                            backgroundColor: badge.barColor,
                          }}
                        />
                      </div>

                      {/* Remaining / Over Budget Footer */}
                      <div className="flex items-center justify-between text-xs pt-0.5">
                        {isOver ? (
                          <span className="inline-flex items-center gap-1 font-semibold font-money text-[#B91C1C]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            เกินงบ {formatBaht(Math.abs(pocket.remaining_budget))}
                          </span>
                        ) : (
                          <span
                            className={`font-semibold font-money ${
                              pocket.budget_status === 'warning' ? 'text-[#B45309]' : 'text-[#047857]'
                            }`}
                          >
                            เหลือ {formatBaht(pocket.remaining_budget)}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 font-semibold text-[#334155] group-hover:translate-x-0.5 transition-transform">
                          ดูรายละเอียด <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <PocketModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleCreatePocket}
      />
    </div>
  );
}
