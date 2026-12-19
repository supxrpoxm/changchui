import { useState, useEffect } from 'react';
import { Wallet, X, Check } from 'lucide-react';
import { POCKET_COLOR_OPTIONS } from '../utils/format.js';

export default function PocketModal({ open, initialPocket = null, onClose, onSave }) {
  if (!open) return null;
  return (
    <PocketModalContent
      key={initialPocket?.id ?? 'create'}
      initialPocket={initialPocket}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function PocketModalContent({ initialPocket, onClose, onSave }) {
  const limitedInit =
    initialPocket ? initialPocket.budget_limit !== null && initialPocket.budget_limit !== undefined : true;

  const [name, setName] = useState(initialPocket?.name || '');
  const [color, setColor] = useState(initialPocket?.color || 'emerald');
  const [hasBudget, setHasBudget] = useState(limitedInit);
  const [budgetLimit, setBudgetLimit] = useState(
    limitedInit && initialPocket?.budget_limit ? String(initialPocket.budget_limit) : ''
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialPocket);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('กรุณากรอกชื่อกระเป๋างบ');
      return;
    }

    let parsedBudget = null;
    if (hasBudget) {
      const num = Number(budgetLimit);
      if (!budgetLimit || Number.isNaN(num) || num <= 0) {
        setError('กรุณากรอกวงเงินงบประมาณที่มากกว่า 0 บาท (หรือปิดสวิตช์หากไม่ตั้งงบ)');
        return;
      }
      parsedBudget = num;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        color,
        budget_limit: parsedBudget,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'บันทึกกระเป๋าไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px]"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8F0] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#F1F5F9] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#D97706] text-white flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-[#0F172A]">
                {isEdit ? 'แก้ไขกระเป๋างบ' : 'สร้างกระเป๋างบใหม่'}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                กำหนดชื่อ สีประจำหมวดงาน และเลือกว่าจะตั้งวงเงินงบประมาณหรือไม่
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* Pocket Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-[#0F172A]">ชื่อกระเป๋า</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น งานโครงสร้าง, งานหลังคาและกันสาด, ค่าแรงช่าง"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
              autoFocus
            />
          </div>

          {/* 6 Color Swatches */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#0F172A]">ตัวเลือกสีกระเป๋า</label>
            <div className="flex items-center gap-3 flex-wrap">
              {POCKET_COLOR_OPTIONS.map((opt) => {
                const selected = color === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setColor(opt.key)}
                    title={opt.label}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                      selected ? 'ring-2 ring-offset-2 ring-[#0F172A] scale-105' : 'hover:scale-105 opacity-90'
                    }`}
                    style={{ backgroundColor: opt.hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Budget Toggle Box */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#0F172A]">ตั้งวงเงินงบประมาณ?</div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  เปิดเพื่อกำหนดงบสูงสุด หรือปิดเพื่อเก็บยอดใช้จ่ายสะสมอย่างเดียว
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={hasBudget}
                onClick={() => setHasBudget((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                  hasBudget ? 'bg-[#059669]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform mt-0.5 ${
                    hasBudget ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {hasBudget && (
              <div className="space-y-1.5 pt-1 border-t border-[#E2E8F0]">
                <label className="block text-xs font-semibold text-[#334155]">วงเงินงบประมาณ (บาท)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B] font-money">
                    ฿
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    placeholder="เช่น 120000"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-money font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 transition"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] transition cursor-pointer disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] transition cursor-pointer disabled:opacity-50"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึกกระเป๋า'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
