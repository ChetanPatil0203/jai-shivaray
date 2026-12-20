const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toDateKey(offsetDays = 0, baseDate = new Date()) {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function makeDateKey(year, monthIndex, dayNum) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(dayNum).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function normalizeDateKey(input) {
  const raw = String(input || '').trim();
  if (!raw || raw === 'Today') return toDateKey(0);
  if (raw === 'Tomorrow') return toDateKey(1);
  if (raw === 'Yesterday') return toDateKey(-1);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return toDateKey(0);
}

export function parseDateKey(dateKey) {
  const [y, m, d] = String(normalizeDateKey(dateKey)).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateDisplay(dateKey) {
  const key = normalizeDateKey(dateKey);
  if (key === toDateKey(0)) return 'Today';
  if (key === toDateKey(1)) return 'Tomorrow';
  if (key === toDateKey(-1)) return 'Yesterday';
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

export function formatDateWithDay(dateKey) {
  const key = normalizeDateKey(dateKey);
  const d = parseDateKey(key);
  const tag = `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
  if (key === toDateKey(0)) return `Today (${tag})`;
  if (key === toDateKey(1)) return `Tomorrow (${tag})`;
  if (key === toDateKey(-1)) return `Yesterday (${tag})`;
  return `${DOW_SHORT[d.getDay()]}, ${tag}`;
}
