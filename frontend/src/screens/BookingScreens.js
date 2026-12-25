import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  IndianRupee,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserRound,
  X,
  XCircle,
} from 'lucide-react-native';
import {
  Avatar,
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
import { formatDateDisplay, normalizeDateKey, toDateKey } from '../utils/dates';
import {
  BASE_TIME_SLOTS,
  COURT_ADDON_CATALOG,
  doTimeSlotsOverlap,
  formatHourRange,
  getBookingDurationLabel,
  parseTimeRangeHours,
  UPCOMING_BOOKING_DATES,
} from '../data/mockData';
import { colors, radius, shadow } from '../theme';

const BOOKING_THEME = {
  bg: '#F5F7FC',
  card: '#FFFFFF',
  red: '#E7192D',
  redDark: '#C81123',
  navy: '#172B55',
  muted: '#77839A',
  lightBlue: '#EAF2FF',
  confirmedBg: '#E5F8EC',
  confirmedText: '#16A34A',
  pendingBg: '#FFF2D9',
  pendingText: '#D97706',
  cancelledBg: '#EEF1F6',
  cancelledText: '#64748B',
  paidBg: '#E5F8EC',
  paidText: '#16A34A',
  unpaidBg: '#FFF2D9',
  unpaidText: '#D97706',
  border: '#E8ECF4',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CAL_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function parseDateKeyLocal(dateKey) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function formatReadableBookingDate(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) {
    return formatDateDisplay(dateKey);
  }
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return `${d} ${MONTH_SHORT[(m || 1) - 1]} ${y}`;
}

function getCurrentWeekBounds(todayKey) {
  const dt = parseDateKeyLocal(todayKey);
  const dow = dt.getDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const startDt = new Date(dt);
  startDt.setDate(dt.getDate() + diffToMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return { start: toDateKey(0, startDt), end: toDateKey(0, endDt) };
}

function getCurrentMonthBounds(todayKey) {
  const dt = parseDateKeyLocal(todayKey);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(yyyy, dt.getMonth() + 1, 0).getDate();
  return {
    start: `${yyyy}-${mm}-01`,
    end: `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`,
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

function matchesTimeSlotFilter(bookingTime, timeSlotFilter) {
  if (!timeSlotFilter || timeSlotFilter === 'All Slots') return true;
  const parsed = parseTimeRangeHours(bookingTime);
  if (timeSlotFilter === 'Morning' || timeSlotFilter === 'Afternoon' || timeSlotFilter === 'Evening') {
    if (!parsed) return true;
    const hours = parsed.hours || [];
    if (timeSlotFilter === 'Morning') return hours.some((h) => h >= 5 && h < 12);
    if (timeSlotFilter === 'Afternoon') return hours.some((h) => h >= 12 && h < 17);
    return hours.some((h) => h >= 17 && h <= 23);
  }
  return doTimeSlotsOverlap(bookingTime, timeSlotFilter);
}

function EmptyBookingsIllustration() {
  return (
    <Svg width={150} height={116} viewBox="0 0 150 116" fill="none">
      <Path
        d="M25 64C18 42 36 22 65 21C94 20 125 32 132 56C139 80 116 99 81 101C46 103 32 86 25 64Z"
        fill="#EAF2FF"
      />
      {/* Calendar Card */}
      <Rect x="41" y="25" width="58" height="54" rx="10" fill="#FFFFFF" stroke="#172B55" strokeWidth="3" />
      <Path d="M41 39C41 30.7157 44.7157 25 51 25H89C95.2843 25 99 30.7157 99 39H41Z" fill="#E7192D" />
      <Line x1="56" y1="19" x2="56" y2="29" stroke="#172B55" strokeWidth="3.5" strokeLinecap="round" />
      <Line x1="84" y1="19" x2="84" y2="29" stroke="#172B55" strokeWidth="3.5" strokeLinecap="round" />
      <Circle cx="55" cy="49" r="2.5" fill="#172B55" />
      <Circle cx="67" cy="49" r="2.5" fill="#172B55" />
      <Circle cx="79" cy="49" r="2.5" fill="#172B55" />
      <Circle cx="55" cy="60" r="2.5" fill="#172B55" />
      <Circle cx="67" cy="60" r="2.5" fill="#172B55" />
      {/* Clock badge */}
      <Circle cx="94" cy="70" r="17" fill="#FFFFFF" stroke="#172B55" strokeWidth="3" />
      <Path d="M94 61V70L100 74" stroke="#172B55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* Small shuttlecock accent */}
      <Path d="M123 36L114 48L119 52L131 43L126 41L125 36H123Z" fill="#9BB6E6" stroke="#172B55" strokeWidth="1.6" strokeLinejoin="round" />
      <Circle cx="115" cy="51" r="3" fill="#172B55" />
      {/* Motion accent lines */}
      <Line x1="28" y1="45" x2="34" y2="50" stroke="#7AA2E3" strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="24" y1="56" x2="32" y2="56" stroke="#7AA2E3" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}

export function BookingsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const hPad = isSmallPhone ? 12 : 16;

  const {
    bookings,
    courtSettings,
    syncing,
    syncWithBackend,
    confirmBooking,
    verifyWebsitePayment,
    cancelBooking,
  } = useApp();

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  const todayKey = toDateKey(0);
  const tomorrowKey = toDateKey(1);

  // Active filters
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Confirmed' | 'Pending' | 'Cancelled'
  const [dateFilter, setDateFilter] = useState('All Dates'); // 'All Dates' | 'Today' | 'Tomorrow' | 'This Week' | 'This Month' | 'Custom'
  const [customFrom, setCustomFrom] = useState(todayKey);
  const [customTo, setCustomTo] = useState(todayKey);
  const [paymentFilter, setPaymentFilter] = useState('All'); // 'All' | 'Paid' | 'Unpaid'
  const [timeSlotFilter, setTimeSlotFilter] = useState('All Slots'); // 'All Slots' | 'Morning' | 'Afternoon' | 'Evening' | specific slot

  // Modals & sheets
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState('All');
  const [draftPayment, setDraftPayment] = useState('All');
  const [draftDateFilter, setDraftDateFilter] = useState('All Dates');
  const [draftTimeSlot, setDraftTimeSlot] = useState('All Slots');

  const [rangeModalOpen, setRangeModalOpen] = useState(false);
  const [selectingField, setSelectingField] = useState('from');
  const [calMonth, setCalMonth] = useState(() => {
    const dt = new Date();
    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
  });

  const [actionBooking, setActionBooking] = useState(null);
  const [confirmCancelInSheet, setConfirmCancelInSheet] = useState(false);
  const [feedback, setFeedback] = useState('');

  const matchDateByPreset = useCallback(
    (bookingDate, preset) => {
      if (preset === 'All Dates') return true;
      if (preset === 'Today') return bookingDate === todayKey;
      if (preset === 'Tomorrow') return bookingDate === tomorrowKey;
      if (preset === 'This Week') {
        const { start, end } = getCurrentWeekBounds(todayKey);
        return bookingDate >= start && bookingDate <= end;
      }
      if (preset === 'This Month') {
        const { start, end } = getCurrentMonthBounds(todayKey);
        return bookingDate >= start && bookingDate <= end;
      }
      if (preset === 'Custom') {
        const lo = customFrom <= customTo ? customFrom : customTo;
        const hi = customFrom <= customTo ? customTo : customFrom;
        return bookingDate >= lo && bookingDate <= hi;
      }
      return bookingDate === preset;
    },
    [todayKey, tomorrowKey, customFrom, customTo],
  );

  // Filter dataset excluding statusFilter so status pill counts & header summary reflect active search/date/payment/slot filters
  const filteredWithoutStatus = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchDate = matchDateByPreset(b.date, dateFilter);
      const matchPayment = paymentFilter === 'All' || b.payment === paymentFilter;
      const matchSlot = matchesTimeSlotFilter(b.time, timeSlotFilter);
      if (!matchDate || !matchPayment || !matchSlot) return false;
      if (!cleanQ) return true;
      const readable = formatReadableBookingDate(b.date);
      return `${b.customer} ${b.phone} ${b.id} ${b.time} ${b.date} ${readable}`
        .toLowerCase()
        .includes(cleanQ);
    });
  }, [bookings, matchDateByPreset, dateFilter, paymentFilter, timeSlotFilter, query]);

  const counts = useMemo(
    () => ({
      All: filteredWithoutStatus.length,
      Confirmed: filteredWithoutStatus.filter((b) => b.status === 'Confirmed').length,
      Pending: filteredWithoutStatus.filter((b) => b.status === 'Pending').length,
      Cancelled: filteredWithoutStatus.filter((b) => b.status === 'Cancelled').length,
    }),
    [filteredWithoutStatus],
  );

  const results = useMemo(() => {
    if (statusFilter === 'All') return filteredWithoutStatus;
    return filteredWithoutStatus.filter((b) => b.status === statusFilter);
  }, [filteredWithoutStatus, statusFilter]);

  const activeExtraCount =
    (dateFilter !== 'All Dates' ? 1 : 0) +
    (paymentFilter !== 'All' ? 1 : 0) +
    (timeSlotFilter !== 'All Slots' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0);

  const hasAnyFilter = activeExtraCount > 0 || query.trim().length > 0;

  const openFilterSheet = () => {
    setDraftStatus(statusFilter);
    setDraftPayment(paymentFilter);
    setDraftDateFilter(dateFilter);
    setDraftTimeSlot(timeSlotFilter);
    setFilterSheetOpen(true);
  };

  const applyFilterSheet = () => {
    setStatusFilter(draftStatus);
    setPaymentFilter(draftPayment);
    setDateFilter(draftDateFilter);
    setTimeSlotFilter(draftTimeSlot);
    setFilterSheetOpen(false);
  };

  const resetAllFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setDateFilter('All Dates');
    setPaymentFilter('All');
    setTimeSlotFilter('All Slots');
    setDraftStatus('All');
    setDraftPayment('All');
    setDraftDateFilter('All Dates');
    setDraftTimeSlot('All Slots');
    setFilterSheetOpen(false);
  };

  const handleDatePillPress = (key) => {
    if (key === 'Custom') {
      setSelectingField('from');
      setRangeModalOpen(true);
      return;
    }
    setDateFilter(key);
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
      setDraftDateFilter('Custom');
      setRangeModalOpen(false);
    }
  };

  const openActionSheet = (booking) => {
    setConfirmCancelInSheet(false);
    setActionBooking(booking);
  };

  const renderBooking = ({ item: booking }) => {
    const isConfirmed = booking.status === 'Confirmed';
    const isCancelled = booking.status === 'Cancelled';
    const StatusIcon = isConfirmed ? CheckCircle2 : isCancelled ? XCircle : Clock3;

    const statusBadgeBg = isConfirmed
      ? BOOKING_THEME.confirmedBg
      : isCancelled
        ? BOOKING_THEME.cancelledBg
        : BOOKING_THEME.pendingBg;
    const statusBadgeColor = isConfirmed
      ? BOOKING_THEME.confirmedText
      : isCancelled
        ? BOOKING_THEME.cancelledText
        : BOOKING_THEME.pendingText;

    const isPaid = booking.payment === 'Paid';

    return (
      <Pressable
        onPress={() => navigation.navigate('BookingDetails', { id: booking.id })}
        style={({ pressed }) => [styles.bookingRowCard, pressed && { opacity: 0.92 }]}
      >
        {/* Left Avatar Circle */}
        <View style={[styles.rowAvatarCircle, isSmallPhone && { width: 40, height: 40, borderRadius: 20 }]}>
          <UserRound size={isSmallPhone ? 18 : 20} color={BOOKING_THEME.navy} strokeWidth={2.2} />
        </View>

        {/* Right Info Column */}
        <View style={styles.rowContentCol}>
          {/* Line 1: Customer Name + Status Badge + 3-dot Menu */}
          <View style={styles.rowLineBetween}>
            <Text style={styles.rowCustomerName} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {booking.customer}
            </Text>

            <View style={styles.rowTopRight}>
              <View style={[styles.statusBadgePill, { backgroundColor: statusBadgeBg }]}>
                <StatusIcon size={11.5} color={statusBadgeColor} strokeWidth={2.5} />
                <Text
                  style={[styles.statusBadgeText, { color: statusBadgeColor }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.1}
                >
                  {booking.status}
                </Text>
              </View>

              <Pressable
                onPress={() => openActionSheet(booking)}
                hitSlop={10}
                style={styles.threeDotBtn}
                accessibilityLabel={`Actions for booking ${booking.id}`}
              >
                <MoreVertical size={17} color={BOOKING_THEME.muted} />
              </Pressable>
            </View>
          </View>

          {/* Line 2: Booking Date & Time Slot + Amount */}
          <View style={styles.rowLineBetween}>
            <View style={styles.rowMetaInline}>
              <CalendarDays size={12} color={BOOKING_THEME.muted} />
              <Text style={styles.rowMetaText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                {formatReadableBookingDate(booking.date)} • {booking.time}
              </Text>
            </View>

            <Text style={styles.rowAmountText} maxFontSizeMultiplier={1.15}>
              ₹{Number(booking.amount || 0).toLocaleString('en-IN')}
            </Text>
          </View>

          {/* Line 3: Court Number & Booking ID + Payment Status Pill */}
          <View style={styles.rowLineBetween}>
            <View style={styles.rowMetaInline}>
              <Building2 size={12} color={BOOKING_THEME.muted} />
              <Text style={styles.rowCourtText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                {booking.court || 'Court 1'} • {booking.id}
              </Text>
            </View>

            <View
              style={[
                styles.payMiniPill,
                { backgroundColor: isPaid ? BOOKING_THEME.paidBg : BOOKING_THEME.unpaidBg },
              ]}
            >
              <Text
                style={[
                  styles.payMiniText,
                  { color: isPaid ? BOOKING_THEME.paidText : BOOKING_THEME.unpaidText },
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
    <SafeAreaView style={styles.bookingsSafe} edges={['top']}>
      {/* Premium Red Header */}
      <View style={[styles.bookingsRedHeader, { paddingHorizontal: hPad }]}>
        <Pressable
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
          style={({ pressed }) => [styles.headerBackBtn, pressed && { opacity: 0.78 }]}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            Bookings
          </Text>
          <Text
            style={styles.headerSubtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={1.12}
          >
            {counts.All} total • {counts.Confirmed} confirmed • {counts.Pending} pending
          </Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('AddBooking')}
          style={({ pressed }) => [styles.headerNewPillBtn, pressed && { opacity: 0.85 }]}
          accessibilityLabel="New Booking"
        >
          <Plus size={15} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={styles.headerNewPillText} maxFontSizeMultiplier={1.12}>
            New
          </Text>
        </Pressable>
      </View>

      {/* Light Body Surface */}
      <View style={styles.bookingsBody}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderBooking}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => syncWithBackend({ silent: false })}
              colors={[BOOKING_THEME.red]}
              tintColor={BOOKING_THEME.red}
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

              {/* Search Bar + Filter Button */}
              <View style={styles.searchFilterRow}>
                <View style={styles.searchInputWrap}>
                  <Search size={17} color={BOOKING_THEME.navy} strokeWidth={2.2} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search player, mobile, or booking ID"
                    placeholderTextColor={BOOKING_THEME.muted}
                    style={styles.searchInputField}
                    maxFontSizeMultiplier={1.15}
                  />
                  {query ? (
                    <Pressable onPress={() => setQuery('')} hitSlop={8}>
                      <X size={16} color={BOOKING_THEME.muted} />
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  onPress={openFilterSheet}
                  style={({ pressed }) => [
                    styles.filterSquareBtn,
                    activeExtraCount > 0 && styles.filterSquareBtnActive,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityLabel="Open booking filters"
                >
                  <SlidersHorizontal
                    size={18}
                    color={activeExtraCount > 0 ? '#FFFFFF' : BOOKING_THEME.navy}
                    strokeWidth={2.2}
                  />
                  {activeExtraCount > 0 ? (
                    <View style={styles.filterCountDot}>
                      <Text style={styles.filterCountDotText}>{activeExtraCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>

              {/* Status Filter Pills with live counts */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.statusPillsScroll}
              >
                {['All', 'Confirmed', 'Pending', 'Cancelled'].map((status) => {
                  const active = statusFilter === status;
                  return (
                    <Pressable
                      key={status}
                      onPress={() => setStatusFilter(status)}
                      style={({ pressed }) => [
                        styles.statusPill,
                        active ? styles.statusPillActive : styles.statusPillIdle,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text
                        style={[styles.statusPillText, active && styles.statusPillTextActive]}
                        maxFontSizeMultiplier={1.12}
                      >
                        {status}
                      </Text>
                      <View
                        style={[
                          styles.statusCountBubble,
                          active && styles.statusCountBubbleActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusCountText,
                            active && { color: BOOKING_THEME.red },
                          ]}
                          maxFontSizeMultiplier={1.1}
                        >
                          {counts[status]}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Date Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.datePillsScroll}
              >
                {[
                  { key: 'All Dates', label: 'All Dates', icon: true },
                  { key: 'Today', label: 'Today' },
                  { key: 'Tomorrow', label: 'Tomorrow' },
                  { key: 'This Week', label: 'This Week' },
                  { key: 'This Month', label: 'This Month' },
                  { key: 'Custom', label: 'Custom Date', icon: true },
                ].map((d) => {
                  const active = dateFilter === d.key;
                  return (
                    <Pressable
                      key={d.key}
                      onPress={() => handleDatePillPress(d.key)}
                      style={({ pressed }) => [
                        styles.dateFilterPill,
                        active ? styles.dateFilterPillActive : styles.dateFilterPillIdle,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      {d.icon ? (
                        <CalendarDays
                          size={13}
                          color={active ? '#FFFFFF' : BOOKING_THEME.navy}
                          strokeWidth={2.2}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.dateFilterText,
                          active && styles.dateFilterTextActive,
                        ]}
                        maxFontSizeMultiplier={1.12}
                      >
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Custom Date Range Indicator Bar when Custom Date active */}
              {dateFilter === 'Custom' ? (
                <View style={styles.customRangeBar}>
                  <Pressable
                    onPress={() => {
                      setSelectingField('from');
                      setRangeModalOpen(true);
                    }}
                    style={styles.customDateChip}
                  >
                    <Text style={styles.customDateLbl}>From</Text>
                    <Text style={styles.customDateVal}>{formatReadableBookingDate(customFrom)}</Text>
                  </Pressable>
                  <Text style={styles.customArrow}>→</Text>
                  <Pressable
                    onPress={() => {
                      setSelectingField('to');
                      setRangeModalOpen(true);
                    }}
                    style={styles.customDateChip}
                  >
                    <Text style={styles.customDateLbl}>To</Text>
                    <Text style={styles.customDateVal}>{formatReadableBookingDate(customTo)}</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* List Section Header (only when matching bookings exist) */}
              {results.length > 0 ? (
                <View style={styles.sectionListHeader}>
                  <View style={styles.sectionTitleLeft}>
                    <View style={styles.sectionRedBar} />
                    <Text style={styles.sectionHeading} maxFontSizeMultiplier={1.15}>
                      Recent Bookings
                    </Text>
                  </View>
                  <View style={styles.showingPill}>
                    <Text style={styles.showingPillText} maxFontSizeMultiplier={1.1}>
                      {hasAnyFilter
                        ? `Showing ${results.length} filtered`
                        : `Showing all bookings (${results.length})`}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <EmptyBookingsIllustration />
              <Text style={styles.emptyHeading} maxFontSizeMultiplier={1.15}>
                {syncing && bookings.length === 0 ? 'Syncing bookings...' : 'No matching bookings'}
              </Text>
              <Text style={styles.emptySubtitle} maxFontSizeMultiplier={1.12}>
                {syncing && bookings.length === 0
                  ? 'Fetching latest reservations from Jai Shivaray cloud database.'
                  : 'Try changing search keywords or selecting a different date range.'}
              </Text>
              <Pressable
                onPress={() => {
                  resetAllFilters();
                  if (bookings.length === 0) syncWithBackend({ silent: false });
                }}
                style={({ pressed }) => [styles.emptyResetBtn, pressed && { opacity: 0.88 }]}
              >
                <RotateCcw size={16} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.emptyResetText} maxFontSizeMultiplier={1.12}>
                  Reset Filters
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      {/* Bottom Sheet: Additional Filters */}
      <Modal
        transparent
        visible={filterSheetOpen}
        animationType="slide"
        onRequestClose={() => setFilterSheetOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setFilterSheetOpen(false)} />
          <View style={styles.bottomSheetCard}>
            <View style={styles.sheetHandle} />
            <View style={styles.filterSheetHead}>
              <Text style={styles.filterSheetTitle}>Filter Bookings</Text>
              <Pressable onPress={() => setFilterSheetOpen(false)} hitSlop={10}>
                <X size={20} color={BOOKING_THEME.muted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <Text style={styles.drawerTitle}>Booking Status</Text>
              <View style={styles.wrapRow}>
                {['All', 'Confirmed', 'Pending', 'Cancelled'].map((st) => (
                  <Chip
                    key={st}
                    label={st}
                    active={draftStatus === st}
                    onPress={() => setDraftStatus(st)}
                  />
                ))}
              </View>

              <Text style={[styles.drawerTitle, { marginTop: 16 }]}>Payment Status</Text>
              <View style={styles.wrapRow}>
                {['All', 'Paid', 'Unpaid'].map((pay) => (
                  <Chip
                    key={pay}
                    label={pay === 'All' ? 'All Payments' : pay}
                    active={draftPayment === pay}
                    onPress={() => setDraftPayment(pay)}
                  />
                ))}
              </View>

              <Text style={[styles.drawerTitle, { marginTop: 16 }]}>Booking Date</Text>
              <View style={styles.wrapRow}>
                {[
                  { key: 'All Dates', label: 'All Dates' },
                  { key: 'Today', label: 'Today' },
                  { key: 'Tomorrow', label: 'Tomorrow' },
                  { key: 'This Week', label: 'This Week' },
                  { key: 'This Month', label: 'This Month' },
                  { key: 'Custom', label: 'Custom Date' },
                ].map((d) => (
                  <Chip
                    key={d.key}
                    label={d.label}
                    active={draftDateFilter === d.key}
                    onPress={() => {
                      setDraftDateFilter(d.key);
                      if (d.key === 'Custom') {
                        setFilterSheetOpen(false);
                        setSelectingField('from');
                        setRangeModalOpen(true);
                      }
                    }}
                  />
                ))}
              </View>

              <Text style={[styles.drawerTitle, { marginTop: 16 }]}>Time Slot</Text>
              <View style={styles.wrapRow}>
                {[
                  { key: 'All Slots', label: 'All Slots' },
                  { key: 'Morning', label: 'Morning (5 AM – 12 PM)' },
                  { key: 'Afternoon', label: 'Afternoon (12 PM – 5 PM)' },
                  { key: 'Evening', label: 'Evening (5 PM – 11 PM)' },
                ].map((slotOpt) => (
                  <Chip
                    key={slotOpt.key}
                    label={slotOpt.label}
                    active={draftTimeSlot === slotOpt.key}
                    onPress={() => setDraftTimeSlot(slotOpt.key)}
                  />
                ))}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.specificSlotChips}
              >
                {BASE_TIME_SLOTS.map((slot) => (
                  <Chip
                    key={slot.time}
                    label={slot.time}
                    active={draftTimeSlot === slot.time}
                    onPress={() =>
                      setDraftTimeSlot((prev) => (prev === slot.time ? 'All Slots' : slot.time))
                    }
                  />
                ))}
              </ScrollView>
            </ScrollView>

            <View style={[styles.modalActions, { marginTop: 18 }]}>
              <Button
                title="Reset"
                variant="outline"
                small
                onPress={resetAllFilters}
                style={{ flex: 1 }}
              />
              <Button
                title="Apply Filters"
                small
                onPress={applyFilterSheet}
                style={{ flex: 1.6 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Date Range Calendar Picker Modal */}
      <Modal
        transparent
        visible={rangeModalOpen}
        animationType="fade"
        onRequestClose={() => setRangeModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={[styles.modalCard, { alignItems: 'stretch' }]}>
            <View style={styles.filterSheetHead}>
              <View>
                <Text style={styles.filterSheetTitle}>Select Custom Date Range</Text>
                <Text style={styles.modalSub}>Tap From Date, then tap To Date</Text>
              </View>
              <Pressable onPress={() => setRangeModalOpen(false)} hitSlop={8}>
                <X size={20} color={BOOKING_THEME.muted} />
              </Pressable>
            </View>

            <View style={styles.modalRangeRow}>
              <Pressable
                onPress={() => setSelectingField('from')}
                style={[
                  styles.modalRangeBox,
                  selectingField === 'from' && styles.modalRangeBoxActive,
                ]}
              >
                <Text style={styles.customDateLbl}>From Date</Text>
                <Text style={styles.customDateVal}>{formatReadableBookingDate(customFrom)}</Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectingField('to')}
                style={[
                  styles.modalRangeBox,
                  selectingField === 'to' && styles.modalRangeBoxActive,
                ]}
              >
                <Text style={styles.customDateLbl}>To Date</Text>
                <Text style={styles.customDateVal}>{formatReadableBookingDate(customTo)}</Text>
              </Pressable>
            </View>

            <View style={styles.calNavRow}>
              <Pressable onPress={() => shiftCalMonth(-1)} style={styles.calArrowBtn}>
                <ChevronLeft size={18} color={BOOKING_THEME.navy} />
              </Pressable>
              <Text style={styles.calMonthLabel}>
                {MONTH_NAMES[calMonth.monthIndex]} {calMonth.year}
              </Text>
              <Pressable onPress={() => shiftCalMonth(1)} style={styles.calArrowBtn}>
                <ChevronRight size={18} color={BOOKING_THEME.navy} />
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
                  const lo = customFrom <= customTo ? customFrom : customTo;
                  const hi = customFrom <= customTo ? customTo : customFrom;
                  const isEdge = cell.key === lo || cell.key === hi;
                  const isInRange = cell.key >= lo && cell.key <= hi;
                  const hasBooking = bookings.some((b) => b.date === cell.key);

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
                      {hasBooking ? (
                        <View
                          style={[styles.calDot, isEdge && { backgroundColor: '#FFFFFF' }]}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <View style={[styles.modalActions, { marginTop: 14 }]}>
              <Button
                title="All Dates"
                variant="outline"
                small
                onPress={() => {
                  setDateFilter('All Dates');
                  setDraftDateFilter('All Dates');
                  setRangeModalOpen(false);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Apply Range"
                small
                onPress={() => {
                  setDateFilter('Custom');
                  setDraftDateFilter('Custom');
                  setRangeModalOpen(false);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Three-Dot Booking Actions Bottom Sheet */}
      <Modal
        transparent
        visible={Boolean(actionBooking)}
        animationType="slide"
        onRequestClose={() => setActionBooking(null)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setActionBooking(null)} />
          <View style={styles.bottomSheetCard}>
            <View style={styles.sheetHandle} />
            <View style={styles.filterSheetHead}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.filterSheetTitle} numberOfLines={1}>
                  {actionBooking?.customer}
                </Text>
                <Text style={styles.sheetActionSub}>
                  {actionBooking?.id} • {formatReadableBookingDate(actionBooking?.date)} •{' '}
                  {actionBooking?.time} • ₹{actionBooking?.amount}
                </Text>
              </View>
              <Pressable onPress={() => setActionBooking(null)} hitSlop={10}>
                <X size={20} color={BOOKING_THEME.muted} />
              </Pressable>
            </View>

            <View style={{ gap: 10 }}>
              <Button
                title="View Booking Details"
                icon={Eye}
                variant="outline"
                onPress={() => {
                  const id = actionBooking?.id;
                  setActionBooking(null);
                  if (id) navigation.navigate('BookingDetails', { id });
                }}
              />

              {actionBooking?.status === 'Pending' ? (
                actionBooking?.paymentScreenshot && actionBooking?.payment !== 'Paid' ? (
                  <Button
                    title={`Verify Payment & Confirm (₹${actionBooking?.amount})`}
                    icon={CheckCircle2}
                    variant="success"
                    onPress={() => {
                      verifyWebsitePayment(actionBooking.id);
                      setFeedback(`${actionBooking.customer} (${actionBooking.id}) verified & confirmed.`);
                      setActionBooking(null);
                    }}
                  />
                ) : (
                  <Button
                    title="Confirm Booking"
                    icon={CheckCircle2}
                    variant="success"
                    onPress={() => {
                      confirmBooking(actionBooking.id);
                      setFeedback(`${actionBooking.customer} (${actionBooking.id}) confirmed.`);
                      setActionBooking(null);
                    }}
                  />
                )
              ) : null}

              {actionBooking?.status !== 'Cancelled' ? (
                confirmCancelInSheet ? (
                  <View style={styles.cancelConfirmBox}>
                    <Text style={styles.cancelConfirmText}>
                      Cancel {actionBooking?.id} and release the {actionBooking?.time} slot?
                    </Text>
                    <View style={styles.modalActions}>
                      <Button
                        title="Keep"
                        variant="outline"
                        small
                        onPress={() => setConfirmCancelInSheet(false)}
                        style={{ flex: 1 }}
                      />
                      <Button
                        title="Yes, Cancel"
                        variant="primary"
                        small
                        onPress={() => {
                          cancelBooking(actionBooking.id);
                          setFeedback(`Booking ${actionBooking.id} cancelled and slot reopened.`);
                          setActionBooking(null);
                        }}
                        style={{ flex: 1.3 }}
                      />
                    </View>
                  </View>
                ) : (
                  <Button
                    title="Cancel Booking"
                    icon={XCircle}
                    variant="danger"
                    onPress={() => setConfirmCancelInSheet(true)}
                  />
                )
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function BookingDetailsScreen({ route, navigation }) {
  const {
    bookings,
    courtSettings,
    confirmBooking,
    verifyWebsitePayment,
    cancelBooking,
    updateBookingAddons,
    refreshBookingById,
  } = useApp();
  const targetId = route.params?.id;
  const booking = bookings.find((b) => b.id === targetId);
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [proofModalOpen, setProofModalOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!targetId) return;
    let active = true;
    setFetchingDetails(true);
    Promise.resolve(refreshBookingById?.(targetId)).finally(() => {
      if (active) setFetchingDetails(false);
    });
    return () => {
      active = false;
    };
  }, [targetId, refreshBookingById]);

  if (!booking) {
    return (
      <Screen
        topColor={colors.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Booking Details" back navigation={navigation} />}
      >
        <EmptyState
          title={fetchingDetails ? 'Loading booking details...' : 'Booking unavailable'}
          body={
            fetchingDetails
              ? `Fetching latest details for ${targetId} from court server.`
              : 'This booking may have been removed.'
          }
          actionLabel={fetchingDetails ? undefined : 'Back to Bookings'}
          onAction={fetchingDetails ? undefined : () => navigation.goBack()}
        />
      </Screen>
    );
  }

  const initials = booking.customer
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Booking Details"
          subtitle={`${booking.id} · ${booking.source} Booking`}
          back
          navigation={navigation}
          action={<Badge value={booking.status} />}
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

      {/* RedBus-style Booking Ticket Card */}
      <Card style={styles.detailTicket}>
        <View style={styles.customerHeader}>
          <View style={styles.detailAvatar}>
            <Text style={styles.detailAvatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailCustomer}>{booking.customer}</Text>
            <View style={styles.phoneRow}>
              <Phone size={13} color={colors.muted} />
              <Text style={styles.detailPhone}>{booking.phone}</Text>
            </View>
          </View>
          <Badge value={booking.source} />
        </View>

        <TicketDivider notchColor={colors.background} />

        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <CalendarDays size={17} color={colors.red} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.infoLabel} maxFontSizeMultiplier={1.15}>Date</Text>
              <Text style={styles.infoVal} maxFontSizeMultiplier={1.15}>
                {formatDateDisplay(booking.date)} ({booking.date})
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <Clock3 size={17} color={colors.red} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.infoLabel} maxFontSizeMultiplier={1.15}>
                {getBookingDurationLabel(booking.time, '1 Hour')} Slot
              </Text>
              <Text style={styles.infoVal} maxFontSizeMultiplier={1.15}>{booking.time}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <MapPin size={17} color={colors.red} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.infoLabel} maxFontSizeMultiplier={1.15}>Venue & Court</Text>
              <Text style={styles.infoVal} maxFontSizeMultiplier={1.15}>
                {courtSettings.courtName} ({booking.court})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.fareStrip}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.fareLabel} maxFontSizeMultiplier={1.15}>
              Court Fee ₹{booking.courtFee ?? booking.amount}
              {booking.addonsTotal > 0
                ? ` + Add-ons ₹${booking.addonsTotal}`
                : ` (${getBookingDurationLabel(booking.time, courtSettings.slotDuration)})`}
            </Text>
            <Text style={styles.fareAmount} maxFontSizeMultiplier={1.15}>₹{booking.amount}</Text>
          </View>
          <Badge value={booking.payment} />
        </View>
      </Card>

      {/* Customer Uploaded UPI Payment Screenshot Proof */}
      {booking.paymentScreenshot ? (
        <Card style={styles.proofCard}>
          <View style={styles.proofHeaderRow}>
            <View style={styles.proofIconWrap}>
              <QrCode size={18} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionLabel}>Payment Screenshot Proof</Text>
              <Text style={styles.paySub}>
                {booking.paymentNote || 'Uploaded by customer via Website UPI QR'}
              </Text>
            </View>
            <Badge value={booking.payment === 'Paid' ? 'Paid' : 'Pending'} />
          </View>

          <Pressable
            onPress={() => setProofModalOpen(true)}
            style={({ pressed }) => [styles.proofImgWrap, pressed && { opacity: 0.9 }]}
          >
            <Image
              source={{ uri: booking.paymentScreenshot }}
              style={styles.proofThumbImg}
              resizeMode="contain"
            />
            <View style={styles.proofZoomPill}>
              <Text style={styles.proofZoomText}>Tap to View Full Screenshot</Text>
            </View>
          </Pressable>
        </Card>
      ) : null}

      {/* Court Add-Ons (Feather Shuttle) */}
      {booking.status !== 'Cancelled' ? (
        <Card style={{ marginTop: 14 }}>
          <Text style={styles.sectionLabel}>Court Add-Ons (Feather Shuttle)</Text>
          <Text style={styles.paySub}>Add feather shuttles directly to this booking</Text>
          <View style={styles.addonsList}>
            {COURT_ADDON_CATALOG.map((catalogItem) => {
              const currentQty = (booking.addons || []).find((a) => a.key === catalogItem.key)?.qty || 0;
              const adjustQty = async (delta) => {
                const nextQty = Math.max(0, currentQty + delta);
                const otherAddons = (booking.addons || []).filter((a) => a.key !== catalogItem.key);
                const nextAddons =
                  nextQty > 0
                    ? [...otherAddons, { ...catalogItem, qty: nextQty }]
                    : otherAddons;
                await updateBookingAddons(booking.id, nextAddons);
                setFeedback(`Updated add-ons for ${booking.id}.`);
              };
              return (
                <View key={catalogItem.key} style={styles.addonRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addonName}>{catalogItem.name}</Text>
                    <Text style={styles.addonPrice}>₹{catalogItem.price} each</Text>
                  </View>
                  <View style={styles.qtyControls}>
                    <Pressable onPress={() => adjustQty(-1)} style={styles.qtyBtn}>
                      <Text style={styles.qtyBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyVal}>{currentQty}</Text>
                    <Pressable onPress={() => adjustQty(1)} style={[styles.qtyBtn, styles.qtyBtnPlus]}>
                      <Text style={[styles.qtyBtnText, { color: colors.white }]}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      ) : null}

      {/* Status Actions */}
      <View style={{ gap: 10, marginTop: 18 }}>
        {booking.status === 'Pending' ? (
          booking.paymentScreenshot && booking.payment !== 'Paid' ? (
            <Button
              title={`Verify Payment & Confirm (₹${booking.amount})`}
              icon={CheckCircle2}
              variant="success"
              onPress={() => {
                verifyWebsitePayment(booking.id);
                setFeedback('UPI payment verified as Paid and booking confirmed!');
              }}
            />
          ) : (
            <Button
              title="Confirm Booking"
              icon={CheckCircle2}
              variant="success"
              onPress={() => {
                confirmBooking(booking.id);
                setFeedback('Booking confirmed and locked on court schedule.');
              }}
            />
          )
        ) : null}

        {booking.status !== 'Cancelled' ? (
          <Button
            title={
              booking.status === 'Pending' && booking.paymentScreenshot
                ? 'Reject Fake Screenshot & Cancel Slot'
                : 'Cancel Booking'
            }
            icon={XCircle}
            variant="danger"
            onPress={() => setConfirmCancelOpen(true)}
          />
        ) : (
          <Card style={styles.cancelledNotice}>
            <Text style={styles.cancelledText}>
              This booking was cancelled. The {booking.time} slot on {booking.date} is open again.
            </Text>
          </Card>
        )}
      </View>

      {/* Cross-platform Cancel Confirmation Modal */}
      <Modal
        transparent
        visible={confirmCancelOpen}
        animationType="fade"
        onRequestClose={() => setConfirmCancelOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <XCircle size={28} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Cancel Booking {booking.id}?</Text>
            <Text style={styles.modalBody}>
              Cancelling {booking.customer}’s {booking.time} session on {booking.date} will
              immediately release the court slot for new bookings.
            </Text>
            <View style={styles.modalActions}>
              <Button
                title="Keep Booking"
                variant="outline"
                onPress={() => setConfirmCancelOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Yes, Cancel"
                variant="primary"
                onPress={() => {
                  cancelBooking(booking.id);
                  setConfirmCancelOpen(false);
                  setFeedback('Booking cancelled and slot released.');
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
      {/* Fullscreen Payment Screenshot Viewer */}
      <Modal
        transparent
        visible={proofModalOpen && Boolean(booking.paymentScreenshot)}
        animationType="fade"
        onRequestClose={() => setProofModalOpen(false)}
      >
        <View style={styles.proofModalBackdrop}>
          <Pressable
            onPress={() => setProofModalOpen(false)}
            style={styles.proofCloseBtn}
            hitSlop={10}
          >
            <X size={22} color={colors.white} />
          </Pressable>
          {booking.paymentScreenshot ? (
            <Image
              source={{ uri: booking.paymentScreenshot }}
              style={styles.proofFullImg}
              resizeMode="contain"
            />
          ) : null}
          <Button
            title="Close"
            variant="outline"
            small
            onPress={() => setProofModalOpen(false)}
            style={{ marginTop: 14, width: 160, backgroundColor: colors.white }}
          />
        </View>
      </Modal>
    </Screen>
  );
}

export function AddBookingScreen({ route, navigation }) {
  const { addBatchBookings, customers, courtSettings, getSlotsForDate } = useApp();
  const initialDate = normalizeDateKey(route.params?.date || toDateKey(0));
  const initialTime = route.params?.time || '';
  const parsedInitialTime = parseTimeRangeHours(initialTime);
  const initialDuration = Math.max(
    1,
    Math.min(3, Number(route.params?.durationHours || parsedInitialTime?.durationHours || 1) || 1),
  );
  const initialStartHour = route.params?.startHour ?? parsedInitialTime?.startHour ?? null;
  const hourlyRate = Number(courtSettings.pricePerHour || 300);

  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(initialDate);
  const [durationHours, setDurationHours] = useState(initialDuration);
  const [startHour, setStartHour] = useState(initialStartHour);
  const [payment, setPayment] = useState('Unpaid');
  const [method, setMethod] = useState('Cash');
  const [amount, setAmount] = useState(String(hourlyRate * initialDuration));
  const [feeCustomized, setFeeCustomized] = useState(false);
  const [addonQty, setAddonQty] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const daySlots = getSlotsForDate(date);
  const slotChoices = useMemo(
    () =>
      daySlots.map((slot, idx) => {
        const covered = daySlots.slice(idx, idx + durationHours);
        const fitsInDay = covered.length === durationHours;
        const available = fitsInDay && covered.every((s) => s.status === 'Available');
        let stateLabel = 'Available';
        if (!fitsInDay) stateLabel = 'Closes 11 PM';
        else if (slot.status === 'Passed') stateLabel = 'Time Passed';
        else if (slot.status !== 'Available') stateLabel = slot.status;
        else if (!available) stateLabel = 'Next hr busy';

        return {
          ...slot,
          displayTime: fitsInDay ? formatHourRange(slot.hour, durationHours) : slot.time,
          available,
          stateLabel,
        };
      }),
    [daySlots, durationHours],
  );

  const selectedSlotChoice = useMemo(
    () => (startHour !== null ? slotChoices.find((s) => s.hour === startHour && s.available) : null),
    [slotChoices, startHour],
  );
  const time = selectedSlotChoice ? selectedSlotChoice.displayTime : '';

  const selectedAddons = useMemo(
    () =>
      COURT_ADDON_CATALOG.filter((item) => (addonQty[item.key] || 0) > 0).map((item) => ({
        ...item,
        qty: addonQty[item.key],
      })),
    [addonQty],
  );
  const addonsTotal = selectedAddons.reduce((s, a) => s + a.qty * a.price, 0);
  const baseCourtFee = Number(amount) || hourlyRate * durationHours;
  const unitFee = baseCourtFee + addonsTotal;

  const handleSelectDuration = (nextDur) => {
    setDurationHours(nextDur);
    if (!feeCustomized) {
      setAmount(String(hourlyRate * nextDur));
    }
    setError('');
    if (startHour !== null) {
      const idx = daySlots.findIndex((s) => s.hour === startHour);
      const covered = idx >= 0 ? daySlots.slice(idx, idx + nextDur) : [];
      const stillFits = covered.length === nextDur && covered.every((s) => s.status === 'Available');
      if (!stillFits) {
        setStartHour(null);
        setError(
          `Cannot extend ${formatHourRange(startHour, 1)} to ${nextDur} hours (next hour is busy or past 11 PM). Please choose another ${nextDur}-hour slot.`,
        );
      }
    }
  };

  const pickCustomer = (c) => {
    setCustomer(c.name);
    setPhone(c.phone.replace(/\s+/g, ''));
    setError('');
  };

  const handleSave = async () => {
    if (!customer.trim()) {
      setError('Please enter the player’s full name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!time) {
      setError(`Select an available ${durationHours}-hour slot.`);
      return;
    }
    setSaving(true);
    const result = await addBatchBookings({
      customer,
      phone,
      dates: [date],
      time,
      durationHours,
      source: 'Manual',
      payment,
      method,
      courtFee: baseCourtFee,
      addons: selectedAddons,
      amount: unitFee,
    });
    setSaving(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    if (result.createdBookings?.length) {
      navigation.replace('BookingDetails', { id: result.booking.id, showReceipt: true });
    }
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="New Booking"
          subtitle={`Court 1 · ₹${courtSettings.pricePerHour}/hr`}
          back
          navigation={navigation}
        />
      }
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

        {customers.length > 0 ? (
          <>
            <Text style={styles.fieldLabel}>Quick Pick Regular Player</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickPlayers}
            >
              {customers.slice(0, 5).map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => pickCustomer(c)}
                  style={[
                    styles.playerPill,
                    phone.replace(/\D/g, '') === c.phone.replace(/\D/g, '') && styles.playerPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.playerPillText,
                      phone.replace(/\D/g, '') === c.phone.replace(/\D/g, '') && { color: colors.white },
                    ]}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        <Card>
          <Input
            label="Customer Name"
            icon={UserRound}
            value={customer}
            onChangeText={(v) => {
              setCustomer(v);
              setError('');
            }}
            placeholder="Enter player full name"
          />
          <Input
            label="Mobile Number"
            icon={Phone}
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              setError('');
            }}
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            maxLength={12}
            containerStyle={{ marginBottom: 0 }}
          />
        </Card>

        <Text style={styles.fieldLabel}>Select Start Date</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {UPCOMING_BOOKING_DATES.map((d) => (
            <Chip
              key={d.key}
              label={`${d.label} (${d.dateTag})`}
              active={date === d.key}
              onPress={() => {
                setDate(d.key);
                setStartHour(null);
                setError('');
              }}
            />
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>Slot Duration</Text>
        <View style={styles.repeatChips}>
          {[
            { hrs: 1, label: `1 Hour · ₹${hourlyRate}` },
            { hrs: 2, label: `2 Hours · ₹${hourlyRate * 2}` },
            { hrs: 3, label: `3 Hours · ₹${hourlyRate * 3}` },
          ].map((opt) => (
            <Chip
              key={opt.hrs}
              label={opt.label}
              active={durationHours === opt.hrs}
              onPress={() => handleSelectDuration(opt.hrs)}
            />
          ))}
        </View>

        <View style={styles.slotPickerHead}>
          <Text style={styles.fieldLabel}>
            Select {durationHours}-Hour Slot ({courtSettings.openingTime} – {courtSettings.closingTime})
          </Text>
          <Text style={styles.openCount}>
            {slotChoices.filter((s) => s.available).length} open
          </Text>
        </View>
        <Card style={styles.slotGridCard}>
          <View style={styles.slotGrid}>
            {slotChoices.map((slot) => {
              const disabled = !slot.available;
              const active = startHour === slot.hour && !disabled;
              return (
                <Pressable
                  key={slot.id}
                  disabled={disabled}
                  onPress={() => {
                    setStartHour(slot.hour);
                    setError('');
                  }}
                  style={[
                    styles.slotChoice,
                    disabled && styles.slotChoiceDisabled,
                    active && styles.slotChoiceActive,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.76}
                    maxFontSizeMultiplier={1.12}
                    style={[
                      styles.slotChoiceTime,
                      disabled && { color: colors.subtle },
                      active && { color: colors.white },
                    ]}
                  >
                    {slot.displayTime}
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    maxFontSizeMultiplier={1.12}
                    style={[
                      styles.slotChoiceState,
                      slot.status === 'Booked' && { color: colors.red },
                      (slot.status === 'Blocked' || slot.stateLabel === 'Next hr busy') && { color: colors.warning },
                      active && { color: '#FFE0E2' },
                    ]}
                  >
                    {active ? `Selected · ${durationHours} Hr${durationHours > 1 ? 's' : ''}` : slot.stateLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Input
            label={`Court Fee (₹ · ${durationHours} Hour${durationHours > 1 ? 's' : ''})`}
            icon={IndianRupee}
            value={amount}
            onChangeText={(val) => {
              setFeeCustomized(true);
              setAmount(val);
            }}
            keyboardType="numeric"
          />

          <Text style={[styles.fieldLabel, { marginTop: 2 }]}>Court Add-Ons (Optional)</Text>
          <View style={styles.addonsList}>
            {COURT_ADDON_CATALOG.map((item) => {
              const qty = addonQty[item.key] || 0;
              return (
                <View key={item.key} style={styles.addonRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addonName}>{item.name}</Text>
                    <Text style={styles.addonPrice}>₹{item.price} each</Text>
                  </View>
                  <View style={styles.qtyControls}>
                    <Pressable
                      onPress={() =>
                        setAddonQty((prev) => ({
                          ...prev,
                          [item.key]: Math.max(0, (prev[item.key] || 0) - 1),
                        }))
                      }
                      style={styles.qtyBtn}
                    >
                      <Text style={styles.qtyBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyVal}>{qty}</Text>
                    <Pressable
                      onPress={() =>
                        setAddonQty((prev) => ({
                          ...prev,
                          [item.key]: (prev[item.key] || 0) + 1,
                        }))
                      }
                      style={[styles.qtyBtn, styles.qtyBtnPlus]}
                    >
                      <Text style={[styles.qtyBtnText, { color: colors.white }]}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
          {addonsTotal > 0 ? (
            <View style={styles.addonsTotalStrip}>
              <Text style={styles.addonsTotalLbl}>
                Fee ₹{baseCourtFee} + Add-ons ₹{addonsTotal}
              </Text>
              <Text style={styles.addonsTotalVal}>Total ₹{unitFee}</Text>
            </View>
          ) : null}

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Payment Collected Now?</Text>
          <View style={styles.twoOptionRow}>
            {['Unpaid', 'Paid'].map((status) => (
              <Chip
                key={status}
                label={status === 'Unpaid' ? 'Pay at Court (Unpaid)' : 'Collected (Paid)'}
                active={payment === status}
                onPress={() => setPayment(status)}
                style={{ flex: 1, justifyContent: 'center' }}
              />
            ))}
          </View>

          {payment === 'Paid' ? (
            <View style={[styles.twoOptionRow, { marginTop: 10 }]}>
              {[
                { label: 'Cash', icon: Banknote },
                { label: 'Online / QR', icon: QrCode },
              ].map(({ label, icon: Icon }) => (
                <Pressable
                  key={label}
                  onPress={() => setMethod(label)}
                  style={[styles.selectCard, method === label && styles.selectCardActive]}
                >
                  <Icon size={17} color={method === label ? colors.white : colors.red} />
                  <Text
                    style={[styles.selectCardText, method === label && { color: colors.white }]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </Card>

        <Button
          title={time ? `Confirm Booking · ${time} · ₹${unitFee}` : 'Confirm Booking'}
          icon={CheckCircle2}
          loading={saving}
          onPress={handleSave}
          style={{ marginTop: 18 }}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bookingsSafe: {
    flex: 1,
    backgroundColor: BOOKING_THEME.red,
  },
  bookingsRedHeader: {
    backgroundColor: BOOKING_THEME.red,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  headerNewPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: BOOKING_THEME.redDark,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
  },
  headerNewPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  bookingsBody: {
    flex: 1,
    backgroundColor: BOOKING_THEME.bg,
  },
  listPad: { paddingTop: 14, paddingBottom: 28 },

  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchInputWrap: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: BOOKING_THEME.card,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    ...shadow,
  },
  searchInputField: {
    flex: 1,
    color: BOOKING_THEME.navy,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  filterSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BOOKING_THEME.card,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  filterSquareBtnActive: {
    backgroundColor: BOOKING_THEME.red,
    borderColor: BOOKING_THEME.red,
  },
  filterCountDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: BOOKING_THEME.navy,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterCountDotText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },

  statusPillsScroll: {
    gap: 8,
    paddingBottom: 10,
    paddingRight: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusPillIdle: {
    backgroundColor: BOOKING_THEME.card,
    borderColor: BOOKING_THEME.border,
  },
  statusPillActive: {
    backgroundColor: BOOKING_THEME.red,
    borderColor: BOOKING_THEME.red,
  },
  statusPillText: {
    color: BOOKING_THEME.navy,
    fontSize: 12.5,
    fontWeight: '800',
  },
  statusPillTextActive: {
    color: '#FFFFFF',
  },
  statusCountBubble: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EEF2FA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  statusCountBubbleActive: {
    backgroundColor: '#FFFFFF',
  },
  statusCountText: {
    color: BOOKING_THEME.navy,
    fontSize: 11,
    fontWeight: '900',
  },

  datePillsScroll: {
    gap: 8,
    paddingBottom: 12,
    paddingRight: 8,
  },
  dateFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  dateFilterPillIdle: {
    backgroundColor: BOOKING_THEME.card,
    borderColor: BOOKING_THEME.border,
  },
  dateFilterPillActive: {
    backgroundColor: BOOKING_THEME.navy,
    borderColor: BOOKING_THEME.navy,
  },
  dateFilterText: {
    color: BOOKING_THEME.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  dateFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  customRangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BOOKING_THEME.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    padding: 10,
    marginBottom: 12,
  },
  customDateChip: {
    flex: 1,
    backgroundColor: BOOKING_THEME.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  customDateLbl: {
    color: BOOKING_THEME.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  customDateVal: {
    color: BOOKING_THEME.navy,
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 1,
  },
  customArrow: {
    color: BOOKING_THEME.red,
    fontSize: 15,
    fontWeight: '900',
  },

  sectionListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 10,
    gap: 8,
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionRedBar: {
    width: 3.5,
    height: 18,
    borderRadius: 2,
    backgroundColor: BOOKING_THEME.red,
  },
  sectionHeading: {
    color: BOOKING_THEME.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  showingPill: {
    backgroundColor: BOOKING_THEME.lightBlue,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 99,
  },
  showingPillText: {
    color: '#2563EB',
    fontSize: 11,
    fontWeight: '800',
  },

  bookingRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BOOKING_THEME.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 13,
    marginBottom: 10,
    gap: 11,
    ...shadow,
  },
  rowAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BOOKING_THEME.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContentCol: {
    flex: 1,
    gap: 4,
  },
  rowLineBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowMetaInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowCustomerName: {
    flex: 1,
    color: BOOKING_THEME.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  rowMetaText: {
    flexShrink: 1,
    color: BOOKING_THEME.muted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  rowCourtText: {
    flexShrink: 1,
    color: BOOKING_THEME.muted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  rowTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statusBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  threeDotBtn: {
    padding: 2,
  },
  rowAmountText: {
    color: BOOKING_THEME.navy,
    fontSize: 14,
    fontWeight: '900',
  },
  payMiniPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 99,
  },
  payMiniText: {
    fontSize: 10.5,
    fontWeight: '800',
  },

  emptyCard: {
    backgroundColor: BOOKING_THEME.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: 'center',
    marginTop: 4,
    ...shadow,
  },
  emptyHeading: {
    color: BOOKING_THEME.navy,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: BOOKING_THEME.muted,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyResetBtn: {
    marginTop: 18,
    backgroundColor: BOOKING_THEME.red,
    borderRadius: 99,
    paddingHorizontal: 24,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyResetText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 29, 58, 0.45)',
    justifyContent: 'flex-end',
  },
  bottomSheetCard: {
    backgroundColor: BOOKING_THEME.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6DDEA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetActionSub: {
    color: BOOKING_THEME.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  cancelConfirmBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FAC7C7',
    padding: 14,
  },
  cancelConfirmText: {
    color: BOOKING_THEME.navy,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  specificSlotChips: {
    gap: 8,
    paddingTop: 10,
    paddingBottom: 4,
  },
  modalRangeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  modalRangeBox: {
    flex: 1,
    backgroundColor: BOOKING_THEME.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BOOKING_THEME.border,
    padding: 10,
  },
  modalRangeBoxActive: {
    borderColor: BOOKING_THEME.red,
    backgroundColor: '#FFF5F6',
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: BOOKING_THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthLabel: {
    color: BOOKING_THEME.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  calWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  calDayHead: {
    width: '14%',
    textAlign: 'center',
    color: BOOKING_THEME.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  calCell: {
    width: '14%',
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calCellInRange: {
    backgroundColor: BOOKING_THEME.lightBlue,
  },
  calCellEdge: {
    backgroundColor: BOOKING_THEME.red,
  },
  calCellNum: {
    color: BOOKING_THEME.navy,
    fontSize: 12.5,
    fontWeight: '700',
  },
  calDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: BOOKING_THEME.red,
    marginTop: 1,
  },

  filterSheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  filterSheetTitle: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: '900',
  },
  durationMiniPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#EEF2FA',
  },
  durationMiniText: {
    color: colors.navy,
    fontSize: 10,
    fontWeight: '800',
  },
  drawerTitle: { color: colors.muted, fontSize: 11.5, fontWeight: '800', marginBottom: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  detailTicket: { padding: 18 },
  customerHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailAvatarText: { color: colors.red, fontSize: 16, fontWeight: '900' },
  detailCustomer: { color: colors.navy, fontSize: 18, fontWeight: '900' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  detailPhone: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  infoGrid: { gap: 14 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  infoVal: { color: colors.navy, fontSize: 14, fontWeight: '800', marginTop: 2 },
  fareStrip: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fareLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  fareAmount: { color: colors.navy, fontSize: 22, fontWeight: '900', marginTop: 2 },

  payCardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  sectionLabel: { color: colors.navy, fontSize: 15, fontWeight: '800' },
  paySub: { color: colors.muted, fontSize: 12, marginTop: 3 },
  linkText: { color: colors.red, fontSize: 13, fontWeight: '800' },
  quickPayRow: { flexDirection: 'row', gap: 10, marginTop: 14 },

  cancelledNotice: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  cancelledText: { color: colors.danger, fontSize: 13, fontWeight: '700', textAlign: 'center' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { padding: 22, borderRadius: 22, alignItems: 'center' },
  modalIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: { color: colors.navy, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  modalBody: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },

  fieldLabel: { color: colors.navy, fontSize: 13, fontWeight: '800', marginTop: 16, marginBottom: 8 },
  quickPlayers: { gap: 8, paddingBottom: 12 },
  playerPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  playerPillActive: { backgroundColor: colors.red, borderColor: colors.red },
  playerPillText: { color: colors.navy, fontSize: 12, fontWeight: '700' },

  slotPickerHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  openCount: { color: colors.success, fontSize: 12, fontWeight: '800', marginTop: 8 },
  slotGridCard: { padding: 12 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  slotChoice: {
    width: '48.5%',
    paddingVertical: 11,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.successBorder,
    backgroundColor: colors.successSoft,
  },
  slotChoiceDisabled: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    opacity: 0.72,
  },
  slotChoiceActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  slotChoiceTime: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  slotChoiceState: { color: colors.success, fontSize: 10, fontWeight: '700', marginTop: 2 },

  twoOptionRow: { flexDirection: 'row', gap: 10 },
  selectCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 13,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  selectCardActive: { backgroundColor: colors.red, borderColor: colors.red },
  selectCardText: { color: colors.navy, fontSize: 13, fontWeight: '800' },

  repeatHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  repeatSub: { flex: 1, color: colors.muted, fontSize: 12, fontWeight: '600' },
  repeatChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  batchPreviewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  batchSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  batchSummaryTitle: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  batchSummaryTotal: { color: colors.red, fontSize: 14, fontWeight: '900' },
  batchDaysWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  batchDayBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  batchDayOk: { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
  batchDaySkip: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
  batchDayText: { fontSize: 10, fontWeight: '800' },

  batchResultList: { width: '100%', marginTop: 14, gap: 6 },
  batchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  batchResultId: { color: colors.red, fontSize: 12, fontWeight: '800' },
  batchResultDate: { color: colors.navy, fontSize: 12, fontWeight: '700' },
  skippedNote: { color: colors.danger, fontSize: 11, fontWeight: '600', marginTop: 4, textAlign: 'center' },

  waCard: { marginTop: 14, borderColor: colors.successBorder },
  waHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  waIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 },
  waPreviewBox: {
    marginTop: 12,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  waPreviewText: { color: colors.navy, fontSize: 12, lineHeight: 19, fontWeight: '500' },

  smartPasteCard: {
    marginBottom: 4,
    padding: 14,
    borderColor: colors.successBorder,
    backgroundColor: colors.white,
  },
  addonsList: { marginTop: 8, gap: 8 },
  addonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addonName: { color: colors.navy, fontSize: 13, fontWeight: '800' },
  addonPrice: { color: colors.muted, fontSize: 11, fontWeight: '600', marginTop: 1 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnPlus: { backgroundColor: colors.red, borderColor: colors.red },
  qtyBtnText: { color: colors.navy, fontSize: 15, fontWeight: '900' },
  qtyVal: { minWidth: 18, textAlign: 'center', color: colors.navy, fontSize: 13, fontWeight: '800' },
  addonsTotalStrip: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.lightRed,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addonsTotalLbl: { color: colors.navy, fontSize: 12, fontWeight: '700' },
  addonsTotalVal: { color: colors.red, fontSize: 13, fontWeight: '900' },

  proofCard: {
    marginTop: 14,
    borderColor: colors.redBorder,
    backgroundColor: colors.white,
  },
  proofHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  proofIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proofImgWrap: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    overflow: 'hidden',
    alignItems: 'center',
    padding: 8,
  },
  proofThumbImg: {
    width: '100%',
    height: 220,
    borderRadius: 10,
  },
  proofZoomPill: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: colors.navy,
  },
  proofZoomText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  proofModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(7, 19, 41, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  proofCloseBtn: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  proofFullImg: {
    width: '100%',
    height: '72%',
  },
});
