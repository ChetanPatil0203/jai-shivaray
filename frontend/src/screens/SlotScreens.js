import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  LockKeyhole,
  MessageCircle,
  Plus,
  Share2,
  Unlock,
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
import { formatHourRange, UPCOMING_BOOKING_DATES, WEEK_DAYS } from '../data/mockData';
import { colors, radius, shadow } from '../theme';

const BLOCK_REASONS = [
  'Court Maintenance',
  'Floor Cleaning',
  'Lighting Repair',
  'Private Event',
  'Coaching Batch',
];

export function SlotsScreen({ navigation, route }) {
  const { courtSettings, getSlotsForDate, blockSlot, unblockSlot } = useApp();
  const [selectedDateKey, setSelectedDateKey] = useState(
    normalizeDateKey(route.params?.dateKey || toDateKey(0)),
  );
  const [viewMode, setViewMode] = useState('Daily');
  const [activeSlot, setActiveSlot] = useState(null);
  const [blockReason, setBlockReason] = useState('Court Maintenance');
  const [feedback, setFeedback] = useState('');
  const [shareOpen, setShareOpen] = useState(false);

  const selectedDayIndex = WEEK_DAYS.findIndex((d) => d.key === selectedDateKey);
  const dayInfo =
    selectedDayIndex >= 0
      ? WEEK_DAYS[selectedDayIndex]
      : {
          key: selectedDateKey,
          label: formatDateDisplay(selectedDateKey),
          dateTag: formatDateDisplay(selectedDateKey),
          year: selectedDateKey.slice(0, 4),
        };
  const slots = getSlotsForDate(selectedDateKey);

  const openSlotsMessage = useMemo(() => {
    const open = slots.filter((s) => s.status === 'Available');
    if (open.length === 0) {
      return `${courtSettings.courtName}\nDate: ${dayInfo.label} (${dayInfo.dateTag})\n\nAll 1-hour slots are currently booked or blocked.`;
    }
    const morning = open.filter((s) => s.period === 'Morning').map((s) => s.time);
    const afternoon = open.filter((s) => s.period === 'Afternoon').map((s) => s.time);
    const evening = open.filter((s) => s.period === 'Evening').map((s) => s.time);

    const lines = [
      `🏸 *${courtSettings.courtName}*`,
      `📅 *Open Slots — ${dayInfo.label} (${dayInfo.dateTag})*`,
      `💰 ₹${courtSettings.pricePerHour} / ${courtSettings.slotDuration} · 1 Court`,
      '',
    ];
    if (morning.length) lines.push(`☀️ *Morning:*\n${morning.join('  |  ')}`);
    if (afternoon.length) lines.push(`🌤️ *Afternoon:*\n${afternoon.join('  |  ')}`);
    if (evening.length) lines.push(`🌙 *Evening & Night:*\n${evening.join('  |  ')}`);
    lines.push('', 'Reply with your preferred time slot to confirm your booking!');
    return lines.join('\n');
  }, [slots, courtSettings, dayInfo]);

  const handleNativeShare = async () => {
    try {
      await Share.share({ message: openSlotsMessage });
      setShareOpen(false);
    } catch {
      setFeedback('Could not open share sheet. Use Copy Message instead.');
    }
  };

  const handleCopySlots = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(openSlotsMessage);
        setShareOpen(false);
        setFeedback(`Copied ${stats.available} open slots for ${dayInfo.label} to clipboard!`);
        return;
      }
      await Share.share({ message: openSlotsMessage });
      setShareOpen(false);
    } catch {
      setShareOpen(false);
      setFeedback('Select and copy the message text manually.');
    }
  };

  const stats = useMemo(() => {
    const available = slots.filter((s) => s.status === 'Available').length;
    const booked = slots.filter((s) => s.status === 'Booked').length;
    const blocked = slots.filter((s) => s.status === 'Blocked').length;
    return { available, booked, blocked, total: slots.length };
  }, [slots]);

  const sections = useMemo(
    () => [
      { title: 'Morning · 5:00 AM – 12:00 PM', items: slots.filter((s) => s.period === 'Morning') },
      { title: 'Afternoon · 12:00 PM – 5:00 PM', items: slots.filter((s) => s.period === 'Afternoon') },
      { title: 'Evening & Night · 5:00 PM – 11:00 PM', items: slots.filter((s) => s.period === 'Evening') },
    ],
    [slots],
  );

  const stepDay = (delta) => {
    const nextIdx = Math.max(0, Math.min(WEEK_DAYS.length - 1, selectedDayIndex + delta));
    setSelectedDateKey(WEEK_DAYS[nextIdx].key);
  };

  const handleSlotTap = (slot) => {
    if (slot.status === 'Booked' && slot.booking) {
      navigation.navigate('BookingDetails', { id: slot.booking.id });
      return;
    }
    setBlockReason(slot.blockReason || 'Court Maintenance');
    setActiveSlot(slot);
  };

  return (
    <Screen
      topColor={colors.red}
      header={
        <RedHeader
          title="Slot Management"
          subtitle={`1 Court · ${courtSettings.openingTime} – ${courtSettings.closingTime} · ₹${courtSettings.pricePerHour}/hr`}
          action={
            <Button
              title="Block"
              icon={LockKeyhole}
              small
              variant="darkRed"
              onPress={() => navigation.navigate('BlockSlot', { dateKey: selectedDateKey })}
              style={styles.headerBtn}
            />
          }
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

      {/* View Mode Switch + Calendar Shortcut */}
      <View style={styles.topControls}>
        <View style={styles.segmentWrap}>
          {['Daily', 'Weekly'].map((mode) => (
            <Pressable
              key={mode}
              onPress={() => setViewMode(mode)}
              style={[styles.segmentBtn, viewMode === mode && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, viewMode === mode && styles.segmentTextActive]}>
                {mode} View
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => navigation.navigate('Calendar')}
          style={styles.calendarPill}
        >
          <CalendarDays size={16} color={colors.red} />
          <Text style={styles.calendarPillText}>Calendar</Text>
        </Pressable>
      </View>

      {viewMode === 'Daily' ? (
        <>
          {/* Day Stepper & 7-Day Horizontal Strip */}
          <View style={styles.dayStepper}>
            <Pressable
              onPress={() => stepDay(-1)}
              disabled={selectedDayIndex <= 0}
              style={[styles.stepArrow, selectedDayIndex <= 0 && { opacity: 0.35 }]}
            >
              <ChevronLeft size={19} color={colors.navy} />
            </Pressable>
            <Text style={styles.dayTitle}>
              {dayInfo.label} · {dayInfo.dateTag} {dayInfo.year}
            </Text>
            <Pressable
              onPress={() => stepDay(1)}
              disabled={selectedDayIndex >= WEEK_DAYS.length - 1}
              style={[styles.stepArrow, selectedDayIndex >= WEEK_DAYS.length - 1 && { opacity: 0.35 }]}
            >
              <ChevronRight size={19} color={colors.navy} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateStrip}
          >
            {WEEK_DAYS.map((d) => {
              const active = d.key === selectedDateKey;
              return (
                <Pressable
                  key={d.key}
                  onPress={() => setSelectedDateKey(d.key)}
                  style={[styles.dateChip, active && styles.dateChipActive]}
                >
                  <Text style={[styles.dateDow, active && { color: '#FFE0E2' }]}>{d.dow}</Text>
                  <Text style={[styles.dateNum, active && { color: colors.white }]}>{d.dayNum}</Text>
                  <Text style={[styles.dateTag, active && { color: '#FFE0E2' }]}>
                    {d.label === 'Today' ? 'Today' : d.label === 'Tomorrow' ? 'Tmrw' : d.monthShort}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Daily Summary Card */}
          <Card style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>Court 1 Availability</Text>
                <Text style={styles.summaryCount}>
                  {stats.available} of {stats.total} hrs open
                </Text>
              </View>
              <MiniCourtGraphic
                width={76}
                height={40}
                strokeColor="rgba(20, 33, 61, 0.25)"
                accentColor={colors.red}
              />
            </View>
            <ProgressBar
              percent={Math.round((stats.booked / Math.max(stats.total, 1)) * 100)}
              color={colors.red}
              height={8}
            />
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                <Text style={styles.legendText}>Available ({stats.available})</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.red }]} />
                <Text style={styles.legendText}>Booked ({stats.booked})</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
                <Text style={styles.legendText}>Blocked ({stats.blocked})</Text>
              </View>
            </View>
            <Button
              title={`Share Open Slots (${stats.available} free)`}
              icon={Share2}
              variant="ghost"
              small
              onPress={() => setShareOpen(true)}
              style={{ marginTop: 4 }}
            />
          </Card>

          {/* Grouped Time Slots */}
          {sections.map((section) => (
            <View key={section.title} style={{ marginTop: 18 }}>
              <Text style={styles.periodHeading}>{section.title}</Text>
              <View style={styles.slotGrid}>
                {section.items.map((slot) => {
                  const isBooked = slot.status === 'Booked';
                  const isBlocked = slot.status === 'Blocked';
                  return (
                    <Pressable
                      key={slot.id}
                      onPress={() => handleSlotTap(slot)}
                      style={({ pressed }) => [
                        styles.slotBox,
                        isBooked
                          ? styles.slotBooked
                          : isBlocked
                            ? styles.slotBlocked
                            : styles.slotAvailable,
                        pressed && { opacity: 0.84 },
                      ]}
                    >
                      <View style={styles.slotTop}>
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.74}
                          maxFontSizeMultiplier={1.15}
                          style={[
                            styles.slotTime,
                            {
                              color: isBooked
                                ? colors.red
                                : isBlocked
                                  ? '#B45309'
                                  : colors.success,
                              flexShrink: 1,
                            },
                          ]}
                        >
                          {slot.time}
                        </Text>
                        {isBlocked ? (
                          <LockKeyhole size={13} color="#B45309" />
                        ) : isBooked ? (
                          <Clock3 size={13} color={colors.red} />
                        ) : (
                          <CheckCircle2 size={13} color={colors.success} />
                        )}
                      </View>
                      <Text style={styles.slotSub} numberOfLines={1}>
                        {isBooked
                          ? `${slot.booking?.customer} · ${slot.booking?.payment}`
                          : isBlocked
                            ? slot.blockReason || 'Blocked'
                            : `Open · ₹${courtSettings.pricePerHour}`}
                      </Text>
                      <View style={styles.slotFooter}>
                        <Badge value={slot.status} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </>
      ) : (
        /* Weekly View */
        <View style={{ marginTop: 14, gap: 10 }}>
          {WEEK_DAYS.map((d) => {
            const daySlots = getSlotsForDate(d.key);
            const open = daySlots.filter((s) => s.status === 'Available').length;
            const booked = daySlots.filter((s) => s.status === 'Booked').length;
            const blocked = daySlots.filter((s) => s.status === 'Blocked').length;
            const pct = Math.round((booked / Math.max(daySlots.length, 1)) * 100);
            return (
              <Card
                key={d.key}
                onPress={() => {
                  setSelectedDateKey(d.key);
                  setViewMode('Daily');
                }}
                style={styles.weekCard}
              >
                <View style={styles.weekCardHead}>
                  <View style={styles.weekDayPill}>
                    <Text style={styles.weekDow}>{d.dow}</Text>
                    <Text style={styles.weekNum}>{d.dayNum}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weekDayTitle}>
                      {d.label} · {d.dateTag}
                    </Text>
                    <Text style={styles.weekMeta}>
                      {open} open · {booked} booked · {blocked} blocked
                    </Text>
                  </View>
                  <Text style={styles.weekPct}>{pct}%</Text>
                </View>
                <ProgressBar percent={pct} color={colors.red} height={6} />
              </Card>
            );
          })}
        </View>
      )}

      {/* Slot Action Modal */}
      <Modal
        transparent
        visible={Boolean(activeSlot)}
        animationType="fade"
        onRequestClose={() => setActiveSlot(null)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {dayInfo.label} · {activeSlot?.time}
            </Text>
            <Text style={styles.modalSub}>
              {activeSlot?.status === 'Blocked'
                ? `Currently blocked: ${activeSlot.blockReason}`
                : `Court 1 is open (₹${courtSettings.pricePerHour}/hr)`}
            </Text>

            {activeSlot?.status === 'Available' ? (
              <>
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
                  style={{ width: '100%', marginTop: 16 }}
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
                  <Text style={styles.orText}>OR BLOCK FOR MAINTENANCE</Text>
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

                <Button
                  title="Block Slot"
                  icon={LockKeyhole}
                  variant="danger"
                  onPress={() => {
                    blockSlot(selectedDateKey, activeSlot.time, blockReason);
                    setFeedback(`Blocked ${activeSlot.time} on ${dayInfo.label}.`);
                    setActiveSlot(null);
                  }}
                  style={{ width: '100%', marginTop: 12 }}
                />
              </>
            ) : activeSlot?.status === 'Blocked' ? (
              <Button
                title="Unblock Slot"
                icon={Unlock}
                variant="success"
                onPress={() => {
                  unblockSlot(selectedDateKey, activeSlot.time);
                  setFeedback(`Unblocked ${activeSlot.time} on ${dayInfo.label}.`);
                  setActiveSlot(null);
                }}
                style={{ width: '100%', marginTop: 16 }}
              />
            ) : null}

            <Button
              title="Close"
              variant="outline"
              onPress={() => setActiveSlot(null)}
              style={{ width: '100%', marginTop: 10 }}
            />
          </Card>
        </View>
      </Modal>

      {/* Share Open Slots WhatsApp Message Modal */}
      <Modal
        transparent
        visible={shareOpen}
        animationType="fade"
        onRequestClose={() => setShareOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Share Open Slots ({dayInfo.label})</Text>
            <Text style={styles.modalSub}>
              Ready-to-paste WhatsApp update for players ({stats.available} open slots)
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
    </Screen>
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
  const selectable = slots.filter((s) => s.status !== 'Booked');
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
          const isBooked = slot.status === 'Booked';
          const isSelected = selectedTimes.includes(slot.time);
          return (
            <Pressable
              key={slot.id}
              disabled={isBooked}
              onPress={() => toggleTimeSelection(slot.time)}
              style={[
                styles.pickSlot,
                isBooked && styles.pickSlotBooked,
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
                  isBooked && { color: colors.subtle },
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
  headerBtn: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  segmentWrap: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 13,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.red },
  segmentText: { color: colors.muted, fontSize: 12, fontWeight: '800' },
  segmentTextActive: { color: colors.white },
  calendarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 13,
    backgroundColor: colors.lightRed,
    borderWidth: 1,
    borderColor: colors.redBorder,
  },
  calendarPillText: { color: colors.red, fontSize: 12, fontWeight: '800' },

  dayStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
  dayTitle: { color: colors.navy, fontSize: 15, fontWeight: '800' },

  dateStrip: { gap: 8, paddingBottom: 14 },
  dateChip: {
    width: 58,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadow,
  },
  dateChipActive: { backgroundColor: colors.red, borderColor: colors.red },
  dateDow: { color: colors.muted, fontSize: 9, fontWeight: '800' },
  dateNum: { color: colors.navy, fontSize: 17, fontWeight: '900', marginVertical: 2 },
  dateTag: { color: colors.muted, fontSize: 9, fontWeight: '700' },

  summaryCard: { padding: 15, gap: 10 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryTitle: { color: colors.navy, fontSize: 15, fontWeight: '900' },
  summaryCount: { color: colors.red, fontSize: 12, fontWeight: '800', marginTop: 2 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: colors.muted, fontSize: 11, fontWeight: '700' },

  periodHeading: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  slotBox: {
    width: '48.2%',
    borderRadius: 15,
    padding: 12,
    borderWidth: 1,
  },
  slotAvailable: {
    backgroundColor: colors.white,
    borderColor: colors.successBorder,
  },
  slotBooked: {
    backgroundColor: colors.lightRed,
    borderColor: colors.redBorder,
  },
  slotBlocked: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
  slotTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slotTime: { fontSize: 12, fontWeight: '900' },
  slotSub: { color: colors.muted, fontSize: 11, fontWeight: '600', marginTop: 4 },
  slotFooter: { marginTop: 8 },

  weekCard: { padding: 15, gap: 10 },
  weekCardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  weekDayPill: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDow: { color: colors.red, fontSize: 9, fontWeight: '800' },
  weekNum: { color: colors.red, fontSize: 16, fontWeight: '900' },
  weekDayTitle: { color: colors.navy, fontSize: 14, fontWeight: '800' },
  weekMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  weekPct: { color: colors.navy, fontSize: 15, fontWeight: '900' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { padding: 20, borderRadius: 22, maxHeight: '88%' },
  modalTitle: { color: colors.navy, fontSize: 17, fontWeight: '900', textAlign: 'center' },
  modalSub: { color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 16 },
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
