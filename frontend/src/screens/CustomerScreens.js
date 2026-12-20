import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  UserRound,
  WalletCards,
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
  SearchBox,
  TicketDivider,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { BASE_TIME_SLOTS } from '../data/mockData';
import { formatDateDisplay, toDateKey } from '../utils/dates';
import { openWhatsAppChat } from '../utils/whatsapp';
import { colors, shadow } from '../theme';

export function CustomersScreen({ navigation, route }) {
  const {
    customers,
    memberships,
    courtSettings,
    createMembership,
    renewMembership,
    deleteMembership,
  } = useApp();

  const [section, setSection] = useState(route.params?.tab === 'passes' ? 'Passes' : 'Players');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Monthly Pass Add Modal state
  const [passOpen, setPassOpen] = useState(false);
  const [passName, setPassName] = useState('');
  const [passPhone, setPassPhone] = useState('');
  const [passPlan, setPassPlan] = useState('Monthly Morning Pass');
  const [passFee, setPassFee] = useState('2500');
  const [passSlot, setPassSlot] = useState('6:00 – 7:00 AM');
  const [passMethod, setPassMethod] = useState('Online / QR');
  const [savingPass, setSavingPass] = useState(false);

  const todayKey = toDateKey(0);

  const list = useMemo(() => {
    const base = customers.filter((c) => {
      const matchQuery = `${c.name} ${c.phone} ${c.favoriteSlot}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
      if (!matchQuery) return false;
      if (filter === 'Playing Today') return c.lastVisit === todayKey;
      if (filter === 'VIP Players') return c.tier === 'VIP Player';
      return true;
    });
    if (filter === 'Top Spenders') {
      return [...base].sort((a, b) => b.spent - a.spent);
    }
    return base;
  }, [customers, query, filter, todayKey]);

  const filteredPasses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memberships.filter((m) =>
      `${m.customer} ${m.phone} ${m.timeSlot} ${m.planName}`.toLowerCase().includes(q),
    );
  }, [memberships, query]);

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
      startDate: todayKey,
      durationDays: 30,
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
    setFeedback(`Created 30-day pass for ${passName.trim()} (${passSlot}).`);
  };

  const renderCustomer = ({ item: customer }) => (
    <Card
      style={styles.customerCard}
      onPress={() => navigation.navigate('CustomerDetails', { id: customer.id })}
    >
      <Avatar
        name={customer.name}
        photoUrl={customer.photoUrl}
        size={48}
        tone={customer.tier === 'VIP Player' ? 'red' : 'navy'}
      />
      <View style={{ flex: 1 }}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {customer.name}
          </Text>
          <Badge value={customer.tier} />
        </View>
        <View style={styles.metaRow}>
          <Phone size={11} color={colors.muted} />
          <Text style={styles.meta}>{customer.phone}</Text>
          <Text style={styles.dot}>·</Text>
          <Clock3 size={11} color={colors.muted} />
          <Text style={styles.meta}>{customer.favoriteSlot}</Text>
        </View>
        <Text style={styles.visit}>
          {customer.lastVisit === todayKey
            ? 'Playing today'
            : `Last visit: ${formatDateDisplay(customer.lastVisit)}`}
        </Text>
      </View>
      <View style={styles.rightStats}>
        <Text style={styles.spentValue}>₹{customer.spent.toLocaleString('en-IN')}</Text>
        <Text style={styles.bookingsLabel}>{customer.bookings} bookings</Text>
      </View>
    </Card>
  );

  const renderPass = ({ item: pass }) => {
    const expiringSoon = pass.daysRemaining >= 0 && pass.daysRemaining <= 5;
    return (
      <Card style={styles.passCard}>
        <View style={styles.passTopRow}>
          <Avatar name={pass.customer} size={42} tone="red" />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {pass.customer}
            </Text>
            <Text style={styles.meta}>
              {pass.planName} · {pass.timeSlot}
            </Text>
          </View>
          <Badge value={pass.status} />
        </View>

        <View style={styles.passDatesRow}>
          <Text style={styles.passDatesText}>
            Valid: {pass.startDate} → {pass.endDate}
          </Text>
          <Text
            style={[
              styles.passDaysLeft,
              {
                color:
                  pass.daysRemaining < 0
                    ? colors.danger
                    : expiringSoon
                      ? '#B45309'
                      : colors.success,
              },
            ]}
          >
            {pass.daysRemaining < 0 ? 'Expired' : `${pass.daysRemaining}d left`}
          </Text>
        </View>

        <View style={styles.passFootRow}>
          <Text style={styles.spentValue}>
            ₹{pass.monthlyFee.toLocaleString('en-IN')} <Text style={styles.bookingsLabel}>/ 30 days</Text>
          </Text>
          <View style={styles.passActions}>
            <Pressable
              onPress={async () => {
                const msg = [
                  `🏸 *${courtSettings.courtName}*`,
                  `Hi ${pass.customer},`,
                  `Reminder for your *${pass.planName}* (${pass.timeSlot}).`,
                  pass.daysRemaining < 0
                    ? `Your pass expired on *${pass.endDate}*.`
                    : `Your pass expires in *${pass.daysRemaining} day(s)* (${pass.endDate}).`,
                  `Renewal Fee: *₹${pass.monthlyFee}*`,
                ].join('\n');
                try {
                  await openWhatsAppChat({ phone: pass.phone, message: msg });
                } catch {
                  setFeedback('Could not open WhatsApp.');
                }
              }}
              style={styles.passWaBtn}
            >
              <MessageCircle size={13} color={colors.success} />
              <Text style={styles.passWaText}>Remind</Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                const res = await renewMembership(pass.id, { durationDays: 30, payment: 'Paid', method: pass.method });
                if (res?.error) setFeedback(res.error);
                else setFeedback(`Renewed ${pass.customer}'s pass for 30 days.`);
              }}
              style={styles.passRenewBtn}
            >
              <RefreshCw size={12} color={colors.white} />
              <Text style={styles.passRenewText}>+30D</Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                await deleteMembership(pass.id);
                setFeedback(`Removed pass ${pass.id}.`);
              }}
              style={styles.passDelBtn}
            >
              <Trash2 size={13} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <Screen
      scroll={false}
      topColor={colors.red}
      edges={['top', 'bottom']}
      contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}
      header={
        <RedHeader
          title="Players & Passes"
          subtitle={`${customers.length} players · ${memberships.length} monthly passes`}
          back
          navigation={navigation}
          action={
            section === 'Passes' ? (
              <Button
                title="Add Pass"
                icon={Plus}
                small
                variant="navy"
                onPress={() => {
                  setError('');
                  setPassOpen(true);
                }}
              />
            ) : null
          }
        />
      }
    >
      <FlatList
        data={section === 'Players' ? list : filteredPasses}
        keyExtractor={(item) => item.id}
        renderItem={section === 'Players' ? renderCustomer : renderPass}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listPad}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
            <View style={styles.segmentWrap}>
              {['Players', 'Passes'].map((tab) => (
                <Pressable
                  key={tab}
                  onPress={() => setSection(tab)}
                  style={[styles.segmentBtn, section === tab && styles.segmentActive]}
                >
                  <Text style={[styles.segmentText, section === tab && styles.segmentTextActive]}>
                    {tab === 'Players' ? `Players (${customers.length})` : `Monthly Passes (${memberships.length})`}
                  </Text>
                </Pressable>
              ))}
            </View>

            <SearchBox
              value={query}
              onChangeText={setQuery}
              placeholder={
                section === 'Players'
                  ? 'Search player name or mobile number'
                  : 'Search pass holder, slot, or plan'
              }
            />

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
                    active={filter === f}
                    onPress={() => setFilter(f)}
                  />
                ))}
              </ScrollView>
            ) : (
              <View style={{ height: 12 }} />
            )}
          </View>
        }
        ListEmptyComponent={
          section === 'Players' ? (
            <EmptyState
              title="No players found"
              body="Try a different name, phone number, or filter."
            />
          ) : (
            <EmptyState
              title="No monthly passes yet"
              body="Add fixed monthly morning or evening batches for regular players."
              actionLabel="Add Monthly Pass"
              onAction={() => setPassOpen(true)}
            />
          )
        }
      />

      {/* Add Monthly Membership Modal */}
      <Modal
        transparent
        visible={passOpen}
        animationType="fade"
        onRequestClose={() => setPassOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Monthly Pass (30 Days)</Text>
            {error ? <ToastBanner message={error} tone="danger" onDismiss={() => setError('')} /> : null}
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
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
              <Input
                label="Pass Name"
                value={passPlan}
                onChangeText={setPassPlan}
                placeholder="Monthly Morning Pass"
              />
              <Input
                label="Monthly Fee (₹)"
                value={passFee}
                onChangeText={setPassFee}
                keyboardType="numeric"
              />

              <Text style={styles.modalFieldLabel}>Fixed Daily Slot</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
              >
                {BASE_TIME_SLOTS.map((s) => (
                  <Chip
                    key={s.time}
                    label={s.shortTime}
                    active={passSlot === s.time}
                    onPress={() => setPassSlot(s.time)}
                  />
                ))}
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
                title="Create Pass"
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
    </Screen>
  );
}

export function CustomerDetailsScreen({ route, navigation }) {
  const { customers, bookings } = useApp();
  const customer = customers.find((c) => c.id === route.params?.id);

  if (!customer) {
    return (
      <Screen
        topColor={colors.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Customer Not Found" back navigation={navigation} />}
      >
        <EmptyState title="Player unavailable" body="Customer profile could not be found." />
      </Screen>
    );
  }

  const normalizedPhone = customer.phone.replace(/\D/g, '');
  const history = bookings.filter(
    (b) => b.phone.replace(/\D/g, '') === normalizedPhone,
  );

  return (
    <Screen
      topColor={colors.red}
      edges={['top', 'bottom']}
      header={
        <RedHeader
          title="Customer Profile"
          subtitle={customer.id}
          back
          navigation={navigation}
          action={<Badge value={customer.tier} />}
        />
      }
    >
      <Card style={styles.profileCard}>
        <Avatar
          name={customer.name}
          photoUrl={customer.photoUrl}
          size={76}
          radiusSize={24}
          tone="red"
        />
        <Text style={styles.profileName}>{customer.name}</Text>
        <View style={styles.phoneRow}>
          <Phone size={14} color={colors.muted} />
          <Text style={styles.profilePhone}>{customer.phone}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <CalendarDays size={18} color={colors.red} />
            <Text style={styles.statValue}>{customer.bookings}</Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <WalletCards size={18} color={colors.success} />
            <Text style={styles.statValue}>₹{customer.spent.toLocaleString('en-IN')}</Text>
            <Text style={styles.statLabel}>Total Paid</Text>
          </View>
        </View>

        <TicketDivider notchColor={colors.background} />

        <View style={styles.metaDetails}>
          <View style={styles.detailRow}>
            <Star size={16} color={colors.warning} />
            <Text style={styles.detailLabel}>Favorite Time Slot</Text>
            <Text style={styles.detailVal}>{customer.favoriteSlot}</Text>
          </View>
          <View style={styles.detailRow}>
            <UserRound size={16} color={colors.red} />
            <Text style={styles.detailLabel}>Preferred Court</Text>
            <Text style={styles.detailVal}>Court 1 (Main)</Text>
          </View>
        </View>
      </Card>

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
          <Text style={styles.meta}>No bookings recorded in current session.</Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  listPad: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 },
  listHeader: { marginBottom: 4 },
  chipsRow: { gap: 8, paddingVertical: 12 },

  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.red },
  segmentText: { color: colors.muted, fontSize: 12.5, fontWeight: '800' },
  segmentTextActive: { color: colors.white },

  customerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.navy, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' },
  meta: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  dot: { color: colors.subtle, fontWeight: '800' },
  visit: { color: colors.success, fontSize: 11, fontWeight: '700', marginTop: 4 },
  rightStats: { alignItems: 'flex-end' },
  spentValue: { color: colors.navy, fontSize: 15, fontWeight: '900' },
  bookingsLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', marginTop: 2 },

  passCard: { marginBottom: 10, gap: 10 },
  passTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  passDatesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  passDatesText: { color: colors.navy, fontSize: 11, fontWeight: '600' },
  passDaysLeft: { fontSize: 11, fontWeight: '800' },
  passFootRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  passWaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  passWaText: { color: colors.success, fontSize: 11, fontWeight: '800' },
  passRenewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.navy,
  },
  passRenewText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  passDelBtn: {
    padding: 6,
    borderRadius: 9,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 33, 61, 0.56)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { padding: 18, borderRadius: 20, ...shadow },
  modalTitle: { color: colors.navy, fontSize: 17, fontWeight: '900', marginBottom: 12 },
  modalFieldLabel: { color: colors.navy, fontSize: 12, fontWeight: '700', marginBottom: 6 },

  profileCard: { alignItems: 'center', padding: 18 },
  profileName: { color: colors.navy, fontSize: 21, fontWeight: '900', marginTop: 10 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  profilePhone: { color: colors.muted, fontSize: 13, fontWeight: '600' },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 16,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statDivider: { width: 1, height: 34, backgroundColor: colors.border },
  statValue: { color: colors.navy, fontSize: 19, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },

  metaDetails: { width: '100%', gap: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailLabel: { flex: 1, color: colors.muted, fontSize: 13, fontWeight: '600' },
  detailVal: { color: colors.navy, fontSize: 13, fontWeight: '800' },

  sectionTitle: { color: colors.navy, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  historyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10 },
  historyTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyId: { color: colors.red, fontSize: 12, fontWeight: '800' },
  historyDate: { color: colors.navy, fontSize: 14, fontWeight: '800', marginTop: 4 },
  historySub: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
