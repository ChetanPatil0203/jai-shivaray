const formatHourRange = (startHour, durationHours = 1) => {
  const formatSingle = (h) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${hour12}:00 ${period}`;
  };
  const endHour = startHour + Math.max(1, Number(durationHours) || 1);
  const startPeriod = startHour >= 12 ? 'PM' : 'AM';
  const endPeriod = endHour >= 12 && endHour < 24 ? 'PM' : 'AM';
  const start12 = startHour === 0 ? 12 : startHour > 12 ? startHour - 12 : startHour;
  const end12 = endHour === 0 ? 12 : endHour > 12 ? endHour - 12 : endHour;
  if (startPeriod === endPeriod) {
    return `${start12}:00 – ${end12}:00 ${endPeriod}`;
  }
  return `${formatSingle(startHour)} – ${formatSingle(endHour)}`;
};

const BASE_TIME_SLOTS = Array.from({ length: 18 }, (_, index) => {
  const hour = 5 + index;
  return {
    index,
    hour,
    time: formatHourRange(hour, 1),
    shortTime: `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
    period: hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening',
  };
});

function parseTimeRangeHours(timeSlotStr) {
  const raw = String(timeSlotStr || '').trim();
  const match = raw.match(/(\d{1,2})(?::\d{2})?\s*(AM|PM)?\s*[–-]\s*(\d{1,2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!match) return null;
  const rawStart = Number(match[1]);
  const rawEnd = Number(match[3]);
  const endMer = (match[4] || match[2] || '').toUpperCase();
  const startMer = (match[2] || endMer).toUpperCase();

  const to24 = (h12, mer) => {
    if (mer === 'PM') return h12 === 12 ? 12 : h12 + 12;
    if (mer === 'AM') return h12 === 12 ? 0 : h12;
    return h12;
  };

  const startHour = to24(rawStart, startMer);
  let endHour = to24(rawEnd, endMer);
  if (endHour <= startHour) endHour += 12;

  const durationHours = Math.max(1, endHour - startHour);
  const hours = Array.from({ length: durationHours }, (_, idx) => startHour + idx);
  const coveredSlots = hours
    .map((h) => BASE_TIME_SLOTS.find((s) => s.hour === h)?.time)
    .filter(Boolean);

  return { startHour, endHour, durationHours, hours, coveredSlots };
}

function getCoveredSlotTimes(timeSlotStr, durationOverride) {
  const parsed = parseTimeRangeHours(timeSlotStr);
  if (!parsed) return timeSlotStr ? [timeSlotStr] : [];
  const dur = Math.max(1, Number(durationOverride || parsed.durationHours) || 1);
  if (dur === parsed.durationHours && parsed.coveredSlots.length) {
    return parsed.coveredSlots;
  }
  return Array.from({ length: dur }, (_, idx) => BASE_TIME_SLOTS.find((s) => s.hour === parsed.startHour + idx)?.time)
    .filter(Boolean);
}

function doTimeSlotsOverlap(slotA, slotB) {
  if (!slotA || !slotB) return false;
  if (slotA === slotB) return true;
  const parsedA = parseTimeRangeHours(slotA);
  const parsedB = parseTimeRangeHours(slotB);
  if (!parsedA || !parsedB) return false;
  return parsedA.startHour < parsedB.endHour && parsedB.startHour < parsedA.endHour;
}

function toDateKey(offsetDays = 0, baseDate = new Date()) {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeDateKey(input) {
  const raw = String(input || '').trim();
  if (!raw || raw === 'Today') return toDateKey(0);
  if (raw === 'Tomorrow') return toDateKey(1);
  if (raw === 'Yesterday') return toDateKey(-1);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const dayMatch = raw.match(/^Day\s+(\d+)$/i);
  if (dayMatch) {
    return toDateKey(Math.max(0, Number(dayMatch[1]) - 1));
  }
  return toDateKey(0);
}

function diffDays(fromKey, toKey) {
  const [y1, m1, d1] = String(fromKey).split('-').map(Number);
  const [y2, m2, d2] = String(toKey).split('-').map(Number);
  if (!y1 || !y2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

function safeParseJson(str, fallback) {
  if (!str) return fallback;
  try {
    const parsed = JSON.parse(str);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function mapBooking(row) {
  if (!row) return null;
  const amount = Number(row.amount || 0);
  const addonsTotal = Number(row.addons_total || 0);
  const parsedRange = parseTimeRangeHours(row.time_slot);
  return {
    id: row.id,
    customerId: row.customer_id,
    customer: row.customer_name,
    phone: row.phone,
    date: row.booking_date,
    time: row.time_slot,
    durationHours: parsedRange?.durationHours || 1,
    court: row.court,
    status: row.status,
    source: row.source,
    courtFee: Number(row.court_fee ?? Math.max(0, amount - addonsTotal)),
    addons: safeParseJson(row.addons_json, []),
    addonsTotal,
    amount,
    payment: row.payment_status,
    method: row.payment_method,
    paymentNote: row.payment_note || '',
    paymentScreenshot: row.payment_screenshot || '',
    createdAt: row.created_label,
    paidAt: row.paid_at_label || undefined,
  };
}

function mapCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    bookings: Number(row.bookings_count),
    spent: Number(row.total_spent),
    lastVisit: row.last_visit,
    favoriteSlot: row.favorite_slot,
    tier: row.tier,
    createdAt: row.created_at || null,
  };
}

function mapNotification(row) {
  if (!row) return null;
  const startTime = row.start_time || '';
  const endTime = row.end_time || '';
  const bookingTime = startTime && endTime ? `${startTime} - ${endTime}` : startTime || '';
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    time: row.time_label,
    read: Boolean(row.is_read),
    type: row.type,
    notificationType: row.notification_type || '',
    bookingId: row.booking_id || null,
    customerName: row.customer_name || '',
    bookingDate: row.booking_date || '',
    startTime,
    endTime,
    bookingTime,
    createdAt: row.created_at || null,
  };
}

function mapActivity(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    time: row.time_label,
    tone: row.tone,
  };
}

function mapAdmin(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    username: row.username || 'jskclub',
    initials: row.initials,
    role: row.role,
    phone: row.phone,
    email: row.email,
    since: row.since_label,
  };
}

function mapSettings(row) {
  if (!row) return null;
  return {
    courtSettings: {
      courtName: row.court_name,
      shortName: row.short_name,
      courtCount: Number(row.court_count),
      courtLabel: row.court_label,
      openingTime: row.opening_time,
      closingTime: row.closing_time,
      slotDuration: row.slot_duration,
      pricePerHour: Number(row.price_per_hour),
      location: row.location,
      upiId: row.upi_id || 'jaishivaray@upi',
    },
    language: row.language,
    notificationPrefs: {
      bookingAlerts: Boolean(row.booking_alerts),
      paymentAlerts: Boolean(row.payment_alerts),
      cancellationAlerts: Boolean(row.cancellation_alerts),
      dailyReport: Boolean(row.daily_report),
    },
  };
}

function mapMembership(row) {
  if (!row) return null;
  const todayKey = toDateKey(0);
  const daysRemaining = diffDays(todayKey, row.end_date);
  const computedStatus =
    row.status === 'Active' && daysRemaining < 0 ? 'Expired' : row.status;
  return {
    id: row.id,
    customerId: row.customer_id || null,
    customer: row.customer_name,
    phone: row.phone,
    timeSlot: row.time_slot,
    planName: row.plan_name,
    monthlyFee: Number(row.monthly_fee),
    startDate: row.start_date,
    endDate: row.end_date,
    daysRemaining,
    status: computedStatus,
    payment: row.payment_status,
    method: row.payment_method,
    createdAt: row.created_at || null,
  };
}

function mapExpense(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: Number(row.amount),
    date: row.expense_date,
    note: row.note || '',
  };
}

function buildBlockedMap(rows) {
  const map = {};
  for (const row of rows) {
    if (!map[row.slot_date]) map[row.slot_date] = {};
    map[row.slot_date][row.time_slot] = row.reason;
  }
  return map;
}

function computeInitials(name) {
  return String(name || 'AS')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'AS';
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

let idCounter = 0;
function makeId(prefix) {
  idCounter = (idCounter + 1) % 900;
  return `${prefix}-${Date.now()}-${100 + idCounter}`;
}

module.exports = {
  BASE_TIME_SLOTS,
  formatHourRange,
  parseTimeRangeHours,
  getCoveredSlotTimes,
  doTimeSlotsOverlap,
  toDateKey,
  normalizeDateKey,
  diffDays,
  mapBooking,
  mapCustomer,
  mapNotification,
  mapActivity,
  mapAdmin,
  mapSettings,
  mapMembership,
  mapExpense,
  buildBlockedMap,
  computeInitials,
  normalizePhoneDigits,
  makeId,
};
