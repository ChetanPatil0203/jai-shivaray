import React, { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BarChart2,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  Copy,
  Eye,
  LockKeyhole,
  MessageCircle,
  Plus,
  Share2,
  Unlock,
  UserRound,
  X,
} from 'lucide-react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  Input,
  MiniCourtGraphic,
  ProgressBar,
  RedHeader,
  Screen,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { formatDateDisplay, makeDateKey, normalizeDateKey, toDateKey } from '../utils/dates';
import { openWhatsAppChat } from '../utils/whatsapp';
import { formatHourRange, UPCOMING_BOOKING_DATES } from '../data/mockData';
import { colors, shadow } from '../theme';

const SLOT_THEME = {
  bg: '#F5F7FC',
  card: '#FFFFFF',
  red: '#E7192D',
  redDark: '#C81123',
  redSoft: '#FDE8EB',
  navy: '#172B55',
  muted: '#77839A',
  lightBlue: '#EAF2FF',
  availableBg: '#E5F8EC',
  availableText: '#16A34A',
  bookedBg: '#FDE8EB',
  bookedText: '#E7192D',
  blockedBg: '#FFF2D9',
  blockedText: '#D97706',
  passedBg: '#EEF1F6',
  passedText: '#64748B',
  border: '#E8ECF4',
};

const BLOCK_REASONS = [
  'Court Maintenance',
  'Floor Cleaning',
  'Lighting Repair',
  'Private Event',
  'Coaching Batch',
];

const MONTH_NAMES_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW_UPPER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function parseDateKeyLocal(dateKey) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function shiftDateKey(dateKey, deltaDays) {
  const dt = parseDateKeyLocal(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(0, dt);
}

function buildDayMeta(dateKey, todayKey, tomorrowKey) {
  const dt = parseDateKeyLocal(dateKey);
  const dow = DOW_UPPER[dt.getDay()];
  const dayNum = dt.getDate();
  const monthIdx = dt.getMonth();
  const monthShort = MONTH_SHORT[monthIdx];
  const monthFull = MONTH_NAMES_FULL[monthIdx];
  const year = dt.getFullYear();
  let label = `${dayNum} ${monthShort}`;
  if (dateKey === todayKey) label = 'Today';
  else if (dateKey === tomorrowKey) label = 'Tomorrow';
  return {
    key: dateKey,
    dow,
    dayNum,
    monthShort,
    monthFull,
    year,
    label,
    fullDateTag: `${dayNum} ${monthShort} ${year}`,
    longDayTitle: `${dayNum} ${monthFull}`,
  };
}

function getWeekDaysForDate(anchorDateKey, todayKey, tomorrowKey) {
  const dt = parseDateKeyLocal(anchorDateKey);
  const dow = dt.getDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return buildDayMeta(toDateKey(0, d), todayKey, tomorrowKey);
  });
}

export function SlotsScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const hPad = isSmallPhone ? 12 : 16;

  const {
    courtSettings,
    syncing,
    syncWithBackend,
    getSlotsForDate,
    blockSlot,
    unblockSlot,
  } = useApp();

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  const todayKey = toDateKey(0);
  const tomorrowKey = toDateKey(1);

  const [selectedDateKey, setSelectedDateKey] = useState(
    normalizeDateKey(route.params?.dateKey || todayKey),
  );
  const [viewMode, setViewMode] = useState('Daily'); // 'Daily' | 'Weekly' | 'Calendar'
  const [collapsedSections, setCollapsedSections] = useState({});
  const [activeSlot, setActiveSlot] = useState(null);
  const [blockReason, setBlockReason] = useState('Court Maintenance');
  const [feedback, setFeedback] = useState('');
  const [shareOpen, setShareOpen] = useState(false);

  // Calendar view state (initialized to selectedDateKey's month)
  const [calMonth, setCalMonth] = useState(() => {
    const dt = parseDateKeyLocal(selectedDateKey);
    return { year: dt.getFullYear(), month: dt.getMonth() };
  });

  const dayMeta = useMemo(
    () => buildDayMeta(selectedDateKey, todayKey, tomorrowKey),
    [selectedDateKey, todayKey, tomorrowKey],
  );

  // Horizontal date strip anchored around selected date (keeps selected date + surrounding days)
  const dateStripItems = useMemo(() => {
    const startDate = shiftDateKey(selectedDateKey, -2);
    return Array.from({ length: 10 }, (_, idx) =>
      buildDayMeta(shiftDateKey(startDate, idx), todayKey, tomorrowKey),
    );
  }, [selectedDateKey, todayKey, tomorrowKey]);

  const weeklyDays = useMemo(
    () => getWeekDaysForDate(selectedDateKey, todayKey, tomorrowKey),
    [selectedDateKey, todayKey, tomorrowKey],
  );

  const slots = getSlotsForDate(selectedDateKey);

  const stats = useMemo(() => {
    const available = slots.filter((s) => s.status === 'Available').length;
    const booked = slots.filter((s) => s.status === 'Booked').length;
    const blocked = slots.filter((s) => s.status === 'Blocked').length;
    return { available, booked, blocked, total: slots.length };
  }, [slots]);

  const sections = useMemo(
    () => [
      { key: 'Morning', title: 'Morning • 5:00 AM – 12:00 PM', items: slots.filter((s) => s.period === 'Morning') },
      { key: 'Afternoon', title: 'Afternoon • 12:00 PM – 5:00 PM', items: slots.filter((s) => s.period === 'Afternoon') },
      { key: 'Evening', title: 'Evening • 5:00 PM – 11:00 PM', items: slots.filter((s) => s.period === 'Evening') },
    ],
    [slots],
  );

  const openSlotsMessage = useMemo(() => {
    const open = slots.filter((s) => s.status === 'Available');
    if (open.length === 0) {
      return `Available Slots – ${dayMeta.longDayTitle}\n${courtSettings.courtName} (Court 1)\n\nAll slots are currently booked or blocked.`;
    }
    const headerLines = [
      `Available Slots – ${dayMeta.longDayTitle}`,
      `${courtSettings.courtName} • ₹${courtSettings.pricePerHour}/${courtSettings.slotDuration}`,
      '',
    ];
    const slotLines = open.map((s) => s.time);
    return [...headerLines, ...slotLines, '', 'Book your preferred slot now!'].join('\n');
  }, [slots, courtSettings, dayMeta]);

  const handleNativeShare = async () => {
    try {
      await Share.share({ message: openSlotsMessage });
      setShareOpen(false);
    } catch {
      setFeedback('Could not open share sheet. Use Copy Text instead.');
    }
  };

  const handleCopySlots = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(openSlotsMessage);
        setShareOpen(false);
        setFeedback(`Copied ${stats.available} open slots for ${dayMeta.longDayTitle} to clipboard.`);
        return;
      }
      await Share.share({ message: openSlotsMessage });
      setShareOpen(false);
    } catch {
      setShareOpen(false);
      setFeedback('Select and copy the message manually.');
    }
  };

  const stepDay = (delta) => {
    const next = shiftDateKey(selectedDateKey, delta);
    setSelectedDateKey(next);
    const dt = parseDateKeyLocal(next);
    setCalMonth({ year: dt.getFullYear(), month: dt.getMonth() });
  };

  const toggleSectionCollapse = (key) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSlotTap = (slot) => {
    setBlockReason(slot.blockReason || 'Court Maintenance');
    setActiveSlot(slot);
  };

  const handleRefresh = async () => {
    await syncWithBackend({ silent: false });
  };

  // Calendar grid generation for embedded Calendar View
  const calendarGrid = useMemo(() => {
    const { year, month } = calMonth;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDowMon = (new Date(year, month, 1).getDay() + 6) % 7;
    const totalCells = Math.ceil((firstDowMon + daysInMonth) / 7) * 7;
    const rows = [];
    for (let r = 0; r < totalCells / 7; r += 1) {
      const cols = [];
      for (let c = 0; c < 7; c += 1) {
        const dayNum = r * 7 + c - firstDowMon + 1;
        if (dayNum < 1 || dayNum > daysInMonth) {
          cols.push(null);
        } else {
          const key = makeDateKey(year, month, dayNum);
          cols.push({ dayNum, key });
        }
      }
      rows.push(cols);
    }
    return {
      title: `${MONTH_NAMES_FULL[month]} ${year}`,
      rows,
    };
  }, [calMonth]);

  const shiftCalMonth = (delta) => {
    setCalMonth((prev) => {
      const dt = new Date(prev.year, prev.month + delta, 1);
      return { year: dt.getFullYear(), month: dt.getMonth() };
    });
  };

  const courtCount = Number(courtSettings.courtCount || 1);

  return (
    <SafeAreaView style={styles.slotsSafe} edges={['top']}>
      {/* Red Header */}
      <View style={[styles.slotsRedHeader, { paddingHorizontal: hPad }]}>
        <Pressable
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
          style={({ pressed }) => [styles.headerBackBtn, pressed && { opacity: 0.78 }]}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            Slot Management
          </Text>
          <Text
            style={styles.headerSubtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            maxFontSizeMultiplier={1.12}
          >
            {courtCount} Court{courtCount > 1 ? 's' : ''} • {courtSettings.openingTime} –{' '}
            {courtSettings.closingTime} • ₹{courtSettings.pricePerHour}/hr
          </Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('BlockSlot', { dateKey: selectedDateKey })}
          style={({ pressed }) => [styles.headerBlockPill, pressed && { opacity: 0.85 }]}
          accessibilityLabel="Block slots"
        >
          <LockKeyhole size={14} color="#FFFFFF" strokeWidth={2.4} />
          <Text style={styles.headerBlockText} maxFontSizeMultiplier={1.12}>
            Block
          </Text>
        </Pressable>
      </View>

      {/* Light Body */}
      <ScrollView
        style={styles.slotsBody}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={handleRefresh}
            colors={[SLOT_THEME.red]}
            tintColor={SLOT_THEME.red}
          />
        }
        contentContainerStyle={[
          styles.scrollPad,
          {
            paddingHorizontal: hPad,
            maxWidth: width >= 640 ? 680 : undefined,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

        {/* View Options Tabs: Daily View | Weekly View | Calendar */}
        <View style={styles.viewTabsRow}>
          {[
            { key: 'Daily', label: 'Daily View', icon: CalendarCheck },
            { key: 'Weekly', label: 'Weekly View', icon: BarChart2 },
            { key: 'Calendar', label: 'Calendar', icon: CalendarDays },
          ].map(({ key, label, icon: Icon }) => {
            const active = viewMode === key;
            return (
              <Pressable
                key={key}
                onPress={() => setViewMode(key)}
                style={({ pressed }) => [
                  styles.viewTabPill,
                  active ? styles.viewTabActive : styles.viewTabIdle,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Icon
                  size={isSmallPhone ? 13 : 14}
                  color={active ? '#FFFFFF' : SLOT_THEME.navy}
                  strokeWidth={2.3}
                />
                <Text
                  style={[
                    styles.viewTabText,
                    active && styles.viewTabTextActive,
                    isSmallPhone && { fontSize: 11 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  maxFontSizeMultiplier={1.12}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {viewMode === 'Daily' ? (
          <>
            {/* Date Stepper Bar */}
            <View style={styles.dateStepperRow}>
              <Pressable
                onPress={() => stepDay(-1)}
                style={({ pressed }) => [styles.stepperCircleBtn, pressed && { opacity: 0.8 }]}
                accessibilityLabel="Previous date"
              >
                <ChevronLeft size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>

              <Pressable
                onPress={() => setViewMode('Calendar')}
                style={styles.stepperCenterLabel}
              >
                <CalendarDays size={16} color={SLOT_THEME.navy} strokeWidth={2.2} />
                <Text
                  style={styles.stepperDateText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  maxFontSizeMultiplier={1.15}
                >
                  {dayMeta.label === 'Today' || dayMeta.label === 'Tomorrow'
                    ? `${dayMeta.label} • ${dayMeta.fullDateTag}`
                    : `${dayMeta.dow} • ${dayMeta.fullDateTag}`}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => stepDay(1)}
                style={({ pressed }) => [styles.stepperCircleBtn, pressed && { opacity: 0.8 }]}
                accessibilityLabel="Next date"
              >
                <ChevronRight size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>
            </View>

            {/* Horizontal Date Selector Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateStripScroll}
            >
              {dateStripItems.map((d) => {
                const active = d.key === selectedDateKey;
                const isToday = d.key === todayKey;
                const isTmrw = d.key === tomorrowKey;
                return (
                  <Pressable
                    key={d.key}
                    onPress={() => setSelectedDateKey(d.key)}
                    style={({ pressed }) => [
                      styles.dateCardPill,
                      active ? styles.dateCardPillActive : styles.dateCardPillIdle,
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <Text
                      style={[styles.datePillDow, active && { color: 'rgba(255,255,255,0.9)' }]}
                      maxFontSizeMultiplier={1.1}
                    >
                      {d.dow}
                    </Text>
                    <Text
                      style={[styles.datePillNum, active && { color: '#FFFFFF' }]}
                      maxFontSizeMultiplier={1.15}
                    >
                      {d.dayNum}
                    </Text>
                    <Text
                      style={[styles.datePillMonth, active && { color: 'rgba(255,255,255,0.92)' }]}
                      maxFontSizeMultiplier={1.08}
                    >
                      {d.monthShort}
                    </Text>
                    {isToday || isTmrw ? (
                      <Text
                        style={[
                          styles.datePillSubTag,
                          active && { color: '#FFFFFF' },
                        ]}
                        maxFontSizeMultiplier={1.05}
                      >
                        {isToday ? '(Today)' : '(Tmrw)'}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Court Availability Summary Card */}
            <View style={styles.availabilityCard}>
              <View style={styles.availTopRow}>
                <View style={styles.availCourtBadge}>
                  <MiniCourtGraphic
                    width={28}
                    height={18}
                    strokeColor="#2563EB"
                    accentColor={SLOT_THEME.red}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.availTitle} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                    Court 1 Availability
                  </Text>
                  <Text style={styles.availCountLine} maxFontSizeMultiplier={1.15}>
                    <Text
                      style={{
                        color: stats.available > 0 ? SLOT_THEME.availableText : SLOT_THEME.red,
                        fontWeight: '900',
                      }}
                    >
                      {stats.available} of {stats.total}
                    </Text>{' '}
                    <Text style={{ color: SLOT_THEME.navy, fontWeight: '800' }}>hrs open</Text>
                  </Text>
                </View>

                <View style={styles.availCourtDiagram}>
                  <MiniCourtGraphic
                    width={76}
                    height={40}
                    strokeColor="#4F79C6"
                    accentColor={SLOT_THEME.red}
                  />
                </View>
              </View>

              <View style={styles.availLegendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.availableText }]} />
                  <Text style={styles.legendText} maxFontSizeMultiplier={1.12}>
                    Available ({stats.available})
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.red }]} />
                  <Text style={styles.legendText} maxFontSizeMultiplier={1.12}>
                    Booked ({stats.booked})
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.blockedText }]} />
                  <Text style={styles.legendText} maxFontSizeMultiplier={1.12}>
                    Blocked ({stats.blocked})
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setShareOpen(true)}
                style={({ pressed }) => [styles.shareOpenSlotsBtn, pressed && { opacity: 0.88 }]}
              >
                <Share2 size={15} color={SLOT_THEME.red} strokeWidth={2.4} />
                <Text style={styles.shareOpenSlotsText} maxFontSizeMultiplier={1.12}>
                  Share Open Slots ({stats.available} free)
                </Text>
              </Pressable>
            </View>

            {/* Morning / Afternoon / Evening Collapsible Slot Grids */}
            {sections.map((section) => {
              const isCollapsed = Boolean(collapsedSections[section.key]);
              return (
                <View key={section.key} style={styles.periodSection}>
                  <Pressable
                    onPress={() => toggleSectionCollapse(section.key)}
                    style={styles.periodHeaderRow}
                  >
                    <View style={styles.periodTitleLeft}>
                      <View style={styles.periodRedBar} />
                      <Text
                        style={styles.periodHeadingText}
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.15}
                      >
                        {section.title}
                      </Text>
                    </View>
                    <View style={styles.periodCollapseCircle}>
                      {isCollapsed ? (
                        <ChevronDown size={15} color={SLOT_THEME.navy} strokeWidth={2.5} />
                      ) : (
                        <ChevronUp size={15} color={SLOT_THEME.navy} strokeWidth={2.5} />
                      )}
                    </View>
                  </Pressable>

                  {!isCollapsed ? (
                    <View style={styles.slotGrid}>
                      {section.items.map((slot) => {
                        const isBooked = slot.status === 'Booked';
                        const isBlocked = slot.status === 'Blocked';
                        const isPassed = slot.status === 'Passed';
                        const pillBg = isBooked
                          ? SLOT_THEME.bookedBg
                          : isBlocked
                            ? SLOT_THEME.blockedBg
                            : isPassed
                              ? SLOT_THEME.passedBg
                              : SLOT_THEME.availableBg;
                        const pillColor = isBooked
                          ? SLOT_THEME.bookedText
                          : isBlocked
                            ? SLOT_THEME.blockedText
                            : isPassed
                              ? SLOT_THEME.passedText
                              : SLOT_THEME.availableText;
                        const StatusIcon = isBlocked
                          ? LockKeyhole
                          : isBooked || isPassed
                            ? Clock3
                            : CheckCircle2;

                        return (
                          <Pressable
                            key={slot.id}
                            onPress={() => handleSlotTap(slot)}
                            style={({ pressed }) => [
                              styles.slotCard,
                              isBooked && styles.slotCardBookedBorder,
                              isBlocked && styles.slotCardBlockedBorder,
                              isPassed && styles.slotCardPassed,
                              pressed && { opacity: 0.88 },
                            ]}
                          >
                            <View style={styles.slotCardTop}>
                              <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.76}
                                maxFontSizeMultiplier={1.12}
                                style={[
                                  styles.slotCardTime,
                                  isPassed && { color: SLOT_THEME.passedText },
                                ]}
                              >
                                {slot.time}
                              </Text>
                              <View style={styles.slotChevronCircle}>
                                <ChevronRight size={13} color={SLOT_THEME.navy} strokeWidth={2.4} />
                              </View>
                            </View>

                            <View style={styles.slotCardBottom}>
                              <Text
                                numberOfLines={1}
                                style={styles.slotSubLabel}
                                maxFontSizeMultiplier={1.1}
                              >
                                {isBooked
                                  ? slot.booking?.customer || 'Booked'
                                  : isBlocked
                                    ? slot.blockReason || 'Blocked'
                                    : isPassed
                                      ? 'Time passed'
                                      : `Open • ₹${courtSettings.pricePerHour}`}
                              </Text>

                              <View style={[styles.slotStatusBadge, { backgroundColor: pillBg }]}>
                                <StatusIcon size={11} color={pillColor} strokeWidth={2.6} />
                                <Text
                                  style={[styles.slotStatusText, { color: pillColor }]}
                                  numberOfLines={1}
                                  maxFontSizeMultiplier={1.08}
                                >
                                  {slot.status}
                                </Text>
                              </View>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </>
        ) : viewMode === 'Weekly' ? (
          /* Weekly View */
          <View style={{ gap: 10 }}>
            <View style={styles.dateStepperRow}>
              <Pressable
                onPress={() => stepDay(-7)}
                style={styles.stepperCircleBtn}
                accessibilityLabel="Previous week"
              >
                <ChevronLeft size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>
              <View style={styles.stepperCenterLabel}>
                <BarChart2 size={16} color={SLOT_THEME.red} strokeWidth={2.2} />
                <Text style={styles.stepperDateText}>
                  {weeklyDays[0]?.fullDateTag} – {weeklyDays[6]?.fullDateTag}
                </Text>
              </View>
              <Pressable
                onPress={() => stepDay(7)}
                style={styles.stepperCircleBtn}
                accessibilityLabel="Next week"
              >
                <ChevronRight size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>
            </View>

            {weeklyDays.map((d) => {
              const daySlots = getSlotsForDate(d.key);
              const open = daySlots.filter((s) => s.status === 'Available').length;
              const booked = daySlots.filter((s) => s.status === 'Booked').length;
              const blocked = daySlots.filter((s) => s.status === 'Blocked').length;
              const pct = Math.round((booked / Math.max(daySlots.length, 1)) * 100);
              const isSelected = d.key === selectedDateKey;

              return (
                <Pressable
                  key={d.key}
                  onPress={() => {
                    setSelectedDateKey(d.key);
                    setViewMode('Daily');
                  }}
                  style={({ pressed }) => [
                    styles.weekRowCard,
                    isSelected && { borderColor: SLOT_THEME.red },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View style={styles.weekRowHead}>
                    <View style={[styles.weekDateBadge, isSelected && { backgroundColor: SLOT_THEME.red }]}>
                      <Text style={[styles.weekDowText, isSelected && { color: '#FFE0E2' }]}>{d.dow}</Text>
                      <Text style={[styles.weekNumText, isSelected && { color: '#FFFFFF' }]}>{d.dayNum}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.weekTitleText}>
                        {d.label} • {d.monthShort} {d.year}
                      </Text>
                      <View style={styles.weekCountsRow}>
                        <Text style={[styles.weekCountChip, { color: SLOT_THEME.availableText }]}>
                          ● {open} Open
                        </Text>
                        <Text style={[styles.weekCountChip, { color: SLOT_THEME.red }]}>
                          ● {booked} Booked
                        </Text>
                        <Text style={[styles.weekCountChip, { color: SLOT_THEME.blockedText }]}>
                          ● {blocked} Blocked
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.weekUtilPct}>{pct}%</Text>
                  </View>
                  <ProgressBar percent={pct} color={SLOT_THEME.red} height={6} />
                </Pressable>
              );
            })}
          </View>
        ) : (
          /* Embedded Calendar View */
          <View>
            <View style={styles.dateStepperRow}>
              <Pressable onPress={() => shiftCalMonth(-1)} style={styles.stepperCircleBtn}>
                <ChevronLeft size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>
              <View style={styles.stepperCenterLabel}>
                <CalendarDays size={16} color={SLOT_THEME.red} strokeWidth={2.2} />
                <Text style={styles.stepperDateText}>{calendarGrid.title}</Text>
              </View>
              <Pressable onPress={() => shiftCalMonth(1)} style={styles.stepperCircleBtn}>
                <ChevronRight size={18} color={SLOT_THEME.navy} strokeWidth={2.4} />
              </Pressable>
            </View>

            <View style={styles.calBoxCard}>
              <View style={styles.weekHeader}>
                {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((lbl) => (
                  <Text key={lbl} style={styles.weekHeaderText}>
                    {lbl}
                  </Text>
                ))}
              </View>

              {calendarGrid.rows.map((weekRow, rIdx) => (
                <View key={`row-${rIdx}`} style={styles.calendarWeekRow}>
                  {weekRow.map((cell, cIdx) => {
                    if (!cell) return <View key={`empty-${rIdx}-${cIdx}`} style={styles.calDayCell} />;
                    const active = cell.key === selectedDateKey;
                    const cSlots = getSlotsForDate(cell.key);
                    const cBooked = cSlots.filter((s) => s.status === 'Booked').length;
                    const cBlocked = cSlots.filter((s) => s.status === 'Blocked').length;
                    const cOpen = cSlots.filter((s) => s.status === 'Available').length;
                    const isFull = cOpen === 0 && cBooked > 0;
                    const dotColor = isFull
                      ? SLOT_THEME.red
                      : cBlocked > 0
                        ? SLOT_THEME.blockedText
                        : cBooked > 0
                          ? SLOT_THEME.red
                          : SLOT_THEME.availableText;

                    return (
                      <Pressable
                        key={cell.key}
                        onPress={() => setSelectedDateKey(cell.key)}
                        style={[
                          styles.calDayCell,
                          active && styles.calDayActive,
                          !active && isFull && styles.calDayFullSoft,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calDayNum,
                            active && { color: '#FFFFFF' },
                          ]}
                        >
                          {cell.dayNum}
                        </Text>
                        <View
                          style={[
                            styles.calDot,
                            { backgroundColor: active ? '#FFFFFF' : dotColor },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.calLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.availableText }]} />
                <Text style={styles.legendText}>Available Slots</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.red }]} />
                <Text style={styles.legendText}>Booked / Full</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: SLOT_THEME.blockedText }]} />
                <Text style={styles.legendText}>Has Blocked</Text>
              </View>
            </View>

            {/* Selected Calendar Date Summary Card */}
            <View style={styles.availabilityCard}>
              <View style={styles.availTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.availTitle}>
                    {dayMeta.label === 'Today' || dayMeta.label === 'Tomorrow'
                      ? `${dayMeta.label} • ${dayMeta.fullDateTag}`
                      : dayMeta.fullDateTag}
                  </Text>
                  <Text style={styles.availCountLine}>
                    <Text style={{ color: SLOT_THEME.availableText, fontWeight: '900' }}>
                      {stats.available} of {stats.total}
                    </Text>{' '}
                    <Text style={{ color: SLOT_THEME.navy, fontWeight: '800' }}>hrs open</Text>
                  </Text>
                </View>
                <Button
                  title="Manage Day Slots"
                  small
                  onPress={() => setViewMode('Daily')}
                />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Slot Details & Action Bottom Sheet Modal */}
      <Modal
        transparent
        visible={Boolean(activeSlot)}
        animationType="slide"
        onRequestClose={() => setActiveSlot(null)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setActiveSlot(null)} />
          <View style={styles.bottomSheetCard}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeadRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.sheetTitle}>
                  {dayMeta.fullDateTag} • {activeSlot?.time}
                </Text>
                <Text style={styles.sheetSubtitle}>
                  Court 1 • ₹{courtSettings.pricePerHour} / {courtSettings.slotDuration}
                </Text>
              </View>
              <Pressable onPress={() => setActiveSlot(null)} hitSlop={10}>
                <X size={20} color={SLOT_THEME.muted} />
              </Pressable>
            </View>

            {activeSlot?.status === 'Available' ? (
              <View>
                <View style={[styles.detailPillBox, { backgroundColor: SLOT_THEME.availableBg }]}>
                  <CheckCircle2 size={16} color={SLOT_THEME.availableText} />
                  <Text style={[styles.detailPillMsg, { color: SLOT_THEME.availableText }]}>
                    Slot is Open — ₹{courtSettings.pricePerHour} per hour
                  </Text>
                </View>

                <Button
                  title={`Book 1 Hour (${activeSlot.time})`}
                  icon={Plus}
                  onPress={() => {
                    const target = activeSlot;
                    setActiveSlot(null);
                    navigation.navigate('AddBooking', {
                      date: selectedDateKey,
                      time: target.time,
                      startHour: target.hour,
                      durationHours: 1,
                    });
                  }}
                  style={{ width: '100%', marginTop: 14 }}
                />

                {slots[activeSlot.index + 1]?.status === 'Available' ? (
                  <Button
                    title={`Book 2 Hours (${formatHourRange(activeSlot.hour, 2)} · ₹${(courtSettings.pricePerHour || 300) * 2})`}
                    icon={Clock3}
                    variant="outline"
                    onPress={() => {
                      const target = activeSlot;
                      setActiveSlot(null);
                      navigation.navigate('AddBooking', {
                        date: selectedDateKey,
                        time: formatHourRange(target.hour, 2),
                        startHour: target.hour,
                        durationHours: 2,
                      });
                    }}
                    style={{ width: '100%', marginTop: 10 }}
                  />
                ) : null}

                <View style={styles.orRow}>
                  <View style={styles.orLine} />
                  <Text style={styles.orText}>OR BLOCK THIS SLOT</Text>
                  <View style={styles.orLine} />
                </View>

                <View style={styles.reasonWrap}>
                  {BLOCK_REASONS.slice(0, 3).map((r) => (
                    <Chip
                      key={r}
                      label={r}
                      active={blockReason === r}
                      onPress={() => setBlockReason(r)}
                    />
                  ))}
                </View>

                <Input
                  label="Block Reason"
                  value={blockReason}
                  onChangeText={setBlockReason}
                  placeholder="Enter reason (e.g. Court maintenance)"
                  containerStyle={{ marginTop: 10, marginBottom: 8 }}
                />

                <Button
                  title="Block Slot"
                  icon={LockKeyhole}
                  variant="danger"
                  onPress={() => {
                    const ok = blockSlot(selectedDateKey, activeSlot.time, blockReason);
                    setFeedback(
                      ok
                        ? `Blocked ${activeSlot.time} on ${dayMeta.fullDateTag}.`
                        : 'Booked slots cannot be blocked.',
                    );
                    setActiveSlot(null);
                  }}
                  style={{ width: '100%' }}
                />
              </View>
            ) : activeSlot?.status === 'Booked' && activeSlot?.booking ? (
              <View style={{ gap: 12 }}>
                <View style={[styles.detailPillBox, { backgroundColor: SLOT_THEME.bookedBg }]}>
                  <Clock3 size={16} color={SLOT_THEME.red} />
                  <Text style={[styles.detailPillMsg, { color: SLOT_THEME.red }]}>
                    Booked Slot • Cannot be blocked while active
                  </Text>
                </View>

                <View style={styles.bookedSummaryCard}>
                  <View style={styles.bookedSummaryRow}>
                    <View style={styles.bookedAvatar}>
                      <UserRound size={18} color={SLOT_THEME.navy} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bookedName}>{activeSlot.booking.customer}</Text>
                      <Text style={styles.bookedId}>
                        Booking ID: {activeSlot.booking.id} • {activeSlot.booking.phone}
                      </Text>
                    </View>
                    <Badge value={activeSlot.booking.payment} />
                  </View>

                  <View style={styles.bookedMetaDivider} />

                  <View style={styles.bookedMetaLine}>
                    <Text style={styles.bookedMetaLbl}>Date & Time</Text>
                    <Text style={styles.bookedMetaVal}>
                      {dayMeta.fullDateTag} • {activeSlot.booking.time}
                    </Text>
                  </View>
                  <View style={styles.bookedMetaLine}>
                    <Text style={styles.bookedMetaLbl}>Amount</Text>
                    <Text style={styles.bookedMetaVal}>
                      ₹{activeSlot.booking.amount} ({activeSlot.booking.method || 'Cash'})
                    </Text>
                  </View>
                </View>

                <Button
                  title="View Booking Details"
                  icon={Eye}
                  onPress={() => {
                    const bookingId = activeSlot.booking.id;
                    setActiveSlot(null);
                    navigation.navigate('BookingDetails', { id: bookingId });
                  }}
                />
              </View>
            ) : activeSlot?.status === 'Blocked' ? (
              <View style={{ gap: 12 }}>
                <View style={[styles.detailPillBox, { backgroundColor: SLOT_THEME.blockedBg }]}>
                  <LockKeyhole size={16} color={SLOT_THEME.blockedText} />
                  <Text style={[styles.detailPillMsg, { color: SLOT_THEME.blockedText }]}>
                    Blocked: {activeSlot.blockReason || 'Court Maintenance'}
                  </Text>
                </View>

                {activeSlot?.membership ? (
                  <>
                    <Text style={{ color: SLOT_THEME.muted, fontSize: 12.5, fontWeight: '600' }}>
                      Reserved by {activeSlot.membership.planName} ({activeSlot.membership.startDate} →{' '}
                      {activeSlot.membership.endDate}).
                    </Text>
                    <Button
                      title="Manage Monthly Pass"
                      icon={UserRound}
                      onPress={() => {
                        setActiveSlot(null);
                        navigation.navigate('Customers', { tab: 'passes' });
                      }}
                    />
                  </>
                ) : (
                  <Button
                    title="Unblock Slot"
                    icon={Unlock}
                    variant="success"
                    onPress={() => {
                      unblockSlot(selectedDateKey, activeSlot.time);
                      setFeedback(`Unblocked ${activeSlot.time} on ${dayMeta.fullDateTag}.`);
                      setActiveSlot(null);
                    }}
                  />
                )}
              </View>
            ) : activeSlot?.status === 'Passed' ? (
              <View style={{ gap: 12 }}>
                <View style={[styles.detailPillBox, { backgroundColor: SLOT_THEME.passedBg }]}>
                  <Clock3 size={16} color={SLOT_THEME.passedText} />
                  <Text style={[styles.detailPillMsg, { color: SLOT_THEME.passedText }]}>
                    Time Passed • This slot is closed for new bookings
                  </Text>
                </View>
                <Button
                  title="Close"
                  variant="outline"
                  onPress={() => setActiveSlot(null)}
                />
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Share Open Slots Modal */}
      <Modal
        transparent
        visible={shareOpen}
        animationType="fade"
        onRequestClose={() => setShareOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Share Open Slots ({dayMeta.longDayTitle})</Text>
            <Text style={styles.modalSub}>
              {stats.available} open slot{stats.available === 1 ? '' : 's'} available on Court 1
            </Text>

            <View style={styles.sharePreviewBox}>
              <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
                <Text selectable style={styles.sharePreviewText}>
                  {openSlotsMessage}
                </Text>
              </ScrollView>
            </View>

            <Button
              title="Open in WhatsApp"
              icon={MessageCircle}
              variant="success"
              small
              onPress={async () => {
                try {
                  await openWhatsAppChat({ message: openSlotsMessage });
                  setShareOpen(false);
                } catch {
                  setFeedback('Could not open WhatsApp. Use Copy Text or Share instead.');
                }
              }}
              style={{ width: '100%', marginTop: 14 }}
            />

            <View style={[styles.shareActionsRow, { marginTop: 8 }]}>
              <Button
                title="Copy Text"
                icon={Copy}
                variant="outline"
                small
                onPress={handleCopySlots}
                style={{ flex: 1 }}
              />
              <Button
                title="Share"
                icon={Share2}
                small
                onPress={handleNativeShare}
                style={{ flex: 1 }}
              />
            </View>
            <Button
              title="Close"
              variant="ghost"
              small
              onPress={() => setShareOpen(false)}
              style={{ width: '100%', marginTop: 8 }}
            />
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function CalendarScreen({ navigation }) {
  const { bookings, getSlotsForDate } = useApp();
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const now = useMemo(() => new Date(), []);
  const months = useMemo(
    () =>
      [-1, 0, 1].map((offset) => {
        const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
        const year = d.getFullYear();
        const month = d.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDowMon = (d.getDay() + 6) % 7; // 0 = Mon .. 6 = Sun
        const totalCells = Math.ceil((firstDowMon + daysInMonth) / 7) * 7;
        return {
          title: `${MONTH_NAMES[month]} ${year}`,
          short: MONTH_SHORT[month],
          year,
          month,
          daysInMonth,
          firstDowMon,
          totalCells,
        };
      }),
    [now],
  );

  const [monthIdx, setMonthIdx] = useState(1);
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const currentMonth = months[monthIdx];

  const mappedKey = makeDateKey(currentMonth.year, currentMonth.month, selectedDay);
  const daySlots = getSlotsForDate(mappedKey);
  const openCount = daySlots.filter((s) => s.status === 'Available').length;
  const bookedCount = daySlots.filter((s) => s.status === 'Booked').length;
  const blockedCount = daySlots.filter((s) => s.status === 'Blocked').length;

  const dayBookings = bookings.filter((b) => b.date === mappedKey && b.status !== 'Cancelled');

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Court Calendar"
          subtitle="Monthly availability & bookings · 1 Court"
          back
          navigation={navigation}
        />
      }
    >
      <View style={styles.monthBar}>
        <Pressable
          disabled={monthIdx === 0}
          onPress={() => {
            setMonthIdx((m) => m - 1);
            setSelectedDay(1);
          }}
          style={[styles.stepArrow, monthIdx === 0 && { opacity: 0.35 }]}
        >
          <ChevronLeft size={20} color={colors.navy} />
        </Pressable>
        <Text style={styles.monthTitle}>{currentMonth.title}</Text>
        <Pressable
          disabled={monthIdx === 2}
          onPress={() => {
            setMonthIdx((m) => m + 1);
            setSelectedDay(1);
          }}
          style={[styles.stepArrow, monthIdx === 2 && { opacity: 0.35 }]}
        >
          <ChevronRight size={20} color={colors.navy} />
        </Pressable>
      </View>

      <Card style={styles.calendarCard}>
        <View style={styles.weekHeader}>
          {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
            <Text key={d} style={styles.weekHeaderText} maxFontSizeMultiplier={1.15}>
              {d}
            </Text>
          ))}
        </View>
        <View style={styles.calendarRows}>
          {Array.from(
            { length: Math.ceil(currentMonth.totalCells / 7) },
            (_, rowIdx) => (
              <View key={rowIdx} style={styles.calendarWeekRow}>
                {Array.from({ length: 7 }, (__, colIdx) => {
                  const i = rowIdx * 7 + colIdx;
                  const day = i - currentMonth.firstDowMon + 1;
                  const valid = day >= 1 && day <= currentMonth.daysInMonth;
                  const active = valid && day === selectedDay;
                  const cellDateKey = valid ? makeDateKey(currentMonth.year, currentMonth.month, day) : null;
                  const relSlots = cellDateKey ? getSlotsForDate(cellDateKey) : null;
                  const relBooked = relSlots ? relSlots.filter((s) => s.status === 'Booked').length : 0;
                  const relBlocked = relSlots ? relSlots.filter((s) => s.status === 'Blocked').length : 0;
                  const dotColor =
                    relBooked > 0 ? colors.red : relBlocked > 0 ? colors.warning : colors.success;
                  return (
                    <Pressable
                      key={colIdx}
                      disabled={!valid}
                      onPress={() => setSelectedDay(day)}
                      style={[styles.calDayCell, active && styles.calDayActive]}
                    >
                      <Text
                        maxFontSizeMultiplier={1.15}
                        style={[
                          styles.calDayNum,
                          active && { color: colors.white },
                          !valid && { opacity: 0 },
                        ]}
                      >
                        {valid ? day : ''}
                      </Text>
                      {valid ? (
                        <View
                          style={[
                            styles.calDot,
                            { backgroundColor: active ? colors.white : dotColor },
                          ]}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ),
          )}
        </View>
      </Card>

      <View style={styles.calLegend}>
        {[
          ['Open Slots', colors.success],
          ['Has Bookings', colors.red],
          ['Blocked Hrs', colors.warning],
        ].map(([label, color]) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: color }]} />
            <Text style={styles.legendText}>{label}</Text>
          </View>
        ))}
      </View>

      <Card style={{ marginTop: 10 }}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryTitle}>
            {selectedDay} {currentMonth.title}
          </Text>
          {mappedKey === toDateKey(0) ? <Badge value="Today" /> : null}
        </View>
        <Text style={styles.calSummarySub}>
          {openCount} open · {bookedCount} booked · {blockedCount} blocked (18 daily 1-hr slots)
        </Text>

        {dayBookings.length > 0 ? (
          <View style={styles.calBookingList}>
            {dayBookings.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => navigation.navigate('BookingDetails', { id: b.id })}
                style={styles.calBookingRow}
              >
                <Clock3 size={14} color={colors.red} />
                <Text style={styles.calBookingTime}>{b.time}</Text>
                <Text style={styles.calBookingName}>{b.customer}</Text>
                <Badge value={b.payment} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {mappedKey ? (
          <Button
            title={`Manage Slots for ${selectedDay} ${currentMonth.short}`}
            variant="ghost"
            small
            onPress={() => navigation.navigate('Main', { screen: 'Slots', params: { dateKey: mappedKey } })}
            style={{ marginTop: 14 }}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

export function BlockSlotScreen({ navigation, route }) {
  const { getSlotsForDate, blockSlotsBulk, unblockSlotsBulk } = useApp();
  const [dateKey, setDateKey] = useState(normalizeDateKey(route.params?.dateKey || toDateKey(0)));
  const slots = getSlotsForDate(dateKey);
  const selectable = slots.filter((s) => s.status !== 'Booked' && s.status !== 'Passed');
  const [selectedTimes, setSelectedTimes] = useState(
    selectable[0]?.time ? [selectable[0].time] : [],
  );
  const [reason, setReason] = useState('Court Maintenance');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedSlots = slots.filter((s) => selectedTimes.includes(s.time));
  const selectedAvailable = selectedSlots.filter((s) => s.status === 'Available');
  const selectedBlocked = selectedSlots.filter((s) => s.status === 'Blocked');

  const toggleTimeSelection = (timeVal) => {
    setSelectedTimes((prev) =>
      prev.includes(timeVal) ? prev.filter((t) => t !== timeVal) : [...prev, timeVal],
    );
    setError('');
  };

  const applyPreset = (preset) => {
    setError('');
    if (preset === 'Clear') {
      setSelectedTimes([]);
      return;
    }
    if (preset === 'All Open') {
      setSelectedTimes(slots.filter((s) => s.status === 'Available').map((s) => s.time));
      return;
    }
    if (preset === 'Blocked') {
      setSelectedTimes(slots.filter((s) => s.status === 'Blocked').map((s) => s.time));
      return;
    }
    setSelectedTimes(
      slots.filter((s) => s.period === preset && s.status === 'Available').map((s) => s.time),
    );
  };

  const handleBulkBlock = async () => {
    if (!selectedAvailable.length) {
      setError('Select at least one Available slot to block.');
      return;
    }
    if (!reason.trim()) {
      setError('Please select or enter a reason for blocking.');
      return;
    }
    setSaving(true);
    const res = await blockSlotsBulk(
      dateKey,
      selectedAvailable.map((s) => s.time),
      reason,
    );
    setSaving(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setFeedback(
      `Blocked ${selectedAvailable.length} slot(s) on ${dateKey} (${reason.trim()}).`,
    );
    setSelectedTimes([]);
    setError('');
  };

  const handleBulkUnblock = async () => {
    if (!selectedBlocked.length) return;
    setSaving(true);
    const res = await unblockSlotsBulk(
      dateKey,
      selectedBlocked.map((s) => s.time),
    );
    setSaving(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setFeedback(`Unblocked ${selectedBlocked.length} slot(s) on ${dateKey}.`);
    setSelectedTimes([]);
    setError('');
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Bulk Block / Unblock"
          subtitle="Select 1 or multiple hours, or pick Morning / Afternoon / Evening"
          back
          navigation={navigation}
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
      {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

      <Text style={styles.fieldLabel}>Select Date</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 6 }}
      >
        {UPCOMING_BOOKING_DATES.map((d) => (
          <Chip
            key={d.key}
            label={`${d.label} (${d.dateTag})`}
            active={dateKey === d.key}
            onPress={() => {
              setDateKey(d.key);
              const nextFirst = getSlotsForDate(d.key).find((s) => s.status !== 'Booked');
              setSelectedTimes(nextFirst?.time ? [nextFirst.time] : []);
              setFeedback('');
              setError('');
            }}
          />
        ))}
      </ScrollView>

      <Text style={styles.fieldLabel}>Quick Presets (1-Tap Select)</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
      >
        {['Morning', 'Afternoon', 'Evening', 'All Open', 'Blocked', 'Clear'].map((preset) => (
          <Chip
            key={preset}
            label={preset}
            onPress={() => applyPreset(preset)}
          />
        ))}
      </ScrollView>

      <View style={styles.summaryTop}>
        <Text style={styles.fieldLabel}>Select 1-Hour Slots (Court 1)</Text>
        <Text style={styles.summaryCount}>{selectedTimes.length} selected</Text>
      </View>
      <View style={styles.slotGrid}>
        {slots.map((slot) => {
          const isUnavailable = slot.status === 'Booked' || slot.status === 'Passed';
          const isSelected = selectedTimes.includes(slot.time);
          return (
            <Pressable
              key={slot.id}
              disabled={isUnavailable}
              onPress={() => toggleTimeSelection(slot.time)}
              style={[
                styles.pickSlot,
                isUnavailable && styles.pickSlotBooked,
                isSelected && styles.pickSlotActive,
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.74}
                maxFontSizeMultiplier={1.15}
                style={[
                  styles.pickTime,
                  isUnavailable && { color: colors.subtle },
                  isSelected && { color: colors.white },
                ]}
              >
                {slot.time}
              </Text>
              <Badge value={slot.status} />
            </Pressable>
          );
        })}
      </View>

      {selectedAvailable.length > 0 ? (
        <Card style={{ marginTop: 18 }}>
          <Text style={[styles.fieldLabel, { marginTop: 0 }]}>Reason for Blocking</Text>
          <View style={styles.reasonWrap}>
            {BLOCK_REASONS.map((r) => (
              <Chip
                key={r}
                label={r}
                active={reason === r}
                onPress={() => {
                  setReason(r);
                  setError('');
                }}
              />
            ))}
          </View>
          <Input
            label="Custom / Detailed Note"
            value={reason}
            onChangeText={(v) => {
              setReason(v);
              setError('');
            }}
            placeholder="Maintenance, private event, floor mopping…"
            containerStyle={{ marginTop: 12, marginBottom: 0 }}
          />
        </Card>
      ) : null}

      <View style={{ gap: 10, marginTop: 18 }}>
        {selectedAvailable.length > 0 ? (
          <Button
            title={`Block ${selectedAvailable.length} Selected Slot${selectedAvailable.length > 1 ? 's' : ''}`}
            icon={LockKeyhole}
            loading={saving}
            onPress={handleBulkBlock}
          />
        ) : null}
        {selectedBlocked.length > 0 ? (
          <Button
            title={`Unblock ${selectedBlocked.length} Blocked Slot${selectedBlocked.length > 1 ? 's' : ''}`}
            icon={CheckCircle2}
            variant="success"
            loading={saving}
            onPress={handleBulkUnblock}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  slotsSafe: { flex: 1, backgroundColor: SLOT_THEME.red },
  slotsRedHeader: {
    backgroundColor: SLOT_THEME.red,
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
  headerBlockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: SLOT_THEME.redDark,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
  },
  headerBlockText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  slotsBody: {
    flex: 1,
    backgroundColor: SLOT_THEME.bg,
  },
  scrollPad: { paddingTop: 14, paddingBottom: 30 },

  viewTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  viewTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  viewTabIdle: {
    backgroundColor: SLOT_THEME.card,
    borderColor: SLOT_THEME.border,
  },
  viewTabActive: {
    backgroundColor: SLOT_THEME.red,
    borderColor: SLOT_THEME.red,
  },
  viewTabText: {
    color: SLOT_THEME.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  viewTabTextActive: {
    color: '#FFFFFF',
  },

  dateStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stepperCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: SLOT_THEME.card,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  stepperCenterLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 8,
  },
  stepperDateText: {
    color: SLOT_THEME.navy,
    fontSize: 15.5,
    fontWeight: '900',
  },

  dateStripScroll: {
    gap: 8,
    paddingBottom: 14,
    paddingRight: 6,
  },
  dateCardPill: {
    width: 60,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  dateCardPillIdle: {
    backgroundColor: SLOT_THEME.card,
    borderColor: SLOT_THEME.border,
  },
  dateCardPillActive: {
    backgroundColor: SLOT_THEME.red,
    borderColor: SLOT_THEME.red,
  },
  datePillDow: {
    color: SLOT_THEME.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  datePillNum: {
    color: SLOT_THEME.navy,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  datePillMonth: {
    color: SLOT_THEME.muted,
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
  datePillSubTag: {
    color: SLOT_THEME.red,
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 1,
  },

  availabilityCard: {
    backgroundColor: SLOT_THEME.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    padding: 15,
    gap: 12,
    ...shadow,
  },
  availTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  availCourtBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: SLOT_THEME.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  availTitle: {
    color: SLOT_THEME.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  availCountLine: {
    fontSize: 15,
    marginTop: 2,
  },
  availCourtDiagram: {
    padding: 5,
    borderRadius: 12,
    backgroundColor: '#F3F7FF',
    borderWidth: 1,
    borderColor: '#DCE8FD',
  },
  availLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: SLOT_THEME.navy, fontSize: 11.5, fontWeight: '700' },

  shareOpenSlotsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 99,
    backgroundColor: '#FDECEE',
    borderWidth: 1,
    borderColor: '#FAD4D9',
  },
  shareOpenSlotsText: {
    color: SLOT_THEME.red,
    fontSize: 13.5,
    fontWeight: '800',
  },

  periodSection: {
    marginTop: 16,
  },
  periodHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  periodTitleLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodRedBar: {
    width: 3.5,
    height: 18,
    borderRadius: 2,
    backgroundColor: SLOT_THEME.red,
  },
  periodHeadingText: {
    color: SLOT_THEME.navy,
    fontSize: 15,
    fontWeight: '900',
  },
  periodCollapseCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: SLOT_THEME.card,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  slotCard: {
    width: '48.4%',
    backgroundColor: SLOT_THEME.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    padding: 11,
    gap: 8,
    ...shadow,
  },
  slotCardBookedBorder: {
    borderColor: '#FACDD3',
  },
  slotCardBlockedBorder: {
    borderColor: '#FDE0A6',
  },
  slotCardPassed: {
    backgroundColor: '#F4F6FA',
    borderColor: '#E2E8F0',
    opacity: 0.72,
  },
  slotCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  slotCardTime: {
    flex: 1,
    color: SLOT_THEME.navy,
    fontSize: 13,
    fontWeight: '900',
  },
  slotChevronCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F2F5FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotCardBottom: {
    gap: 6,
  },
  slotSubLabel: {
    color: SLOT_THEME.muted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  slotStatusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  slotStatusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  weekRowCard: {
    backgroundColor: SLOT_THEME.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    padding: 14,
    gap: 10,
    ...shadow,
  },
  weekRowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weekDateBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: SLOT_THEME.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDowText: {
    color: SLOT_THEME.red,
    fontSize: 9.5,
    fontWeight: '800',
  },
  weekNumText: {
    color: SLOT_THEME.red,
    fontSize: 16,
    fontWeight: '900',
  },
  weekTitleText: {
    color: SLOT_THEME.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  weekCountsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  weekCountChip: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  weekUtilPct: {
    color: SLOT_THEME.navy,
    fontSize: 15,
    fontWeight: '900',
  },

  calBoxCard: {
    backgroundColor: SLOT_THEME.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    padding: 12,
    ...shadow,
  },
  calDayFullSoft: {
    backgroundColor: '#FEF2F2',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 29, 58, 0.45)',
    justifyContent: 'flex-end',
  },
  bottomSheetCard: {
    backgroundColor: SLOT_THEME.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6DDEA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sheetTitle: {
    color: SLOT_THEME.navy,
    fontSize: 17,
    fontWeight: '900',
  },
  sheetSubtitle: {
    color: SLOT_THEME.muted,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  detailPillBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  detailPillMsg: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  bookedSummaryCard: {
    backgroundColor: SLOT_THEME.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SLOT_THEME.border,
    padding: 14,
    gap: 10,
  },
  bookedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bookedAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SLOT_THEME.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookedName: {
    color: SLOT_THEME.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  bookedId: {
    color: SLOT_THEME.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  bookedMetaDivider: {
    height: 1,
    backgroundColor: SLOT_THEME.border,
  },
  bookedMetaLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookedMetaLbl: {
    color: SLOT_THEME.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  bookedMetaVal: {
    color: SLOT_THEME.navy,
    fontSize: 12.5,
    fontWeight: '800',
  },

  stepArrow: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryTitle: { color: colors.navy, fontSize: 15, fontWeight: '900' },
  summaryCount: { color: colors.red, fontSize: 12, fontWeight: '800', marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { padding: 20, borderRadius: 22, maxHeight: '88%' },
  modalTitle: { color: colors.navy, fontSize: 17, fontWeight: '900', textAlign: 'center' },
  modalSub: { color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 14 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  orText: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  reasonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthTitle: { color: colors.navy, fontSize: 17, fontWeight: '900' },
  calendarCard: { padding: 12 },
  weekHeader: { flexDirection: 'row', marginBottom: 8 },
  weekHeaderText: {
    flex: 1,
    textAlign: 'center',
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  calendarRows: { gap: 2 },
  calendarWeekRow: { flexDirection: 'row' },
  calDayCell: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  calDayActive: { backgroundColor: colors.red },
  calDayNum: { color: colors.navy, fontSize: 14, fontWeight: '800' },
  calDot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
  calLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
  },
  calSummarySub: { color: colors.muted, fontSize: 12, marginTop: 4 },
  calBookingList: { marginTop: 12, gap: 8 },
  calBookingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  calBookingTime: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  calBookingName: { flex: 1, color: colors.muted, fontSize: 12, fontWeight: '600' },

  fieldLabel: { color: colors.navy, fontSize: 13, fontWeight: '800', marginTop: 14, marginBottom: 8 },
  pickSlot: {
    width: '48.2%',
    borderRadius: 14,
    padding: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  pickSlotBooked: { backgroundColor: colors.surfaceAlt, opacity: 0.6 },
  pickSlotActive: { backgroundColor: colors.red, borderColor: colors.red },
  pickTime: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  blockedInfoCard: { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
  blockedInfoTitle: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  blockedInfoBody: { color: '#B45309', fontSize: 13, fontWeight: '700', marginTop: 4 },
  sharePreviewBox: {
    marginTop: 14,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sharePreviewText: {
    color: colors.navy,
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '500',
  },
  shareActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
});
