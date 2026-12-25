import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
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
import Svg, { Path } from 'react-native-svg';
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  Eye,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  UsersRound,
  WalletCards,
  X,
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
import { BASE_TIME_SLOTS, doTimeSlotsOverlap } from '../data/mockData';
import { formatDateDisplay, makeDateKey, toDateKey } from '../utils/dates';
import { openWhatsAppChat } from '../utils/whatsapp';
import { colors, shadow } from '../theme';

const PASS_THEME = {
  bg: '#F5F6FA',
  card: '#FFFFFF',
  red: '#E51E2A',
  redDark: '#C31621',
  redSoft: '#FFF0F1',
  navy: '#10203F',
  muted: '#64748B',
  lightBlue: '#EAF2FF',
  activeBg: '#E5F8EC',
  activeText: '#16A34A',
  expiredBg: '#FEECEC',
  expiredText: '#DC2626',
  pausedBg: '#FFF2D9',
  pausedText: '#D97706',
  border: '#E6EAF2',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CAL_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const PASS_PRESETS = ['Monthly Morning Pass', 'Monthly Evening Pass', 'Monthly Standard Pass'];

function addDaysToKey(dateKey, days) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toDateKey(0, dt);
}

function diffKeys(fromKey, toKey) {
  const [y1, m1, d1] = String(fromKey || '').split('-').map(Number);
  const [y2, m2, d2] = String(toKey || '').split('-').map(Number);
  if (!y1 || !y2) return 0;
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

function getNextMonthFirstKey() {
  const now = new Date();
  return toDateKey(0, new Date(now.getFullYear(), now.getMonth() + 1, 1));
}

function formatReadableDate(dateKey) {
  if (!dateKey) return '-';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey))) return String(dateKey);
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return `${d} ${MONTH_SHORT[(m || 1) - 1]} ${y}`;
}

function formatTimestampReadable(value) {
  if (!value) return 'Not recorded';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return `${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]} ${dt.getFullYear()}`;
}

function buildCalWeeks(year, monthIndex) {
  const firstDow = new Date(year, monthIndex, 1).getDay();
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({ day, key: makeDateKey(year, monthIndex, day) });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function computePassState(pass, todayKey) {
  const daysRemaining = diffKeys(todayKey, pass.endDate);
  const totalDays = Math.max(1, diffKeys(pass.startDate, pass.endDate));
  const status = pass.status === 'Active' && daysRemaining < 0 ? 'Expired' : pass.status;
  const elapsedRaw = diffKeys(pass.startDate, todayKey);
  const usedDays =
    todayKey < pass.startDate ? 0 : Math.min(totalDays, Math.max(1, elapsedRaw + 1));
  return { daysRemaining, totalDays, status, usedDays };
}

function HeaderShuttleAccent() {
  return (
    <View style={styles.headerDecorWrap} pointerEvents="none">
      <Svg width={94} height={68} viewBox="0 0 94 68" fill="none">
        <Path
          d="M12 58C35 52 56 39 76 14"
          stroke="#FF8A2B"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        <Path
          d="M20 62C41 56 62 43 82 19"
          stroke="#E51E2A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
        <Path
          d="M66 13L72 28L77 25L86 15L79 16L74 10L66 13Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <Path
          d="M71 27C71 30 74.5 31 76.5 29L78 26L72 25L71 27Z"
          fill="#F59E0B"
        />
      </Svg>
    </View>
  );
}

export function CustomersScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 365;
  const hPad = isSmallPhone ? 12 : 16;

  const {
    customers,
    memberships,
    syncing,
    syncWithBackend,
    createMembership,
  } = useApp();

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );

  const [section, setSection] = useState(route.params?.tab === 'players' ? 'Players' : route.params?.tab === 'passes' ? 'Passes' : 'Passes');
  const [query, setQuery] = useState('');
  const [playerFilter, setPlayerFilter] = useState('All');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Monthly Pass Add Modal state
  const todayKey = toDateKey(0);
  const tomorrowKey = toDateKey(1);
  const nextMonthStartKey = useMemo(() => getNextMonthFirstKey(), []);

  const [passOpen, setPassOpen] = useState(false);
  const [passName, setPassName] = useState('');
  const [passPhone, setPassPhone] = useState('');
  const [passPlan, setPassPlan] = useState('Monthly Morning Pass');
  const [passFee, setPassFee] = useState('2500');
  const [passSlot, setPassSlot] = useState('6:00 – 7:00 AM');
  const [passStartDate, setPassStartDate] = useState(todayKey);
  const [passDurationDays, setPassDurationDays] = useState(30);
  const [passCalOpen, setPassCalOpen] = useState(false);
  const [passCalMonth, setPassCalMonth] = useState(() => {
    const dt = new Date();
    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
  });
  const [passMethod, setPassMethod] = useState('Online / QR');
  const [savingPass, setSavingPass] = useState(false);

  const passEndDate = useMemo(
    () => addDaysToKey(passStartDate, passDurationDays),
    [passStartDate, passDurationDays],
  );

  const passCalWeeks = useMemo(
    () => buildCalWeeks(passCalMonth.year, passCalMonth.monthIndex),
    [passCalMonth.year, passCalMonth.monthIndex],
  );

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = customers.filter((c) => {
      const matchQuery = `${c.name} ${c.phone} ${c.id} ${c.favoriteSlot}`
        .toLowerCase()
        .includes(q);
      if (!matchQuery) return false;
      if (playerFilter === 'Playing Today') return c.lastVisit === todayKey;
      if (playerFilter === 'VIP Players') return c.tier === 'VIP Player';
      return true;
    });
    if (playerFilter === 'Top Spenders') {
      return [...base].sort((a, b) => b.spent - a.spent);
    }
    return base;
  }, [customers, query, playerFilter, todayKey]);

  const filteredPasses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memberships.filter((m) =>
      `${m.customer} ${m.phone} ${m.id} ${m.timeSlot} ${m.planName}`.toLowerCase().includes(q),
    );
  }, [memberships, query]);

  const pickExistingPlayer = (c) => {
    setPassName(c.name || '');
    setPassPhone(String(c.phone || '').replace(/\D/g, '').slice(-10));
    setError('');
  };

  const handleCreatePass = async () => {
    if (!passName.trim() || passPhone.replace(/\D/g, '').length < 10) {
      setError('Enter player full name and valid 10-digit mobile number.');
      return;
    }
    setError('');
    setSavingPass(true);
    const res = await createMembership({
      customer: passName.trim(),
      phone: passPhone.trim(),
      timeSlot: passSlot,
      planName: passPlan.trim() || 'Monthly Pass',
      monthlyFee: Number(passFee) || 2500,
      startDate: passStartDate,
      endDate: passEndDate,
      durationDays: passDurationDays,
      payment: 'Paid',
      method: passMethod,
    });
    setSavingPass(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setPassOpen(false);
    setPassName('');
    setPassPhone('');
    setSection('Passes');
    setFeedback(
      `Created ${passDurationDays}-day pass for ${passName.trim()} (${passSlot}, ${formatReadableDate(passStartDate)} – ${formatReadableDate(passEndDate)}).`,
    );
  };

  const renderCustomer = ({ item: customer }) => {
    const activePass = memberships.find(
      (m) =>
        m.phone.replace(/\D/g, '') === customer.phone.replace(/\D/g, '') &&
        computePassState(m, todayKey).status === 'Active',
    );
    return (
      <View style={styles.recordCard}>
        <View style={styles.cardAccentBar} />
        <View style={styles.recordCardInner}>
          <View style={styles.cardTopRow}>
            <Avatar name={customer.name} photoUrl={customer.photoUrl} size={46} tone="red" radiusSize={23} />
            <View style={{ flex: 1 }}>
              <View style={styles.titleBadgeLine}>
                <Text style={styles.cardName} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {customer.name}
                </Text>
                <Badge value={customer.tier || 'New'} />
              </View>
              <Text style={styles.cardSubText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                {customer.phone} • {customer.favoriteSlot}
              </Text>
            </View>
          </View>

          <View style={styles.validityBanner}>
            <CalendarDays size={14} color={PASS_THEME.navy} />
            <Text style={styles.validityBannerText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
              {activePass
                ? `Active Pass: ${activePass.planName}`
                : customer.lastVisit === todayKey
                  ? 'Playing today'
                  : `Last visit: ${formatReadableDate(customer.lastVisit)}`}
            </Text>
            <Text style={styles.validityRightText} maxFontSizeMultiplier={1.1}>
              {customer.bookings} bookings
            </Text>
          </View>

          <View style={styles.cardFooterRow}>
            <View style={styles.priceBlock}>
              <Text style={styles.priceBig} maxFontSizeMultiplier={1.15}>
                ₹{Number(customer.spent || 0).toLocaleString('en-IN')}
              </Text>
              <Text style={styles.priceUnit} maxFontSizeMultiplier={1.1}>
                total spent
              </Text>
            </View>

            <View style={styles.footerDivider} />

            <Pressable
              onPress={() => navigation.navigate('CustomerDetails', { id: customer.id })}
              style={({ pressed }) => [styles.redViewBtn, pressed && { opacity: 0.88 }]}
              accessibilityLabel={`View player ${customer.name}`}
            >
              <Eye size={15} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.redViewBtnText} maxFontSizeMultiplier={1.12}>
                View
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const renderPass = ({ item: pass }) => {
    const { daysRemaining, totalDays, status } = computePassState(pass, todayKey);
    const isActive = status === 'Active';
    const isExpired = status === 'Expired';
    const statusBg = isActive
      ? PASS_THEME.activeBg
      : isExpired
        ? PASS_THEME.expiredBg
        : PASS_THEME.pausedBg;
    const statusColor = isActive
      ? PASS_THEME.activeText
      : isExpired
        ? PASS_THEME.expiredText
        : PASS_THEME.pausedText;

    return (
      <View style={styles.recordCard}>
        <View style={styles.cardAccentBar} />
        <View style={styles.recordCardInner}>
          {/* Top Row: Avatar + Player Name / Pass + Status Pill */}
          <View style={styles.cardTopRow}>
            <Avatar name={pass.customer} size={48} tone="red" radiusSize={24} />
            <View style={{ flex: 1 }}>
              <View style={styles.titleBadgeLine}>
                <Text style={styles.cardName} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {pass.customer}
                </Text>
                <View style={[styles.statusDotPill, { backgroundColor: statusBg }]}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                  <Text
                    style={[styles.statusDotText, { color: statusColor }]}
                    maxFontSizeMultiplier={1.1}
                  >
                    {status}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardSubText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
                {pass.planName} • {pass.timeSlot}
              </Text>
            </View>
          </View>

          {/* Validity Strip */}
          <View style={styles.validityBanner}>
            <CalendarDays size={14} color={PASS_THEME.navy} />
            <Text style={styles.validityBannerText} numberOfLines={1} maxFontSizeMultiplier={1.12}>
              Valid: {formatReadableDate(pass.startDate)} – {formatReadableDate(pass.endDate)}
            </Text>
            <Text
              style={[
                styles.validityRightText,
                { color: isExpired ? PASS_THEME.expiredText : PASS_THEME.red },
              ]}
              maxFontSizeMultiplier={1.1}
            >
              {isExpired ? 'Expired' : `${daysRemaining}d left`}
            </Text>
          </View>

          {/* Price + Single Red View Button */}
          <View style={styles.cardFooterRow}>
            <View style={[styles.priceBlock, { flex: 1, minWidth: 0, flexWrap: 'wrap' }]}>
              <Text
                style={[styles.priceBig, isSmallPhone && { fontSize: 18 }]}
                maxFontSizeMultiplier={1.15}
              >
                ₹{Number(pass.monthlyFee || 0).toLocaleString('en-IN')}
              </Text>
              <Text style={styles.priceUnit} maxFontSizeMultiplier={1.1}>
                / {totalDays} days
              </Text>
            </View>

            <View style={styles.footerDivider} />

            <Pressable
              onPress={() => navigation.navigate('PassDetails', { id: pass.id })}
              style={({ pressed }) => [
                styles.redViewBtn,
                isSmallPhone && { paddingHorizontal: 17 },
                pressed && { opacity: 0.88 },
              ]}
              accessibilityLabel={`View monthly pass ${pass.id}`}
            >
              <Eye size={15} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.redViewBtnText} maxFontSizeMultiplier={1.12}>
                View
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const playerLabel = `${customers.length} ${customers.length === 1 ? 'Player' : 'Players'}`;
  const passLabel = `${memberships.length} ${memberships.length === 1 ? 'Monthly Pass' : 'Monthly Passes'}`;

  return (
    <SafeAreaView style={styles.safeWrap} edges={['top', 'bottom']}>
      {/* Navy-Red Premium Stadium Header */}
      <View style={[styles.heroHeader, { paddingHorizontal: hPad }]}>
        <HeaderShuttleAccent />
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backCircleBtn, pressed && { opacity: 0.78 }]}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle} numberOfLines={1} maxFontSizeMultiplier={1.15}>
            Players & Passes
          </Text>
          <Text style={styles.heroSubtitle} numberOfLines={1} maxFontSizeMultiplier={1.12}>
            {playerLabel} · {passLabel}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setError('');
            setPassOpen(true);
          }}
          style={({ pressed }) => [styles.addPassBtn, pressed && { opacity: 0.86 }]}
          accessibilityLabel="Add Monthly Pass"
        >
          <Plus size={15} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={styles.addPassBtnText} maxFontSizeMultiplier={1.1}>
            Add Pass
          </Text>
        </Pressable>
      </View>

      {/* Main Content Body */}
      <View style={styles.bodySurface}>
        <FlatList
          data={section === 'Players' ? filteredPlayers : filteredPasses}
          keyExtractor={(item) => item.id}
          renderItem={section === 'Players' ? renderCustomer : renderPass}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => syncWithBackend({ silent: false })}
              colors={[PASS_THEME.red]}
              tintColor={PASS_THEME.red}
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

              {/* Two Pill Tabs: Players | Monthly Passes */}
              <View style={styles.tabsRow}>
                <Pressable
                  onPress={() => setSection('Players')}
                  style={({ pressed }) => [
                    styles.tabPill,
                    section === 'Players' ? styles.tabPillActive : styles.tabPillIdle,
                    pressed && { opacity: 0.86 },
                  ]}
                >
                  <UsersRound
                    size={16}
                    color={section === 'Players' ? '#FFFFFF' : PASS_THEME.navy}
                    strokeWidth={2.2}
                  />
                  <Text
                    style={[
                      styles.tabPillText,
                      section === 'Players' && styles.tabPillTextActive,
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.12}
                  >
                    Players ({customers.length})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSection('Passes')}
                  style={({ pressed }) => [
                    styles.tabPill,
                    section === 'Passes' ? styles.tabPillActive : styles.tabPillIdle,
                    pressed && { opacity: 0.86 },
                  ]}
                >
                  <Crown
                    size={16}
                    color={section === 'Passes' ? '#FFFFFF' : PASS_THEME.navy}
                    strokeWidth={2.2}
                  />
                  <Text
                    style={[
                      styles.tabPillText,
                      section === 'Passes' && styles.tabPillTextActive,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    maxFontSizeMultiplier={1.12}
                  >
                    Monthly Passes ({memberships.length})
                  </Text>
                </Pressable>
              </View>

              {/* Search Input */}
              <View style={styles.searchWrap}>
                <Search size={17} color={PASS_THEME.navy} strokeWidth={2.2} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search player, mobile, or pass ID..."
                  placeholderTextColor={PASS_THEME.muted}
                  style={styles.searchField}
                  maxFontSizeMultiplier={1.15}
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <X size={16} color={PASS_THEME.muted} />
                  </Pressable>
                ) : null}
              </View>

              {section === 'Players' ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  {['All', 'Playing Today', 'VIP Players', 'Top Spenders'].map((f) => (
                    <Chip
                      key={f}
                      label={f}
                      active={playerFilter === f}
                      onPress={() => setPlayerFilter(f)}
                    />
                  ))}
                </ScrollView>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            syncing && ((section === 'Players' && customers.length === 0) || (section === 'Passes' && memberships.length === 0)) ? (
              <EmptyState
                title="Syncing records from cloud..."
                body="Fetching latest players and monthly passes."
              />
            ) : section === 'Players' ? (
              <EmptyState
                title="No players found"
                body="Try searching a different player name, mobile number, or filter."
                actionLabel={query ? 'Clear Search' : undefined}
                onAction={query ? () => setQuery('') : undefined}
              />
            ) : (
              <EmptyState
                title="No monthly passes yet"
                body="Tap Add Pass to assign a monthly morning or evening court slot."
                actionLabel="Add Monthly Pass"
                onAction={() => {
                  setError('');
                  setPassOpen(true);
                }}
              />
            )
          }
        />
      </View>

      {/* Add Monthly Membership Modal */}
      <Modal
        transparent
        visible={passOpen}
        animationType="fade"
        onRequestClose={() => setPassOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.calModalHead}>
              <Text style={styles.modalTitle}>New Monthly Pass</Text>
              <Pressable onPress={() => setPassOpen(false)} hitSlop={8}>
                <X size={20} color={PASS_THEME.muted} />
              </Pressable>
            </View>

            {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {customers.length > 0 ? (
                <>
                  <Text style={styles.modalFieldLabel}>Select Existing Player (Optional)</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
                  >
                    {customers.slice(0, 8).map((c) => (
                      <Chip
                        key={c.id}
                        label={c.name}
                        active={passPhone.replace(/\D/g, '') === c.phone.replace(/\D/g, '')}
                        onPress={() => pickExistingPlayer(c)}
                      />
                    ))}
                  </ScrollView>
                </>
              ) : null}

              <Input
                label="Player Name"
                value={passName}
                onChangeText={setPassName}
                placeholder="Enter player full name"
              />
              <Input
                label="Mobile Number"
                value={passPhone}
                onChangeText={setPassPhone}
                placeholder="10-digit mobile number"
                keyboardType="phone-pad"
                maxLength={10}
              />

              <Text style={styles.modalFieldLabel}>Monthly Pass Plan</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
              >
                {PASS_PRESETS.map((preset) => (
                  <Chip
                    key={preset}
                    label={preset}
                    active={passPlan === preset}
                    onPress={() => setPassPlan(preset)}
                  />
                ))}
              </ScrollView>
              <Input
                label="Pass Name"
                value={passPlan}
                onChangeText={setPassPlan}
                placeholder="Monthly Morning Pass"
              />
              <Input
                label="Pass Price (₹)"
                value={passFee}
                onChangeText={setPassFee}
                keyboardType="numeric"
              />

              <Text style={styles.modalFieldLabel}>Start Date</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
              >
                {[
                  { key: todayKey, label: `Today (${formatReadableDate(todayKey)})` },
                  { key: tomorrowKey, label: `Tomorrow (${formatReadableDate(tomorrowKey)})` },
                  { key: nextMonthStartKey, label: `1st Next Month (${formatReadableDate(nextMonthStartKey)})` },
                ].map((opt) => (
                  <Chip
                    key={opt.key}
                    label={opt.label}
                    active={passStartDate === opt.key}
                    onPress={() => {
                      setPassStartDate(opt.key);
                      setError('');
                    }}
                  />
                ))}
                <Chip
                  label="Pick Date"
                  active={
                    passStartDate !== todayKey &&
                    passStartDate !== tomorrowKey &&
                    passStartDate !== nextMonthStartKey
                  }
                  onPress={() => setPassCalOpen(true)}
                />
              </ScrollView>

              <Pressable
                onPress={() => setPassCalOpen(true)}
                style={styles.passDateSummaryBar}
              >
                <CalendarDays size={16} color={PASS_THEME.red} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.passDateSummaryTitle}>
                    Valid: {formatReadableDate(passStartDate)} – {formatReadableDate(passEndDate)}
                  </Text>
                  <Text style={styles.passDateSummarySub}>
                    Tap to select start date on calendar
                  </Text>
                </View>
                <Text style={styles.passChangeLink}>Change</Text>
              </Pressable>

              <Text style={styles.modalFieldLabel}>Pass Duration</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
              >
                {[
                  { days: 15, label: '15 Days' },
                  { days: 30, label: '30 Days (1 Month)' },
                  { days: 60, label: '60 Days (2 Months)' },
                  { days: 90, label: '90 Days (3 Months)' },
                ].map((d) => (
                  <Chip
                    key={d.days}
                    label={d.label}
                    active={passDurationDays === d.days}
                    onPress={() => {
                      setPassDurationDays(d.days);
                      setError('');
                    }}
                  />
                ))}
              </ScrollView>

              <Text style={styles.modalFieldLabel}>Assigned Time Slot</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
              >
                {BASE_TIME_SLOTS.map((s) => {
                  const hasConflict = memberships.some(
                    (m) =>
                      computePassState(m, todayKey).status === 'Active' &&
                      m.startDate <= passEndDate &&
                      m.endDate >= passStartDate &&
                      doTimeSlotsOverlap(m.timeSlot, s.time),
                  );
                  return (
                    <Chip
                      key={s.time}
                      label={hasConflict ? `${s.shortTime} (Taken)` : s.shortTime}
                      active={passSlot === s.time}
                      onPress={() => {
                        setPassSlot(s.time);
                        setError('');
                      }}
                    />
                  );
                })}
              </ScrollView>

              <Text style={styles.modalFieldLabel}>Payment Method</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                {['Online / QR', 'Cash'].map((m) => (
                  <Chip
                    key={m}
                    label={m}
                    active={passMethod === m}
                    onPress={() => setPassMethod(m)}
                    style={{ flex: 1, justifyContent: 'center' }}
                  />
                ))}
              </View>
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Button
                title="Cancel"
                variant="outline"
                small
                onPress={() => setPassOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Pass"
                icon={CheckCircle2}
                small
                loading={savingPass}
                onPress={handleCreatePass}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Start Date Calendar Picker Modal for Monthly Pass */}
      <Modal
        transparent
        visible={passCalOpen}
        animationType="fade"
        onRequestClose={() => setPassCalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.calModalHead}>
              <Text style={styles.modalTitle}>Select Pass Start Date</Text>
              <Pressable onPress={() => setPassCalOpen(false)} hitSlop={8}>
                <X size={20} color={PASS_THEME.muted} />
              </Pressable>
            </View>

            <View style={styles.calNavRow}>
              <Pressable
                onPress={() =>
                  setPassCalMonth((prev) => {
                    const dt = new Date(prev.year, prev.monthIndex - 1, 1);
                    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
                  })
                }
                style={styles.calArrowBtn}
              >
                <ChevronLeft size={18} color={PASS_THEME.navy} />
              </Pressable>
              <Text style={styles.calMonthTitle}>
                {MONTH_NAMES[passCalMonth.monthIndex]} {passCalMonth.year}
              </Text>
              <Pressable
                onPress={() =>
                  setPassCalMonth((prev) => {
                    const dt = new Date(prev.year, prev.monthIndex + 1, 1);
                    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
                  })
                }
                style={styles.calArrowBtn}
              >
                <ChevronRight size={18} color={PASS_THEME.navy} />
              </Pressable>
            </View>

            <View style={styles.calWeekRow}>
              {CAL_HEADERS.map((lbl, idx) => (
                <Text key={`${lbl}-${idx}`} style={styles.calDayHead}>
                  {lbl}
                </Text>
              ))}
            </View>

            {passCalWeeks.map((wk, wIdx) => (
              <View key={`wk-${wIdx}`} style={styles.calWeekRow}>
                {wk.map((cell, cIdx) => {
                  if (!cell) return <View key={`e-${wIdx}-${cIdx}`} style={styles.calCell} />;
                  const isSel = cell.key === passStartDate;
                  return (
                    <Pressable
                      key={cell.key}
                      onPress={() => {
                        setPassStartDate(cell.key);
                        setPassCalOpen(false);
                        setError('');
                      }}
                      style={[styles.calCell, isSel && styles.calCellSelected]}
                    >
                      <Text
                        style={[
                          styles.calCellText,
                          isSel && { color: '#FFFFFF', fontWeight: '900' },
                        ]}
                      >
                        {cell.day}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function PassDetailsScreen({ route, navigation }) {
  const {
    memberships,
    customers,
    bookings,
    courtSettings,
    renewMembership,
    deleteMembership,
  } = useApp();

  const pass = memberships.find((m) => m.id === route.params?.id);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  if (!pass) {
    return (
      <Screen
        topColor={PASS_THEME.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Pass Not Found" back navigation={navigation} />}
      >
        <EmptyState
          title="Monthly Pass unavailable"
          body="This monthly pass may have been deleted."
          actionLabel="Back to Players & Passes"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const todayKey = toDateKey(0);
  const { daysRemaining, totalDays, status, usedDays } = computePassState(pass, todayKey);
  const cleanPhone = String(pass.phone || '').replace(/\D/g, '');
  const linkedCustomer = customers.find(
    (c) => (pass.customerId && c.id === pass.customerId) || c.phone.replace(/\D/g, '') === cleanPhone,
  );
  const playerHistory = bookings.filter((b) => b.phone.replace(/\D/g, '') === cleanPhone);
  const previousPasses = memberships.filter(
    (m) => m.id !== pass.id && m.phone.replace(/\D/g, '') === cleanPhone,
  );
  const paidBookings = playerHistory.filter((b) => b.payment === 'Paid');

  const handleRenew = async () => {
    setBusy(true);
    const res = await renewMembership(pass.id, {
      durationDays: 30,
      payment: 'Paid',
      method: pass.method || 'Online / QR',
    });
    setBusy(false);
    if (res?.error) setFeedback(res.error);
    else setFeedback(`Renewed ${pass.customer}'s pass for 30 days.`);
  };

  const handleRemind = async () => {
    const msg = [
      `🏸 *${courtSettings.courtName}*`,
      `Hi ${pass.customer},`,
      `Reminder for your *${pass.planName}* (${pass.timeSlot}).`,
      daysRemaining < 0
        ? `Your pass expired on *${formatReadableDate(pass.endDate)}*.`
        : `Your pass is valid till *${formatReadableDate(pass.endDate)}* (${daysRemaining} day(s) left).`,
      `Pass Amount: *₹${pass.monthlyFee}*`,
    ].join('\n');
    try {
      await openWhatsAppChat({ phone: pass.phone, message: msg });
    } catch {
      setFeedback('Could not open WhatsApp.');
    }
  };

  return (
    <Screen
      topColor={PASS_THEME.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Pass & Player Details"
          subtitle={`${pass.id} · ${pass.planName}`}
          back
          navigation={navigation}
          action={<Badge value={status} />}
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />

      {/* 1. Player Information */}
      <Card style={styles.detailCard}>
        <View style={styles.detailSectionHead}>
          <View style={styles.sectionRedAccent} />
          <Text style={styles.detailSectionTitle}>Player Information</Text>
        </View>
        <View style={styles.playerProfileTop}>
          <Avatar name={pass.customer} size={54} tone="red" radiusSize={27} />
          <View style={{ flex: 1 }}>
            <Text style={styles.detailHeroName}>{pass.customer}</Text>
            <Text style={styles.detailHeroPhone}>{pass.phone}</Text>
          </View>
          {linkedCustomer ? <Badge value={linkedCustomer.tier || 'New'} /> : null}
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Full Name</Text>
            <Text style={styles.kvValue}>{pass.customer}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Mobile Number</Text>
            <Text style={styles.kvValue}>{pass.phone}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Player ID</Text>
            <Text style={styles.kvValue}>{linkedCustomer?.id || pass.customerId || 'Unlinked'}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Registration Date</Text>
            <Text style={styles.kvValue}>
              {formatTimestampReadable(linkedCustomer?.createdAt || pass.createdAt)}
            </Text>
          </View>
        </View>
      </Card>

      {/* 2. Monthly Pass Information */}
      <Card style={[styles.detailCard, { marginTop: 12 }]}>
        <View style={styles.detailSectionHead}>
          <View style={styles.sectionRedAccent} />
          <Text style={styles.detailSectionTitle}>Monthly Pass Information</Text>
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Pass Name</Text>
            <Text style={styles.kvValue}>{pass.planName}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Assigned Time Slot</Text>
            <Text style={styles.kvValue}>{pass.timeSlot}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Start Date</Text>
            <Text style={styles.kvValue}>{formatReadableDate(pass.startDate)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Expiry Date</Text>
            <Text style={styles.kvValue}>{formatReadableDate(pass.endDate)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Remaining Days</Text>
            <Text
              style={[
                styles.kvValue,
                { color: daysRemaining < 0 ? PASS_THEME.expiredText : PASS_THEME.activeText },
              ]}
            >
              {daysRemaining < 0 ? 'Expired' : `${daysRemaining} Days`}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Pass Status</Text>
            <Badge value={status} />
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Total Pass Amount</Text>
            <Text style={[styles.kvValue, { fontSize: 16, fontWeight: '900' }]}>
              ₹{Number(pass.monthlyFee || 0).toLocaleString('en-IN')} / {totalDays} Days
            </Text>
          </View>
        </View>
      </Card>

      {/* 3. Payment Information */}
      <Card style={[styles.detailCard, { marginTop: 12 }]}>
        <View style={styles.detailSectionHead}>
          <View style={styles.sectionRedAccent} />
          <Text style={styles.detailSectionTitle}>Payment Information</Text>
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Payment Status</Text>
            <Badge value={pass.payment || 'Paid'} />
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Payment Mode</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {pass.method === 'Online / QR' ? (
                <QrCode size={14} color={PASS_THEME.navy} />
              ) : (
                <Banknote size={14} color={PASS_THEME.activeText} />
              )}
              <Text style={styles.kvValue}>{pass.method || 'Online / QR'}</Text>
            </View>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Payment Date</Text>
            <Text style={styles.kvValue}>
              {pass.createdAt ? formatTimestampReadable(pass.createdAt) : formatReadableDate(pass.startDate)}
            </Text>
          </View>
        </View>

        <Text style={styles.subHistoryTitle}>Payment History</Text>
        <View style={styles.subHistoryRow}>
          <Text style={styles.subHistoryLeft}>
            {pass.id} · {pass.planName} ({pass.method || 'Online / QR'})
          </Text>
          <Text style={styles.subHistoryRight}>
            ₹{Number(pass.monthlyFee || 0).toLocaleString('en-IN')} ({pass.payment})
          </Text>
        </View>
        {paidBookings.map((b) => (
          <View key={b.id} style={styles.subHistoryRow}>
            <Text style={styles.subHistoryLeft}>
              {b.id} · {formatReadableDate(b.date)} ({b.method})
            </Text>
            <Text style={styles.subHistoryRight}>₹{Number(b.amount || 0).toLocaleString('en-IN')} (Paid)</Text>
          </View>
        ))}
      </Card>

      {/* 4. Pass Activity */}
      <Card style={[styles.detailCard, { marginTop: 12 }]}>
        <View style={styles.detailSectionHead}>
          <View style={styles.sectionRedAccent} />
          <Text style={styles.detailSectionTitle}>Pass Activity</Text>
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Days Elapsed in Pass</Text>
            <Text style={styles.kvValue}>
              {usedDays} / {totalDays} Days
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Hourly Bookings Recorded</Text>
            <Text style={styles.kvValue}>{playerHistory.length}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Previous Passes</Text>
            <Text style={styles.kvValue}>{previousPasses.length}</Text>
          </View>
        </View>

        {playerHistory.length > 0 ? (
          <>
            <Text style={styles.subHistoryTitle}>Booking History ({playerHistory.length})</Text>
            {playerHistory.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => navigation.navigate('BookingDetails', { id: b.id })}
                style={styles.subHistoryClickable}
              >
                <View>
                  <Text style={styles.subHistoryLeft}>
                    {b.id} · {formatReadableDate(b.date)}
                  </Text>
                  <Text style={styles.subHistoryMuted}>
                    {b.time} · ₹{b.amount}
                  </Text>
                </View>
                <Badge value={b.status} />
              </Pressable>
            ))}
          </>
        ) : null}

        {previousPasses.length > 0 ? (
          <>
            <Text style={styles.subHistoryTitle}>Previous / Other Passes ({previousPasses.length})</Text>
            {previousPasses.map((op) => (
              <Pressable
                key={op.id}
                onPress={() => navigation.replace('PassDetails', { id: op.id })}
                style={styles.subHistoryClickable}
              >
                <View>
                  <Text style={styles.subHistoryLeft}>
                    {op.id} · {op.planName}
                  </Text>
                  <Text style={styles.subHistoryMuted}>
                    {formatReadableDate(op.startDate)} – {formatReadableDate(op.endDate)}
                  </Text>
                </View>
                <Badge value={computePassState(op, todayKey).status} />
              </Pressable>
            ))}
          </>
        ) : null}
      </Card>

      {/* Management Actions (safely inside Details Screen) */}
      <View style={{ gap: 10, marginTop: 16 }}>
        <Button
          title="Renew Pass (+30 Days)"
          icon={RefreshCw}
          variant="navy"
          loading={busy}
          onPress={handleRenew}
        />
        <Button
          title="Send WhatsApp Reminder"
          icon={MessageCircle}
          variant="success"
          onPress={handleRemind}
        />
        <Button
          title="Delete Monthly Pass"
          icon={Trash2}
          variant="danger"
          onPress={() => setConfirmDeleteOpen(true)}
        />
      </View>

      <Modal
        transparent
        visible={confirmDeleteOpen}
        animationType="fade"
        onRequestClose={() => setConfirmDeleteOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete {pass.id}?</Text>
            <Text style={styles.modalSubText}>
              Removing {pass.customer}’s {pass.timeSlot} pass will immediately reopen this time slot for booking.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <Button
                title="Cancel"
                variant="outline"
                small
                onPress={() => setConfirmDeleteOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Yes, Delete"
                variant="primary"
                small
                onPress={async () => {
                  await deleteMembership(pass.id);
                  setConfirmDeleteOpen(false);
                  navigation.goBack();
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

export function CustomerDetailsScreen({ route, navigation }) {
  const { customers, bookings, memberships } = useApp();
  const customer = customers.find((c) => c.id === route.params?.id);

  if (!customer) {
    return (
      <Screen
        topColor={PASS_THEME.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Customer Not Found" back navigation={navigation} />}
      >
        <EmptyState title="Player unavailable" body="Customer profile could not be found." />
      </Screen>
    );
  }

  const todayKey = toDateKey(0);
  const normalizedPhone = customer.phone.replace(/\D/g, '');
  const history = bookings.filter((b) => b.phone.replace(/\D/g, '') === normalizedPhone);
  const customerPasses = memberships.filter((m) => m.phone.replace(/\D/g, '') === normalizedPhone);

  return (
    <Screen
      topColor={PASS_THEME.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Player Profile"
          subtitle={customer.id}
          back
          navigation={navigation}
          action={<Badge value={customer.tier || 'New'} />}
        />
      }
    >
      <Card style={styles.profileCard}>
        <Avatar
          name={customer.name}
          photoUrl={customer.photoUrl}
          size={76}
          radiusSize={38}
          tone="red"
        />
        <Text style={styles.profileName}>{customer.name}</Text>
        <View style={styles.phoneRow}>
          <Phone size={14} color={PASS_THEME.muted} />
          <Text style={styles.profilePhone}>{customer.phone}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <CalendarDays size={18} color={PASS_THEME.red} />
            <Text style={styles.statValue}>{customer.bookings}</Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <WalletCards size={18} color={PASS_THEME.activeText} />
            <Text style={styles.statValue}>₹{Number(customer.spent || 0).toLocaleString('en-IN')}</Text>
            <Text style={styles.statLabel}>Total Paid</Text>
          </View>
        </View>

        <TicketDivider notchColor={PASS_THEME.bg} />

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Player ID</Text>
            <Text style={styles.kvValue}>{customer.id}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Registration Date</Text>
            <Text style={styles.kvValue}>{formatTimestampReadable(customer.createdAt)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Favorite Slot</Text>
            <Text style={styles.kvValue}>{customer.favoriteSlot}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Monthly Passes</Text>
            <Text style={styles.kvValue}>{customerPasses.length}</Text>
          </View>
        </View>
      </Card>

      {customerPasses.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Monthly Passes ({customerPasses.length})</Text>
          {customerPasses.map((p) => {
            const pState = computePassState(p, todayKey);
            return (
              <Card
                key={p.id}
                style={styles.historyCard}
                onPress={() => navigation.navigate('PassDetails', { id: p.id })}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.historyTop}>
                    <Text style={styles.historyId}>{p.id}</Text>
                    <Badge value={pState.status} />
                  </View>
                  <Text style={styles.historyDate}>
                    {p.planName} · {p.timeSlot}
                  </Text>
                  <Text style={styles.historySub}>
                    {formatReadableDate(p.startDate)} – {formatReadableDate(p.endDate)} · ₹{p.monthlyFee}
                  </Text>
                </View>
                <View style={styles.redViewBtnSmall}>
                  <Eye size={13} color="#FFFFFF" />
                  <Text style={styles.redViewBtnText}>View</Text>
                </View>
              </Card>
            );
          })}
        </>
      ) : null}

      <Button
        title="Book New Slot for Player"
        icon={Plus}
        onPress={() => navigation.navigate('AddBooking')}
        style={{ marginTop: 14 }}
      />

      <Text style={styles.sectionTitle}>Booking History ({history.length})</Text>
      {history.length ? (
        history.map((booking) => (
          <Card
            key={booking.id}
            style={styles.historyCard}
            onPress={() => navigation.navigate('BookingDetails', { id: booking.id })}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.historyTop}>
                <Text style={styles.historyId}>{booking.id}</Text>
                <Badge value={booking.source} />
              </View>
              <Text style={styles.historyDate}>
                {formatDateDisplay(booking.date)} · {booking.time}
              </Text>
              <Text style={styles.historySub}>
                {booking.court} · ₹{booking.amount} ({booking.payment})
              </Text>
            </View>
            <Badge value={booking.status} />
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.cardSubText}>No hourly bookings recorded yet.</Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeWrap: {
    flex: 1,
    backgroundColor: PASS_THEME.navy,
  },
  heroHeader: {
    backgroundColor: PASS_THEME.navy,
    paddingTop: 12,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 3,
    borderBottomColor: PASS_THEME.red,
    overflow: 'hidden',
  },
  headerDecorWrap: {
    position: 'absolute',
    right: -4,
    bottom: -4,
  },
  backCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  addPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: PASS_THEME.red,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  addPassBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },

  bodySurface: {
    flex: 1,
    backgroundColor: PASS_THEME.bg,
  },
  listPad: {
    paddingTop: 14,
    paddingBottom: 28,
  },

  tabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 99,
    borderWidth: 1,
    ...shadow,
  },
  tabPillIdle: {
    backgroundColor: PASS_THEME.card,
    borderColor: PASS_THEME.border,
  },
  tabPillActive: {
    backgroundColor: PASS_THEME.red,
    borderColor: PASS_THEME.red,
  },
  tabPillText: {
    color: PASS_THEME.navy,
    fontSize: 13,
    fontWeight: '800',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
  },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    borderRadius: 99,
    backgroundColor: PASS_THEME.card,
    borderWidth: 1,
    borderColor: PASS_THEME.border,
    paddingHorizontal: 15,
    marginBottom: 14,
    ...shadow,
  },
  searchField: {
    flex: 1,
    color: PASS_THEME.navy,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 12,
  },

  recordCard: {
    flexDirection: 'row',
    backgroundColor: PASS_THEME.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PASS_THEME.border,
    marginBottom: 12,
    overflow: 'hidden',
    ...shadow,
  },
  cardAccentBar: {
    width: 4,
    backgroundColor: PASS_THEME.red,
  },
  recordCardInner: {
    flex: 1,
    padding: 15,
    gap: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titleBadgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardName: {
    flex: 1,
    color: PASS_THEME.navy,
    fontSize: 17,
    fontWeight: '900',
  },
  cardSubText: {
    color: PASS_THEME.muted,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  statusDotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusDotText: {
    fontSize: 11.5,
    fontWeight: '800',
  },

  validityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F6FC',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  validityBannerText: {
    flex: 1,
    color: PASS_THEME.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  validityRightText: {
    color: PASS_THEME.red,
    fontSize: 12,
    fontWeight: '800',
  },

  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  priceBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  priceBig: {
    color: PASS_THEME.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  priceUnit: {
    color: PASS_THEME.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  footerDivider: {
    width: 1,
    height: 26,
    backgroundColor: PASS_THEME.border,
  },
  redViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: PASS_THEME.red,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 99,
  },
  redViewBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASS_THEME.red,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 99,
  },
  redViewBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 32, 63, 0.56)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { padding: 18, borderRadius: 20, ...shadow },
  modalTitle: { color: PASS_THEME.navy, fontSize: 17, fontWeight: '900', marginBottom: 8 },
  modalSubText: { color: PASS_THEME.muted, fontSize: 13, lineHeight: 19 },
  modalFieldLabel: { color: PASS_THEME.navy, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  passDateSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PASS_THEME.redSoft,
    borderWidth: 1,
    borderColor: colors.redBorder,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginBottom: 12,
  },
  passDateSummaryTitle: { color: PASS_THEME.navy, fontSize: 12.5, fontWeight: '800' },
  passDateSummarySub: { color: PASS_THEME.muted, fontSize: 10.5, fontWeight: '600', marginTop: 1 },
  passChangeLink: { color: PASS_THEME.red, fontSize: 12, fontWeight: '800' },
  calModalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  calNavRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  calArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: PASS_THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthTitle: { color: PASS_THEME.navy, fontSize: 14, fontWeight: '900' },
  calWeekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  calDayHead: { width: '14%', textAlign: 'center', color: PASS_THEME.muted, fontSize: 11, fontWeight: '800' },
  calCell: { width: '14%', height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  calCellSelected: { backgroundColor: PASS_THEME.red },
  calCellText: { color: PASS_THEME.navy, fontSize: 12.5, fontWeight: '700' },

  detailCard: { padding: 16 },
  detailSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionRedAccent: {
    width: 3.5,
    height: 17,
    borderRadius: 2,
    backgroundColor: PASS_THEME.red,
  },
  detailSectionTitle: {
    color: PASS_THEME.navy,
    fontSize: 15.5,
    fontWeight: '900',
  },
  playerProfileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: PASS_THEME.border,
  },
  detailHeroName: { color: PASS_THEME.navy, fontSize: 17, fontWeight: '900' },
  detailHeroPhone: { color: PASS_THEME.muted, fontSize: 13, fontWeight: '600', marginTop: 2 },
  kvList: { width: '100%', gap: 9 },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  kvLabel: { color: PASS_THEME.muted, fontSize: 12.5, fontWeight: '600' },
  kvValue: { color: PASS_THEME.navy, fontSize: 13, fontWeight: '800', flexShrink: 1, textAlign: 'right' },

  subHistoryTitle: {
    color: PASS_THEME.navy,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 6,
  },
  subHistoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: PASS_THEME.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 5,
    gap: 8,
  },
  subHistoryClickable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: PASS_THEME.bg,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginTop: 6,
    gap: 8,
  },
  subHistoryLeft: { color: PASS_THEME.navy, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  subHistoryRight: { color: PASS_THEME.navy, fontSize: 12, fontWeight: '800' },
  subHistoryMuted: { color: PASS_THEME.muted, fontSize: 11, marginTop: 2 },

  profileCard: { alignItems: 'center', padding: 18 },
  profileName: { color: PASS_THEME.navy, fontSize: 21, fontWeight: '900', marginTop: 10 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  profilePhone: { color: PASS_THEME.muted, fontSize: 13, fontWeight: '600' },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: PASS_THEME.bg,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 16,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statDivider: { width: 1, height: 34, backgroundColor: PASS_THEME.border },
  statValue: { color: PASS_THEME.navy, fontSize: 19, fontWeight: '900' },
  statLabel: { color: PASS_THEME.muted, fontSize: 11, fontWeight: '700' },

  sectionTitle: { color: PASS_THEME.navy, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  historyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10 },
  historyTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyId: { color: PASS_THEME.red, fontSize: 12, fontWeight: '800' },
  historyDate: { color: PASS_THEME.navy, fontSize: 14, fontWeight: '800', marginTop: 4 },
  historySub: { color: PASS_THEME.muted, fontSize: 11, marginTop: 2 },
});
