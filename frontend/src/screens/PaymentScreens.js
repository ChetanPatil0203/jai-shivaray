import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  IndianRupee,
  MoreVertical,
  QrCode,
  Search,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  RedHeader,
  Screen,
  TicketDivider,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { formatDateDisplay, toDateKey } from '../utils/dates';
import { shadow } from '../theme';

const PALETTE = {
  bg: '#F5F7FC',
  card: '#FFFFFF',
  red: '#E7192D',
  redDark: '#C81123',
  redSoft: '#FDE8EA',
  navy: '#172B55',
  muted: '#77839A',
  lightBlue: '#EAF2FF',
  cashBg: '#E5F8EC',
  cashText: '#16A34A',
  qrBg: '#E7F0FF',
  qrText: '#2563EB',
  pendingBg: '#FFF2D9',
  pendingText: '#D97706',
  border: '#E8ECF4',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CAL_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function parseDateKey(dateKey) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function shiftDateKey(dateKey, deltaDays) {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(0, dt);
}

function formatReadableCardDate(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) {
    return formatDateDisplay(dateKey);
  }
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return `${d} ${MONTH_SHORT[(m || 1) - 1]} ${y}`;
}

function getCurrentWeekBounds(todayKey) {
  const dt = parseDateKey(todayKey);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const startDt = new Date(dt);
  startDt.setDate(dt.getDate() + diffToMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return { start: toDateKey(0, startDt), end: toDateKey(0, endDt) };
}

function getMonthBounds(year, monthIndex) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

function buildCalendarWeeks(year, monthIndex) {
  const firstDayDow = new Date(year, monthIndex, 1).getDay();
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDayDow; i += 1) cells.push(null);
  for (let day = 1; day <= totalDays; day += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push({ day, key: `${year}-${mm}-${dd}` });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function SoftBlueGradientBackdrop() {
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="collectionLightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="58%" stopColor="#F5F9FF" />
          <Stop offset="100%" stopColor="#EAF2FF" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#collectionLightGrad)" />
    </Svg>
  );
}

function SubtleShuttleWatermark() {
  return (
    <View style={styles.shuttleWatermark} pointerEvents="none">
      <Svg width={60} height={60} viewBox="0 0 64 64" fill="none">
        <Path
          d="M18 12L29 41H35L46 12L38 15L32 10L26 15L18 12Z"
          fill="#93B4E8"
          fillOpacity="0.28"
        />
        <Path
          d="M27 42H37V48C37 51 34.8 53.5 32 53.5C29.2 53.5 27 51 27 48V42Z"
          fill="#7CA0DC"
          fillOpacity="0.34"
        />
      </Svg>
    </View>
  );
}

export function PaymentsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const hPad = isSmallPhone ? 12 : 16;

  const { bookings, syncing, syncWithBackend, updatePayment } = useApp();

  const todayKey = toDateKey(0);
  const [dateFilter, setDateFilter] = useState('Today'); // 'Today' | 'This Week' | 'This Month' | 'Custom'
  const [customFrom, setCustomFrom] = useState(todayKey);
  const [customTo, setCustomTo] = useState(todayKey);
  const [rangeModalOpen, setRangeModalOpen] = useState(false);
  const [selectingField, setSelectingField] = useState('from'); // 'from' | 'to'
  const [calMonth, setCalMonth] = useState(() => {
    const dt = new Date();
    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
  });

  // Search & Payment Filters
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [paymentFilter, setPaymentFilter] = useState('All'); // 'All' | 'Paid' | 'Unpaid' | 'Cash' | 'Online / QR'
  const [feedback, setFeedback] = useState('');

  // Quick Record / Action Bottom Sheet Modal
  const [actionItem, setActionItem] = useState(null);

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  // Compute active date range + equivalent previous date range cleanly
  const periodMeta = useMemo(() => {
    if (dateFilter === 'Today') {
      const yesterday = shiftDateKey(todayKey, -1);
      return {
        title: 'Daily Collection',
        subLabel: '(Today)',
        start: todayKey,
        end: todayKey,
        prevStart: yesterday,
        prevEnd: yesterday,
        prevLabel: 'than Yesterday',
      };
    }
    if (dateFilter === 'This Week') {
      const { start, end } = getCurrentWeekBounds(todayKey);
      return {
        title: 'Weekly Collection',
        subLabel: `(${formatReadableCardDate(start)} – ${formatReadableCardDate(end)})`,
        start,
        end,
        prevStart: shiftDateKey(start, -7),
        prevEnd: shiftDateKey(end, -7),
        prevLabel: 'than Last Week',
      };
    }
    if (dateFilter === 'This Month') {
      const dt = parseDateKey(todayKey);
      const { start, end } = getMonthBounds(dt.getFullYear(), dt.getMonth());
      const prevDt = new Date(dt.getFullYear(), dt.getMonth() - 1, 1);
      const prevBounds = getMonthBounds(prevDt.getFullYear(), prevDt.getMonth());
      return {
        title: 'Monthly Collection',
        subLabel: `(${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()})`,
        start,
        end,
        prevStart: prevBounds.start,
        prevEnd: prevBounds.end,
        prevLabel: 'than Last Month',
      };
    }
    const orderedStart = customFrom <= customTo ? customFrom : customTo;
    const orderedEnd = customFrom <= customTo ? customTo : customFrom;
    const spanDays =
      Math.max(
        1,
        Math.round(
          (parseDateKey(orderedEnd).getTime() - parseDateKey(orderedStart).getTime()) / 86400000,
        ) + 1,
      );
    return {
      title: 'Period Collection',
      subLabel: `(${formatReadableCardDate(orderedStart)} – ${formatReadableCardDate(orderedEnd)})`,
      start: orderedStart,
      end: orderedEnd,
      prevStart: shiftDateKey(orderedStart, -spanDays),
      prevEnd: shiftDateKey(orderedStart, -1),
      prevLabel: 'than Prev Period',
    };
  }, [dateFilter, todayKey, customFrom, customTo]);

  // Bookings in active date range (active court ledger excludes cancelled slots)
  const rangeBookings = useMemo(
    () =>
      bookings.filter(
        (b) => b.status !== 'Cancelled' && b.date >= periodMeta.start && b.date <= periodMeta.end,
      ),
    [bookings, periodMeta.start, periodMeta.end],
  );

  // Previous equivalent period total (shown ONLY when historical records exist)
  const previousPeriodPaidTotal = useMemo(() => {
    const prevRows = bookings.filter(
      (b) =>
        b.status !== 'Cancelled' &&
        b.payment === 'Paid' &&
        b.date >= periodMeta.prevStart &&
        b.date <= periodMeta.prevEnd,
    );
    return prevRows.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  }, [bookings, periodMeta.prevStart, periodMeta.prevEnd]);

  // Dynamic metrics from real range bookings
  const metrics = useMemo(() => {
    const nonCancelled = rangeBookings.filter((b) => b.status !== 'Cancelled');
    const paidRows = nonCancelled.filter((b) => b.payment === 'Paid');
    const unpaidRows = nonCancelled.filter((b) => b.payment === 'Unpaid');

    const cashTotal = paidRows
      .filter((b) => (b.method || 'Cash') === 'Cash')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);
    const qrTotal = paidRows
      .filter((b) => b.method === 'Online / QR')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);
    const totalCollected = cashTotal + qrTotal;

    const growthPct =
      previousPeriodPaidTotal > 0
        ? Math.round(((totalCollected - previousPeriodPaidTotal) / previousPeriodPaidTotal) * 100)
        : null;

    return {
      totalCollected,
      cashTotal,
      qrTotal,
      growthPct,
      totalBookingsCount: nonCancelled.length,
      paidCount: paidRows.length,
      pendingCount: unpaidRows.length,
    };
  }, [rangeBookings, previousPeriodPaidTotal]);

  const filterCounts = useMemo(() => {
    const nonCancelled = rangeBookings.filter((b) => b.status !== 'Cancelled');
    return {
      All: rangeBookings.length,
      Paid: nonCancelled.filter((b) => b.payment === 'Paid').length,
      Unpaid: nonCancelled.filter((b) => b.payment === 'Unpaid').length,
      Cash: rangeBookings.filter((b) => (b.method || 'Cash') === 'Cash').length,
      'Online / QR': rangeBookings.filter((b) => b.method === 'Online / QR').length,
    };
  }, [rangeBookings]);

  // Combined Search + Payment Filter on active period bookings
  const filteredList = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    return rangeBookings.filter((b) => {
      const method = b.method || 'Cash';
      const matchFilter =
        paymentFilter === 'All' ||
        (paymentFilter === 'Paid' && b.payment === 'Paid' && b.status !== 'Cancelled') ||
        (paymentFilter === 'Unpaid' && b.payment === 'Unpaid' && b.status !== 'Cancelled') ||
        (paymentFilter === 'Cash' && method === 'Cash') ||
        (paymentFilter === 'Online / QR' && method === 'Online / QR');

      if (!matchFilter) return false;
      if (!cleanQ) return true;

      const readableDate = formatReadableCardDate(b.date);
      return `${b.customer} ${b.id} ${b.date} ${readableDate} ${b.time}`
        .toLowerCase()
        .includes(cleanQ);
    });
  }, [rangeBookings, paymentFilter, query]);

  const handleMarkPaid = (bookingItem, chosenMethod) => {
    if (!bookingItem) return;
    if (bookingItem.status === 'Cancelled') {
      setFeedback(`Booking ${bookingItem.id} is cancelled and cannot be marked paid.`);
      setActionItem(null);
      return;
    }
    if (bookingItem.payment === 'Paid') {
      setFeedback(`Booking ${bookingItem.id} is already recorded as Paid (${bookingItem.method}).`);
      setActionItem(null);
      return;
    }
    updatePayment(bookingItem.id, {
      payment: 'Paid',
      method: chosenMethod,
      note: `Recorded at court (${chosenMethod})`,
    });
    setActionItem(null);
    setFeedback(`${bookingItem.customer} (${bookingItem.id}) marked Paid via ${chosenMethod} · ₹${bookingItem.amount}.`);
  };

  const handleSelectFilterTab = (tabName) => {
    if (tabName === 'Custom') {
      setSelectingField('from');
      setRangeModalOpen(true);
      return;
    }
    setDateFilter(tabName);
  };

  const calendarWeeks = useMemo(
    () => buildCalendarWeeks(calMonth.year, calMonth.monthIndex),
    [calMonth.year, calMonth.monthIndex],
  );

  const shiftCalMonth = (delta) => {
    setCalMonth((prev) => {
      const dt = new Date(prev.year, prev.monthIndex + delta, 1);
      return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
    });
  };

  const handleCalendarDayPick = (dateKey) => {
    if (selectingField === 'from') {
      setCustomFrom(dateKey);
      if (dateKey > customTo) setCustomTo(dateKey);
      setSelectingField('to');
    } else {
      if (dateKey < customFrom) {
        setCustomTo(customFrom);
        setCustomFrom(dateKey);
      } else {
        setCustomTo(dateKey);
      }
      setDateFilter('Custom');
      setRangeModalOpen(false);
    }
  };

  const renderPaymentCard = ({ item }) => {
    const isPaid = item.payment === 'Paid';
    const isQr = item.method === 'Online / QR';

    return (
      <Pressable
        onPress={() => navigation.navigate('PaymentDetails', { id: item.id })}
        style={({ pressed }) => [styles.paymentItemCard, pressed && { opacity: 0.92 }]}
      >
        {/* Left Avatar Circle */}
        <View style={styles.itemAvatarCircle}>
          <UserRound size={20} color={PALETTE.navy} strokeWidth={2.2} />
        </View>

        {/* Middle Info */}
        <View style={styles.itemCenterCol}>
          <Text style={styles.itemCustomerName} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            {item.customer}
          </Text>
          <View style={styles.itemMetaLine}>
            <CalendarDays size={12} color={PALETTE.muted} />
            <Text style={styles.itemMetaText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
              {formatReadableCardDate(item.date)} · {item.time}
            </Text>
          </View>
          <Text style={styles.itemBookingId} numberOfLines={1} maxFontSizeMultiplier={1.12}>
            Booking ID: {item.id}
          </Text>
        </View>

        {/* Right Amount + Method/Status Pills + Menu */}
        <View style={styles.itemRightCol}>
          <View style={styles.itemAmountRow}>
            <Text style={styles.itemAmountVal} maxFontSizeMultiplier={1.15}>
              ₹{Number(item.amount || 0).toLocaleString('en-IN')}
            </Text>
            <Pressable
              onPress={() => setActionItem(item)}
              hitSlop={8}
              style={styles.moreDotsBtn}
              accessibilityLabel="Payment options"
            >
              <MoreVertical size={17} color={PALETTE.muted} />
            </Pressable>
          </View>

          <View style={styles.itemPillsRow}>
            <View
              style={[
                styles.miniBadgePill,
                { backgroundColor: isQr ? PALETTE.qrBg : PALETTE.cashBg },
              ]}
            >
              {isQr ? (
                <QrCode size={11} color={PALETTE.qrText} strokeWidth={2.4} />
              ) : (
                <Banknote size={11} color={PALETTE.cashText} strokeWidth={2.4} />
              )}
              <Text
                style={[
                  styles.miniBadgeText,
                  { color: isQr ? PALETTE.qrText : PALETTE.cashText },
                ]}
                maxFontSizeMultiplier={1.1}
              >
                {isQr ? 'Online QR' : 'Cash'}
              </Text>
            </View>

            <View
              style={[
                styles.miniBadgePill,
                { backgroundColor: isPaid ? PALETTE.cashBg : PALETTE.pendingBg },
              ]}
            >
              {isPaid ? (
                <CheckCircle2 size={11} color={PALETTE.cashText} strokeWidth={2.5} />
              ) : (
                <Clock3 size={11} color={PALETTE.pendingText} strokeWidth={2.5} />
              )}
              <Text
                style={[
                  styles.miniBadgeText,
                  { color: isPaid ? PALETTE.cashText : PALETTE.pendingText },
                ]}
                maxFontSizeMultiplier={1.1}
              >
                {isPaid ? 'Paid' : 'Unpaid'}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Red Brand Header */}
      <View style={[styles.paymentsHeader, { paddingHorizontal: hPad }]}>
        <Pressable
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
          style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.78 }]}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            Payments
          </Text>
          <Text
            style={styles.headerSubtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={1.15}
          >
            Pay-at-court Cash & Online / QR Ledger
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setSelectingField('from');
            setRangeModalOpen(true);
          }}
          style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.78 }]}
          accessibilityLabel="Open custom date picker"
        >
          <CalendarDays size={20} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>

      <View style={styles.bodyContainer}>
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          renderItem={renderPaymentCard}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => syncWithBackend({ silent: false })}
              colors={[PALETTE.red]}
              tintColor={PALETTE.red}
            />
          }
          contentContainerStyle={[
            styles.listPad,
            {
              paddingHorizontal: hPad,
              maxWidth: width >= 640 ? 680 : undefined,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          ListHeaderComponent={
            <View>
              <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

              {/* 4 Daily Tally Date Filter Tabs */}
              <View style={styles.tabsRow}>
                {['Today', 'This Week', 'This Month', 'Custom'].map((tab) => {
                  const active = dateFilter === tab;
                  return (
                    <Pressable
                      key={tab}
                      onPress={() => handleSelectFilterTab(tab)}
                      style={({ pressed }) => [
                        styles.filterTabPill,
                        active ? styles.filterTabPillActive : styles.filterTabPillIdle,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <View style={styles.tabInnerRow}>
                        <Text
                          style={[
                            styles.filterTabText,
                            active && styles.filterTabTextActive,
                            isSmallPhone && { fontSize: 11 },
                          ]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.82}
                          maxFontSizeMultiplier={1.12}
                        >
                          {tab}
                        </Text>
                        {tab === 'Custom' ? (
                          <CalendarDays
                            size={12}
                            color={active ? '#FFFFFF' : PALETTE.navy}
                            strokeWidth={2.2}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* Selected Custom Date Range Bar */}
              {dateFilter === 'Custom' ? (
                <View style={styles.customRangeBar}>
                  <Pressable
                    onPress={() => {
                      setSelectingField('from');
                      setRangeModalOpen(true);
                    }}
                    style={styles.customDateBox}
                  >
                    <Text style={styles.customDateLbl}>From Date</Text>
                    <Text style={styles.customDateVal}>{formatReadableCardDate(customFrom)}</Text>
                  </Pressable>
                  <Text style={styles.customRangeArrow}>→</Text>
                  <Pressable
                    onPress={() => {
                      setSelectingField('to');
                      setRangeModalOpen(true);
                    }}
                    style={styles.customDateBox}
                  >
                    <Text style={styles.customDateLbl}>To Date</Text>
                    <Text style={styles.customDateVal}>{formatReadableCardDate(customTo)}</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* Light White-to-Light-Blue Collection Summary Card */}
              <View style={styles.collectionCard}>
                <SoftBlueGradientBackdrop />
                <SubtleShuttleWatermark />

                <View style={styles.collectionInner}>
                  {/* Left: Icon + Title + Total + Growth */}
                  <View style={styles.collectionLeftCol}>
                    <View style={styles.collectionHeadRow}>
                      <View style={styles.walletCircle}>
                        <Wallet size={18} color={PALETTE.red} strokeWidth={2.3} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={styles.collectionTitle}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.85}
                          maxFontSizeMultiplier={1.15}
                        >
                          {periodMeta.title}
                        </Text>
                        <Text
                          style={styles.collectionSub}
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.12}
                        >
                          {periodMeta.subLabel}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[styles.collectionTotalAmt, isSmallPhone && { fontSize: 27 }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      maxFontSizeMultiplier={1.15}
                    >
                      ₹{metrics.totalCollected.toLocaleString('en-IN')}
                    </Text>

                    {metrics.growthPct !== null ? (
                      <View style={styles.growthRow}>
                        {metrics.growthPct >= 0 ? (
                          <ArrowUpRight size={14} color={PALETTE.cashText} strokeWidth={2.6} />
                        ) : (
                          <ArrowDownRight size={14} color={PALETTE.red} strokeWidth={2.6} />
                        )}
                        <Text
                          style={[
                            styles.growthText,
                            { color: metrics.growthPct >= 0 ? PALETTE.cashText : PALETTE.red },
                          ]}
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.12}
                        >
                          {metrics.growthPct >= 0 ? `+${metrics.growthPct}%` : `${metrics.growthPct}%`}{' '}
                          <Text style={{ color: PALETTE.navy, fontWeight: '600' }}>
                            {periodMeta.prevLabel}
                          </Text>
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.collectionVertDiv} />

                  {/* Right: Cash + Online / QR Split Columns */}
                  <View style={styles.collectionRightCol}>
                    <View style={styles.splitStatCol}>
                      <View style={[styles.splitIconCircle, { backgroundColor: PALETTE.cashBg }]}>
                        <Banknote size={16} color={PALETTE.cashText} strokeWidth={2.3} />
                      </View>
                      <Text style={styles.splitColLabel} maxFontSizeMultiplier={1.12}>
                        Cash
                      </Text>
                      <Text
                        style={styles.splitColVal}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                        maxFontSizeMultiplier={1.15}
                      >
                        ₹{metrics.cashTotal.toLocaleString('en-IN')}
                      </Text>
                    </View>

                    <View style={styles.splitMiniDiv} />

                    <View style={styles.splitStatCol}>
                      <View style={[styles.splitIconCircle, { backgroundColor: PALETTE.qrBg }]}>
                        <QrCode size={16} color={PALETTE.qrText} strokeWidth={2.3} />
                      </View>
                      <Text
                        style={styles.splitColLabel}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.82}
                        maxFontSizeMultiplier={1.12}
                      >
                        Online / QR
                      </Text>
                      <Text
                        style={styles.splitColVal}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                        maxFontSizeMultiplier={1.15}
                      >
                        ₹{metrics.qrTotal.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* 3 Compact Booking Summary Cards */}
              <View style={styles.summaryTriplet}>
                <View style={styles.summaryTripletCard}>
                  <View style={[styles.summaryIconCircle, { backgroundColor: PALETTE.lightBlue }]}>
                    <UsersRound size={16} color={PALETTE.qrText} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={styles.summaryTripletLbl}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.76}
                      maxFontSizeMultiplier={1.12}
                    >
                      Total Bookings
                    </Text>
                    <Text style={styles.summaryTripletVal} maxFontSizeMultiplier={1.15}>
                      {metrics.totalBookingsCount}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryTripletCard}>
                  <View style={[styles.summaryIconCircle, { backgroundColor: PALETTE.cashBg }]}>
                    <CheckCircle2 size={16} color={PALETTE.cashText} strokeWidth={2.3} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={styles.summaryTripletLbl}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.12}
                    >
                      Paid
                    </Text>
                    <Text style={styles.summaryTripletVal} maxFontSizeMultiplier={1.15}>
                      {metrics.paidCount}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryTripletCard}>
                  <View style={[styles.summaryIconCircle, { backgroundColor: PALETTE.pendingBg }]}>
                    <Clock3 size={16} color={PALETTE.pendingText} strokeWidth={2.3} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={styles.summaryTripletLbl}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.12}
                    >
                      Pending
                    </Text>
                    <Text style={styles.summaryTripletVal} maxFontSizeMultiplier={1.15}>
                      {metrics.pendingCount}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Search Input + Filter Sliders Icon */}
              <View style={styles.searchActionRow}>
                <View style={styles.searchInputWrap}>
                  <Search size={17} color={PALETTE.navy} strokeWidth={2.2} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search by Name / Booking ID / Time..."
                    placeholderTextColor={PALETTE.muted}
                    style={styles.searchTextInput}
                    maxFontSizeMultiplier={1.15}
                  />
                  {query ? (
                    <Pressable onPress={() => setQuery('')} hitSlop={8}>
                      <X size={16} color={PALETTE.muted} />
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  onPress={() => setShowFilters((v) => !v)}
                  style={({ pressed }) => [
                    styles.filterSquareBtn,
                    (showFilters || paymentFilter !== 'All') && styles.filterSquareBtnActive,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityLabel="Toggle payment filters"
                >
                  <SlidersHorizontal
                    size={18}
                    color={showFilters || paymentFilter !== 'All' ? '#FFFFFF' : PALETTE.navy}
                    strokeWidth={2.2}
                  />
                </Pressable>
              </View>

              {/* Combined Payment Filter Chips */}
              {showFilters ? (
                <View style={styles.paymentFilterChipsRow}>
                  {['All', 'Paid', 'Unpaid', 'Cash', 'Online / QR'].map((opt) => {
                    const active = paymentFilter === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setPaymentFilter(opt)}
                        style={[
                          styles.subFilterChip,
                          active && styles.subFilterChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.subFilterChipText,
                            active && styles.subFilterChipTextActive,
                          ]}
                          maxFontSizeMultiplier={1.12}
                        >
                          {opt} ({filterCounts[opt]})
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              title="No payment records"
              body="No bookings match the selected date range or payment filter."
            />
          }
        />
      </View>

      {/* Custom Date Range Calendar Picker Modal */}
      <Modal
        transparent
        visible={rangeModalOpen}
        animationType="fade"
        onRequestClose={() => setRangeModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalTitle}>Select Custom Date Range</Text>
                <Text style={styles.modalSubText}>
                  Tap From Date, then tap To Date on calendar
                </Text>
              </View>
              <Pressable onPress={() => setRangeModalOpen(false)} hitSlop={8}>
                <X size={20} color={PALETTE.muted} />
              </Pressable>
            </View>

            {/* From / To Selector Tabs */}
            <View style={styles.modalRangeRow}>
              <Pressable
                onPress={() => setSelectingField('from')}
                style={[
                  styles.modalRangeBox,
                  selectingField === 'from' && styles.modalRangeBoxActive,
                ]}
              >
                <Text style={styles.customDateLbl}>From Date</Text>
                <Text style={styles.customDateVal}>{formatReadableCardDate(customFrom)}</Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectingField('to')}
                style={[
                  styles.modalRangeBox,
                  selectingField === 'to' && styles.modalRangeBoxActive,
                ]}
              >
                <Text style={styles.customDateLbl}>To Date</Text>
                <Text style={styles.customDateVal}>{formatReadableCardDate(customTo)}</Text>
              </Pressable>
            </View>

            <View style={styles.calNavRow}>
              <Pressable onPress={() => shiftCalMonth(-1)} style={styles.calArrowBtn}>
                <ChevronLeft size={18} color={PALETTE.navy} />
              </Pressable>
              <Text style={styles.calMonthLabel}>
                {MONTH_NAMES[calMonth.monthIndex]} {calMonth.year}
              </Text>
              <Pressable onPress={() => shiftCalMonth(1)} style={styles.calArrowBtn}>
                <ChevronRight size={18} color={PALETTE.navy} />
              </Pressable>
            </View>

            <View style={styles.calWeekRow}>
              {CAL_HEADERS.map((lbl, idx) => (
                <Text key={`${lbl}-${idx}`} style={styles.calDayHead}>
                  {lbl}
                </Text>
              ))}
            </View>

            {calendarWeeks.map((week, wIdx) => (
              <View key={`wk-${wIdx}`} style={styles.calWeekRow}>
                {week.map((cell, cIdx) => {
                  if (!cell) return <View key={`e-${wIdx}-${cIdx}`} style={styles.calCell} />;
                  const rangeLo = customFrom <= customTo ? customFrom : customTo;
                  const rangeHi = customFrom <= customTo ? customTo : customFrom;
                  const isEdge = cell.key === rangeLo || cell.key === rangeHi;
                  const isInRange = cell.key >= rangeLo && cell.key <= rangeHi;
                  const hasRecord = bookings.some((b) => b.date === cell.key);

                  return (
                    <Pressable
                      key={cell.key}
                      onPress={() => handleCalendarDayPick(cell.key)}
                      style={[
                        styles.calCell,
                        isInRange && !isEdge && styles.calCellInRange,
                        isEdge && styles.calCellEdge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.calCellNum,
                          isEdge && { color: '#FFFFFF', fontWeight: '900' },
                        ]}
                      >
                        {cell.day}
                      </Text>
                      {hasRecord ? (
                        <View
                          style={[
                            styles.calDot,
                            isEdge && { backgroundColor: '#FFFFFF' },
                          ]}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <View style={styles.modalActionsRow}>
              <Button
                title="Today Only"
                variant="outline"
                small
                onPress={() => {
                  setCustomFrom(todayKey);
                  setCustomTo(todayKey);
                  setDateFilter('Today');
                  setRangeModalOpen(false);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Apply Range"
                small
                onPress={() => {
                  setDateFilter('Custom');
                  setRangeModalOpen(false);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Quick Mark Paid / Record Payment Sheet Modal */}
      <Modal
        transparent
        visible={Boolean(actionItem)}
        animationType="fade"
        onRequestClose={() => setActionItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{actionItem?.customer}</Text>
                <Text style={styles.modalSubText}>
                  {actionItem?.id} · {formatReadableCardDate(actionItem?.date)} · {actionItem?.time} · ₹
                  {actionItem?.amount}
                </Text>
              </View>
              <Pressable onPress={() => setActionItem(null)} hitSlop={8}>
                <X size={20} color={PALETTE.muted} />
              </Pressable>
            </View>

            {actionItem?.payment === 'Paid' ? (
              <View style={styles.alreadyPaidNotice}>
                <CheckCircle2 size={18} color={PALETTE.cashText} />
                <Text style={styles.alreadyPaidText}>
                  Payment already recorded ({actionItem.method || 'Cash'}). Duplicate recording is
                  blocked.
                </Text>
              </View>
            ) : actionItem?.status === 'Cancelled' ? (
              <View style={[styles.alreadyPaidNotice, { backgroundColor: '#FEF2F2' }]}>
                <Text style={[styles.alreadyPaidText, { color: PALETTE.red }]}>
                  Cancelled booking cannot be marked paid.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: 14 }}>
                <Text style={styles.sheetPrompt}>Record court payment received from player:</Text>
                <Button
                  title={`Mark as Paid · Cash (₹${actionItem?.amount})`}
                  icon={Banknote}
                  variant="success"
                  onPress={() => handleMarkPaid(actionItem, 'Cash')}
                />
                <Button
                  title={`Mark as Paid · Online / QR (₹${actionItem?.amount})`}
                  icon={QrCode}
                  onPress={() => handleMarkPaid(actionItem, 'Online / QR')}
                />
              </View>
            )}

            <View style={styles.modalActionsRow}>
              <Button
                title="View Full Details"
                variant="outline"
                small
                onPress={() => {
                  const id = actionItem?.id;
                  setActionItem(null);
                  if (id) navigation.navigate('PaymentDetails', { id });
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Close"
                variant="ghost"
                small
                onPress={() => setActionItem(null)}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function PaymentDetailsScreen({ route, navigation }) {
  const { bookings, courtSettings, updatePayment } = useApp();
  const payment = bookings.find((b) => b.id === route.params?.id);
  const [method, setMethod] = useState(payment?.method || 'Cash');
  const [status, setStatus] = useState(payment?.payment || 'Unpaid');
  const [amountText, setAmountText] = useState(String(payment?.amount || 300));
  const [note, setNote] = useState(payment?.paymentNote || '');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (payment) {
      setMethod(payment.method || 'Cash');
      setStatus(payment.payment || 'Unpaid');
      setAmountText(String(payment.amount || 300));
      setNote(payment.paymentNote || '');
    }
  }, [payment]);

  if (!payment) {
    return (
      <Screen
        topColor={PALETTE.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Payment Not Found" back navigation={navigation} />}
      >
        <EmptyState title="Record unavailable" body="This booking payment record could not be found." />
      </Screen>
    );
  }

  const handleSave = () => {
    const parsed = Math.max(0, Number(amountText) || payment.amount);
    if (
      payment.payment === status &&
      payment.method === method &&
      Number(payment.amount) === parsed &&
      (payment.paymentNote || '') === note.trim()
    ) {
      setFeedback(`Payment status is already up to date (${status} · ${method}).`);
      return;
    }
    updatePayment(payment.id, {
      payment: status,
      method,
      amount: parsed,
      note: note.trim(),
    });
    setFeedback(
      status === 'Paid'
        ? `Saved: ₹${parsed} Paid via ${method}.`
        : 'Updated payment status to Unpaid.',
    );
  };

  return (
    <Screen
      topColor={PALETTE.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Payment Details"
          subtitle={`${payment.id} · ${payment.customer}`}
          back
          navigation={navigation}
          action={<Badge value={payment.payment} />}
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

      {/* Receipt Hero Card */}
      <Card style={styles.receiptCard}>
        <View style={styles.receiptIcon}>
          <IndianRupee size={28} color={PALETTE.red} />
        </View>
        <Text style={styles.receiptAmount}>₹{payment.amount}</Text>
        <Text style={styles.receiptCustomer}>{payment.customer}</Text>
        <Text style={styles.receiptSub}>
          {courtSettings.courtName} ({payment.court})
        </Text>

        <TicketDivider notchColor={PALETTE.bg} />

        <View style={styles.breakdown}>
          {[
            ['Booking ID', payment.id],
            ['Date & Time', `${formatReadableCardDate(payment.date)}, ${payment.time}`],
            ['Booking Status', payment.status],
            ['Recorded Method', payment.method || 'Cash'],
            ['Payment Status', payment.payment],
          ].map(([label, val]) => (
            <View key={label} style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel} maxFontSizeMultiplier={1.15}>{label}</Text>
              <Text style={styles.breakdownValue} maxFontSizeMultiplier={1.15}>{val}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Update Payment Method */}
      <Text style={styles.sectionHeading}>Select Payment Method</Text>
      <View style={styles.methodRow}>
        {[
          { label: 'Cash', sub: 'Counter cash', icon: Banknote },
          { label: 'Online / QR', sub: 'Court QR scan', icon: QrCode },
        ].map(({ label, sub, icon: Icon }) => {
          const active = method === label;
          return (
            <Pressable
              key={label}
              onPress={() => setMethod(label)}
              style={[styles.methodChoice, active && styles.methodChoiceActive]}
            >
              <Icon size={24} color={active ? '#FFFFFF' : PALETTE.red} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                maxFontSizeMultiplier={1.15}
                style={[styles.methodChoiceTitle, active && { color: '#FFFFFF' }]}
              >
                {label}
              </Text>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
                style={[styles.methodChoiceSub, active && { color: '#FFE0E2' }]}
              >
                {sub}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Update Payment Status */}
      <Text style={styles.sectionHeading}>Payment Status</Text>
      <View style={styles.statusRow}>
        {['Paid', 'Unpaid'].map((val) => (
          <Chip
            key={val}
            label={val === 'Paid' ? 'Paid (Received)' : 'Unpaid (Pending)'}
            active={status === val}
            onPress={() => setStatus(val)}
            style={{ flex: 1, justifyContent: 'center', minHeight: 42 }}
          />
        ))}
      </View>

      <Text style={styles.sectionHeading}>Court Collection Details</Text>
      <Card>
        <Input
          label="Amount Received (₹)"
          icon={IndianRupee}
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
        />
        <Input
          label="Note (Optional)"
          value={note}
          onChangeText={setNote}
          placeholder="e.g. Received at court counter"
          containerStyle={{ marginBottom: 0 }}
        />
      </Card>

      <Button
        title={
          status === 'Paid'
            ? `Save Paid · ₹${Number(amountText) || payment.amount} (${method})`
            : 'Save as Unpaid'
        }
        icon={CheckCircle2}
        variant={status === 'Paid' ? 'success' : 'primary'}
        onPress={handleSave}
        style={{ marginTop: 18 }}
      />

      <Text style={styles.sectionHeading}>Payment History</Text>
      <Card style={{ gap: 14 }}>
        <View style={styles.historyRow}>
          <CalendarDays size={18} color={PALETTE.red} />
          <View style={{ flex: 1 }}>
            <Text style={styles.historyTitle}>Booking Created ({payment.source})</Text>
            <Text style={styles.historyTime}>{payment.createdAt || 'Today'}</Text>
          </View>
        </View>
        {payment.payment === 'Paid' ? (
          <View style={styles.historyRow}>
            <CheckCircle2 size={18} color={PALETTE.cashText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.historyTitle}>
                ₹{payment.amount} Collected via {payment.method}
              </Text>
              <Text style={styles.historyTime}>
                {payment.paidAt || 'Just now'}
                {payment.paymentNote ? ` · ${payment.paymentNote}` : ''}
              </Text>
            </View>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PALETTE.red,
  },
  bodyContainer: {
    flex: 1,
    backgroundColor: PALETTE.bg,
  },
  paymentsHeader: {
    backgroundColor: PALETTE.red,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },

  listPad: {
    paddingTop: 14,
    paddingBottom: 24,
  },

  /* 4 Filter Tabs */
  tabsRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 12,
  },
  filterTabPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 99,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  filterTabPillActive: {
    backgroundColor: PALETTE.red,
    borderColor: PALETTE.red,
  },
  filterTabPillIdle: {
    backgroundColor: PALETTE.lightBlue,
    borderColor: '#DCE6F7',
  },
  tabInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  filterTabText: {
    color: PALETTE.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },

  /* Custom Date Strip */
  customRangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  customDateBox: {
    flex: 1,
    backgroundColor: PALETTE.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  customDateLbl: {
    color: PALETTE.muted,
    fontSize: 10.5,
    fontWeight: '700',
  },
  customDateVal: {
    color: PALETTE.navy,
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 2,
  },
  customRangeArrow: {
    color: PALETTE.muted,
    fontSize: 14,
    fontWeight: '800',
  },

  /* Light Collection Card (White -> Light Blue Gradient) */
  collectionCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DCE6F7',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
    ...shadow,
  },
  shuttleWatermark: {
    position: 'absolute',
    right: -6,
    top: -4,
    transform: [{ rotate: '14deg' }],
  },
  collectionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  collectionLeftCol: {
    flex: 1.15,
    paddingRight: 10,
  },
  collectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  walletCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectionTitle: {
    color: PALETTE.navy,
    fontSize: 13.5,
    fontWeight: '800',
  },
  collectionSub: {
    color: PALETTE.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  collectionTotalAmt: {
    color: PALETTE.navy,
    fontSize: 31,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 8,
  },
  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  growthText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  collectionVertDiv: {
    width: 1,
    height: 82,
    backgroundColor: '#DDE6F5',
    marginHorizontal: 8,
  },
  collectionRightCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  splitStatCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  splitMiniDiv: {
    width: 1,
    height: 54,
    backgroundColor: '#E3EAF7',
  },
  splitIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  splitColLabel: {
    color: PALETTE.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  splitColVal: {
    color: PALETTE.navy,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },

  /* 3 Summary Cards */
  summaryTriplet: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  summaryTripletCard: {
    flex: 1,
    backgroundColor: PALETTE.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 10,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...shadow,
  },
  summaryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTripletLbl: {
    color: PALETTE.muted,
    fontSize: 10.5,
    fontWeight: '700',
  },
  summaryTripletVal: {
    color: PALETTE.navy,
    fontSize: 16.5,
    fontWeight: '900',
    marginTop: 1,
  },

  /* Search & Filter Bar */
  searchActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchInputWrap: {
    flex: 1,
    minHeight: 46,
    backgroundColor: PALETTE.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchTextInput: {
    flex: 1,
    color: PALETTE.navy,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 8,
  },
  filterSquareBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: PALETTE.card,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterSquareBtnActive: {
    backgroundColor: PALETTE.red,
    borderColor: PALETTE.red,
  },
  paymentFilterChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 12,
  },
  subFilterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: PALETTE.card,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  subFilterChipActive: {
    backgroundColor: PALETTE.navy,
    borderColor: PALETTE.navy,
  },
  subFilterChipText: {
    color: PALETTE.navy,
    fontSize: 11.5,
    fontWeight: '700',
  },
  subFilterChipTextActive: {
    color: '#FFFFFF',
  },

  /* Payment Cards */
  paymentItemCard: {
    backgroundColor: PALETTE.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 13,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    ...shadow,
  },
  itemAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: PALETTE.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCenterCol: {
    flex: 1,
    gap: 3,
  },
  itemCustomerName: {
    color: PALETTE.navy,
    fontSize: 14.5,
    fontWeight: '800',
  },
  itemMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemMetaText: {
    color: PALETTE.muted,
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  itemBookingId: {
    color: PALETTE.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  itemRightCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  itemAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemAmountVal: {
    color: PALETTE.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  moreDotsBtn: {
    padding: 2,
  },
  itemPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  miniBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },

  /* Modals */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 43, 85, 0.52)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    padding: 18,
    borderRadius: 22,
    maxHeight: '90%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitle: {
    color: PALETTE.navy,
    fontSize: 17,
    fontWeight: '900',
  },
  modalSubText: {
    color: PALETTE.muted,
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  modalRangeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalRangeBox: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.bg,
  },
  modalRangeBoxActive: {
    borderColor: PALETTE.red,
    backgroundColor: PALETTE.redSoft,
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  calArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: PALETTE.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthLabel: {
    color: PALETTE.navy,
    fontSize: 14.5,
    fontWeight: '900',
  },
  calWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  calDayHead: {
    flex: 1,
    textAlign: 'center',
    color: PALETTE.muted,
    fontSize: 11,
    fontWeight: '800',
    paddingVertical: 4,
  },
  calCell: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calCellInRange: {
    backgroundColor: PALETTE.lightBlue,
  },
  calCellEdge: {
    backgroundColor: PALETTE.red,
  },
  calCellNum: {
    color: PALETTE.navy,
    fontSize: 12.5,
    fontWeight: '700',
  },
  calDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: PALETTE.cashText,
    marginTop: 2,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  alreadyPaidNotice: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: PALETTE.cashBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alreadyPaidText: {
    color: PALETTE.cashText,
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  sheetPrompt: {
    color: PALETTE.navy,
    fontSize: 13,
    fontWeight: '700',
  },

  /* Details Screen */
  receiptCard: { alignItems: 'center', padding: 18 },
  receiptIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: PALETTE.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptAmount: { color: PALETTE.navy, fontSize: 34, fontWeight: '900', marginTop: 10 },
  receiptCustomer: { color: PALETTE.navy, fontSize: 16, fontWeight: '800', marginTop: 2 },
  receiptSub: { color: PALETTE.muted, fontSize: 12, fontWeight: '600', marginTop: 2 },

  breakdown: { width: '100%', gap: 12 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  breakdownLabel: { color: PALETTE.muted, fontSize: 13 },
  breakdownValue: { color: PALETTE.navy, fontSize: 13, fontWeight: '800', flex: 1, textAlign: 'right' },

  sectionHeading: { color: PALETTE.navy, fontSize: 15, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  methodRow: { flexDirection: 'row', gap: 10 },
  methodChoice: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: PALETTE.card,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: 'center',
    gap: 5,
    ...shadow,
  },
  methodChoiceActive: { backgroundColor: PALETTE.red, borderColor: PALETTE.red },
  methodChoiceTitle: { color: PALETTE.navy, fontSize: 14, fontWeight: '800', marginTop: 4 },
  methodChoiceSub: { color: PALETTE.muted, fontSize: 11, fontWeight: '600' },

  statusRow: { flexDirection: 'row', gap: 10 },

  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyTitle: { color: PALETTE.navy, fontSize: 13, fontWeight: '700' },
  historyTime: { color: PALETTE.muted, fontSize: 11, marginTop: 2 },
});
