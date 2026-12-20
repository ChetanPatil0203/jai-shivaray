import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  ArrowUpRight,
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Database,
  Download,
  FileBarChart,
  HelpCircle,
  IndianRupee,
  Info,
  KeyRound,
  LogOut,
  MessageSquare,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRound,
  UsersRound,
  WalletCards,
  XCircle,
} from 'lucide-react-native';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  ProgressBar,
  RedHeader,
  RevenueBarChart,
  Screen,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { api, getApiBaseUrl, getAuthToken, setAuthToken } from '../services/api';
import { changeOfflinePassword, isRemoteToken } from '../services/localStore';
import { computeBookingAnalytics } from '../utils/analytics';
import { formatDateDisplay, toDateKey } from '../utils/dates';
import { colors, shadow } from '../theme';

const MenuItem = ({ icon: Icon, label, subtitle, onPress, color = colors.red, badgeText, last = false }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.menuItem,
      last && { borderBottomWidth: 0 },
      pressed && { opacity: 0.72 },
    ]}
  >
    <View style={[styles.menuIcon, { backgroundColor: `${color}15` }]}>
      <Icon size={20} color={color} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.menuLabel}>{label}</Text>
      {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
    </View>
    {badgeText ? (
      <View style={styles.menuBadge}>
        <Text style={styles.menuBadgeText}>{badgeText}</Text>
      </View>
    ) : null}
    <ChevronRight size={18} color={colors.subtle} />
  </Pressable>
);

export function MoreScreen({ navigation }) {
  const {
    adminProfile,
    courtSettings,
    notifications,
    memberships,
    customers,
    backendConnected,
    pendingSync,
    syncing,
    lastSyncedAt,
    serverUrl,
    syncWithBackend,
    updateServerUrl,
  } = useApp();
  const unread = notifications.filter((n) => !n.read).length;
  const activePassesCount = memberships.filter((m) => m.status === 'Active').length;
  const [syncMsg, setSyncMsg] = useState('');
  const [syncTone, setSyncTone] = useState('success');
  const [editingServer, setEditingServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(serverUrl || '');

  const handleManualSync = async () => {
    const res = await syncWithBackend({ silent: false });
    if (res?.ok) {
      setSyncTone('success');
      setSyncMsg(`Synced with shared database at ${res.syncedAt}.`);
    } else {
      setSyncTone('danger');
      setSyncMsg(
        'Server unreachable. Your data is safe on phone — check Wi-Fi/Internet or Server URL.',
      );
    }
  };

  const handleSaveServer = async () => {
    updateServerUrl(serverDraft);
    setEditingServer(false);
    const res = await syncWithBackend({ silent: false });
    if (res?.ok) {
      setSyncTone('success');
      setSyncMsg(`Connected & synced with Laptop MySQL (${getApiBaseUrl()}).`);
    } else {
      setSyncTone('danger');
      setSyncMsg(`Server URL updated to ${getApiBaseUrl()}. Turn on backend to sync.`);
    }
  };

  return (
    <Screen
      topColor={colors.red}
      header={
        <RedHeader
          title="More"
          subtitle="Business directory, analytics & court settings"
        />
      }
    >
      <ToastBanner message={syncMsg} tone={syncTone} onDismiss={() => setSyncMsg('')} />
      <Pressable
        onPress={() => navigation.navigate('Profile')}
        style={({ pressed }) => [styles.adminHeroCard, pressed && { opacity: 0.92 }]}
      >
        <View style={styles.adminAvatar}>
          <Text style={styles.adminInitial}>{adminProfile.initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.adminName}>{adminProfile.name}</Text>
          <Text style={styles.adminRole}>
            {adminProfile.role} · {adminProfile.phone}
          </Text>
          <Text style={styles.adminCourt} numberOfLines={1}>
            {courtSettings.courtName}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.white} />
      </Pressable>

      <Card style={styles.courtSpecStrip}>
        <View style={styles.specItem}>
          <Text style={styles.specVal}>1 Court</Text>
          <Text style={styles.specLbl}>Facility</Text>
        </View>
        <View style={styles.specDiv} />
        <View style={styles.specItem}>
          <Text style={styles.specVal}>
            {courtSettings.openingTime} – {courtSettings.closingTime}
          </Text>
          <Text style={styles.specLbl}>Hours</Text>
        </View>
        <View style={styles.specDiv} />
        <View style={styles.specItem}>
          <Text style={styles.specVal}>₹{courtSettings.pricePerHour}/hr</Text>
          <Text style={styles.specLbl}>{courtSettings.slotDuration}</Text>
        </View>
      </Card>

      <Text style={styles.group}>OPERATIONS & INSIGHTS</Text>
      <Card style={styles.menuCard}>
        <MenuItem
          icon={UsersRound}
          label="Players & Monthly Passes"
          subtitle={`${customers.length} players · ${activePassesCount} active passes`}
          onPress={() => navigation.navigate('Customers')}
        />
        <MenuItem
          icon={FileBarChart}
          label="Reports, Expenses & CSV"
          subtitle="Revenue charts, court expenses & ledger export"
          onPress={() => navigation.navigate('Reports')}
          color={colors.darkRed}
        />
        <MenuItem
          icon={Bell}
          label="Notifications"
          subtitle="New bookings, payments & cancellations"
          onPress={() => navigation.navigate('Notifications')}
          color={colors.warning}
          badgeText={unread > 0 ? `${unread} new` : undefined}
          last
        />
      </Card>

      <Text style={styles.group}>ACCOUNT & CONFIGURATION</Text>
      <Card style={styles.menuCard}>
        <MenuItem
          icon={UserRound}
          label="Admin Profile"
          subtitle="Edit personal info & password"
          onPress={() => navigation.navigate('Profile')}
        />
        <MenuItem
          icon={SlidersHorizontal}
          label="Settings"
          subtitle="Court timings, pricing & alert preferences"
          onPress={() => navigation.navigate('Settings')}
          color={colors.success}
          last
        />
      </Card>

      <Text style={styles.group}>MULTI-STAFF LIVE SYNC</Text>
      <Card style={{ padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={[
              styles.menuIcon,
              {
                backgroundColor: backendConnected && !pendingSync ? colors.successSoft : '#EEF2FA',
              },
            ]}
          >
            <Database
              size={20}
              color={backendConnected && !pendingSync ? colors.success : colors.navy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>
              {backendConnected && !pendingSync
                ? 'Live Synced (Shared Database)'
                : pendingSync
                  ? 'Saved on Phone · Pending Sync'
                  : 'Offline Ready · Phone Storage'}
            </Text>
            <Text style={styles.menuSub}>
              {lastSyncedAt
                ? `Last synced at ${lastSyncedAt} · ${getApiBaseUrl()}`
                : `Server: ${getApiBaseUrl()}`}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button
            title={syncing ? 'Syncing...' : 'Sync Now'}
            icon={RefreshCw}
            small
            variant={pendingSync ? 'primary' : 'outline'}
            loading={syncing}
            onPress={handleManualSync}
            style={{ flex: 1 }}
          />
          <Button
            title={editingServer ? 'Cancel' : 'Server URL'}
            small
            variant="ghost"
            onPress={() => {
              setServerDraft(serverUrl || '');
              setEditingServer((v) => !v);
            }}
          />
        </View>

        {editingServer ? (
          <View style={{ marginTop: 12 }}>
            <Input
              label="Shared Server URL / Laptop IP"
              value={serverDraft}
              onChangeText={setServerDraft}
              placeholder="e.g. https://your-api.onrender.com or 192.168.129.170"
              containerStyle={{ marginBottom: 8 }}
            />
            <Button
              title="Save Server & Sync Now"
              icon={CheckCircle2}
              small
              onPress={handleSaveServer}
            />
          </View>
        ) : null}
      </Card>

      <Button
        title="Logout"
        icon={LogOut}
        variant="danger"
        onPress={() => {
          setAuthToken('');
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        }}
        style={{ marginTop: 20 }}
      />
    </Screen>
  );
}

export function NotificationsScreen({ navigation }) {
  const { notifications, markNotification, markAllNotifications } = useApp();
  const [filter, setFilter] = useState('All');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(
    () =>
      notifications.filter((n) => {
        if (filter === 'All') return true;
        if (filter === 'New Bookings') return n.type === 'booking';
        if (filter === 'Payments') return n.type === 'payment';
        if (filter === 'Cancellations') return n.type === 'cancellation';
        if (filter === 'Upcoming') return n.type === 'upcoming';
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
          subtitle={`${unreadCount} unread updates`}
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
        {['All', 'New Bookings', 'Payments', 'Cancellations', 'Upcoming'].map((tab) => (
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
                pressed && { opacity: 0.85 },
              ]}
            >
              <View style={[styles.notifIcon, { backgroundColor: bg }]}>
                <Icon size={19} color={color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.notifHead}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  {!item.read ? <View style={styles.unreadDot} /> : null}
                </View>
                <Text style={styles.notifBody}>{item.body}</Text>
                <Text style={styles.notifTime}>{item.time}</Text>
              </View>
            </Pressable>
          );
        })
      ) : (
        <EmptyState
          title="No notifications in this category"
          body="Alerts for court bookings, cancellations, and payments appear here."
        />
      )}
    </Screen>
  );
}

export function ReportsScreen({ navigation }) {
  const { bookings, expenses, courtSettings, createExpense, deleteExpense } = useApp();
  const [period, setPeriod] = useState('Weekly');
  const [expenseModal, setExpenseModal] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Shuttlecocks');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');
  const [savingExp, setSavingExp] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const todayKey = toDateKey(0);
  const analytics = useMemo(() => computeBookingAnalytics(bookings, expenses), [bookings, expenses]);
  const todayPaid = analytics.todayRevenue;
  const weeklyPaid = analytics.weeklyRevenue;
  const monthlyPaid = analytics.monthlyRevenue;
  const cashTotal = analytics.cashTotal;
  const onlineTotal = analytics.onlineTotal;
  const pendingTotal = analytics.pendingTotal;

  const totalBookings = bookings.length;
  const confirmedPct = Math.round(
    (bookings.filter((b) => b.status === 'Confirmed').length / Math.max(totalBookings, 1)) * 100,
  );
  const pendingPct = Math.round(
    (bookings.filter((b) => b.status === 'Pending').length / Math.max(totalBookings, 1)) * 100,
  );
  const cancelledPct = Math.max(0, 100 - confirmedPct - pendingPct);

  const whatsappCount = bookings.filter((b) => b.source === 'WhatsApp').length;
  const manualCount = bookings.filter((b) => b.source === 'Manual').length;

  const todayCash = bookings
    .filter((b) => b.date === todayKey && b.payment === 'Paid' && b.method === 'Cash' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + b.amount, 0);
  const todayOnline = bookings
    .filter((b) => b.date === todayKey && b.payment === 'Paid' && b.method === 'Online / QR' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + b.amount, 0);
  const todayPending = bookings
    .filter((b) => b.date === todayKey && b.payment === 'Unpaid' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + b.amount, 0);

  const periodStats = {
    Daily: {
      revenue: todayPaid,
      growth: 'Today (Live)',
      cash: todayCash,
      online: todayOnline,
      pending: todayPending,
      count: bookings.filter((b) => b.date === todayKey && b.status !== 'Cancelled').length,
      series: analytics.dailySeries,
    },
    Weekly: {
      revenue: weeklyPaid,
      growth: 'Last 7 Days',
      cash: cashTotal,
      online: onlineTotal,
      pending: pendingTotal,
      count: bookings.filter((b) => b.status !== 'Cancelled').length,
      series: analytics.weeklySeries,
    },
    Monthly: {
      revenue: monthlyPaid,
      growth: 'This Month',
      cash: cashTotal,
      online: onlineTotal,
      pending: pendingTotal,
      count: bookings.filter((b) => b.status !== 'Cancelled').length,
      series: analytics.monthlySeries,
    },
  }[period];

  const handleExportCsv = async () => {
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Type', 'ID', 'Date', 'Slot / Category', 'Party / Title', 'Status', 'Method', 'Amount (INR)'],
      ...bookings.map((b) => [
        'Booking',
        b.id,
        b.date,
        b.time,
        b.customer,
        `${b.status} / ${b.payment}`,
        b.method || '-',
        b.amount,
      ]),
      ...expenses.map((e) => [
        'Expense',
        e.id,
        e.date,
        e.category,
        e.title,
        'Recorded',
        'Outflow',
        -Math.abs(e.amount),
      ]),
    ];
    const csv = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');

    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `jsk-badminton-ledger-${todayKey}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setFeedback('Ledger CSV downloaded!');
        return;
      }
      await Share.share({
        title: `${courtSettings.shortName} Ledger (${todayKey})`,
        message: csv,
      });
    } catch {
      setFeedback('Could not export CSV.');
    }
  };

  const handleSaveExpense = async () => {
    const parsed = Number(expAmount);
    if (!expTitle.trim() || Number.isNaN(parsed) || parsed <= 0) {
      setError('Enter expense title and a positive amount.');
      return;
    }
    setError('');
    setSavingExp(true);
    const res = await createExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: parsed,
      date: todayKey,
      note: expNote.trim(),
    });
    setSavingExp(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setExpenseModal(false);
    setExpTitle('');
    setExpAmount('');
    setExpNote('');
    setFeedback(`Logged expense: ₹${parsed.toLocaleString('en-IN')}.`);
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Reports & Analytics"
          subtitle="Jai Shivaray Kelivanam · Revenue, Expenses & Profit"
          back
          navigation={navigation}
          action={
            <Pressable onPress={handleExportCsv} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Export CSV</Text>
            </Pressable>
          }
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
      {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

      <View style={styles.periodRow}>
        {['Daily', 'Weekly', 'Monthly'].map((p) => (
          <Chip
            key={p}
            label={p}
            active={period === p}
            onPress={() => setPeriod(p)}
            style={{ flex: 1, justifyContent: 'center' }}
          />
        ))}
      </View>

      {/* Rich Dark-Red Revenue Chart Card */}
      <View style={styles.reportHero}>
        <View style={styles.reportHeroHead}>
          <View>
            <Text style={styles.reportHeroEyebrow}>{period.toUpperCase()} REVENUE</Text>
            <Text style={styles.reportHeroAmount}>
              ₹{periodStats.revenue.toLocaleString('en-IN')}
            </Text>
            <View style={styles.growthBadge}>
              <ArrowUpRight size={13} color={colors.success} strokeWidth={2.8} />
              <Text style={styles.growthBadgeText}>{periodStats.growth}</Text>
            </View>
          </View>
          <View style={styles.reportHeroIcon}>
            <WalletCards size={24} color={colors.white} />
          </View>
        </View>

        <View style={styles.chartBox}>
          <RevenueBarChart
            data={periodStats.series}
            dark
            formatValue={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`)}
          />
        </View>
      </View>

      {/* Daily / Weekly / Monthly Comparison Strip */}
      <View style={styles.revTriplet}>
        <Card style={styles.revMini}>
          <Text style={styles.revMiniLbl}>Month Rev</Text>
          <Text style={styles.revMiniVal}>₹{monthlyPaid.toLocaleString('en-IN')}</Text>
        </Card>
        <Card style={styles.revMini}>
          <Text style={styles.revMiniLbl}>Expenses</Text>
          <Text style={[styles.revMiniVal, { color: colors.danger }]}>
            ₹{analytics.monthlyExpenses.toLocaleString('en-IN')}
          </Text>
        </Card>
        <Card style={styles.revMini}>
          <Text style={styles.revMiniLbl}>Net Profit</Text>
          <Text
            style={[
              styles.revMiniVal,
              { color: analytics.netProfit >= 0 ? colors.success : colors.danger },
            ]}
          >
            ₹{analytics.netProfit.toLocaleString('en-IN')}
          </Text>
        </Card>
      </View>

      {/* 4 Breakdown Stat Cards */}
      <View style={styles.reportGrid}>
        <Card style={styles.reportStat}>
          <View style={[styles.statIconWrap, { backgroundColor: colors.lightRed }]}>
            <CalendarDays size={18} color={colors.red} />
          </View>
          <Text style={styles.reportVal}>{periodStats.count}</Text>
          <Text style={styles.reportLbl}>{period} Bookings</Text>
        </Card>

        <Card style={styles.reportStat}>
          <View style={[styles.statIconWrap, { backgroundColor: colors.successSoft }]}>
            <Banknote size={18} color={colors.success} />
          </View>
          <Text style={styles.reportVal}>₹{periodStats.cash.toLocaleString('en-IN')}</Text>
          <Text style={styles.reportLbl}>Cash Collection</Text>
        </Card>

        <Card style={styles.reportStat}>
          <View style={[styles.statIconWrap, { backgroundColor: colors.lightRed }]}>
            <QrCode size={18} color={colors.red} />
          </View>
          <Text style={styles.reportVal}>₹{periodStats.online.toLocaleString('en-IN')}</Text>
          <Text style={styles.reportLbl}>Online / QR Collection</Text>
        </Card>

        <Card style={styles.reportStat}>
          <View style={[styles.statIconWrap, { backgroundColor: colors.warningSoft }]}>
            <CircleDollarSign size={18} color="#B45309" />
          </View>
          <Text style={styles.reportVal}>₹{periodStats.pending.toLocaleString('en-IN')}</Text>
          <Text style={styles.reportLbl}>Pending Payments</Text>
        </Card>
      </View>

      {/* Booking Analytics */}
      <Text style={styles.sectionTitle}>Booking Analytics</Text>
      <Card style={{ gap: 14 }}>
        {[
          { label: 'Confirmed Bookings', value: confirmedPct, color: colors.success },
          { label: 'Pending Confirmation', value: pendingPct, color: colors.warning },
          { label: 'Cancelled Bookings', value: cancelledPct, color: colors.danger },
        ].map((item) => (
          <View key={item.label} style={{ gap: 6 }}>
            <View style={styles.progressHead}>
              <Text style={styles.progressLabel}>{item.label}</Text>
              <Text style={styles.progressValue}>{item.value}%</Text>
            </View>
            <ProgressBar percent={item.value} color={item.color} height={8} />
          </View>
        ))}

        <View style={styles.sourceSplit}>
          <Text style={styles.sourceTitle}>Booking Source Mix</Text>
          <View style={styles.sourceBadges}>
            <Badge value={`WhatsApp (${whatsappCount})`} />
            <Badge value={`Manual (${manualCount})`} />
          </View>
        </View>
      </Card>

      {/* Popular Hours */}
      <Text style={styles.sectionTitle}>Peak Court Hours</Text>
      <Card style={{ gap: 12 }}>
        {analytics.popularSlots.length ? (
          analytics.popularSlots.map((slot) => (
            <View key={slot.time} style={{ gap: 5 }}>
              <View style={styles.progressHead}>
                <Text style={styles.progressLabel}>{slot.time}</Text>
                <Text style={styles.progressValue}>{slot.bookings} sessions</Text>
              </View>
              <ProgressBar percent={slot.occupancy} color={colors.red} height={7} />
            </View>
          ))
        ) : (
          <Text style={styles.menuSub}>No bookings recorded yet.</Text>
        )}
      </Card>

      {/* Court Expenses & Net Profit Tracker */}
      <View style={styles.expenseHeaderRow}>
        <Text style={styles.sectionTitle}>Court Expenses ({expenses.length})</Text>
        <Pressable
          onPress={() => {
            setError('');
            setExpenseModal(true);
          }}
          style={styles.addExpensePill}
        >
          <Plus size={14} color={colors.white} strokeWidth={2.5} />
          <Text style={styles.addExpenseText}>Log Expense</Text>
        </Pressable>
      </View>
      <Card style={{ paddingVertical: 6 }}>
        {expenses.length ? (
          expenses.map((exp, idx, arr) => (
            <View
              key={exp.id}
              style={[
                styles.expenseRow,
                idx === arr.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <View style={[styles.statIconWrap, { backgroundColor: colors.dangerSoft }]}>
                <Receipt size={16} color={colors.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>{exp.title}</Text>
                <Text style={styles.menuSub}>
                  {exp.category} · {formatDateDisplay(exp.date)}
                  {exp.note ? ` · ${exp.note}` : ''}
                </Text>
              </View>
              <Text style={styles.expenseAmt}>-₹{exp.amount.toLocaleString('en-IN')}</Text>
              <Pressable
                onPress={async () => {
                  await deleteExpense(exp.id);
                  setFeedback('Expense removed.');
                }}
                hitSlop={8}
              >
                <Trash2 size={15} color={colors.subtle} />
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={[styles.menuSub, { paddingVertical: 12 }]}>
            No court expenses logged yet.
          </Text>
        )}
      </Card>

      <Button
        title="Export Full Ledger (CSV)"
        icon={Download}
        variant="navy"
        onPress={handleExportCsv}
        style={{ marginTop: 16 }}
      />

      {/* Log Expense Modal */}
      <Modal
        transparent
        visible={expenseModal}
        animationType="fade"
        onRequestClose={() => setExpenseModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={[styles.modalCard, { alignItems: 'stretch' }]}>
            <Text style={styles.modalTitle}>Log Court Expense</Text>
            <Input
              label="Expense Title"
              value={expTitle}
              onChangeText={setExpTitle}
              placeholder="e.g. Shuttlecocks Box / Light Bill"
              containerStyle={{ marginTop: 12 }}
            />
            <Input
              label="Amount (₹)"
              value={expAmount}
              onChangeText={setExpAmount}
              keyboardType="numeric"
              placeholder="e.g. 1200"
            />
            <Text style={[styles.switchTitle, { marginBottom: 8 }]}>Category</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {['Shuttlecocks', 'Maintenance', 'Electricity', 'Staff', 'Other'].map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  active={expCategory === cat}
                  onPress={() => setExpCategory(cat)}
                />
              ))}
            </View>
            <Input
              label="Note (Optional)"
              value={expNote}
              onChangeText={setExpNote}
              placeholder="Vendor or bill note"
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Button
                title="Cancel"
                variant="outline"
                small
                onPress={() => setExpenseModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Expense"
                icon={CheckCircle2}
                small
                loading={savingExp}
                onPress={handleSaveExpense}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

export function ProfileScreen({ navigation }) {
  const { adminProfile, courtSettings, updateAdminProfile } = useApp();
  const [name, setName] = useState(adminProfile.name);
  const [phone, setPhone] = useState(adminProfile.phone);
  const [editing, setEditing] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const saveProfile = () => {
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid full name and 10-digit mobile number.');
      return;
    }
    updateAdminProfile({ name, phone });
    setEditing(false);
    setError('');
    setFeedback('Admin profile updated successfully.');
  };

  const savePassword = async () => {
    if (!currentPass || newPass.length < 6) {
      setError('Enter current password and a new password (min 6 chars).');
      return;
    }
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
    setChangingPass(false);
    setError('');
    setFeedback('Admin password updated successfully.');
  };

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Admin Profile"
          subtitle="Account & security details"
          back
          navigation={navigation}
          action={
            <Pressable
              onPress={() => {
                setEditing((e) => !e);
                setError('');
              }}
              style={styles.markAllBtn}
            >
              <Text style={styles.markAllText}>{editing ? 'Cancel' : 'Edit'}</Text>
            </Pressable>
          }
        />
      }
    >
      <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
      {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}

      <Card style={styles.profileBanner}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileInitials}>{adminProfile.initials}</Text>
        </View>
        <Text style={styles.profileName}>{adminProfile.name}</Text>
        <Text style={styles.profileRole}>{adminProfile.role}</Text>
        <View style={styles.rolePill}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={styles.rolePillText}>Full Court Access · Active since {adminProfile.since}</Text>
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Input
          label="Full Name"
          icon={UserRound}
          value={name}
          onChangeText={setName}
          editable={editing}
        />
        <Input
          label="Mobile Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          editable={editing}
        />
        <Input
          label="Admin Email"
          value={adminProfile.email}
          editable={false}
          containerStyle={{ marginBottom: editing ? 14 : 0 }}
        />
        {editing ? (
          <Button title="Save Profile Changes" icon={CheckCircle2} onPress={saveProfile} />
        ) : null}
      </Card>

      <Text style={styles.group}>SECURITY & APPLICATION</Text>
      <Card style={styles.menuCard}>
        <MenuItem
          icon={KeyRound}
          label="Change Password"
          subtitle="Update login password"
          onPress={() => {
            setChangingPass((v) => !v);
            setError('');
          }}
          color={colors.warning}
        />
        <MenuItem
          icon={Info}
          label="About Application"
          subtitle={`${courtSettings.shortName} Admin · v1.0.0`}
          onPress={() => setAboutOpen(true)}
          last
        />
      </Card>

      {changingPass ? (
        <Card style={{ marginTop: 12 }}>
          <Input
            label="Current Password"
            value={currentPass}
            onChangeText={setCurrentPass}
            secureTextEntry
            placeholder="Enter current password"
          />
          <Input
            label="New Password"
            value={newPass}
            onChangeText={setNewPass}
            secureTextEntry
            placeholder="Minimum 6 characters"
          />
          <Button title="Update Password" onPress={savePassword} />
        </Card>
      ) : null}

      <Button
        title="Logout"
        icon={LogOut}
        variant="danger"
        onPress={() => {
          setAuthToken('');
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        }}
        style={{ marginTop: 20 }}
      />

      <Modal
        transparent
        visible={aboutOpen}
        animationType="fade"
        onRequestClose={() => setAboutOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <View style={styles.aboutIcon}>
              <Info size={26} color={colors.red} />
            </View>
            <Text style={styles.modalTitle}>Jai Shivaray Kelivanam Admin</Text>
            <Text style={styles.modalBody}>
              Version 1.0.0 · Built for managing 1 Badminton Court ({courtSettings.openingTime} –{' '}
              {courtSettings.closingTime}, ₹{courtSettings.pricePerHour}/hr, 1–3 hr slots · Offline
              Ready).
            </Text>
            <Button
              title="Close"
              onPress={() => setAboutOpen(false)}
              style={{ width: '100%', marginTop: 18 }}
            />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

export function SettingsScreen({ navigation }) {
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
        <View style={styles.courtFixedBadge}>
          <Text style={styles.courtFixedText}>Active Facility: 1 Badminton Court</Text>
          <Badge value="Confirmed" />
        </View>

        <Input
          label="Court Name"
          icon={Building2}
          value={courtName}
          onChangeText={setCourtName}
        />
        <View style={styles.twoFields}>
          <Input
            label="Opening Time"
            icon={Clock3}
            value={opening}
            onChangeText={setOpening}
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Closing Time"
            icon={Clock3}
            value={closing}
            onChangeText={setClosing}
            containerStyle={{ flex: 1 }}
          />
        </View>
        <View style={styles.twoFields}>
          <Input
            label="Slot Duration"
            icon={CalendarDays}
            value={duration}
            onChangeText={setDuration}
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Price / Hour (₹)"
            icon={IndianRupee}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            containerStyle={{ flex: 1 }}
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
  adminHeroCard: {
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    ...shadow,
  },
  adminAvatar: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminInitial: { color: colors.red, fontSize: 17, fontWeight: '900' },
  adminName: { color: colors.white, fontSize: 17, fontWeight: '900' },
  adminRole: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600', marginTop: 2 },
  adminCourt: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '700', marginTop: 3 },

  courtSpecStrip: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  specItem: { flex: 1, alignItems: 'center' },
  specVal: { color: colors.navy, fontSize: 12, fontWeight: '900' },
  specLbl: { color: colors.muted, fontSize: 10, fontWeight: '600', marginTop: 2 },
  specDiv: { width: 1, height: 26, backgroundColor: colors.border },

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
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  menuBadgeText: { color: colors.red, fontSize: 10, fontWeight: '800' },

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
  notifBody: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  notifTime: { color: colors.subtle, fontSize: 10, fontWeight: '700', marginTop: 5 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red },

  periodRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  reportHero: {
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 18,
    ...shadow,
  },
  reportHeroHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  reportHeroEyebrow: { color: 'rgba(255,255,255,0.72)', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  reportHeroAmount: { color: colors.white, fontSize: 30, fontWeight: '900', marginTop: 4 },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    marginTop: 6,
  },
  growthBadgeText: { color: colors.success, fontSize: 11, fontWeight: '800' },
  reportHeroIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartBox: { marginTop: 14 },

  revTriplet: { flexDirection: 'row', gap: 8, marginTop: 12 },
  revMini: { flex: 1, padding: 12, alignItems: 'center' },
  revMiniLbl: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  revMiniVal: { color: colors.navy, fontSize: 14, fontWeight: '900', marginTop: 3 },

  reportGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 12 },
  reportStat: { width: '48.5%', padding: 14 },
  statIconWrap: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  reportVal: { color: colors.navy, fontSize: 20, fontWeight: '900', marginTop: 10 },
  reportLbl: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },

  sectionTitle: { color: colors.navy, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { color: colors.navy, fontSize: 12, fontWeight: '700' },
  progressValue: { color: colors.navy, fontSize: 12, fontWeight: '900' },
  sourceSplit: {
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sourceTitle: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  sourceBadges: { flexDirection: 'row', gap: 6 },

  profileBanner: { alignItems: 'center', paddingVertical: 20 },
  profileAvatar: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: colors.lightRed,
    borderWidth: 2,
    borderColor: colors.redBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitials: { color: colors.red, fontSize: 26, fontWeight: '900' },
  profileName: { color: colors.navy, fontSize: 20, fontWeight: '900', marginTop: 10 },
  profileRole: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    marginTop: 12,
  },
  rolePillText: { color: colors.success, fontSize: 11, fontWeight: '800' },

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
  modalCard: { padding: 22, borderRadius: 22, alignItems: 'center' },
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
  expenseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  addExpensePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.red,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
  },
  addExpenseText: { color: colors.white, fontSize: 11.5, fontWeight: '800' },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  expenseAmt: { color: colors.danger, fontSize: 13.5, fontWeight: '900' },
});
