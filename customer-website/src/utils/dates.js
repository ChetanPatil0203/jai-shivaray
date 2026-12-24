export function getTodayDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}

export function addDaysToDateKey(baseDateKey, offsetDays) {
  const [y, m, d] = String(baseDateKey).split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + offsetDays));
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatReadableDate(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || '';
  const today = getTodayDateKey();
  const tomorrow = addDaysToDateKey(today, 1);
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const formatted = dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  if (dateKey === today) return `Today · ${formatted}`;
  if (dateKey === tomorrow) return `Tomorrow · ${formatted}`;
  return formatted;
}

export function formatShortChip(dateKey) {
  const today = getTodayDateKey();
  const tomorrow = addDaysToDateKey(today, 1);
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayLabel =
    dateKey === today
      ? 'Today'
      : dateKey === tomorrow
        ? 'Tomorrow'
        : dt.toLocaleDateString('en-IN', { weekday: 'short' });
  const dateLabel = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return { dayLabel, dateLabel };
}

export function buildWhatsAppBookingUrl(phoneRaw, booking, courtInfo) {
  const digits = String(phoneRaw || '8956320427').replace(/\D/g, '');
  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  const displayIds = booking.displayIds || booking.id;
  const displayTimes = booking.displayTimes || booking.time;
  const displayTotal = Number(booking.totalAmount || booking.amount || 300);
  const statusTitle =
    booking.status === 'Pending'
      ? 'Payment Screenshot Uploaded (Pending Verification) ⏳'
      : 'Booking Confirmed ✅';
  const text = [
    `*Jai Shivaray Kelivanam Badminton Court*`,
    statusTitle,
    `Booking ID: *${displayIds}*`,
    `Player: ${booking.customer} (${booking.phone || ''})`,
    `Date: ${formatReadableDate(booking.date)}`,
    `Time: ${displayTimes}`,
    `Court: ${booking.court || 'Court 1'}`,
    `Amount: ₹${displayTotal} (${booking.paymentLabel || 'UPI QR Payment'} - ${booking.paymentStatusLabel || 'Verification Pending'})`,
    booking.paymentNote ? `Note: ${booking.paymentNote}` : '',
    `Address: ${courtInfo?.address || 'Service Road, beside Jain Mandir and behind Gujral Petrol Pump, Dadawadi, Jalgaon'}`,
    booking.status === 'Pending' ? 'Please verify my payment screenshot attached here & confirm my slot.' : '',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}
