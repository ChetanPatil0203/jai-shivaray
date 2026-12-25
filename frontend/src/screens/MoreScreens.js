import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle as SvgCircle,
  Defs,
  G as SvgG,
  Line as SvgLine,
  LinearGradient as SvgLinearGradient,
  Path as SvgPath,
  Stop as SvgStop,
} from 'react-native-svg';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Crown,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileBarChart,
  FileSpreadsheet,
  HelpCircle,
  IndianRupee,
  Info,
  KeyRound,
  LayoutGrid,
  LockKeyhole,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserRound,
  UsersRound,
  Wallet,
  WalletCards,
  XCircle,
} from 'lucide-react-native';
import appJson from '../../app.json';
import { HeroShuttleBadge, HeroSmashRight } from '../components/SplashArtwork';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  RedHeader,
  SafeImage,
  Screen,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { navigationRef } from '../navigation/navRef';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { changeOfflinePassword, isRemoteToken } from '../services/localStore';
import { toDateKey } from '../utils/dates';
import { colors, shadow } from '../theme';

const APP_VERSION = appJson?.expo?.version || '1.0.1';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const resetToLoginScreen = (navigation) => {
  if (navigationRef.isReady()) {
    navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
    return;
  }
  const rootNav = navigation?.getParent()?.getParent() || navigation?.getParent() || navigation;
  rootNav?.reset({ index: 0, routes: [{ name: 'Login' }] });
};

const MenuItem = ({ icon: Icon, label, subtitle, onPress, color = colors.red, last = false }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.menuItem,
      last && { borderBottomWidth: 0 },
      pressed && { opacity: 0.85 },
    ]}
  >
    <View style={[styles.menuIcon, { backgroundColor: `${color}18` }]}>
      <Icon size={19} color={color} strokeWidth={2.2} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.menuLabel}>{label}</Text>
      {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
    </View>
    <ChevronRight size={18} color={colors.subtle} />
  </Pressable>
);

const MoreMenuRowCard = ({
  icon: Icon,
  label,
  subtitle,
  onPress,
  iconBg,
  iconColor,
  badgeText,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.moreRowCard, pressed && { opacity: 0.86 }]}
  >
    <View style={[styles.moreRowIconBox, { backgroundColor: iconBg }]}>
      <Icon size={20} color={iconColor} strokeWidth={2.2} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.menuLabel} maxFontSizeMultiplier={1.15}>
        {label}
      </Text>
      {subtitle ? (
        <Text style={styles.menuSub} maxFontSizeMultiplier={1.15}>
          {subtitle}
        </Text>
      ) : null}
    </View>
    {badgeText ? (
      <View style={styles.menuBadge}>
        <Text style={styles.menuBadgeText} maxFontSizeMultiplier={1.1}>
          {badgeText}
        </Text>
      </View>
    ) : null}
    <ChevronRight size={18} color={colors.subtle} />
  </Pressable>
);

export function MoreScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const hPad = isSmallPhone ? 12 : 16;

  const {
    adminProfile,
    courtSettings,
    notifications,
    memberships,
    customers,
    logoutAdmin,
  } = useApp();
  const unread = notifications.filter((n) => !n.read).length;
  const activePassesCount = memberships.filter((m) => m.status === 'Active').length;

  return (
    <SafeAreaView style={styles.moreSafe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.moreScrollContent}
      >
        {/* Dark Navy Stadium Brand Header */}
        <View style={[styles.moreHeroBanner, { paddingHorizontal: hPad }]}>
          <SafeImage
            source={require('../assets/splash-stadium-navy.jpg')}
            fallbackColor={colors.navyDeep}
            style={[styles.moreHeroBg, { width }]}
            resizeMode="cover"
          />
          <View style={styles.moreHeroScrim} />
          <View style={styles.moreHeroSilhouette} pointerEvents="none">
            <HeroSmashRight width={120} height={110} />
          </View>
          <View style={styles.moreHeroSlash} pointerEvents="none" />

          <View
            style={{
              maxWidth: width >= 640 ? 680 : undefined,
              width: '100%',
              alignSelf: 'center',
              zIndex: 3,
            }}
          >
            <View style={styles.moreBrandRow}>
              <View style={styles.moreBrandLeft}>
                <HeroShuttleBadge size={isSmallPhone ? 40 : 44} navy={colors.navyDeep} />
                <View style={styles.moreBrandSep} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.moreBrandTitle, isSmallPhone && { fontSize: 15.5 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    maxFontSizeMultiplier={1.15}
                  >
                    Jai Shivaray{' '}
                    <Text style={{ color: colors.saffron }}>Kelivanam</Text>
                  </Text>
                  <Text style={styles.moreBrandSub} maxFontSizeMultiplier={1.15}>
                    Badminton Court · Admin Panel
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => navigation.navigate('Notifications')}
                style={({ pressed }) => [styles.moreBellBtn, pressed && { opacity: 0.8 }]}
                hitSlop={6}
                accessibilityLabel="Notifications"
              >
                <Bell size={19} color={colors.white} strokeWidth={2.2} />
                {unread > 0 ? (
                  <View style={styles.moreUnreadBadge}>
                    <Text style={styles.moreUnreadText} maxFontSizeMultiplier={1.1}>
                      {unread > 9 ? '9+' : unread}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>
        </View>

        <View
          style={{
            paddingHorizontal: hPad,
            maxWidth: width >= 640 ? 680 : undefined,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {/* Dark Navy Admin Profile Card */}
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            style={({ pressed }) => [styles.adminHeroCard, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.adminAvatar}>
              <Text style={styles.adminInitial} maxFontSizeMultiplier={1.15}>
                {adminProfile.initials}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={styles.adminName}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                maxFontSizeMultiplier={1.15}
              >
                {adminProfile.name}
              </Text>
              <Text
                style={styles.adminRole}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                {adminProfile.role} · {adminProfile.phone}
              </Text>
              <View style={styles.adminCourtRow}>
                <Crown size={12} color={colors.saffron} strokeWidth={2.4} />
                <Text
                  style={[styles.adminCourt, { flexShrink: 1 }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {courtSettings.courtName}
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color={colors.white} />
          </Pressable>

          {/* 3-Column Facility / Hours / Price Strip */}
          <Card style={styles.courtSpecStrip}>
            <View style={styles.specItem}>
              <LayoutGrid size={17} color={colors.red} strokeWidth={2.2} style={{ marginBottom: 4 }} />
              <Text style={styles.specVal} maxFontSizeMultiplier={1.15}>
                {courtSettings.courtCount} Court
              </Text>
              <Text style={styles.specLbl} maxFontSizeMultiplier={1.15}>
                Facility
              </Text>
            </View>
            <View style={styles.specDiv} />
            <View style={[styles.specItem, { flex: 1.45 }]}>
              <Clock3 size={17} color={colors.red} strokeWidth={2.2} style={{ marginBottom: 4 }} />
              <Text
                style={styles.specVal}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                maxFontSizeMultiplier={1.15}
              >
                {courtSettings.openingTime} – {courtSettings.closingTime}
              </Text>
              <Text style={styles.specLbl} maxFontSizeMultiplier={1.15}>
                Hours
              </Text>
            </View>
            <View style={styles.specDiv} />
            <View style={styles.specItem}>
              <IndianRupee size={17} color={colors.red} strokeWidth={2.3} style={{ marginBottom: 4 }} />
              <Text style={styles.specVal} maxFontSizeMultiplier={1.15}>
                ₹{courtSettings.pricePerHour}/hr
              </Text>
              <Text style={styles.specLbl} maxFontSizeMultiplier={1.15}>
                {courtSettings.slotDuration}
              </Text>
            </View>
          </Card>

          {/* Operations & Insights */}
          <View style={styles.moreSectionHead}>
            <View style={styles.moreSectionLeft}>
              <View style={styles.moreRedBar} />
              <Text style={styles.moreSectionTitle}>Operations & Insights</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('Reports')}
              hitSlop={8}
              style={styles.moreViewAllRow}
            >
              <Text style={styles.moreViewAllText}>View All</Text>
              <ArrowRight size={14} color={colors.red} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View style={styles.moreCardsList}>
            <MoreMenuRowCard
              icon={UsersRound}
              iconBg={colors.lightRed}
              iconColor={colors.red}
              label="Players & Monthly Passes"
              subtitle={`${customers.length} players · ${activePassesCount} active passes`}
              onPress={() => navigation.navigate('Customers')}
            />
            <MoreMenuRowCard
              icon={FileBarChart}
              iconBg="#E0E7FF"
              iconColor="#3730A3"
              label="Reports, Expenses & CSV"
              subtitle="Revenue charts, court expenses & ledger export"
              onPress={() => navigation.navigate('Reports')}
            />
            <MoreMenuRowCard
              icon={Bell}
              iconBg="#FEF3C7"
              iconColor="#D97706"
              label="Notifications"
              subtitle="New bookings, payments & cancellations"
              onPress={() => navigation.navigate('Notifications')}
              badgeText={unread > 0 ? `${unread} new` : undefined}
            />
          </View>

          {/* Account & Configuration */}
          <View style={styles.moreSectionHead}>
            <View style={styles.moreSectionLeft}>
              <View style={styles.moreRedBar} />
              <Text style={styles.moreSectionTitle}>Account & Configuration</Text>
            </View>
          </View>

          <View style={styles.moreCardsList}>
            <MoreMenuRowCard
              icon={UserRound}
              iconBg="#DBEAFE"
              iconColor="#1D4ED8"
              label="Admin Profile"
              subtitle="Edit personal info & password"
              onPress={() => navigation.navigate('Profile')}
            />
            <MoreMenuRowCard
              icon={SlidersHorizontal}
              iconBg={colors.successSoft}
              iconColor={colors.success}
              label="Settings"
              subtitle="Court timings, pricing & alert preferences"
              onPress={() => navigation.navigate('Settings')}
            />
          </View>

          <Button
            title="Logout"
            icon={LogOut}
            variant="danger"
            onPress={async () => {
              await logoutAdmin();
              resetToLoginScreen(navigation);
            }}
            style={{ marginTop: 20 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function NotificationsScreen({ navigation }) {
  const {
    notifications,
    markNotification,
    markAllNotifications,
    syncWithBackend,
    syncing,
  } = useApp();
  const [filter, setFilter] = useState('All');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(
    () =>
      notifications.filter((n) => {
        if (filter === 'All') return true;
        if (filter === 'Unread') return !n.read;
        if (filter === 'New Bookings') return n.type === 'booking';
        if (filter === 'Payments') return n.type === 'payment';
        if (filter === 'Cancellations') return n.type === 'cancellation';
        return true;
      }),
    [notifications, filter],
  );

  const getVisuals = (type) => {
    switch (type) {
      case 'payment':
        return { Icon: IndianRupee, color: colors.success, bg: colors.successSoft };
      case 'cancellation':
        return { Icon: XCircle, color: colors.danger, bg: colors.dangerSoft };
      case 'upcoming':
        return { Icon: Clock3, color: '#B45309', bg: colors.warningSoft };
      default:
        return { Icon: CalendarDays, color: colors.red, bg: colors.lightRed };
    }
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Notifications"
          subtitle={`${unreadCount} unread · ${notifications.length} total`}
          back
          navigation={navigation}
          action={
            unreadCount > 0 ? (
              <Pressable onPress={markAllNotifications} style={styles.markAllBtn}>
                <Text style={styles.markAllText}>Mark all read</Text>
              </Pressable>
            ) : null
          }
        />
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {['All', 'Unread', 'New Bookings', 'Payments', 'Cancellations'].map((tab) => (
          <Chip
            key={tab}
            label={tab}
            active={filter === tab}
            onPress={() => setFilter(tab)}
          />
        ))}
      </ScrollView>

      {filtered.length ? (
        filtered.map((item) => {
          const { Icon, color, bg } = getVisuals(item.type);
          const timeDisplay =
            item.bookingTime ||
            (item.startTime && item.endTime ? `${item.startTime} - ${item.endTime}` : item.startTime || '');
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                markNotification(item.id);
                if (item.bookingId) {
                  navigation.navigate('BookingDetails', { id: item.bookingId });
                }
              }}
              style={({ pressed }) => [
                styles.notifCard,
                !item.read && styles.notifUnread,
                pressed && { opacity: 0.88 },
              ]}
            >
              <View style={[styles.notifIcon, { backgroundColor: bg }]}>
                <Icon size={19} color={color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.notifHead}>
                  <Text style={styles.notifTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={styles.notifStatusRow}>
                    <View
                      style={[
                        styles.notifReadPill,
                        { backgroundColor: item.read ? '#EEF1F6' : '#FFF2D9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.notifReadText,
                          { color: item.read ? colors.muted : '#B45309' },
                        ]}
                      >
                        {item.read ? 'Read' : 'Unread'}
                      </Text>
                    </View>
                    {!item.read ? <View style={styles.unreadDot} /> : null}
                  </View>
                </View>

                {item.customerName || item.bookingDate || timeDisplay ? (
                  <View style={styles.notifMetaChips}>
                    {item.customerName ? (
                      <View style={styles.notifMetaTag}>
                        <Text style={styles.notifMetaTagText} numberOfLines={1}>
                          {item.customerName}
                        </Text>
                      </View>
                    ) : null}
                    {item.bookingDate ? (
                      <View style={styles.notifMetaTag}>
                        <Text style={styles.notifMetaTagText}>
                          {item.bookingDate}{timeDisplay ? ` • ${timeDisplay}` : ''}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <Text style={styles.notifBody}>{item.body}</Text>

                <View style={styles.notifFooterRow}>
                  <Text style={styles.notifTime}>{item.time}</Text>
                  <View style={styles.notifActionsRow}>
                    {!item.read ? (
                      <Pressable
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          markNotification(item.id);
                        }}
                        style={styles.notifMarkOneBtn}
                      >
                        <Text style={styles.notifMarkOneText}>Mark read</Text>
                      </Pressable>
                    ) : null}
                    {item.bookingId ? (
                      <Text style={styles.notifOpenLink}>View Details →</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })
      ) : (
        <EmptyState
          title="No notifications in this category"
          body="Instant alerts for website bookings, cancellations, and payments appear here."
          actionLabel="Refresh"
          onAction={() => syncWithBackend({ silent: false })}
          loading={syncing}
        />
      )}
    </Screen>
  );
}

const getPrevMonthPrefix = (todayKey) => {
  const [y, m] = String(todayKey || '').split('-').map(Number);
  if (!y || !m) return '';
  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
};

const formatSignedCurrency = (value) => {
  const num = Number(value || 0);
  const abs = Math.abs(num).toLocaleString('en-IN');
  return num < 0 ? `-₹${abs}` : `₹${abs}`;
};

export function ReportsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isCompact = width < 375;
  const horizontalPad = width < 365 ? 12 : 16;
  const tabletMaxWidth = width >= 640 ? 640 : undefined;

  const { bookings, expenses, courtSettings, syncWithBackend, syncing } = useApp();
  const [period, setPeriod] = useState('Daily');
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const contentFade = useRef(new Animated.Value(0)).current;
  const contentY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(contentY, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [contentFade, contentY]);

  useEffect(() => {
    contentFade.setValue(0.7);
    Animated.timing(contentFade, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [period, contentFade]);

  const todayKey = toDateKey(0);
  const yesterdayKey = toDateKey(-1);
  const weekStartKey = toDateKey(-6);
  const prevWeekEndKey = toDateKey(-7);
  const prevWeekStartKey = toDateKey(-13);
  const monthPrefix = todayKey.slice(0, 7);
  const prevMonthPrefix = getPrevMonthPrefix(todayKey);

  const reportData = useMemo(() => {
    const inPeriod = (dateStr, mode, usePrevious = false) => {
      const d = String(dateStr || '');
      if (mode === 'Daily') {
        return d === (usePrevious ? yesterdayKey : todayKey);
      }
      if (mode === 'Weekly') {
        const start = usePrevious ? prevWeekStartKey : weekStartKey;
        const end = usePrevious ? prevWeekEndKey : todayKey;
        return d >= start && d <= end;
      }
      const prefix = usePrevious ? prevMonthPrefix : monthPrefix;
      return Boolean(prefix) && d.startsWith(prefix);
    };

    const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
    const periodBookings = activeBookings.filter((b) => inPeriod(b.date, period, false));
    const prevBookings = activeBookings.filter((b) => inPeriod(b.date, period, true));

    const periodExpenses = expenses.filter((e) => inPeriod(e.date, period, false));
    const prevExpensesList = expenses.filter((e) => inPeriod(e.date, period, true));

    const summarizeBookings = (list) => {
      const paidList = list.filter((b) => b.payment === 'Paid');
      const unpaidList = list.filter((b) => b.payment !== 'Paid');
      const cash = paidList
        .filter((b) => (b.method || 'Cash') === 'Cash')
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
      const online = paidList
        .filter((b) => b.method && b.method !== 'Cash')
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
      const revenue = cash + online;
      const pendingAmount = unpaidList.reduce((sum, b) => sum + Number(b.amount || 0), 0);
      return {
        totalBookings: list.length,
        revenue,
        cash,
        online,
        pendingAmount,
        pendingCount: unpaidList.length,
      };
    };

    const current = summarizeBookings(periodBookings);
    const previous = summarizeBookings(prevBookings);

    const totalExpenses = periodExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const prevExpenses = prevExpensesList.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const netProfit = current.revenue - totalExpenses;
    const prevProfit = previous.revenue - prevExpenses;

    const calcTrend = (currVal, prevVal, emptyLabel) => {
      if (prevVal > 0) {
        const pct = Math.round(((currVal - prevVal) / prevVal) * 100);
        return {
          hasDelta: true,
          pct,
          text: `${pct >= 0 ? '+' : ''}${pct}%`,
          sub: period === 'Daily' ? 'vs yesterday' : period === 'Weekly' ? 'vs prev 7d' : 'vs last month',
          isUp: pct >= 0,
        };
      }
      if (prevVal === 0 && currVal === 0) {
        return {
          hasDelta: true,
          pct: 0,
          text: '0%',
          sub: period === 'Daily' ? 'vs yesterday' : period === 'Weekly' ? 'vs prev 7d' : 'vs last month',
          isUp: true,
        };
      }
      return {
        hasDelta: false,
        pct: null,
        text: emptyLabel,
        sub: period === 'Daily' ? 'Today' : period === 'Weekly' ? 'Last 7 days' : 'This month',
        isUp: currVal >= 0,
      };
    };

    const dateRangeLabel =
      period === 'Daily'
        ? todayKey
        : period === 'Weekly'
          ? `${weekStartKey} to ${todayKey}`
          : monthPrefix;

    return {
      periodBookings,
      periodExpenses,
      dateRangeLabel,
      totalBookings: current.totalBookings,
      totalRevenue: current.revenue,
      totalExpenses,
      netProfit,
      cashCollection: current.cash,
      onlineCollection: current.online,
      pendingAmount: current.pendingAmount,
      pendingCount: current.pendingCount,
      revTrend: calcTrend(current.revenue, previous.revenue, 'Active'),
      expTrend: calcTrend(totalExpenses, prevExpenses, 'Logged'),
      profitTrend:
        prevProfit !== 0
          ? calcTrend(netProfit, prevProfit, 'Net')
          : current.revenue > 0
            ? {
                hasDelta: true,
                pct: Math.round((netProfit / current.revenue) * 100),
                text: `${Math.round((netProfit / current.revenue) * 100)}%`,
                sub: 'margin',
                isUp: netProfit >= 0,
              }
            : calcTrend(netProfit, 0, 'Net'),
    };
  }, [
    bookings,
    expenses,
    period,
    todayKey,
    yesterdayKey,
    weekStartKey,
    prevWeekStartKey,
    prevWeekEndKey,
    monthPrefix,
    prevMonthPrefix,
  ]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MoreHome');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setError('');
    try {
      const res = await syncWithBackend({ silent: true });
      if (res && res.ok === false && res.error) {
        setError(res.error);
      }
    } catch {
      setError('Could not refresh records from server.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    setError('');
    setFeedback('');

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Report Summary', `${courtSettings.courtName || 'Jai Shivaray Kelivanam'} (${period})`],
      ['Period Range', reportData.dateRangeLabel],
      ['Total Revenue (INR)', reportData.totalRevenue],
      ['Total Expenses (INR)', reportData.totalExpenses],
      ['Net Profit (INR)', reportData.netProfit],
      ['Total Bookings', reportData.totalBookings],
      ['Cash Collection (INR)', reportData.cashCollection],
      ['Online / QR Collection (INR)', reportData.onlineCollection],
      ['Pending Payments (INR)', reportData.pendingAmount],
      ['Pending Bookings Count', reportData.pendingCount],
      [],
      ['Record Type', 'ID', 'Date', 'Slot / Category', 'Customer / Title', 'Status', 'Payment Method', 'Amount (INR)'],
      ...reportData.periodBookings.map((b) => [
        'Booking',
        b.id,
        b.date,
        b.time,
        b.customer,
        `${b.status} / ${b.payment}`,
        b.payment === 'Paid' ? b.method || 'Cash' : 'Pending',
        Number(b.amount || 0),
      ]),
      ...reportData.periodExpenses.map((e) => [
        'Expense',
        e.id,
        e.date,
        e.category || 'Court Expense',
        e.title,
        'Recorded',
        'Outflow',
        -Math.abs(Number(e.amount || 0)),
      ]),
    ];

    const csv = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
    const filename = `jsk-${period.toLowerCase()}-report-${todayKey}.csv`;

    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setFeedback(`${period} report CSV downloaded.`);
        return;
      }
      await Share.share({
        title: `${courtSettings.shortName || 'Jai Shivaray'} ${period} Report`,
        message: csv,
      });
      setFeedback(`${period} report CSV prepared for sharing.`);
    } catch {
      setError('Could not export report CSV. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.profileSafe} edges={['top']}>
      {/* Compact Navy Blue Header matching App Design System */}
      <View style={styles.profileHeader}>
        <ProfileHeaderArtwork compact={isCompact} />

        <View style={[styles.profileHeaderRow, { paddingHorizontal: horizontalPad }]}>
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.profileBackBtn,
              isCompact && { width: 38, height: 38, borderRadius: 11 },
              pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
            ]}
            accessibilityLabel="Go back"
            hitSlop={6}
          >
            <ArrowLeft size={isCompact ? 18 : 20} color="#FFFFFF" strokeWidth={2.5} />
          </Pressable>

          <View style={styles.profileHeaderTitles}>
            <Text
              style={[styles.profileHeaderTitle, isCompact && { fontSize: 19 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              Reports & Analytics
            </Text>
            <Text
              style={[styles.profileHeaderSub, isCompact && { fontSize: 12 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {courtSettings.shortName || 'Jai Shivaray Kelivanam'}
            </Text>
          </View>
        </View>

        <View style={styles.profileHeaderAccentBar} />
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: '#F4F6FC' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || syncing}
            onRefresh={handleRefresh}
            tintColor="#E51E2A"
            colors={['#E51E2A']}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: horizontalPad,
          paddingTop: 14,
          paddingBottom: 28,
          maxWidth: tabletMaxWidth,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
        {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

        {/* Date Filter Tabs: ONLY Daily, Weekly, Monthly */}
        <View style={styles.repFilterRow}>
          {['Daily', 'Weekly', 'Monthly'].map((opt) => {
            const active = period === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setPeriod(opt)}
                style={({ pressed }) => [
                  styles.repFilterBtn,
                  active && styles.repFilterBtnActive,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
              >
                <CalendarDays
                  size={isCompact ? 14 : 15}
                  color={active ? '#FFFFFF' : '#10234A'}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.repFilterText,
                    active && styles.repFilterTextActive,
                    isCompact && { fontSize: 12.5 },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.12}
                >
                  {opt}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {refreshing ? (
          <View style={styles.repLoadingBar}>
            <ActivityIndicator size="small" color="#E51E2A" />
            <Text style={styles.repLoadingText}>Syncing latest bookings & expenses...</Text>
          </View>
        ) : null}

        <Animated.View
          style={{
            opacity: contentFade,
            transform: [{ translateY: contentY }],
          }}
        >
          {/* Revenue Summary: Total Revenue, Total Expenses, Net Profit */}
          <View style={styles.repSummaryStack}>
            {/* 1. Total Revenue */}
            <View style={styles.repSummaryCard}>
              <View style={[styles.repSummaryIconCircle, { backgroundColor: '#10234A' }]}>
                <IndianRupee size={22} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <View style={styles.repSummaryCenter}>
                <Text style={styles.repSummaryLabel} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  Total Revenue
                </Text>
                <Text
                  style={[styles.repSummaryAmount, isCompact && { fontSize: 21 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  maxFontSizeMultiplier={1.15}
                >
                  ₹{reportData.totalRevenue.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.repSummaryDivider} />
              <View style={styles.repTrendCol}>
                <View
                  style={[
                    styles.repTrendPill,
                    { backgroundColor: reportData.revTrend.isUp ? '#E6F9ED' : '#FEE2E2' },
                  ]}
                >
                  {reportData.revTrend.isUp ? (
                    <TrendingUp size={12} color="#16A34A" strokeWidth={2.5} />
                  ) : (
                    <TrendingDown size={12} color="#E51E2A" strokeWidth={2.5} />
                  )}
                  <Text
                    style={[
                      styles.repTrendPct,
                      { color: reportData.revTrend.isUp ? '#16A34A' : '#E51E2A' },
                    ]}
                    numberOfLines={1}
                  >
                    {reportData.revTrend.text}
                  </Text>
                </View>
                <Text style={styles.repTrendSub} numberOfLines={1}>
                  {reportData.revTrend.sub}
                </Text>
              </View>
            </View>

            {/* 2. Total Expenses */}
            <View style={styles.repSummaryCard}>
              <View style={[styles.repSummaryIconCircle, { backgroundColor: '#E51E2A' }]}>
                <Wallet size={21} color="#FFFFFF" strokeWidth={2.2} />
              </View>
              <View style={styles.repSummaryCenter}>
                <Text style={styles.repSummaryLabel} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  Total Expenses
                </Text>
                <Text
                  style={[styles.repSummaryAmount, isCompact && { fontSize: 21 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  maxFontSizeMultiplier={1.15}
                >
                  ₹{reportData.totalExpenses.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.repSummaryDivider} />
              <View style={styles.repTrendCol}>
                <View
                  style={[
                    styles.repTrendPill,
                    {
                      backgroundColor:
                        reportData.expTrend.hasDelta && reportData.expTrend.pct > 0
                          ? '#FEE2E2'
                          : '#FEF2F2',
                    },
                  ]}
                >
                  {reportData.expTrend.pct !== null && reportData.expTrend.pct < 0 ? (
                    <TrendingDown size={12} color="#16A34A" strokeWidth={2.5} />
                  ) : (
                    <TrendingUp size={12} color="#E51E2A" strokeWidth={2.5} />
                  )}
                  <Text
                    style={[
                      styles.repTrendPct,
                      {
                        color:
                          reportData.expTrend.pct !== null && reportData.expTrend.pct < 0
                            ? '#16A34A'
                            : '#E51E2A',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {reportData.expTrend.text}
                  </Text>
                </View>
                <Text style={styles.repTrendSub} numberOfLines={1}>
                  {reportData.expTrend.sub}
                </Text>
              </View>
            </View>

            {/* 3. Net Profit */}
            <View style={styles.repSummaryCard}>
              <View
                style={[
                  styles.repSummaryIconCircle,
                  {
                    backgroundColor: reportData.netProfit >= 0 ? '#DCFCE7' : '#FEE2E2',
                  },
                ]}
              >
                {reportData.netProfit >= 0 ? (
                  <TrendingUp size={22} color="#16A34A" strokeWidth={2.4} />
                ) : (
                  <TrendingDown size={22} color="#E51E2A" strokeWidth={2.4} />
                )}
              </View>
              <View style={styles.repSummaryCenter}>
                <Text style={styles.repSummaryLabel} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  Net Profit
                </Text>
                <Text
                  style={[
                    styles.repSummaryAmount,
                    isCompact && { fontSize: 21 },
                    { color: reportData.netProfit >= 0 ? '#16A34A' : '#E51E2A' },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  maxFontSizeMultiplier={1.15}
                >
                  {formatSignedCurrency(reportData.netProfit)}
                </Text>
              </View>
              <View style={styles.repSummaryDivider} />
              <View style={styles.repTrendCol}>
                <View
                  style={[
                    styles.repTrendPill,
                    { backgroundColor: reportData.profitTrend.isUp ? '#E6F9ED' : '#FEE2E2' },
                  ]}
                >
                  {reportData.profitTrend.isUp ? (
                    <TrendingUp size={12} color="#16A34A" strokeWidth={2.5} />
                  ) : (
                    <TrendingDown size={12} color="#E51E2A" strokeWidth={2.5} />
                  )}
                  <Text
                    style={[
                      styles.repTrendPct,
                      { color: reportData.profitTrend.isUp ? '#16A34A' : '#E51E2A' },
                    ]}
                    numberOfLines={1}
                  >
                    {reportData.profitTrend.text}
                  </Text>
                </View>
                <Text style={styles.repTrendSub} numberOfLines={1}>
                  {reportData.profitTrend.sub}
                </Text>
              </View>
            </View>
          </View>

          {/* Business Overview: 2-Column Grid of 4 Simple Cards */}
          <View style={styles.repGrid}>
            <View style={styles.repGridCard}>
              <View style={[styles.repGridIconCircle, { backgroundColor: '#EEF2FF' }]}>
                <CalendarDays size={20} color="#10234A" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.repGridLabel} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                  Total Bookings
                </Text>
                <Text
                  style={[styles.repGridVal, isCompact && { fontSize: 18 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {reportData.totalBookings}
                </Text>
              </View>
            </View>

            <View style={styles.repGridCard}>
              <View style={[styles.repGridIconCircle, { backgroundColor: '#EEF2FF' }]}>
                <Wallet size={20} color="#10234A" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.repGridLabel} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                  Cash Collection
                </Text>
                <Text
                  style={[styles.repGridVal, isCompact && { fontSize: 18 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  ₹{reportData.cashCollection.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={styles.repGridCard}>
              <View style={[styles.repGridIconCircle, { backgroundColor: '#E7F0FF' }]}>
                <QrCode size={20} color="#1D4ED8" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.repGridLabel} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                  Online / QR Collection
                </Text>
                <Text
                  style={[styles.repGridVal, isCompact && { fontSize: 18 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  ₹{reportData.onlineCollection.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={styles.repGridCard}>
              <View style={[styles.repGridIconCircle, { backgroundColor: '#FFF2D9' }]}>
                <Clock3 size={20} color="#D97706" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.repGridLabel} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                  Pending Payments
                </Text>
                <Text
                  style={[styles.repGridVal, isCompact && { fontSize: 18 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  ₹{reportData.pendingAmount.toLocaleString('en-IN')}
                </Text>
                {reportData.pendingCount > 0 ? (
                  <Text style={styles.repPendingCount} numberOfLines={1}>
                    {reportData.pendingCount} unpaid
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {/* Export Report (CSV) Action Card */}
          <Pressable
            onPress={handleExportCsv}
            disabled={exporting}
            style={({ pressed }) => [
              styles.repExportCard,
              pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
            ]}
          >
            <View style={styles.repExportIconWrap}>
              {exporting ? (
                <ActivityIndicator size="small" color="#10234A" />
              ) : (
                <FileSpreadsheet size={20} color="#10234A" strokeWidth={2.2} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.repExportText} numberOfLines={1}>
                Export Report (CSV)
              </Text>
            </View>
            <View style={styles.repExportPeriodBadge}>
              <Text style={styles.repExportPeriodText}>{period}</Text>
            </View>
            <ChevronRight size={20} color="#10234A" strokeWidth={2.3} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileHeaderArtwork({ compact = false }) {
  const w = compact ? 116 : 138;
  const h = compact ? 74 : 84;
  return (
    <View pointerEvents="none" style={styles.profileArtWrap}>
      <Svg width={w} height={h} viewBox="0 0 140 88" fill="none">
        <Defs>
          <SvgLinearGradient id="orangeArc" x1="0%" y1="100%" x2="100%" y2="0%">
            <SvgStop offset="0%" stopColor="#FF941F" stopOpacity="0.15" />
            <SvgStop offset="55%" stopColor="#FF941F" stopOpacity="0.92" />
            <SvgStop offset="100%" stopColor="#FFB85C" stopOpacity="1" />
          </SvgLinearGradient>
          <SvgLinearGradient id="spotBeam" x1="50%" y1="0%" x2="50%" y2="100%">
            <SvgStop offset="0%" stopColor="#60A5FA" stopOpacity="0.32" />
            <SvgStop offset="100%" stopColor="#10234A" stopOpacity="0" />
          </SvgLinearGradient>
        </Defs>

        {/* Subtle Stadium Overhead Spotlight Glows */}
        <SvgPath d="M22 0 L48 0 L62 66 L6 66 Z" fill="url(#spotBeam)" />
        <SvgPath d="M88 0 L118 0 L132 66 L72 66 Z" fill="url(#spotBeam)" />
        <SvgCircle cx="35" cy="7" r="3" fill="#93C5FD" fillOpacity="0.65" />
        <SvgCircle cx="103" cy="7" r="3" fill="#93C5FD" fillOpacity="0.65" />

        {/* Orange Curved Accent Speed Trails */}
        <SvgPath
          d="M12 72 C52 66, 98 44, 128 16 C96 50, 52 72, 12 77 Z"
          fill="url(#orangeArc)"
        />
        <SvgPath
          d="M28 80 C68 74, 110 52, 136 26 C108 58, 68 80, 28 84 Z"
          fill="#FF941F"
          fillOpacity="0.72"
        />

        {/* Tilted White Badminton Shuttlecock */}
        <SvgG transform="translate(88, 12) rotate(36)">
          <SvgPath d="M8 22 L1 3 L7 5 L12 2 L17 5 L23 3 L16 22 Z" fill="#FFFFFF" />
          <SvgPath d="M7 13 L17 13" stroke="#10234A" strokeWidth="1" strokeOpacity="0.35" />
          <SvgLine x1="9" y1="21" x2="5" y2="5" stroke="#10234A" strokeWidth="0.9" strokeOpacity="0.3" />
          <SvgLine x1="12" y1="21" x2="12" y2="3" stroke="#10234A" strokeWidth="0.9" strokeOpacity="0.3" />
          <SvgLine x1="15" y1="21" x2="19" y2="5" stroke="#10234A" strokeWidth="0.9" strokeOpacity="0.3" />
          <SvgPath d="M7.5 21 L16.5 21 L15.5 25 L8.5 25 Z" fill="#E51E2A" />
          <SvgCircle cx="12" cy="28" r="4.6" fill="#FFFFFF" />
        </SvgG>
      </Svg>
    </View>
  );
}

export function ProfileScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isCompact = width < 375;
  const horizontalPad = width < 365 ? 12 : 16;
  const tabletMaxWidth = width >= 640 ? 640 : undefined;

  const { adminProfile, courtSettings, updateAdminProfile, logoutAdmin } = useApp();
  const [name, setName] = useState(adminProfile.name || '');
  const [phone, setPhone] = useState(adminProfile.phone || '');
  const [editing, setEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Lightweight card entrance & interactive press animations
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroY = useRef(new Animated.Value(12)).current;
  const infoFade = useRef(new Animated.Value(0)).current;
  const infoY = useRef(new Animated.Value(14)).current;
  const secFade = useRef(new Animated.Value(0)).current;
  const secY = useRef(new Animated.Value(16)).current;
  const logoutFade = useRef(new Animated.Value(0)).current;
  const logoutScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setName(adminProfile.name || '');
    setPhone(adminProfile.phone || '');
  }, [adminProfile.name, adminProfile.phone]);

  useEffect(() => {
    Animated.stagger(65, [
      Animated.parallel([
        Animated.timing(heroFade, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(heroY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.parallel([
        Animated.timing(infoFade, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(infoY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.parallel([
        Animated.timing(secFade, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(secY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.timing(logoutFade, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [heroFade, heroY, infoFade, infoY, secFade, secY, logoutFade]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MoreHome');
    }
  };

  const toggleEdit = () => {
    setError('');
    setFeedback('');
    if (editing) {
      setName(adminProfile.name || '');
      setPhone(adminProfile.phone || '');
      setEditing(false);
    } else {
      setEditing(true);
    }
  };

  const saveProfile = async () => {
    const cleanName = String(name || '').trim();
    const digits = String(phone || '').replace(/\D/g, '');
    if (!cleanName || cleanName.length < 2) {
      setError('Please enter a valid full name.');
      return;
    }
    if (digits.length < 10 || digits.length > 13) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSavingProfile(true);
    setError('');
    try {
      const res = await updateAdminProfile({ name: cleanName, phone: String(phone).trim() });
      if (res?.error) {
        setError(res.error);
        return;
      }
      setEditing(false);
      setFeedback('Admin profile updated successfully.');
    } finally {
      setSavingProfile(false);
    }
  };

  const confirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutAdmin();
      setLogoutModalOpen(false);
      resetToLoginScreen(navigation);
    } finally {
      setLoggingOut(false);
    }
  };

  const pressLogoutIn = () => {
    Animated.spring(logoutScale, {
      toValue: 0.98,
      useNativeDriver: USE_NATIVE_DRIVER,
      speed: 28,
    }).start();
  };

  const pressLogoutOut = () => {
    Animated.spring(logoutScale, {
      toValue: 1,
      useNativeDriver: USE_NATIVE_DRIVER,
      speed: 24,
    }).start();
  };

  return (
    <SafeAreaView style={styles.profileSafe} edges={['top']}>
      {/* Compact Premium Navy Blue Header */}
      <View style={styles.profileHeader}>
        <ProfileHeaderArtwork compact={isCompact} />

        <View style={[styles.profileHeaderRow, { paddingHorizontal: horizontalPad }]}>
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.profileBackBtn,
              isCompact && { width: 38, height: 38, borderRadius: 11 },
              pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
            ]}
            accessibilityLabel="Go back"
            hitSlop={6}
          >
            <ArrowLeft size={isCompact ? 18 : 20} color="#FFFFFF" strokeWidth={2.5} />
          </Pressable>

          <View style={styles.profileHeaderTitles}>
            <Text
              style={[styles.profileHeaderTitle, isCompact && { fontSize: 19 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              Admin Profile
            </Text>
            <Text
              style={[styles.profileHeaderSub, isCompact && { fontSize: 12 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              Account & Security Details
            </Text>
          </View>
        </View>

        <View style={styles.profileHeaderAccentBar} />
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: '#F3F5FC' }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: horizontalPad,
          paddingTop: 14,
          paddingBottom: 28,
          maxWidth: tabletMaxWidth,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
        {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

        {/* Premium Profile Hero Card */}
        <Animated.View
          style={{
            opacity: heroFade,
            transform: [{ translateY: heroY }],
          }}
        >
          <View style={styles.heroProfileCard}>
            {/* Subtle Corner Decorative Shapes */}
            <View pointerEvents="none" style={styles.cornerRedTopLeft} />
            <View pointerEvents="none" style={styles.cornerNavyTopLeft} />
            <View pointerEvents="none" style={styles.cornerRedBottomRight} />
            <View pointerEvents="none" style={styles.cornerNavyBottomRight} />

            {/* Top-Right Edit Profile Pill */}
            <Pressable
              onPress={toggleEdit}
              style={({ pressed }) => [
                styles.heroEditBtn,
                editing && styles.heroEditBtnActive,
                pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
              ]}
              accessibilityLabel={editing ? 'Cancel editing' : 'Edit profile'}
            >
              <Edit3 size={13} color={editing ? '#E51E2A' : '#10234A'} strokeWidth={2.4} />
              <Text style={[styles.heroEditText, editing && { color: '#E51E2A' }]}>
                {editing ? 'Cancel' : 'Edit'}
              </Text>
            </Pressable>

            {/* Circular Red Avatar with White Initials + Navy Shield Badge */}
            <View style={[styles.heroAvatarRing, isCompact && { width: 82, height: 82, borderRadius: 41 }]}>
              <View style={[styles.heroAvatarCircle, isCompact && { width: 70, height: 70, borderRadius: 35 }]}>
                <Text
                  style={[styles.heroAvatarInitials, isCompact && { fontSize: 24 }]}
                  maxFontSizeMultiplier={1.15}
                >
                  {adminProfile.initials || 'CM'}
                </Text>
              </View>
              <View style={styles.heroShieldBadge}>
                <ShieldCheck size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            </View>

            <Text
              style={[styles.heroAdminName, isCompact && { fontSize: 18 }]}
              numberOfLines={2}
              maxFontSizeMultiplier={1.15}
            >
              {adminProfile.name || 'Chetan Mangal Patil'}
            </Text>
            <Text style={styles.heroAdminRole} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {adminProfile.role || 'Court Administrator'}
            </Text>

            <View style={styles.accessBadgePill}>
              <View style={styles.accessCheckDot}>
                <CheckCircle2 size={13} color="#FFFFFF" strokeWidth={2.6} />
              </View>
              <Text
                style={[styles.accessBadgeText, isCompact && { fontSize: 11 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                maxFontSizeMultiplier={1.12}
              >
                Full Court Access • Active since {adminProfile.since || 'Dec 2026'}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Personal Information Card */}
        <Animated.View
          style={{
            opacity: infoFade,
            transform: [{ translateY: infoY }],
            marginTop: 14,
          }}
        >
          <View style={styles.sectionWhiteCard}>
            <View style={styles.cardSectionHead}>
              <View style={styles.navyCircleBadge}>
                <UserRound size={15} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <Text style={styles.cardSectionTitle}>Personal Information</Text>
            </View>

            {editing ? (
              <View style={{ marginTop: 12 }}>
                <Input
                  label="Full Name"
                  icon={UserRound}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter admin full name"
                />
                <Input
                  label="Mobile Number"
                  icon={Phone}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="10-digit mobile number"
                  maxLength={13}
                />
                <View style={styles.readonlyEmailBox}>
                  <Mail size={15} color="#64748B" strokeWidth={2} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.readonlyEmailLabel}>Admin Email (System ID)</Text>
                    <Text style={styles.readonlyEmailVal} numberOfLines={1}>
                      {adminProfile.email || 'admin@jaishivaray.in'}
                    </Text>
                  </View>
                </View>

                <View style={styles.editActionsRow}>
                  <Pressable
                    onPress={toggleEdit}
                    style={({ pressed }) => [styles.editCancelBtn, pressed && { opacity: 0.85 }]}
                    disabled={savingProfile}
                  >
                    <Text style={styles.editCancelText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={saveProfile}
                    style={({ pressed }) => [styles.editSaveBtn, pressed && { opacity: 0.88 }]}
                    disabled={savingProfile}
                  >
                    {savingProfile ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <CheckCircle2 size={16} color="#FFFFFF" strokeWidth={2.4} />
                        <Text style={styles.editSaveText}>Save Profile</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={{ marginTop: 4 }}>
                <View style={styles.infoRowItem}>
                  <View style={styles.infoRowLeft}>
                    <Phone size={16} color="#10234A" strokeWidth={2.2} />
                    <Text style={styles.infoRowLabel}>Mobile Number</Text>
                  </View>
                  <Text style={styles.infoRowValue} numberOfLines={1}>
                    {adminProfile.phone || '—'}
                  </Text>
                </View>

                <View style={styles.infoRowItem}>
                  <View style={styles.infoRowLeft}>
                    <Mail size={16} color="#10234A" strokeWidth={2.2} />
                    <Text style={styles.infoRowLabel}>Admin Email</Text>
                  </View>
                  <Text style={styles.infoRowValue} numberOfLines={1} ellipsizeMode="middle">
                    {adminProfile.email || 'admin@jaishivaray.in'}
                  </Text>
                </View>

                <View style={[styles.infoRowItem, { borderBottomWidth: 0, paddingBottom: 2 }]}>
                  <View style={styles.infoRowLeft}>
                    <UserRound size={16} color="#10234A" strokeWidth={2.2} />
                    <Text style={styles.infoRowLabel}>Full Name</Text>
                  </View>
                  <Text style={styles.infoRowValue} numberOfLines={1} ellipsizeMode="tail">
                    {adminProfile.name || '—'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Security & Application Card */}
        <Animated.View
          style={{
            opacity: secFade,
            transform: [{ translateY: secY }],
            marginTop: 14,
          }}
        >
          <View style={styles.sectionWhiteCard}>
            <View style={styles.cardSectionHead}>
              <View style={styles.navyCircleBadge}>
                <LockKeyhole size={14} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <Text style={styles.cardSectionTitle}>Security & Application</Text>
            </View>

            <View style={{ gap: 10, marginTop: 12 }}>
              <Pressable
                onPress={() => {
                  setError('');
                  setFeedback('');
                  navigation.navigate('ChangePassword');
                }}
                style={({ pressed }) => [
                  styles.secActionRow,
                  pressed && { backgroundColor: '#E9EFFD', transform: [{ scale: 0.99 }] },
                ]}
              >
                <View style={styles.secIconWrap}>
                  <KeyRound size={18} color="#10234A" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.secRowTitle}>Change Password</Text>
                  <Text style={styles.secRowSub} numberOfLines={1}>
                    Update your login password
                  </Text>
                </View>
                <ChevronRight size={18} color="#10234A" strokeWidth={2.2} />
              </Pressable>

              <Pressable
                onPress={() => setAboutOpen(true)}
                style={({ pressed }) => [
                  styles.secActionRow,
                  pressed && { backgroundColor: '#E9EFFD', transform: [{ scale: 0.99 }] },
                ]}
              >
                <View style={styles.secIconWrap}>
                  <Info size={18} color="#10234A" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.secRowTitle}>About Application</Text>
                  <Text style={styles.secRowSub} numberOfLines={1}>
                    {courtSettings.shortName || 'Jai Shivaray Kelivanam'} Admin • v{APP_VERSION}
                  </Text>
                </View>
                <ChevronRight size={18} color="#10234A" strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>
        </Animated.View>

        {/* Premium Logout Card */}
        <Animated.View
          style={{
            opacity: logoutFade,
            transform: [{ scale: logoutScale }],
            marginTop: 14,
          }}
        >
          <Pressable
            onPress={() => setLogoutModalOpen(true)}
            onPressIn={pressLogoutIn}
            onPressOut={pressLogoutOut}
            style={({ pressed }) => [styles.logoutCardBtn, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.logoutIconBox}>
              <LogOut size={19} color="#E51E2A" strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.logoutCardTitle}>Logout</Text>
              <Text style={styles.logoutCardSub} numberOfLines={1}>
                Sign out from admin account
              </Text>
            </View>
            <ChevronRight size={19} color="#E51E2A" strokeWidth={2.4} />
          </Pressable>
        </Animated.View>
      </ScrollView>

      {/* Logout Confirmation Dialog */}
      <Modal
        transparent
        visible={logoutModalOpen}
        animationType="fade"
        onRequestClose={() => !loggingOut && setLogoutModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmDialogCard}>
            <View style={styles.confirmDialogIcon}>
              <LogOut size={24} color="#E51E2A" strokeWidth={2.3} />
            </View>
            <Text style={styles.confirmDialogTitle}>Are you sure you want to logout?</Text>
            <Text style={styles.confirmDialogSub}>
              Only this device&apos;s active session and instant booking alerts will be signed out.
              Other logged-in admin devices remain active.
            </Text>

            <View style={styles.confirmDialogBtns}>
              <Pressable
                onPress={() => setLogoutModalOpen(false)}
                disabled={loggingOut}
                style={({ pressed }) => [
                  styles.dialogCancelBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={confirmLogout}
                disabled={loggingOut}
                style={({ pressed }) => [
                  styles.dialogConfirmBtn,
                  pressed && { opacity: 0.88 },
                ]}
              >
                {loggingOut ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <LogOut size={16} color="#FFFFFF" strokeWidth={2.3} />
                    <Text style={styles.dialogConfirmText}>Logout</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* About Application Modal */}
      <Modal
        transparent
        visible={aboutOpen}
        animationType="fade"
        onRequestClose={() => setAboutOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmDialogCard}>
            <View style={[styles.confirmDialogIcon, { backgroundColor: '#EFF4FF' }]}>
              <Info size={25} color="#10234A" strokeWidth={2.3} />
            </View>
            <Text style={styles.confirmDialogTitle}>About Application</Text>

            <View style={styles.aboutDetailList}>
              <View style={styles.aboutDetailRow}>
                <Text style={styles.aboutDetailKey}>Application Name</Text>
                <Text style={styles.aboutDetailVal}>Jai Shivaray Kelivanam Admin</Text>
              </View>
              <View style={styles.aboutDetailRow}>
                <Text style={styles.aboutDetailKey}>Application Version</Text>
                <Text style={styles.aboutDetailVal}>v{APP_VERSION}</Text>
              </View>
              <View style={styles.aboutDetailRow}>
                <Text style={styles.aboutDetailKey}>Court Setup</Text>
                <Text style={styles.aboutDetailVal}>
                  1 Court • {courtSettings.openingTime} – {courtSettings.closingTime}
                </Text>
              </View>
              <View style={styles.aboutDetailRow}>
                <Text style={styles.aboutDetailKey}>Developer</Text>
                <Text style={styles.aboutDetailVal}>Jai Shivaray Sports Platform</Text>
              </View>
              <View style={[styles.aboutDetailRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.aboutDetailKey}>Copyright</Text>
                <Text style={styles.aboutDetailVal}>© 2026 Jai Shivaray Kelivanam</Text>
              </View>
            </View>

            <Button
              title="Close"
              onPress={() => setAboutOpen(false)}
              style={{ width: '100%', marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function ChangePasswordScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isCompact = width < 375;
  const horizontalPad = width < 365 ? 12 : 16;
  const tabletMaxWidth = width >= 640 ? 640 : undefined;

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleUpdatePassword = async () => {
    setError('');
    setFeedback('');

    if (!currentPass) {
      setError('Please enter your current password.');
      return;
    }
    if (!newPass || newPass.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPass === currentPass) {
      setError('New password must be different from your current password.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRemoteToken(getAuthToken())) {
        try {
          await api.changePassword(currentPass, newPass);
        } catch (err) {
          if (err?.status && err.status < 500) {
            setError(err.message);
            return;
          }
        }
      }
      const localRes = await changeOfflinePassword(currentPass, newPass);
      if (localRes?.error && !isRemoteToken(getAuthToken())) {
        setError(localRes.error);
        return;
      }

      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setFeedback('Admin password updated successfully.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.profileSafe} edges={['top']}>
      <View style={styles.profileHeader}>
        <ProfileHeaderArtwork compact={isCompact} />
        <View style={[styles.profileHeaderRow, { paddingHorizontal: horizontalPad }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [
              styles.profileBackBtn,
              isCompact && { width: 38, height: 38, borderRadius: 11 },
              pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
            ]}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={isCompact ? 18 : 20} color="#FFFFFF" strokeWidth={2.5} />
          </Pressable>
          <View style={styles.profileHeaderTitles}>
            <Text
              style={[styles.profileHeaderTitle, isCompact && { fontSize: 19 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              Change Password
            </Text>
            <Text
              style={[styles.profileHeaderSub, isCompact && { fontSize: 12 }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              Keep your admin account secure
            </Text>
          </View>
        </View>
        <View style={styles.profileHeaderAccentBar} />
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: '#F3F5FC' }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: horizontalPad,
          paddingTop: 16,
          paddingBottom: 28,
          maxWidth: tabletMaxWidth,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
        {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

        <View style={styles.sectionWhiteCard}>
          <View style={styles.cardSectionHead}>
            <View style={styles.navyCircleBadge}>
              <KeyRound size={15} color="#FFFFFF" strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSectionTitle}>Password Credentials</Text>
              <Text style={styles.secRowSub}>Use at least 6 characters for security</Text>
            </View>
          </View>

          <View style={{ gap: 14, marginTop: 16 }}>
            <View>
              <Text style={styles.pwdFieldLabel}>Current Password</Text>
              <View style={styles.pwdInputBox}>
                <LockKeyhole size={16} color="#64748B" strokeWidth={2.2} />
                <TextInput
                  style={styles.pwdInput}
                  value={currentPass}
                  onChangeText={setCurrentPass}
                  secureTextEntry={!showCurrent}
                  placeholder="Enter current password"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowCurrent((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel={showCurrent ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrent ? (
                    <EyeOff size={18} color="#64748B" />
                  ) : (
                    <Eye size={18} color="#64748B" />
                  )}
                </Pressable>
              </View>
            </View>

            <View>
              <Text style={styles.pwdFieldLabel}>New Password</Text>
              <View style={styles.pwdInputBox}>
                <KeyRound size={16} color="#64748B" strokeWidth={2.2} />
                <TextInput
                  style={styles.pwdInput}
                  value={newPass}
                  onChangeText={setNewPass}
                  secureTextEntry={!showNew}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowNew((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel={showNew ? 'Hide new password' : 'Show new password'}
                >
                  {showNew ? (
                    <EyeOff size={18} color="#64748B" />
                  ) : (
                    <Eye size={18} color="#64748B" />
                  )}
                </Pressable>
              </View>
            </View>

            <View>
              <Text style={styles.pwdFieldLabel}>Confirm New Password</Text>
              <View style={styles.pwdInputBox}>
                <ShieldCheck size={16} color="#64748B" strokeWidth={2.2} />
                <TextInput
                  style={styles.pwdInput}
                  value={confirmPass}
                  onChangeText={setConfirmPass}
                  secureTextEntry={!showConfirm}
                  placeholder="Re-enter new password"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowConfirm((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? (
                    <EyeOff size={18} color="#64748B" />
                  ) : (
                    <Eye size={18} color="#64748B" />
                  )}
                </Pressable>
              </View>
            </View>

            <Button
              title={submitting ? 'Updating Password...' : 'Update Password'}
              icon={CheckCircle2}
              loading={submitting}
              onPress={handleUpdatePassword}
              style={{ marginTop: 4 }}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function SettingsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const stackFields = width < 380;
  const {
    courtSettings,
    updateCourtSettings,
    notificationPrefs,
    setNotificationPrefs,
  } = useApp();

  const [courtName, setCourtName] = useState(courtSettings.courtName);
  const [opening, setOpening] = useState(courtSettings.openingTime);
  const [closing, setClosing] = useState(courtSettings.closingTime);
  const [duration, setDuration] = useState(courtSettings.slotDuration);
  const [price, setPrice] = useState(String(courtSettings.pricePerHour));
  const [upiId, setUpiId] = useState(courtSettings.upiId || 'jaishivaray@upi');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [helpModal, setHelpModal] = useState(false);
  const [waGuideModal, setWaGuideModal] = useState(false);

  const freeGreetingMessage = [
    `🏸 *Welcome to ${courtSettings.courtName}*`,
    'Thank you for messaging us! Here are our court details:',
    '',
    '🏟️ *Court:* 1 Premium Badminton Court',
    `⏰ *Timings:* ${courtSettings.openingTime} – ${courtSettings.closingTime} (Open Daily)`,
    `⏱️ *Slot Duration:* ${courtSettings.slotDuration}`,
    `💰 *Court Fee:* ₹${courtSettings.pricePerHour} per hour`,
    '💳 *Payment:* Pay at Court (Cash / Online QR)',
    `📍 *Address:* ${courtSettings.location}`,
    '',
    '📩 *How to Book Your Slot:*',
    'Please reply with your:',
    '1️⃣ *Full Name*',
    '2️⃣ *Date* (Today / Tomorrow)',
    '3️⃣ *Preferred 1-Hour Time* (e.g., 6 to 7 PM)',
    '',
    'We will check availability and confirm your booking shortly! 🙌',
  ].join('\n');

  const saveCourt = () => {
    const parsedPrice = Number(price);
    if (!courtName.trim() || !opening.trim() || !closing.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Enter valid court name, timings, and hourly price.');
      return;
    }
    updateCourtSettings({
      courtName: courtName.trim(),
      shortName: courtName.trim().split(' ').slice(0, 3).join(' '),
      openingTime: opening.trim(),
      closingTime: closing.trim(),
      slotDuration: duration.trim() || '1 Hour',
      pricePerHour: parsedPrice,
      upiId: upiId.trim() || 'jaishivaray@upi',
    });
    setError('');
    setFeedback('Court configuration saved across the app.');
  };

  const togglePref = (key) => {
    setNotificationPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Settings"
          subtitle="Court configuration & admin preferences"
          back
          navigation={navigation}
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
      {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

      <Text style={styles.group}>COURT CONFIGURATION</Text>
      <Card>
        <View style={[styles.courtFixedBadge, { flexWrap: 'wrap', gap: 8 }]}>
          <Text style={[styles.courtFixedText, { flexShrink: 1 }]} maxFontSizeMultiplier={1.15}>
            Active Facility: 1 Badminton Court
          </Text>
          <Badge value="Confirmed" />
        </View>

        <Input
          label="Court Name"
          icon={Building2}
          value={courtName}
          onChangeText={setCourtName}
        />
        <View style={[styles.twoFields, stackFields && { flexDirection: 'column', gap: 0 }]}>
          <Input
            label="Opening Time"
            icon={Clock3}
            value={opening}
            onChangeText={setOpening}
            containerStyle={stackFields ? undefined : { flex: 1 }}
          />
          <Input
            label="Closing Time"
            icon={Clock3}
            value={closing}
            onChangeText={setClosing}
            containerStyle={stackFields ? undefined : { flex: 1 }}
          />
        </View>
        <View style={[styles.twoFields, stackFields && { flexDirection: 'column', gap: 0 }]}>
          <Input
            label="Slot Duration"
            icon={CalendarDays}
            value={duration}
            onChangeText={setDuration}
            containerStyle={stackFields ? undefined : { flex: 1 }}
          />
          <Input
            label="Price / Hour (₹)"
            icon={IndianRupee}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            containerStyle={stackFields ? undefined : { flex: 1 }}
          />
        </View>
        <Input
          label="Court UPI ID (For Desk QR)"
          icon={QrCode}
          value={upiId}
          onChangeText={setUpiId}
          placeholder="e.g. jaishivaray@upi"
        />
        <Button title="Save Court Settings" icon={CheckCircle2} onPress={saveCourt} />
      </Card>

      <Text style={styles.group}>NOTIFICATION ALERTS</Text>
      <Card style={{ paddingVertical: 4 }}>
        {[
          {
            key: 'bookingAlerts',
            label: 'New Booking Alerts',
            sub: 'Notify when WhatsApp or Manual bookings arrive',
          },
          {
            key: 'paymentAlerts',
            label: 'Payment Collection Alerts',
            sub: 'Notify when Cash or Online / QR is recorded',
          },
          {
            key: 'cancellationAlerts',
            label: 'Cancellation Alerts',
            sub: 'Notify immediately when a slot is freed',
          },
          {
            key: 'dailyReport',
            label: 'Daily Closing Summary',
            sub: 'End-of-day revenue recap at 11:00 PM',
          },
        ].map((item, idx, arr) => (
          <View
            key={item.key}
            style={[styles.switchRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.switchTitle}>{item.label}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </View>
            <Switch
              value={notificationPrefs[item.key]}
              onValueChange={() => togglePref(item.key)}
              trackColor={{ false: '#DDE2EC', true: colors.redBorder }}
              thumbColor={notificationPrefs[item.key] ? colors.red : colors.white}
            />
          </View>
        ))}
      </Card>

      <Text style={styles.group}>APP PREFERENCES</Text>
      <Card style={styles.menuCard}>
        <MenuItem
          icon={MessageSquare}
          label="WhatsApp Setup (Without Card)"
          subtitle="Free Greeting message for WhatsApp Business App"
          onPress={() => setWaGuideModal(true)}
          color={colors.success}
        />
        <MenuItem
          icon={HelpCircle}
          label="Help & Support"
          subtitle="Court admin quick guide & contact"
          onPress={() => setHelpModal(true)}
          color={colors.darkRed}
          last
        />
      </Card>

      <Text style={styles.version}>
        {courtSettings.courtName} · Admin v1.0.0
      </Text>

      {/* Help Modal */}
      <Modal
        transparent
        visible={helpModal}
        animationType="fade"
        onRequestClose={() => setHelpModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.aboutIcon}>
              <HelpCircle size={26} color={colors.red} />
            </View>
            <Text style={styles.modalTitle}>Admin Quick Guide</Text>
            <Text style={styles.modalBody}>
              1. Bookings: Tap + New to add walk-in or WhatsApp bookings (₹300 / 1-hr slot).{'\n'}
              2. Slots: View 5 AM – 11 PM slots by day or week; tap any open slot to book or block.{'\n'}
              3. Payments: Players pay at the court; record Cash or Online / QR payments manually.
            </Text>
            <Button
              title="Got It"
              onPress={() => setHelpModal(false)}
              style={{ width: '100%', marginTop: 18 }}
            />
          </Card>
        </View>
      </Modal>

      {/* Free WhatsApp Business Greeting Setup Modal */}
      <Modal
        transparent
        visible={waGuideModal}
        animationType="fade"
        onRequestClose={() => setWaGuideModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>WhatsApp Auto-Info (No Card Needed)</Text>
            <Text style={[styles.modalBody, { marginTop: 8 }]}>
              Paste this in your phone’s free WhatsApp Business App → Settings → Business Tools →
              Greeting Message:
            </Text>
            <View
              style={{
                width: '100%',
                marginTop: 12,
                padding: 12,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text selectable style={{ color: colors.navy, fontSize: 12, lineHeight: 18 }}>
                {freeGreetingMessage}
              </Text>
            </View>
            <Button
              title="Close"
              onPress={() => setWaGuideModal(false)}
              style={{ width: '100%', marginTop: 16 }}
            />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  moreSafe: { flex: 1, backgroundColor: colors.navyDeep },
  moreScrollContent: {
    backgroundColor: colors.background,
    paddingBottom: 28,
  },
  moreHeroBanner: {
    backgroundColor: colors.navyDeep,
    paddingTop: 12,
    paddingBottom: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  moreHeroBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: '150%',
    opacity: 0.42,
  },
  moreHeroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 19, 41, 0.56)',
  },
  moreHeroSilhouette: {
    position: 'absolute',
    right: 4,
    bottom: 8,
    opacity: 0.35,
  },
  moreHeroSlash: {
    position: 'absolute',
    right: -30,
    bottom: -14,
    width: 145,
    height: 36,
    backgroundColor: colors.red,
    transform: [{ rotate: '-18deg' }],
    opacity: 0.9,
  },
  moreBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  moreBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  moreBrandSep: {
    width: 1.5,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderRadius: 1,
  },
  moreBrandTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.2,
  },
  moreBrandSub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
  moreBellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreUnreadBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.red,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreUnreadText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '900',
  },

  adminHeroCard: {
    marginTop: 14,
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    ...shadow,
  },
  adminAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminInitial: { color: colors.red, fontSize: 17, fontWeight: '900' },
  adminName: { color: colors.white, fontSize: 16.5, fontWeight: '900' },
  adminRole: { color: 'rgba(255,255,255,0.78)', fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  adminCourtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  adminCourt: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700', flex: 1 },

  courtSpecStrip: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 18,
  },
  specItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  specVal: { color: colors.navy, fontSize: 12.5, fontWeight: '900' },
  specLbl: { color: colors.muted, fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  specDiv: { width: 1, height: 34, backgroundColor: colors.border },

  moreSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  moreSectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moreRedBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.red,
  },
  moreSectionTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  moreViewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  moreViewAllText: {
    color: colors.red,
    fontSize: 12.5,
    fontWeight: '800',
  },
  moreCardsList: {
    gap: 9,
  },
  moreRowCard: {
    minHeight: 68,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow,
  },
  moreRowIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  group: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: { paddingVertical: 2 },
  menuItem: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { color: colors.navy, fontSize: 14, fontWeight: '800' },
  menuSub: { color: colors.muted, fontSize: 11, marginTop: 2, lineHeight: 16 },
  menuBadge: {
    backgroundColor: colors.lightRed,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  menuBadgeText: { color: colors.red, fontSize: 10.5, fontWeight: '800' },

  markAllBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  markAllText: { color: colors.white, fontSize: 11, fontWeight: '800' },

  chipsRow: { gap: 8, paddingBottom: 14 },
  notifCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notifUnread: {
    backgroundColor: colors.lightRed,
    borderColor: colors.redBorder,
  },
  notifIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  notifHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  notifTitle: { color: colors.navy, fontSize: 14, fontWeight: '800', flex: 1 },
  notifStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  notifReadPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 },
  notifReadText: { fontSize: 10, fontWeight: '800' },
  notifMetaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  notifMetaTag: {
    backgroundColor: '#EAF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  notifMetaTagText: { color: colors.navy, fontSize: 11, fontWeight: '700' },
  notifBody: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 5 },
  notifFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
    gap: 8,
  },
  notifActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notifMarkOneBtn: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  notifMarkOneText: { color: colors.navy, fontSize: 10.5, fontWeight: '800' },
  notifOpenLink: { color: colors.red, fontSize: 11, fontWeight: '800' },
  notifTime: { color: colors.subtle, fontSize: 10, fontWeight: '700' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red },

  repFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  repFilterBtn: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAF5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow,
  },
  repFilterBtnActive: {
    backgroundColor: '#E51E2A',
    borderColor: '#E51E2A',
  },
  repFilterText: {
    color: '#10234A',
    fontSize: 13.5,
    fontWeight: '800',
  },
  repFilterTextActive: {
    color: '#FFFFFF',
  },
  repLoadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EDF8',
  },
  repLoadingText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  repSummaryStack: {
    gap: 11,
  },
  repSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8EDF8',
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow,
  },
  repSummaryIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repSummaryCenter: {
    flex: 1,
    minWidth: 0,
  },
  repSummaryLabel: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '700',
  },
  repSummaryAmount: {
    color: '#10234A',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  repSummaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#E8EDF8',
  },
  repTrendCol: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 74,
  },
  repTrendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  repTrendPct: {
    fontSize: 12,
    fontWeight: '800',
  },
  repTrendSub: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  repGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginTop: 14,
  },
  repGridCard: {
    width: '48.6%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8EDF8',
    paddingHorizontal: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadow,
  },
  repGridIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repGridLabel: {
    color: '#64748B',
    fontSize: 11.5,
    fontWeight: '700',
  },
  repGridVal: {
    color: '#10234A',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  repPendingCount: {
    color: '#D97706',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
  repExportCard: {
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8EDF8',
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow,
  },
  repExportIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repExportText: {
    color: '#10234A',
    fontSize: 14.5,
    fontWeight: '800',
  },
  repExportPeriodBadge: {
    backgroundColor: '#F4F6FC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  repExportPeriodText: {
    color: '#10234A',
    fontSize: 11,
    fontWeight: '800',
  },
  profileSafe: { flex: 1, backgroundColor: '#10234A' },
  profileHeader: {
    backgroundColor: '#10234A',
    paddingTop: 10,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  profileArtWrap: {
    position: 'absolute',
    right: -4,
    top: 0,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
  },
  profileBackBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#E51E2A',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  profileHeaderTitles: { flex: 1, paddingRight: 88 },
  profileHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  profileHeaderSub: {
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  profileHeaderAccentBar: {
    height: 5,
    backgroundColor: '#E51E2A',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    opacity: 0.92,
  },
  heroProfileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E8EDF8',
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    overflow: 'hidden',
    ...shadow,
  },
  cornerRedTopLeft: {
    position: 'absolute',
    top: -36,
    left: -46,
    width: 118,
    height: 62,
    backgroundColor: 'rgba(229, 30, 42, 0.14)',
    transform: [{ rotate: '-32deg' }],
  },
  cornerNavyTopLeft: {
    position: 'absolute',
    top: -18,
    left: -40,
    width: 82,
    height: 22,
    backgroundColor: '#10234A',
    transform: [{ rotate: '-32deg' }],
  },
  cornerRedBottomRight: {
    position: 'absolute',
    bottom: -24,
    right: -34,
    width: 122,
    height: 32,
    backgroundColor: '#E51E2A',
    transform: [{ rotate: '-32deg' }],
  },
  cornerNavyBottomRight: {
    position: 'absolute',
    bottom: -36,
    right: -28,
    width: 110,
    height: 22,
    backgroundColor: '#10234A',
    transform: [{ rotate: '-32deg' }],
  },
  heroEditBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: '#DCE5FB',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    zIndex: 4,
  },
  heroEditBtnActive: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  heroEditText: {
    color: '#10234A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  heroAvatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FFF1F2',
    borderWidth: 2,
    borderColor: '#FECDD3',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroAvatarCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#E51E2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarInitials: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  heroShieldBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#10234A',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAdminName: {
    color: '#10234A',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 12,
    textAlign: 'center',
  },
  heroAdminRole: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },
  accessBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#E6F9ED',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 13,
    maxWidth: '100%',
  },
  accessCheckDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessBadgeText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  sectionWhiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8EDF8',
    padding: 16,
    ...shadow,
  },
  cardSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navyCircleBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#10234A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardSectionTitle: {
    color: '#10234A',
    fontSize: 15.5,
    fontWeight: '900',
  },
  infoRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  infoRowLabel: {
    color: '#64748B',
    fontSize: 13.5,
    fontWeight: '600',
  },
  infoRowValue: {
    color: '#10234A',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
    flex: 1,
  },
  readonlyEmailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  readonlyEmailLabel: { color: '#64748B', fontSize: 11, fontWeight: '700' },
  readonlyEmailVal: { color: '#10234A', fontSize: 13.5, fontWeight: '800', marginTop: 1 },
  editActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  editCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancelText: { color: '#475569', fontSize: 13.5, fontWeight: '800' },
  editSaveBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E51E2A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editSaveText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  secActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F4F7FF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E8EFFC',
  },
  secIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secRowTitle: { color: '#10234A', fontSize: 14.5, fontWeight: '800' },
  secRowSub: { color: '#64748B', fontSize: 12, fontWeight: '600', marginTop: 1 },
  logoutCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFF3F4',
    borderWidth: 1,
    borderColor: '#FAD2D6',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  logoutIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutCardTitle: { color: '#E51E2A', fontSize: 15.5, fontWeight: '900' },
  logoutCardSub: { color: '#64748B', fontSize: 12, fontWeight: '600', marginTop: 1 },
  confirmDialogCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    ...shadow,
  },
  confirmDialogIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmDialogTitle: {
    color: '#10234A',
    fontSize: 17.5,
    fontWeight: '900',
    textAlign: 'center',
  },
  confirmDialogSub: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  confirmDialogBtns: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 18,
  },
  dialogCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogCancelText: { color: '#10234A', fontSize: 14, fontWeight: '800' },
  dialogConfirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#E51E2A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dialogConfirmText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  aboutDetailList: {
    width: '100%',
    marginTop: 14,
    backgroundColor: '#F8FAFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
  },
  aboutDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  aboutDetailKey: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  aboutDetailVal: { color: '#10234A', fontSize: 12.5, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  pwdFieldLabel: {
    color: '#10234A',
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  pwdInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFF',
    borderWidth: 1,
    borderColor: '#DCE5FB',
    borderRadius: 13,
    paddingHorizontal: 12,
    height: 48,
  },
  pwdInput: {
    flex: 1,
    color: '#10234A',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 8,
  },

  courtFixedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: 11,
    borderRadius: 12,
    marginBottom: 14,
  },
  courtFixedText: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  twoFields: { flexDirection: 'row', gap: 10 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switchTitle: { color: colors.navy, fontSize: 13, fontWeight: '800' },
  version: { color: colors.muted, fontSize: 11, fontWeight: '600', textAlign: 'center', marginTop: 18 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 33, 61, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { padding: 22, borderRadius: 22, alignItems: 'center', maxHeight: '88%' },
  aboutIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: { color: colors.navy, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  modalBody: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 10, textAlign: 'left' },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  langItemActive: { borderColor: colors.red, backgroundColor: colors.lightRed },
  langText: { color: colors.navy, fontSize: 14, fontWeight: '700' },
});
