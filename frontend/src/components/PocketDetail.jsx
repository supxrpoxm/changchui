import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  PlusCircle,
  Search,
  Building2,
  AlertTriangle,
  Receipt,
  X,
} from 'lucide-react';
import { pocketsApi, expensesApi } from '../api.js';
import { formatBaht, formatThaiDate, getTodayISO, getPocketColor } from '../utils/format.js';
import PocketModal from './PocketModal.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

const STATUS_STYLE = {
  safe: { label: (pct) => `ปลอดภัย ${pct}%`, cls: 'bg-[#D1FAE5] text-[#047857]', bar: '#059669' },
  warning: { label: (pct) => `ใกล้เต็มงบ ${pct}%`, cls: 'bg-[#FEF3C7] text-[#B45309]', bar: '#D97706' },
  over_budget: { label: (pct) => `เกินงบ ${pct}%`, cls: 'bg-[#FEE2E2] text-[#B91C1C]', bar: '#EF4444' },
  unlimited: { label: () => 'ไม่จำกัดงบ', cls: 'bg-[#F1F5F9] text-[#475569]', bar: '#64748B' },
};

export default function PocketDetail({ pocketId, onBack, onNotify, onAuthError }) {
  const [pocket, setPocket] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Expense Form State (รองรับทั้งเพิ่มใหม่และแก้ไขในฟอร์มเดียว!)
  const [editingExpense, setEditingExpense] = useState(null);
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modals State
  const [editPocketOpen, setEditPocketOpen] = useState(false);
  const [deletePocketOpen, setDeletePocketOpen] = useState(false);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce ช่องค้นหา 250ms เพื่อไม่ให้ยิง API ทุกตัวอักษรที่พิมพ์
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const [refreshTick, setRefreshTick] = useState(0);
  const triggerRefresh = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    expensesApi
      .list(pocketId, debouncedSearch)
      .then((res) => {
        if (cancelled) return;
        setPocket(res.pocket);
        setExpenses(res.expenses);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err.message);
          return;
        }
        onNotify(err.message || 'โหลดข้อมูลกระเป๋าไม่สำเร็จ', 'error');
        if (err.status === 404) onBack();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pocketId, debouncedSearch, refreshTick, onAuthError, onNotify, onBack]);

  const resetForm = () => {
    setEditingExpense(null);
    setTitle('');
    setVendor('');
    setAmount('');
    setDate(getTodayISO());
    setNote('');
    setFormError('');
  };

  const startEditExpense = (item) => {
    setEditingExpense(item);
    setTitle(item.title);
    setVendor(item.vendor || '');
    setAmount(String(item.amount));
    setDate(item.date || getTodayISO());
    setNote(item.note || '');
    setFormError('');
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('กรุณากรอกชื่อรายการ');
      return;
    }
    const numAmount = Number(amount);
    if (!amount || Number.isNaN(numAmount) || numAmount <= 0) {
      setFormError('จำนวนเงินต้องมากกว่า 0 บาท');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        vendor: vendor.trim(),
        amount: numAmount,
        date: date || getTodayISO(),
        note: note.trim(),
      };

      if (editingExpense) {
        await expensesApi.update(editingExpense.id, payload);
        onNotify('แก้ไขรายการค่าใช้จ่ายเรียบร้อย', 'success');
      } else {
        await expensesApi.create(pocketId, payload);
        onNotify('บันทึกรายจ่ายใหม่เรียบร้อย', 'success');
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError(err.message);
        return;
      }
      setFormError(err.message || 'บันทึกรายการไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePocket = async (payload) => {
    await pocketsApi.update(pocketId, payload);
    onNotify('อัปเดตข้อมูลกระเป๋างบเรียบร้อย', 'success');
    triggerRefresh();
  };

  const handleConfirmDeletePocket = async () => {
    setDeleting(true);
    try {
      await pocketsApi.remove(pocketId);
      onNotify('ลบกระเป๋างบเรียบร้อยแล้ว', 'success');
      onBack();
    } catch (err) {
      onNotify(err.message || 'ลบกระเป๋าไม่สำเร็จ', 'error');
      setDeletePocketOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeleteExpense = async () => {
    if (!deleteExpenseTarget) return;
    setDeleting(true);
    try {
      await expensesApi.remove(deleteExpenseTarget.id);
      if (editingExpense?.id === deleteExpenseTarget.id) resetForm();
      onNotify('ลบรายการค่าใช้จ่ายแล้ว', 'success');
      setDeleteExpenseTarget(null);
      triggerRefresh();
    } catch (err) {
      onNotify(err.message || 'ลบรายการไม่สำเร็จ', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading || !pocket) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="h-9 w-40 bg-[#E2E8F0] rounded-xl animate-pulse" />
        <div className="h-36 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-80 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse" />
          <div className="lg:col-span-7 h-80 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse" />
        </div>
      </div>
    );
  }

  const colorObj = getPocketColor(pocket.color);
  const st = STATUS_STYLE[pocket.budget_status] || STATUS_STYLE.safe;
  const isUnlimited = pocket.budget_status === 'unlimited';
  const isOver = pocket.budget_status === 'over_budget';
  const barPercent = isUnlimited ? 0 : Math.min(100, Math.max(0, pocket.percent_used || 0));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>กลับหน้ารวมกระเป๋า</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditPocketOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] transition cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>แก้ไขกระเป๋า</span>
          </button>
          <button
            type="button"
            onClick={() => setDeletePocketOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA] transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ลบกระเป๋า</span>
          </button>
        </div>
      </div>

      {/* Pocket Hero Summary Card */}
      <section
        className={`rounded-2xl bg-white p-5 sm:p-6 space-y-4 ${
          isOver ? 'border border-[#FCA5A5] ring-1 ring-[#FEE2E2]' : 'border border-[#E2E8F0]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span
              className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0"
              style={{ backgroundColor: colorObj.hex }}
            >
              <Building2 className="w-6 h-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">{pocket.name}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${st.cls}`}>
                  {st.label(pocket.percent_used)}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isUnlimited
                  ? 'กระเป๋าแบบไม่จำกัดวงเงิน (บวกสะสมยอดใช้จ่ายต่อเนื่อง)'
                  : 'กระเป๋าแบบควบคุมงบประมาณพร้อมแจ้งเตือนเมื่อใกล้เกินงบ'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 sm:text-right">
            <div>
              <div className="text-xs text-[#64748B]">ใช้จ่ายไปแล้ว</div>
              <div
                className={`text-xl sm:text-2xl font-bold font-money ${
                  isOver ? 'text-[#B91C1C]' : 'text-[#0F172A]'
                }`}
              >
                {formatBaht(pocket.total_spent)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B]">งบที่ตั้งไว้</div>
              <div className="text-xl sm:text-2xl font-bold font-money text-[#475569]">
                {isUnlimited ? 'ไม่จำกัด' : formatBaht(pocket.budget_limit)}
              </div>
            </div>
          </div>
        </div>

        {!isUnlimited && (
          <div className="space-y-2">
            <div className="w-full h-3 rounded-full bg-[#F1F5F9] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${barPercent}%`, backgroundColor: st.bar }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              {isOver ? (
                <span className="inline-flex items-center gap-1 font-semibold font-money text-[#B91C1C]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  เกินงบประมาณ {formatBaht(Math.abs(pocket.remaining_budget))}
                </span>
              ) : (
                <span
                  className={`font-semibold font-money ${
                    pocket.budget_status === 'warning' ? 'text-[#B45309]' : 'text-[#047857]'
                  }`}
                >
                  คงเหลือ {formatBaht(pocket.remaining_budget)}
                </span>
              )}
              <span className="text-[#64748B]">ทั้งหมด {pocket.expense_count} รายการ</span>
            </div>
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Edit Expense Form */}
        <div className="lg:col-span-5 lg:sticky lg:top-22 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              {editingExpense ? (
                <>
                  <Pencil className="w-4 h-4 text-[#B45309]" />
                  <span>แก้ไขรายการค่าใช้จ่าย</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4 text-[#0F172A]" />
                  <span>เพิ่มรายการค่าใช้จ่ายใหม่</span>
                </>
              )}
            </h2>
            {editingExpense && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                ยกเลิก
              </button>
            )}
          </div>

          {formError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#B91C1C]">
              {formError}
            </div>
          )}

          <form onSubmit={handleExpenseSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">ชื่อรายการ *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น ปูนซีเมนต์ปอร์ตแลนด์ 50 ถุง"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">ร้านค้า / ช่าง</label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="เช่น ไทวัสดุ สาขาลาดพร้าว"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">จำนวนเงิน (บาท) *</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="12500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-money font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">วันที่ *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">หมายเหตุ (ถ้ามี)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น ส่งหน้างานรอบเช้า มีใบกำกับภาษี"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-2.5 rounded-xl text-sm font-semibold text-white transition cursor-pointer disabled:opacity-50 ${
                editingExpense
                  ? 'bg-[#B45309] hover:bg-[#92400E]'
                  : 'bg-[#0F172A] hover:bg-[#1E293B]'
              }`}
            >
              {submitting
                ? 'กำลังบันทึก...'
                : editingExpense
                ? 'บันทึกการแก้ไข'
                : '+ บันทึกรายจ่าย'}
            </button>
          </form>
        </div>

        {/* Right: Searchable Expense List */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">รายการค่าใช้จ่าย</h2>
              <p className="text-xs text-[#64748B]">
                แสดง {expenses.length} รายการ {debouncedSearch && `(ค้นหา: "${debouncedSearch}")`}
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหารายการหรือร้านค้า..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0F172A] transition"
              />
            </div>
          </div>

          {expenses.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] py-10 px-4 text-center space-y-2">
              <Receipt className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <div className="text-sm font-semibold text-[#334155]">
                {debouncedSearch ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'ยังไม่มีรายการค่าใช้จ่ายในกระเป๋านี้'}
              </div>
              <p className="text-xs text-[#64748B]">
                {debouncedSearch
                  ? 'ลองเปลี่ยนคำค้นหาหรือล้างช่องค้นหา'
                  : 'เริ่มบันทึกรายจ่ายแรกจากฟอร์มทางซ้ายมือได้เลย'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((item) => {
                const isEditingThis = editingExpense?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      isEditingThis
                        ? 'border-[#D97706] bg-[#FEF3C7]/25'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#0F172A]">{item.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F5F9] text-[#475569]">
                          {formatThaiDate(item.date)}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] truncate">
                        {item.vendor ? `ร้านค้า: ${item.vendor}` : 'ไม่ได้ระบุร้านค้า'}
                        {item.note ? ` • หมายเหตุ: ${item.note}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-base font-bold font-money text-[#0F172A]">
                        {formatBaht(item.amount)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditExpense(item)}
                          title="แก้ไขรายการ"
                          className="p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteExpenseTarget(item)}
                          title="ลบรายการ"
                          className="p-2 rounded-lg text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#B91C1C] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Edit Pocket Modal */}
      <PocketModal
        open={editPocketOpen}
        initialPocket={pocket}
        onClose={() => setEditPocketOpen(false)}
        onSave={handleUpdatePocket}
      />

      {/* Confirm Delete Pocket */}
      <ConfirmDialog
        open={deletePocketOpen}
        title={`ลบกระเป๋า "${pocket.name}"?`}
        message={`การลบกระเป๋านี้จะลบรายการค่าใช้จ่ายทั้ง ${pocket.expense_count} รายการที่อยู่ข้างในออกถาวร (ON DELETE CASCADE) และไม่สามารถกู้คืนได้`}
        confirmLabel="ลบกระเป๋าถาวร"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDeletePocket}
        onCancel={() => setDeletePocketOpen(false)}
      />

      {/* Confirm Delete Expense */}
      <ConfirmDialog
        open={Boolean(deleteExpenseTarget)}
        title="ลบรายการค่าใช้จ่ายนี้?"
        message={
          deleteExpenseTarget
            ? `ยืนยันการลบ "${deleteExpenseTarget.title}" จำนวน ${formatBaht(deleteExpenseTarget.amount)} ออกจากกระเป๋า "${pocket.name}"`
            : ''
        }
        confirmLabel="ลบรายการ"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDeleteExpense}
        onCancel={() => setDeleteExpenseTarget(null)}
      />
    </div>
  );
}
