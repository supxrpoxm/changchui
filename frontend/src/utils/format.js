// ฟอร์แมตเงินบาทไทยพร้อมลูกน้ำ (เช่น ฿210,000 หรือ ฿1,250.50)
export const formatBaht = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `฿${num.toLocaleString('th-TH', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

// ฟอร์แมตวันที่ YYYY-MM-DD เป็นวันที่ไทย พ.ศ. (เช่น 19 ธ.ค. 2569)
const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export const formatThaiDate = (dateStr) => {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]) + 543;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(year) || monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return dateStr;
  }
  return `${day} ${THAI_MONTHS[monthIdx]} ${year}`;
};

export const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// ชุดสี 6 สีประจำกระเป๋า ตรงตาม ChangChui Design System เป๊ะ
export const POCKET_COLOR_OPTIONS = [
  { key: 'emerald', label: 'เขียวมรกต', hex: '#059669', bg: 'bg-[#059669]', soft: 'bg-[#D1FAE5]', text: 'text-[#047857]' },
  { key: 'amber',   label: 'ส้มอำพัน',   hex: '#D97706', bg: 'bg-[#D97706]', soft: 'bg-[#FEF3C7]', text: 'text-[#B45309]' },
  { key: 'slate',   label: 'เทาเข้ม',    hex: '#334155', bg: 'bg-[#334155]', soft: 'bg-[#E2E8F0]', text: 'text-[#334155]' },
  { key: 'blue',    label: 'ฟ้าคราม',    hex: '#0284C7', bg: 'bg-[#0284C7]', soft: 'bg-[#E0F2FE]', text: 'text-[#0369A1]' },
  { key: 'rose',    label: 'แดงกุหลาบ',  hex: '#E11D48', bg: 'bg-[#E11D48]', soft: 'bg-[#FFE4E6]', text: 'text-[#BE123C]' },
  { key: 'purple',  label: 'ม่วงคราม',   hex: '#4F46E5', bg: 'bg-[#4F46E5]', soft: 'bg-[#E0E7FF]', text: 'text-[#4338CA]' },
];

export const getPocketColor = (key) => {
  return POCKET_COLOR_OPTIONS.find((c) => c.key === key) || POCKET_COLOR_OPTIONS[0];
};
