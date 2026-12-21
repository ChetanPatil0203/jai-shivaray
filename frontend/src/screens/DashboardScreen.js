import React, { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LayoutGrid,
  LockKeyhole,
  QrCode,
  RefreshCw,
  TrendingUp,
  UsersRound,
  WifiOff,
  X,
} from 'lucide-react-native';
import { Badge, Card, ProgressBar, SectionTitle } from '../components/ui';
import { useApp } from '../context/AppContext';
import { computeBookingAnalytics } from '../utils/analytics';
import { toDateKey } from '../utils/dates';
import { colors, redShadow, shadow } from '../theme';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

function getFormattedDate() {
  const d = new Date();
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  try {
    return d.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
}

function RevenueCourtAccent() {
  return (
    <View style={styles.revAccentBox} pointerEvents="none">
      <Svg width={118} height={96} viewBox="0 0 118 96" fill="none">
        {/* Minimal Emerald Court Corner */}
        <Path
          d="M12 88 L46 42 L118 42 L118 88 Z"
          fill="#0F766E"
          fillOpacity="0.12"
        />
        <Line x1="18" y1="84" x2="50" y2="45" stroke="#0F766E" strokeOpacity="0.28" strokeWidth="1.5" />
        <Line x1="46" y1="45" x2="116" y2="45" stroke="#0F766E" strokeOpacity="0.28" strokeWidth="1.5" />
        <Line x1="34" y1="66" x2="116" y2="66" stroke="#0F766E" strokeOpacity="0.2" strokeWidth="1.2" />
        {/* Crisp Minimal Shuttlecock */}
        <GTransformShuttle />
      </Svg>
    </View>
  );
}

function GTransformShuttle() {
  return (
    <>
      <Path
        d="M66 48 L52 14 L63 18 L73 11 L82 18 L92 13 L77 48 Z"
        fill="#FFFFFF"
        stroke={colors.navy}
        strokeOpacity="0.24"
        strokeWidth="1.2"
      />
      <Line x1="69" y1="48" x2="62" y2="17" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
      <Line x1="72" y1="48" x2="73" y2="12" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
      <Line x1="75" y1="48" x2="83" y2="17" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
      <Rect x="64" y="46" width="15" height="4" rx="1.5" fill={colors.navy} />
      <Circle cx="71.5" cy="54" r="7.5" fill="#F8FAFC" stroke={colors.navy} strokeOpacity="0.22" strokeWidth="1.2" />
    </>
  );
}

export default function DashboardScreen({ navigation }) {
  const {
    bookings,
    notifications,
    adminProfile,
    courtSettings,
    backendConnected,
    pendingSync,
    syncing,
    lastSyncedAt,
    syncWithBackend,
    getSlotsForDate,
    updatePayment,
  } = useApp();

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  const todayKey = toDateKey(0);
  const yesterdayKey = toDateKey(-1);

  const todaySlots = getSlotsForDate(todayKey);
  const availableSlotsCount = todaySlots.filter((s) => s.status === 'Available').length;
  const bookedSlotsCount = todaySlots.filter((s) => s.status === 'Booked').length;
  const occupancyPct = Math.round((bookedSlotsCount / Math.max(todaySlots.length, 1)) * 100);

  const todayBookings = bookings.filter((b) => b.date === todayKey && b.status !== 'Cancelled');
  const confirmedCount = bookings.filter((b) => b.status === 'Confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;

  const analytics = computeBookingAnalytics(bookings);
  const yesterdayRevenue = bookings
    .filter((b) => b.date === yesterdayKey && b.status !== 'Cancelled' && b.payment === 'Paid')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const growthPct =
    yesterdayRevenue > 0
      ? Math.round(((analytics.todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
      : null;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = adminProfile.name.split(' ')[0] || 'Admin';

  const quickActions = [
    { label: 'New Booking', icon: CalendarPlus, route: 'AddBooking' },
    { label: 'Block Slot', icon: LockKeyhole, route: 'BlockSlot' },
    { label: 'Customers', icon: UsersRound, route: 'Customers' },
    { label: 'Reports', icon: TrendingUp, route: 'Reports' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => syncWithBackend({ silent: false })}
            colors={[colors.red]}
            tintColor={colors.red}
          />
        }
      >
        {/* Top Crimson Brand Header */}
        <View style={styles.topBanner}>
          <View style={styles.topRow}>
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              style={({ pressed }) => [styles.avatarBtn, pressed && { opacity: 0.85 }]}
              accessibilityLabel="Admin Profile"
            >
              <Text style={styles.avatarText}>{adminProfile.initials}</Text>
            </Pressable>

            <View style={styles.headerTextCol}>
              <Text style={styles.greeting} numberOfLines={1}>
                {getTimeGreeting()}, {firstName.toUpperCase()}
              </Text>
              <Text
                style={styles.courtBrand}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {courtSettings.courtName}
              </Text>
              <View style={styles.metaLine}>
                <CalendarDays size={11} color="rgba(255,255,255,0.9)" />
                <Text
                  style={styles.dateText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {getFormattedDate()} · {courtSettings.courtCount} Court | ₹
                  {courtSettings.pricePerHour}/hr
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => navigation.navigate('Notifications')}
              style={({ pressed }) => [styles.bellBtn, pressed && { opacity: 0.8 }]}
              accessibilityLabel="Notifications"
            >
              <Bell size={20} color={colors.white} strokeWidth={2.2} />
              {unreadCount > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        <View style={styles.bodyPad}>
          {/* Revenue Overview White Card */}
          <Pressable
            onPress={() => navigation.navigate('Reports')}
            style={({ pressed }) => [styles.revenueCard, pressed && { opacity: 0.97 }]}
          >
            <View style={styles.revUpperSection}>
              <RevenueCourtAccent />

              <View style={styles.revTitleRow}>
                <View style={styles.revIconPill}>
                  <TrendingUp size={16} color={colors.white} strokeWidth={2.4} />
                </View>
                <Text style={styles.revTitle}>Today’s Revenue</Text>

                {growthPct !== null ? (
                  <View
                    style={[
                      styles.growthPill,
                      growthPct < 0 && { backgroundColor: colors.dangerSoft },
                    ]}
                  >
                    {growthPct >= 0 ? (
                      <ArrowUpRight size={12} color={colors.success} strokeWidth={2.6} />
                    ) : (
                      <ArrowDownRight size={12} color={colors.danger} strokeWidth={2.6} />
                    )}
                    <Text
                      style={[
                        styles.growthText,
                        growthPct < 0 && { color: colors.danger },
                      ]}
                    >
                      {growthPct >= 0 ? `+${growthPct}%` : `${growthPct}%`}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.revAmount}>
                ₹{analytics.todayRevenue.toLocaleString('en-IN')}
              </Text>

              <View style={styles.revInfoStack}>
                <View style={styles.revInfoRow}>
                  <UsersRound size={13} color={colors.navy} strokeWidth={2.2} />
                  <Text style={styles.revInfoText}>
                    <Text style={styles.revInfoBold}>{todayBookings.length}</Text> active bookings today
                  </Text>
                </View>
                <View style={styles.revInfoRow}>
                  <Clock3 size={13} color={colors.navy} strokeWidth={2.2} />
                  <Text style={styles.revInfoText}>
                    {courtSettings.openingTime} – {courtSettings.closingTime}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.revDivider} />

            <View style={styles.revSplitRow}>
              <View style={styles.revSplitCell}>
                <View style={styles.revSplitHead}>
                  <CalendarDays size={13} color={colors.navy} strokeWidth={2.1} />
                  <Text style={styles.revSplitLabel}>Weekly Revenue</Text>
                </View>
                <Text style={styles.revSplitValue}>
                  ₹{analytics.weeklyRevenue.toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.revVertRule} />

              <View style={styles.revSplitCell}>
                <View style={styles.revSplitHead}>
                  <CalendarDays size={13} color={colors.navy} strokeWidth={2.1} />
                  <Text style={styles.revSplitLabel}>Monthly Revenue</Text>
                </View>
                <Text style={styles.revSplitValue}>
                  ₹{analytics.monthlyRevenue.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={styles.revDivider} />

            <View style={styles.utilSection}>
              <View style={styles.utilHead}>
                <View style={styles.utilLeft}>
                  <LayoutGrid size={14} color={colors.navy} strokeWidth={2.1} />
                  <Text style={styles.utilLabel}>Court Utilization</Text>
                </View>
                <Text style={styles.utilValue}>
                  {bookedSlotsCount}/{todaySlots.length} hrs · {occupancyPct}%
                </Text>
              </View>
              <ProgressBar
                percent={occupancyPct}
                color={colors.red}
                trackColor="#E8ECF3"
                height={7}
              />
            </View>
          </Pressable>

          <Pressable
            onPress={() => syncWithBackend({ silent: false })}
            style={({ pressed }) => [
              styles.syncStrip,
              backendConnected && !pendingSync ? styles.syncStripLive : styles.syncStripWarn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <View style={styles.syncStripLeft}>
              {syncing ? (
                <RefreshCw size={14} color={colors.navy} strokeWidth={2.3} />
              ) : backendConnected && !pendingSync ? (
                <CheckCircle2 size={14} color={colors.success} strokeWidth={2.3} />
              ) : (
                <WifiOff size={14} color={colors.warning} strokeWidth={2.3} />
              )}
              <Text style={styles.syncStripText} numberOfLines={1}>
                {syncing
                  ? 'Syncing cloud bookings...'
                  : backendConnected && !pendingSync
                    ? `Cloud Live${lastSyncedAt ? ` · Synced ${lastSyncedAt}` : ''}`
                    : 'Tap to sync with cloud database'}
              </Text>
            </View>
            <Text style={styles.syncStripAction}>{syncing ? 'Wait' : 'Sync'}</Text>
          </Pressable>

          {/* Quick Actions */}
          <SectionTitle title="Quick Actions" style={{ marginTop: 18, marginBottom: 10 }} />
          <View style={styles.quickGrid}>
            {quickActions.map(({ label, icon: Icon, route }) => (
              <Pressable
                key={label}
                onPress={() => navigation.navigate(route)}
                style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.quickIconWrap}>
                  <Icon size={20} color={colors.red} strokeWidth={2.2} />
                </View>
                <Text style={styles.quickLabel} numberOfLines={2}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Operations Snapshot */}
          <SectionTitle
            title="Operations Snapshot"
            rightLabel="Manage Slots >"
            onRightPress={() => navigation.navigate('Slots')}
            style={{ marginTop: 18, marginBottom: 10 }}
          />

          <View style={styles.snapPrimaryRow}>
            <Card style={styles.snapWideCard} onPress={() => navigation.navigate('Bookings')}>
              <View style={[styles.snapCircleIcon, { backgroundColor: colors.lightRed }]}>
                <CalendarDays size={17} color={colors.red} strokeWidth={2.2} />
              </View>
              <View style={styles.snapWideBody}>
                <Text style={styles.snapWideLabel} numberOfLines={1}>
                  Total Bookings
                </Text>
                <View style={styles.snapWideValRow}>
                  <Text style={styles.snapWideVal}>{bookings.length}</Text>
                  <View style={[styles.snapPill, { backgroundColor: colors.lightRed }]}>
                    <Text style={[styles.snapPillText, { color: colors.red }]}>All Time</Text>
                  </View>
                </View>
              </View>
            </Card>

            <Card style={styles.snapWideCard} onPress={() => navigation.navigate('Slots')}>
              <View style={[styles.snapCircleIcon, { backgroundColor: colors.successSoft }]}>
                <Clock3 size={17} color={colors.success} strokeWidth={2.2} />
              </View>
              <View style={styles.snapWideBody}>
                <Text style={styles.snapWideLabel} numberOfLines={1}>
                  Available Slots
                </Text>
                <View style={styles.snapWideValRow}>
                  <Text style={styles.snapWideVal}>{availableSlotsCount}</Text>
                  <View style={[styles.snapPill, { backgroundColor: colors.successSoft }]}>
                    <Text style={[styles.snapPillText, { color: colors.success }]}>Today</Text>
                  </View>
                </View>
              </View>
            </Card>
          </View>

          <View style={styles.snapStatusRow}>
            <Card style={styles.snapMiniCard} onPress={() => navigation.navigate('Bookings')}>
              <View style={[styles.statusSolidDot, { backgroundColor: colors.success }]}>
                <Check size={13} color={colors.white} strokeWidth={3} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={styles.snapMiniLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  Confirmed
                </Text>
                <Text style={styles.snapMiniVal}>{confirmedCount}</Text>
              </View>
            </Card>

            <Card style={styles.snapMiniCard} onPress={() => navigation.navigate('Bookings')}>
              <View style={[styles.statusSolidDot, { backgroundColor: colors.danger }]}>
                <X size={13} color={colors.white} strokeWidth={3} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={styles.snapMiniLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  Cancelled
                </Text>
                <Text style={styles.snapMiniVal}>{cancelledCount}</Text>
              </View>
            </Card>

            <Card style={styles.snapMiniCard} onPress={() => navigation.navigate('Bookings')}>
              <View style={[styles.statusSolidDot, { backgroundColor: colors.warning }]}>
                <Clock3 size={13} color={colors.white} strokeWidth={2.6} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={styles.snapMiniLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  Pending
                </Text>
                <Text style={styles.snapMiniVal}>{pendingCount}</Text>
              </View>
            </Card>
          </View>

          {/* Scrollable Today's Schedule preserving working Cash / QR payment actions */}
          <SectionTitle
            title="Today’s Schedule"
            rightLabel="View All"
            onRightPress={() => navigation.navigate('Bookings')}
            style={{ marginTop: 20, marginBottom: 10 }}
          />
          <Card style={styles.scheduleCard}>
            {todayBookings.length === 0 ? (
              <View style={styles.emptySchedule}>
                <Text style={styles.emptyScheduleText}>No active bookings scheduled for today</Text>
                <Pressable
                  onPress={() => navigation.navigate('AddBooking')}
                  style={styles.emptyAddBtn}
                >
                  <CalendarPlus size={14} color={colors.white} strokeWidth={2.4} />
                  <Text style={styles.emptyAddText}>New Booking</Text>
                </Pressable>
              </View>
            ) : (
              todayBookings.slice(0, 4).map((booking, index, arr) => (
                <Pressable
                  key={booking.id}
                  onPress={() => navigation.navigate('BookingDetails', { id: booking.id })}
                  style={({ pressed }) => [
                    styles.scheduleRow,
                    index === arr.length - 1 && {
                      borderBottomWidth: 0,
                      paddingBottom: 2,
                      marginBottom: 0,
                    },
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.scheduleTop}>
                      <Text style={styles.scheduleTime}>{booking.time}</Text>
                      <Badge value={booking.payment} />
                    </View>
                    <Text style={styles.scheduleCustomer} numberOfLines={1}>
                      {booking.customer} · {booking.id}
                    </Text>
                    <Text style={styles.scheduleMeta}>
                      {booking.source} booking · ₹{booking.amount}
                      {booking.payment === 'Paid' ? ` · ${booking.method}` : ''}
                    </Text>

                    {booking.payment === 'Unpaid' ? (
                      <View style={styles.inlinePayRow}>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation?.();
                            updatePayment(booking.id, {
                              payment: 'Paid',
                              method: 'Cash',
                              note: 'Paid after match (Cash)',
                            });
                          }}
                          style={styles.inlineCashBtn}
                        >
                          <Banknote size={12} color={colors.success} />
                          <Text style={styles.inlineCashText}>+ Cash</Text>
                        </Pressable>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation?.();
                            updatePayment(booking.id, {
                              payment: 'Paid',
                              method: 'Online / QR',
                              note: 'Paid after match (Online / QR)',
                            });
                          }}
                          style={styles.inlineQrBtn}
                        >
                          <QrCode size={12} color={colors.red} />
                          <Text style={styles.inlineQrText}>+ Online / QR</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                  <ChevronRight size={16} color={colors.subtle} style={{ alignSelf: 'center' }} />
                </Pressable>
              ))
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.red },
  scrollContent: {
    backgroundColor: colors.background,
    paddingBottom: 26,
  },

  topBanner: {
    backgroundColor: colors.red,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 38,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.red,
    fontSize: 15,
    fontWeight: '900',
  },
  headerTextCol: {
    flex: 1,
  },
  greeting: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  courtBrand: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 1,
    letterSpacing: -0.2,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  dateText: {
    flex: 1,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 11,
    fontWeight: '600',
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    right: -3,
    top: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.navy,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: colors.white,
    fontSize: 9.5,
    fontWeight: '900',
  },

  bodyPad: {
    paddingHorizontal: 16,
  },

  revenueCard: {
    marginTop: -22,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  revUpperSection: {
    position: 'relative',
  },
  revAccentBox: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    opacity: 0.95,
  },
  revTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  revIconPill: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revTitle: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  growthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 99,
  },
  growthText: {
    color: colors.success,
    fontSize: 10.5,
    fontWeight: '800',
  },
  revAmount: {
    color: colors.red,
    fontSize: 33,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 6,
  },
  revInfoStack: {
    marginTop: 4,
    gap: 4,
  },
  revInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  revInfoText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '500',
  },
  revInfoBold: {
    fontWeight: '800',
  },
  revDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  revSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  revSplitCell: {
    flex: 1,
  },
  revSplitHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  revSplitLabel: {
    color: colors.muted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  revSplitValue: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 3,
  },
  revVertRule: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
    marginHorizontal: 12,
  },
  utilSection: {
    gap: 7,
  },
  utilHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  utilLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  utilLabel: {
    color: colors.navy,
    fontSize: 12.5,
    fontWeight: '700',
  },
  utilValue: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  quickGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  quickCard: {
    flex: 1,
    height: 92,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 7,
    ...shadow,
  },
  quickIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 14,
  },

  snapPrimaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  snapWideCard: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  snapCircleIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapWideBody: {
    flex: 1,
  },
  snapWideLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  snapWideValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 2,
  },
  snapWideVal: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  snapPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 99,
  },
  snapPillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },

  snapStatusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  snapMiniCard: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusSolidDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapMiniLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  snapMiniVal: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },

  scheduleCard: {
    padding: 14,
    borderRadius: 18,
  },
  emptySchedule: {
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  emptyScheduleText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.red,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    ...redShadow,
  },
  emptyAddText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  scheduleRow: {
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scheduleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduleTime: {
    color: colors.navy,
    fontSize: 13.5,
    fontWeight: '800',
  },
  scheduleCustomer: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  scheduleMeta: {
    color: colors.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  inlinePayRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  inlineCashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  inlineCashText: { color: colors.success, fontSize: 11, fontWeight: '800' },
  inlineQrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.lightRed,
    borderWidth: 1,
    borderColor: colors.redBorder,
  },
  inlineQrText: { color: colors.red, fontSize: 11, fontWeight: '800' },
  syncStrip: {
    marginTop: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  syncStripLive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  syncStripWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  syncStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  syncStripText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  syncStripAction: {
    color: colors.red,
    fontSize: 12,
    fontWeight: '800',
  },
});
