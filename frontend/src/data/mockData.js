import { toDateKey } from '../utils/dates';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DOW_UPPER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getCurrentMonthYear = () => {
  const now = new Date();
  return `${MONTH_SHORT[now.getMonth()]} ${now.getFullYear()}`;
};

export const DEFAULT_COURT_SETTINGS = {
  courtName: 'Jai Shivaray Kelivanam Badminton Court',
  shortName: 'Jai Shivaray Kelivanam',
  courtCount: 1,
  courtLabel: 'Court 1 · Wooden Pro Surface',
  openingTime: '5:00 AM',
  closingTime: '11:00 PM',
  slotDuration: '1 Hour',
  pricePerHour: 300,
  location: 'Service Road, beside Jain Mandir, behind Gujral Petrol Pump, Dadawadi, Jalgaon',
  upiId: 'Getepay.jjtsblqr1088776@axisbank',
};

export const DEFAULT_ADMIN_PROFILE = {
  name: 'Chetan Mangal Patil',
  username: 'jskclub',
  initials: 'CM',
  role: 'Court Administrator',
  phone: '8956320427',
  email: 'admin@jaishivaray.in',
  since: getCurrentMonthYear(),
};

export const COURT_ADDON_CATALOG = [
  { key: 'shuttle', name: 'Feather Shuttle', price: 200 },
];

export const formatHourRange = (startHour, durationHours = 1) => {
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

const getSessionPeriod = (hour) => {
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
};

// 18 one-hour slots from 5:00 AM (5) to 11:00 PM (23) for 1 court
export const BASE_TIME_SLOTS = Array.from({ length: 18 }, (_, index) => {
  const hour = 5 + index;
  return {
    index,
    hour,
    time: formatHourRange(hour, 1),
    shortTime: `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
    period: getSessionPeriod(hour),
  };
});

export function parseTimeRangeHours(timeSlotStr) {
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

export function getCoveredSlotTimes(timeSlotStr, durationOverride) {
  const parsed = parseTimeRangeHours(timeSlotStr);
  if (!parsed) return timeSlotStr ? [timeSlotStr] : [];
  const dur = Math.max(1, Number(durationOverride || parsed.durationHours) || 1);
  if (dur === parsed.durationHours && parsed.coveredSlots.length) {
    return parsed.coveredSlots;
  }
  return Array.from({ length: dur }, (_, idx) => BASE_TIME_SLOTS.find((s) => s.hour === parsed.startHour + idx)?.time)
    .filter(Boolean);
}

export function doTimeSlotsOverlap(slotA, slotB) {
  if (!slotA || !slotB) return false;
  if (slotA === slotB) return true;
  const parsedA = parseTimeRangeHours(slotA);
  const parsedB = parseTimeRangeHours(slotB);
  if (!parsedA || !parsedB) return false;
  return parsedA.startHour < parsedB.endHour && parsedB.startHour < parsedA.endHour;
}

export function getBookingDurationLabel(timeSlotStr, fallback = '1 Hour') {
  const parsed = parseTimeRangeHours(timeSlotStr);
  if (!parsed) return fallback;
  return parsed.durationHours === 1 ? '1 Hour' : `${parsed.durationHours} Hours`;
}

function buildDateDay(offset) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const key = toDateKey(offset);
  const dayNum = d.getDate();
  const monthShort = MONTH_SHORT[d.getMonth()];
  const monthFull = MONTH_FULL[d.getMonth()];
  const year = d.getFullYear();
  const dateTag = `${dayNum} ${monthShort}`;
  const label = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : offset === -1 ? 'Yesterday' : dateTag;
  return {
    offset,
    key,
    dow: DOW_UPPER[d.getDay()],
    dowShort: DOW_SHORT[d.getDay()],
    dayNum,
    monthIndex: d.getMonth(),
    monthShort,
    monthFull,
    year,
    fullMonthYear: `${monthFull} ${year}`,
    label,
    dateTag,
  };
}

export const getWeekDays = () => [-2, -1, 0, 1, 2, 3, 4].map(buildDateDay);
export const getUpcomingBookingDates = () => [0, 1, 2, 3, 4, 5, 6].map(buildDateDay);

// Dynamic 7-day window centered around Today (-2 .. +4) with real YYYY-MM-DD keys
export const WEEK_DAYS = getWeekDays();

// Dynamic next 7 bookable days starting Today (0 .. +6) with real YYYY-MM-DD keys
export const UPCOMING_BOOKING_DATES = getUpcomingBookingDates();
