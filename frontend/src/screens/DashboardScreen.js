import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock3,
  LayoutGrid,
  LockKeyhole,
  QrCode,
  TrendingUp,
  UsersRound,
  X,
} from 'lucide-react-native';
import { HeroShuttleBadge, HeroSmashRight } from '../components/SplashArtwork';
import { Badge, Card, SafeImage } from '../components/ui';
import { useApp } from '../context/AppContext';
import { computeBookingAnalytics } from '../utils/analytics';
import { toDateKey } from '../utils/dates';
import { colors, redShadow, shadow } from '../theme';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getFormattedDate() {
  const d = new Date();
  try {
    return d.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return d.toDateString();
  }
}

function AnimatedNumberText({ value, prefix = '', style, ...props }) {
  const anim = useRef(new Animated.Value(value)).current;
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => {
      setDisplay(Math.round(v));
    });
    Animated.timing(anim, {
      toValue: value,
      duration: 450,
      useNativeDriver: false,
    }).start();
    return () => anim.removeListener(id);
  }, [value, anim]);

  return (
    <Text style={style} {...props}>
      {prefix}
      {Number(display || 0).toLocaleString('en-IN')}
    </Text>
  );
}

function AnimatedUtilizationBar({ percent }) {
  const safePct = Math.max(0, Math.min(100, Number(percent || 0)));
  const widthAnim = useRef(new Animated.Value(safePct)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: safePct,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [safePct, widthAnim]);

  const widthInterpolate = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.utilTrack}>
      <Animated.View style={[styles.utilFill, { width: widthInterpolate }]} />
    </View>
  );
}

function RevenueShuttleArt({ compact }) {
  const artW = compact ? 104 : 122;
  const artH = compact ? 86 : 100;
  return (
    <View style={[styles.revArtBox, compact && styles.revArtBoxCompact]} pointerEvents="none">
      <Svg width={artW} height={artH} viewBox="0 0 130 106" fill="none">
        {/* Minimal translucent court corner */}
        <Path d="M18 98 L54 46 L130 46 L130 98 Z" fill="#0F766E" fillOpacity="0.14" />
        <Line x1="25" y1="92" x2="58" y2="49" stroke="#0F766E" strokeOpacity="0.28" strokeWidth="1.4" />
        <Line x1="54" y1="49" x2="128" y2="49" stroke="#0F766E" strokeOpacity="0.28" strokeWidth="1.4" />
        <Line x1="40" y1="70" x2="128" y2="70" stroke="#0F766E" strokeOpacity="0.2" strokeWidth="1.2" />
        {/* Speed motion trails */}
        <Line x1="36" y1="68" x2="70" y2="48" stroke="#FF9F1C" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        <Line x1="46" y1="76" x2="76" y2="56" stroke="#E51E2A" strokeOpacity="0.32" strokeWidth="1.8" strokeLinecap="round" />
        {/* Crisp shuttlecock */}
        <Path
          d="M72 48 L60 14 L71 19 L81 11 L91 19 L101 13 L86 48 Z"
          fill="#FFFFFF"
          stroke={colors.navy}
          strokeOpacity="0.26"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <Line x1="76" y1="48" x2="69" y2="17" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
        <Line x1="79" y1="48" x2="81" y2="12" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
        <Line x1="82" y1="48" x2="92" y2="17" stroke={colors.navy} strokeOpacity="0.18" strokeWidth="1" />
        <Rect x="71" y="46" width="16" height="4.5" rx="1.6" fill={colors.navy} />
        <Circle cx="79" cy="54.5" r="7.5" fill="#F8FAFC" stroke={colors.navy} strokeOpacity="0.22" strokeWidth="1.3" />
      </Svg>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const isTinyPhone = width < 340;
  const hPad = isTinyPhone ? 10 : isSmallPhone ? 12 : 16;

  const {
    bookings,
    notifications,
    adminProfile,
    courtSettings,
    syncing,
    syncWithBackend,
    getSlotsForDate,
    updatePayment,
  } = useApp();

  const entranceFade = useRef(new Animated.Value(0)).current;
  const entranceSlide = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entranceFade, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(entranceSlide, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]).start();
  }, [entranceFade, entranceSlide]);

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  const handleRefresh = useCallback(() => {
    syncWithBackend({ silent: true });
  }, [syncWithBackend]);

  const todayKey = toDateKey(0);
  const yesterdayKey = toDateKey(-1);

  const todaySlots = getSlotsForDate(todayKey);
  const availableSlotsCount = todaySlots.filter((s) => s.status === 'Available').length;
  const bookedSlotsCount = todaySlots.filter((s) => s.status === 'Booked').length;
  const totalOperatingHours = Math.max(todaySlots.length, 1);
  const occupancyPct = Math.round((bookedSlotsCount / totalOperatingHours) * 100);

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
            onRefresh={handleRefresh}
            colors={[colors.red]}
            tintColor={colors.red}
          />
        }
      >
        {/* Compact Dark Navy Stadium Brand Header */}
        <View style={[styles.heroBanner, { paddingHorizontal: hPad }]}>
          <SafeImage
            source={require('../assets/splash-stadium-navy.jpg')}
            fallbackColor={colors.navyDeep}
            style={[styles.heroBgImg, { width }]}
            resizeMode="cover"
          />
          <View style={styles.heroScrim} />
          <View style={styles.heroRightSilhouette} pointerEvents="none">
            <HeroSmashRight width={128} height={116} />
          </View>
          <View style={styles.heroRedCornerSlash} pointerEvents="none" />

          <View
            style={{
              maxWidth: width >= 640 ? 680 : undefined,
              width: '100%',
              alignSelf: 'center',
              zIndex: 3,
            }}
          >
            {/* Top Brand + Bell Row */}
            <View style={styles.brandTopRow}>
              <View style={styles.brandLeftRow}>
                <HeroShuttleBadge size={isSmallPhone ? 42 : 48} navy={colors.navyDeep} />
                <View style={styles.brandTextWrap}>
                  <Text
                    style={[styles.brandTitleWhite, isSmallPhone && { fontSize: 16.5, lineHeight: 19 }]}
                    maxFontSizeMultiplier={1.15}
                  >
                    Jai Shivaray
                  </Text>
                  <Text
                    style={[styles.brandTitleSaffronLine, isSmallPhone && { fontSize: 16.5, lineHeight: 19 }]}
                    maxFontSizeMultiplier={1.15}
                  >
                    Kelivanam
                  </Text>
                  <Text style={styles.brandCourtSub} maxFontSizeMultiplier={1.15}>
                    Badminton Court · Admin Panel
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => navigation.navigate('Notifications')}
                style={({ pressed }) => [
                  styles.bellBtn,
                  isSmallPhone && { width: 38, height: 38, borderRadius: 19 },
                  pressed && { opacity: 0.8 },
                ]}
                hitSlop={6}
                accessibilityLabel="Notifications"
              >
                <Bell size={isSmallPhone ? 18 : 20} color={colors.white} strokeWidth={2.2} />
                {unreadCount > 0 ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText} maxFontSizeMultiplier={1.1}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {/* Admin Greeting + Date Row */}
            <View style={styles.greetingRow}>
              <Pressable
                onPress={() => navigation.navigate('More', { screen: 'Profile', initial: false })}
                style={({ pressed }) => [
                  styles.avatarBtn,
                  isSmallPhone && { width: 40, height: 40, borderRadius: 20 },
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel="Admin Profile"
              >
                <Text style={styles.avatarText} maxFontSizeMultiplier={1.15}>
                  {adminProfile.initials}
                </Text>
              </Pressable>

              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.greetingText, isSmallPhone && { fontSize: 15 }]}
                  maxFontSizeMultiplier={1.15}
                >
                  {getTimeGreeting()}, {firstName}
                </Text>
                <View style={styles.metaDateLine}>
                  <CalendarDays size={12} color={colors.saffron} />
                  <Text style={styles.dateText} maxFontSizeMultiplier={1.15}>
                    {getFormattedDate()} · {courtSettings.courtCount} Court | ₹
                    {courtSettings.pricePerHour}/hr
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <Animated.View
          style={[
            styles.bodyPad,
            {
              paddingHorizontal: hPad,
              maxWidth: width >= 640 ? 680 : undefined,
              width: '100%',
              alignSelf: 'center',
              opacity: entranceFade,
              transform: [{ translateY: entranceSlide }],
            },
          ]}
        >
          {/* Floating Today's Revenue Card */}
          <Pressable
            onPress={() => navigation.navigate('More', { screen: 'Reports', initial: false })}
            style={({ pressed }) => [
              styles.revenueCard,
              isSmallPhone && { padding: 14 },
              pressed && { opacity: 0.97 },
            ]}
          >
            <View style={styles.revUpperSection}>
              <RevenueShuttleArt compact={isSmallPhone} />

              <View style={styles.revHeaderRow}>
                <View style={styles.revRedBadge}>
                  <TrendingUp size={14} color={colors.white} strokeWidth={2.6} />
                  <Text style={styles.revRedBadgeText} maxFontSizeMultiplier={1.15}>
                    Today’s Revenue
                  </Text>
                </View>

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
                      style={[styles.growthText, growthPct < 0 && { color: colors.danger }]}
                      maxFontSizeMultiplier={1.15}
                    >
                      {growthPct >= 0 ? `+${growthPct}%` : `${growthPct}%`}
                    </Text>
                  </View>
                ) : null}
              </View>

              <AnimatedNumberText
                value={analytics.todayRevenue}
                prefix="₹"
                style={[styles.revAmount, isSmallPhone && { fontSize: 34, lineHeight: 40 }]}
                maxFontSizeMultiplier={1.15}
              />

              <View style={styles.revInfoStack}>
                <View style={styles.revInfoRow}>
                  <UsersRound size={13} color={colors.navy} strokeWidth={2.2} />
                  <Text style={styles.revInfoText} maxFontSizeMultiplier={1.15}>
                    <Text style={styles.revInfoBold}>{todayBookings.length}</Text> active bookings today
                  </Text>
                </View>
                <View style={styles.revInfoRow}>
                  <Clock3 size={13} color={colors.navy} strokeWidth={2.2} />
                  <Text style={styles.revInfoText} maxFontSizeMultiplier={1.15}>
                    {courtSettings.openingTime} – {courtSettings.closingTime}
                  </Text>
                </View>
              </View>
            </View>

            {/* Weekly & Monthly Revenue Sub-Cards (Equal width & height, zero truncation) */}
            <View style={[styles.revSubRow, isTinyPhone && { gap: 8 }]}>
              <View style={[styles.revSubCard, isSmallPhone && { padding: 10 }]}>
                <View style={styles.revSubTopRow}>
                  <View style={styles.revSubIcon}>
                    <CalendarDays size={13} color={colors.white} strokeWidth={2.3} />
                  </View>
                  <Text style={styles.revSubLabel} maxFontSizeMultiplier={1.15}>
                    Weekly Revenue
                  </Text>
                </View>
                <AnimatedNumberText
                  value={analytics.weeklyRevenue}
                  prefix="₹"
                  style={[styles.revSubValue, isSmallPhone && { fontSize: 16.5 }]}
                  maxFontSizeMultiplier={1.15}
                />
              </View>

              <View style={[styles.revSubCard, isSmallPhone && { padding: 10 }]}>
                <View style={styles.revSubTopRow}>
                  <View style={styles.revSubIcon}>
                    <CalendarDays size={13} color={colors.white} strokeWidth={2.3} />
                  </View>
                  <Text style={styles.revSubLabel} maxFontSizeMultiplier={1.15}>
                    Monthly Revenue
                  </Text>
                </View>
                <AnimatedNumberText
                  value={analytics.monthlyRevenue}
                  prefix="₹"
                  style={[styles.revSubValue, isSmallPhone && { fontSize: 16.5 }]}
                  maxFontSizeMultiplier={1.15}
                />
              </View>
            </View>

            {/* Animated Court Utilization Bar */}
            <View style={[styles.utilBox, isSmallPhone && { padding: 10 }]}>
              <View style={styles.utilHead}>
                <View style={styles.utilLeft}>
                  <LayoutGrid size={14} color={colors.navy} strokeWidth={2.2} />
                  <Text style={styles.utilLabel} maxFontSizeMultiplier={1.15}>
                    Court Utilization
                  </Text>
                </View>
                <Text style={styles.utilPctText} maxFontSizeMultiplier={1.15}>
                  {occupancyPct}%
                </Text>
              </View>
              <AnimatedUtilizationBar percent={occupancyPct} />
              <View style={styles.utilFootRow}>
                <Text style={styles.utilFootText} maxFontSizeMultiplier={1.15}>
                  {bookedSlotsCount}/{totalOperatingHours} hrs booked
                </Text>
                <Text style={styles.utilFootAvail} maxFontSizeMultiplier={1.15}>
                  {availableSlotsCount} hrs available today
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Quick Actions */}
          <View style={styles.accentSectionHeader}>
            <View style={styles.accentSectionLeft}>
              <View style={styles.redAccentBar} />
              <Text style={styles.accentSectionTitle}>Quick Actions</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('More')}
              hitSlop={8}
              style={styles.accentRightRow}
            >
              <Text style={styles.accentRightLink}>View All</Text>
              <ArrowRight size={14} color={colors.red} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View style={[styles.quickGrid, isTinyPhone && { gap: 6 }]}>
            {quickActions.map(({ label, icon: Icon, route }) => (
              <Pressable
                key={label}
                onPress={() => navigation.navigate(route)}
                style={({ pressed }) => [
                  styles.quickCard,
                  isSmallPhone && { minHeight: 82, paddingVertical: 8, paddingHorizontal: 3 },
                  pressed && { opacity: 0.88, transform: [{ scale: 0.97 }] },
                ]}
              >
                <View
                  style={[
                    styles.quickIconCircle,
                    isSmallPhone && { width: 36, height: 36, borderRadius: 18 },
                  ]}
                >
                  <Icon size={isSmallPhone ? 18 : 20} color={colors.red} strokeWidth={2.2} />
                </View>
                <Text
                  style={[styles.quickLabel, isTinyPhone && { fontSize: 10, lineHeight: 13 }]}
                  maxFontSizeMultiplier={1.12}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Operations Snapshot */}
          <View style={styles.accentSectionHeader}>
            <View style={styles.accentSectionLeft}>
              <View style={styles.redAccentBar} />
              <Text style={styles.accentSectionTitle}>Operations Snapshot</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('Slots')}
              hitSlop={8}
              style={styles.accentRightRow}
            >
              <Text style={styles.accentRightLink}>Manage Slots</Text>
              <ArrowRight size={14} color={colors.red} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View style={[styles.snapPrimaryRow, isTinyPhone && { gap: 8 }]}>
            <Card
              style={[styles.snapWideCard, isSmallPhone && { padding: 11 }]}
              onPress={() => navigation.navigate('Bookings')}
            >
              <View style={styles.snapWideTopRow}>
                <View
                  style={[
                    styles.snapCircleIcon,
                    isSmallPhone && { width: 32, height: 32, borderRadius: 16 },
                    { backgroundColor: colors.lightRed },
                  ]}
                >
                  <CalendarDays size={16} color={colors.red} strokeWidth={2.2} />
                </View>
                <Text style={styles.snapWideVal} maxFontSizeMultiplier={1.15}>
                  {bookings.length}
                </Text>
                <View style={[styles.snapPill, { backgroundColor: colors.lightRed }]}>
                  <Text style={[styles.snapPillText, { color: colors.red }]} maxFontSizeMultiplier={1.1}>
                    All Time
                  </Text>
                </View>
              </View>
              <Text style={styles.snapWideLabel} maxFontSizeMultiplier={1.15}>
                Total Bookings
              </Text>
            </Card>

            <Card
              style={[styles.snapWideCard, isSmallPhone && { padding: 11 }]}
              onPress={() => navigation.navigate('Slots')}
            >
              <View style={styles.snapWideTopRow}>
                <View
                  style={[
                    styles.snapCircleIcon,
                    isSmallPhone && { width: 32, height: 32, borderRadius: 16 },
                    { backgroundColor: colors.successSoft },
                  ]}
                >
                  <Clock3 size={16} color={colors.success} strokeWidth={2.2} />
                </View>
                <Text style={styles.snapWideVal} maxFontSizeMultiplier={1.15}>
                  {availableSlotsCount}
                </Text>
                <View style={[styles.snapPill, { backgroundColor: colors.successSoft }]}>
                  <Text
                    style={[styles.snapPillText, { color: colors.success }]}
                    maxFontSizeMultiplier={1.1}
                  >
                    Today
                  </Text>
                </View>
              </View>
              <Text style={styles.snapWideLabel} maxFontSizeMultiplier={1.15}>
                Available Slots
              </Text>
            </Card>
          </View>

          <View style={[styles.snapStatusRow, isTinyPhone && { gap: 6 }]}>
            <Card
              style={[styles.snapMiniCard, isSmallPhone && { paddingHorizontal: 8, paddingVertical: 10 }]}
              onPress={() => navigation.navigate('Bookings')}
            >
              <View style={styles.snapMiniTop}>
                <View style={[styles.statusSolidDot, { backgroundColor: colors.success }]}>
                  <Check size={13} color={colors.white} strokeWidth={3} />
                </View>
                <Text style={styles.snapMiniVal} maxFontSizeMultiplier={1.15}>
                  {confirmedCount}
                </Text>
              </View>
              <Text style={styles.snapMiniLabel} maxFontSizeMultiplier={1.12}>
                Confirmed
              </Text>
            </Card>

            <Card
              style={[styles.snapMiniCard, isSmallPhone && { paddingHorizontal: 8, paddingVertical: 10 }]}
              onPress={() => navigation.navigate('Bookings')}
            >
              <View style={styles.snapMiniTop}>
                <View style={[styles.statusSolidDot, { backgroundColor: colors.red }]}>
                  <X size={13} color={colors.white} strokeWidth={3} />
                </View>
                <Text style={styles.snapMiniVal} maxFontSizeMultiplier={1.15}>
                  {cancelledCount}
                </Text>
              </View>
              <Text style={styles.snapMiniLabel} maxFontSizeMultiplier={1.12}>
                Cancelled
              </Text>
            </Card>

            <Card
              style={[styles.snapMiniCard, isSmallPhone && { paddingHorizontal: 8, paddingVertical: 10 }]}
              onPress={() => navigation.navigate('Bookings')}
            >
              <View style={styles.snapMiniTop}>
                <View style={[styles.statusSolidDot, { backgroundColor: colors.saffron }]}>
                  <Clock3 size={13} color={colors.white} strokeWidth={2.6} />
                </View>
                <Text style={styles.snapMiniVal} maxFontSizeMultiplier={1.15}>
                  {pendingCount}
                </Text>
              </View>
              <Text style={styles.snapMiniLabel} maxFontSizeMultiplier={1.12}>
                Pending
              </Text>
            </Card>
          </View>

          {/* Today's Schedule */}
          <View style={styles.accentSectionHeader}>
            <View style={styles.accentSectionLeft}>
              <View style={styles.redAccentBar} />
              <Text style={styles.accentSectionTitle}>Today’s Schedule</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('Bookings')}
              hitSlop={8}
              style={styles.accentRightRow}
            >
              <Text style={styles.accentRightLink}>View All</Text>
              <ArrowRight size={14} color={colors.red} strokeWidth={2.5} />
            </Pressable>
          </View>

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
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.navyDeep },
  scrollContent: {
    backgroundColor: colors.background,
    paddingBottom: 28,
  },

  /* Hero Header */
  heroBanner: {
    backgroundColor: colors.navyDeep,
    paddingTop: 10,
    paddingBottom: 42,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: '140%',
    opacity: 0.42,
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 19, 41, 0.56)',
  },
  heroRightSilhouette: {
    position: 'absolute',
    right: 4,
    bottom: 18,
    opacity: 0.35,
  },
  heroRedCornerSlash: {
    position: 'absolute',
    right: -30,
    bottom: -14,
    width: 150,
    height: 38,
    backgroundColor: colors.red,
    transform: [{ rotate: '-18deg' }],
    opacity: 0.9,
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  brandTitleWhite: {
    color: colors.white,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.2,
  },
  brandTitleSaffronLine: {
    color: colors.saffron,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.2,
  },
  brandCourtSub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.red,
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
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.red,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 14.5,
    fontWeight: '900',
  },
  greetingText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  metaDateLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  dateText: {
    flex: 1,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    fontWeight: '600',
  },

  bodyPad: {
    paddingHorizontal: 16,
  },

  /* Revenue Card */
  revenueCard: {
    marginTop: -24,
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  revUpperSection: {
    position: 'relative',
    paddingBottom: 4,
  },
  revArtBox: {
    position: 'absolute',
    right: -4,
    top: 6,
    opacity: 0.94,
  },
  revArtBoxCompact: {
    right: -6,
    top: 10,
    opacity: 0.88,
  },
  revHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  revRedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.red,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    ...redShadow,
  },
  revRedBadgeText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  growthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  growthText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
  },
  revAmount: {
    color: colors.navy,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 10,
  },
  revInfoStack: {
    marginTop: 4,
    gap: 5,
  },
  revInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  revInfoText: {
    color: colors.navy,
    fontSize: 12.5,
    fontWeight: '600',
  },
  revInfoBold: {
    fontWeight: '900',
  },

  revSubRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 12,
  },
  revSubCard: {
    flex: 1,
    padding: 12,
    borderRadius: 15,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-between',
    gap: 6,
  },
  revSubTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  revSubIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revSubLabel: {
    flex: 1,
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  revSubValue: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },

  utilBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 15,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  utilHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  utilLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  utilLabel: {
    color: colors.navy,
    fontSize: 12.5,
    fontWeight: '800',
  },
  utilPctText: {
    color: colors.red,
    fontSize: 13,
    fontWeight: '900',
  },
  utilTrack: {
    height: 9,
    borderRadius: 99,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  utilFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: colors.red,
  },
  utilFootRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  utilFootText: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '700',
  },
  utilFootAvail: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
  },

  /* Section Headers */
  accentSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  accentSectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  redAccentBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.red,
  },
  accentSectionTitle: {
    color: colors.navy,
    fontSize: 16.5,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  accentRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  accentRightLink: {
    color: colors.red,
    fontSize: 12.5,
    fontWeight: '800',
  },

  /* Quick Actions */
  quickGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  quickCard: {
    flex: 1,
    minHeight: 88,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 9,
    gap: 7,
    ...shadow,
  },
  quickIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 14,
  },

  /* Operations Snapshot */
  snapPrimaryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginBottom: 10,
  },
  snapWideCard: {
    flex: 1,
    padding: 12,
    borderRadius: 18,
    justifyContent: 'space-between',
    gap: 8,
  },
  snapWideTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  snapCircleIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapWideLabel: {
    color: colors.muted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  snapWideVal: {
    color: colors.navy,
    fontSize: 21,
    fontWeight: '900',
  },
  snapPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 99,
  },
  snapPillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },

  snapStatusRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  snapMiniCard: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 16,
    justifyContent: 'space-between',
    gap: 6,
  },
  snapMiniTop: {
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
    fontSize: 10.5,
    fontWeight: '700',
  },
  snapMiniVal: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: '900',
  },

  /* Today's Schedule */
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
});
