import { BASE_TIME_SLOTS, parseTimeRangeHours, WEEK_DAYS } from '../data/mockData';
import { toDateKey } from './dates';

export function computeBookingAnalytics(bookings = [], expenses = []) {
  const todayKey = toDateKey(0);
  const yesterdayKey = toDateKey(-1);
  const weekStartKey = toDateKey(-6);
  const monthPrefix = todayKey.slice(0, 7);

  const active = bookings.filter((b) => b.status !== 'Cancelled');
  const paidActive = active.filter((b) => b.payment === 'Paid');

  const todayRevenue = paidActive
    .filter((b) => b.date === todayKey)
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const yesterdayRevenue = paidActive
    .filter((b) => b.date === yesterdayKey)
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const weeklyRevenue = paidActive
    .filter((b) => b.date >= weekStartKey && b.date <= todayKey)
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const monthlyRevenue = paidActive
    .filter((b) => String(b.date).startsWith(monthPrefix))
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const totalPaidRevenue = paidActive.reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const cashTotal = paidActive
    .filter((b) => b.method === 'Cash')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const onlineTotal = paidActive
    .filter((b) => b.method === 'Online / QR')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const pendingTotal = active
    .filter((b) => b.payment === 'Unpaid')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const monthlyExpenses = expenses
    .filter((e) => String(e.date).startsWith(monthPrefix))
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const weeklySeries = WEEK_DAYS.map((d) => {
    const dayPaid = paidActive.filter((b) => b.date === d.key);
    return {
      label: d.dowShort,
      amount: dayPaid.reduce((sum, b) => sum + Number(b.amount || 0), 0),
      bookings: active.filter((b) => b.date === d.key).length,
    };
  });

  const slotPeriodMap = {};
  for (const s of BASE_TIME_SLOTS) slotPeriodMap[s.time] = s.period;
  const getBookingPeriod = (timeStr) => {
    if (slotPeriodMap[timeStr]) return slotPeriodMap[timeStr];
    const parsed = parseTimeRangeHours(timeStr);
    if (!parsed) return 'Evening';
    return parsed.startHour < 12 ? 'Morning' : parsed.startHour < 17 ? 'Afternoon' : 'Evening';
  };

  const dailySeries = ['Morning', 'Afternoon', 'Evening'].map((period) => {
    const periodPaid = paidActive.filter(
      (b) => b.date === todayKey && getBookingPeriod(b.time) === period,
    );
    return {
      label: period.slice(0, 4),
      amount: periodPaid.reduce((sum, b) => sum + Number(b.amount || 0), 0),
      bookings: periodPaid.length,
    };
  });

  const monthlySeries = [
    { label: 'Cash', amount: cashTotal },
    { label: 'QR', amount: onlineTotal },
    { label: 'Paid', amount: monthlyRevenue },
    { label: 'Exp', amount: monthlyExpenses },
  ];

  const slotCounts = {};
  for (const b of active) {
    slotCounts[b.time] = (slotCounts[b.time] || 0) + 1;
  }
  const maxSlotCount = Math.max(...Object.values(slotCounts), 1);

  const popularSlots = Object.entries(slotCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([time, count]) => ({
      time,
      bookings: count,
      occupancy: Math.round((count / maxSlotCount) * 100),
      tag: getBookingPeriod(time),
    }));

  return {
    todayRevenue,
    yesterdayRevenue,
    weeklyRevenue,
    monthlyRevenue,
    totalPaidRevenue,
    cashTotal,
    onlineTotal,
    pendingTotal,
    totalExpenses,
    monthlyExpenses,
    netProfit: monthlyRevenue - monthlyExpenses,
    dailySeries,
    weeklySeries,
    monthlySeries,
    popularSlots,
  };
}
