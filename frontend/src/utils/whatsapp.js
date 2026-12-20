import { Linking } from 'react-native';
import { UPCOMING_BOOKING_DATES } from '../data/mockData';
import { toDateKey } from './dates';

export function formatWhatsAppNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export async function openWhatsAppChat({ phone = '', message = '' } = {}) {
  const formattedPhone = formatWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  const url = formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  await Linking.openURL(url);
  return url;
}

export function parseWhatsAppBookingMessage(rawText, baseSlots = []) {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();

  // 1. Extract 10-digit Indian mobile number (handles +91, 0, spaces, dashes)
  const phoneMatch = text.match(/(?:\+?91[\s-]*)?([6-9]\d{4}[\s-]?\d{5})\b/);
  const phone = phoneMatch ? phoneMatch[1].replace(/\D/g, '') : '';

  // 2. Extract date key dynamically as YYYY-MM-DD
  let date = toDateKey(0);
  if (/\b(tomorrow|tmrw|udya|kal)\b/.test(lower)) date = toDateKey(1);
  else if (/\b(today|aaj)\b/.test(lower)) date = toDateKey(0);
  else {
    const matchedUpcoming = UPCOMING_BOOKING_DATES.find((d) =>
      lower.includes(d.dateTag.toLowerCase()),
    );
    if (matchedUpcoming) date = matchedUpcoming.key;
  }

  // 3. Extract start hour, duration & match to BASE_TIME_SLOTS
  const rangeMatch = lower.match(
    /\b(\d{1,2})(?::00)?\s*(am|pm)?\s*(?:to|-|–)\s*(\d{1,2})(?::00)?\s*(am|pm)?\b/,
  );
  const singleMatch = lower.match(/\b(\d{1,2})(?::00)?\s*(am|pm)\b/);
  const explicitDurMatch = lower.match(/\b(1|2|3)\s*(?:hr|hrs|hour|hours)\b/);

  const resolveHour24 = (rawH, mer) => {
    if (rawH === null || Number.isNaN(rawH)) return null;
    if (rawH >= 13 && rawH <= 23) return rawH;
    let m = mer;
    if (!m) {
      if (/\b(morning|sakali|sakaali)\b/.test(lower)) m = 'am';
      else if (/\b(evening|night|sandhyakali|sandhyakal|ratr|raatri|afternoon|dupari)\b/.test(lower)) {
        m = 'pm';
      }
    }
    if (m === 'pm') return rawH === 12 ? 12 : rawH + 12;
    if (m === 'am') return rawH === 12 ? 0 : rawH;
    if (rawH === 12) return 12;
    if (rawH >= 1 && rawH <= 10) return rawH + 12;
    if (rawH === 11) return 11;
    return rawH;
  };

  let parsedHour = null;
  let durationHours = explicitDurMatch ? Math.max(1, Math.min(3, Number(explicitDurMatch[1]))) : 1;

  if (rangeMatch) {
    const startRaw = Number(rangeMatch[1]);
    const endRaw = Number(rangeMatch[3]);
    const endMer = rangeMatch[4] || rangeMatch[2] || null;
    const startMer = rangeMatch[2] || endMer || null;
    parsedHour = resolveHour24(startRaw, startMer);
    let parsedEndHour = resolveHour24(endRaw, endMer);
    if (parsedHour !== null && parsedEndHour !== null) {
      if (parsedEndHour <= parsedHour) parsedEndHour += 12;
      const diff = parsedEndHour - parsedHour;
      if (diff >= 1 && diff <= 3) durationHours = diff;
    }
  } else if (singleMatch) {
    parsedHour = resolveHour24(Number(singleMatch[1]), singleMatch[2]);
  }

  const slotObj = parsedHour !== null ? baseSlots.find((s) => s.hour === parsedHour) : null;

  // 4. Extract probable player name by stripping phone, date/time tokens, and filler words
  const cleaned = text
    .replace(/(?:\+?91[\s-]*)?[6-9]\d{4}[\s-]?\d{5}/g, ' ')
    .replace(/\b\d{1,2}(?::00)?\s*(?:am|pm)?\s*(?:to|-|–)\s*\d{1,2}(?::00)?\s*(?:am|pm)?\b/gi, ' ')
    .replace(/\b\d{1,2}(?::00)?\s*(?:am|pm)\b/gi, ' ')
    .replace(/\b(?:1|2|3)\s*(?:hr|hrs|hour|hours)\b/gi, ' ')
    .replace(/\b(?:today|tomorrow|tmrw|aaj|udya|kal|booking|book|slot|karaychi|karay|cha|hoti|aahe|mala|la|please|sir|bhava|court|for|at|on|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|morning|evening|night|sakali|sandhyakali)\b/gi, ' ')
    .replace(/[-–:|,/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned.split(' ').filter((w) => /^[a-zA-Z]{2,}$/.test(w));
  const customer = words.slice(0, 3).join(' ');

  return {
    customer,
    phone,
    date,
    time: slotObj?.time || '',
    startHour: slotObj?.hour ?? null,
    durationHours,
  };
}
