import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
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
  Banknote,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  IndianRupee,
  MessageCircle,
  QrCode,
  TrendingUp,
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
  Screen,
  SearchBox,
  TicketDivider,
  ToastBanner,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { formatDateDisplay, toDateKey } from '../utils/dates';
import { openWhatsAppChat } from '../utils/whatsapp';
import { colors, shadow } from '../theme';

export function PaymentsScreen({ navigation }) {
  const { bookings, courtSettings, updatePayment } = useApp();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState('');
  const [tallyOpen, setTallyOpen] = useState(false);

  const todayKey = toDateKey(0);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'Cancelled'),
    [bookings],
  );

  const todayCollected = useMemo(
    () =>
      activeBookings
        .filter((b) => b.date === todayKey && b.payment === 'Paid')
        .reduce((sum, b) => sum + b.amount, 0),
    [activeBookings, todayKey],
  );

  const totalPending = useMemo(
    () =>
      activeBookings
        .filter((b) => b.payment === 'Unpaid')
        .reduce((sum, b) => sum + b.amount, 0),
    [activeBookings],
  );

  const cashTotal = useMemo(
    () =>
      activeBookings
        .filter((b) => b.payment === 'Paid' && b.method === 'Cash')
        .reduce((sum, b) => sum + b.amount, 0),
    [activeBookings],
  );

  const qrTotal = useMemo(
    () =>
      activeBookings
        .filter((b) => b.payment === 'Paid' && b.method === 'Online / QR')
        .reduce((sum, b) => sum + b.amount, 0),
    [activeBookings],
  );

  const paidTotal = cashTotal + qrTotal;
  const cashPct = paidTotal > 0 ? Math.round((cashTotal / paidTotal) * 100) : 50;
  const monthlyCollection = paidTotal;

  const todayTally = useMemo(() => {
    const todayActive = activeBookings.filter((b) => b.date === todayKey);
    const todayCash = todayActive
      .filter((b) => b.payment === 'Paid' && b.method === 'Cash')
      .reduce((s, b) => s + b.amount, 0);
    const todayQr = todayActive
      .filter((b) => b.payment === 'Paid' && b.method === 'Online / QR')
      .reduce((s, b) => s + b.amount, 0);
    const todayUnpaidList = todayActive.filter((b) => b.payment === 'Unpaid');
    const todayPending = todayUnpaidList.reduce((s, b) => s + b.amount, 0);
    const todayCancelled = bookings.filter((b) => b.date === todayKey && b.status === 'Cancelled').length;

    const lines = [
      `📊 *Day Closing Tally — ${courtSettings.shortName}*`,
      `📅 *Date:* Today (${new Date().toLocaleDateString('en-IN')})`,
      `🏸 *Active Bookings:* ${todayActive.length} (${todayCancelled} cancelled)`,
      '',
      `💵 *Cash Collected:* ₹${todayCash.toLocaleString('en-IN')}`,
      `📱 *Online / QR Collected:* ₹${todayQr.toLocaleString('en-IN')}`,
      `✅ *Total Collected:* ₹${(todayCash + todayQr).toLocaleString('en-IN')}`,
      `⏳ *Pending Dues:* ₹${todayPending.toLocaleString('en-IN')}`,
    ];
    if (todayUnpaidList.length) {
      lines.push('', '*Pending Players:*');
      todayUnpaidList.forEach((b) => {
        lines.push(`• ${b.customer} (${b.time}) — ₹${b.amount}`);
      });
    }
    return {
      todayCash,
      todayQr,
      todayTotal: todayCash + todayQr,
      todayPending,
      todayUnpaidList,
      todayCancelled,
      activeCount: todayActive.length,
      message: lines.join('\n'),
    };
  }, [activeBookings, bookings, courtSettings.shortName, todayKey]);

  const filtered = useMemo(
    () =>
      bookings.filter((b) => {
        const method = b.method || 'Cash';
        const matchFilter =
          filter === 'All' || b.payment === filter || method === filter;
        const matchQuery = `${b.customer} ${b.id} ${b.time}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return matchFilter && matchQuery;
      }),
    [bookings, filter, query],
  );

  const counts = useMemo(
    () => ({
      All: bookings.length,
      Unpaid: activeBookings.filter((b) => b.payment === 'Unpaid').length,
      Paid: activeBookings.filter((b) => b.payment === 'Paid').length,
    }),
    [bookings.length, activeBookings],
  );

  const quickMarkPaid = (item, selectedMethod) => {
    updatePayment(item.id, {
      payment: 'Paid',
      method: selectedMethod,
      note: `Paid after match (${selectedMethod})`,
    });
    setFeedback(`${item.customer} (${item.id}) marked Paid via ${selectedMethod} · ₹${item.amount}.`);
  };

  const renderPayment = ({ item }) => {
    const isPaid = item.payment === 'Paid';
    const isQr = item.method === 'Online / QR';
    const canCollect = !isPaid && item.status !== 'Cancelled';
    return (
      <Card
        onPress={() => navigation.navigate('PaymentDetails', { id: item.id })}
        style={styles.paymentCardWrap}
      >
        <View style={styles.paymentRow}>
          <View
            style={[
              styles.methodBox,
              { backgroundColor: isPaid ? colors.successSoft : colors.warningSoft },
            ]}
          >
            {isQr ? (
              <QrCode size={20} color={isPaid ? colors.success : '#B45309'} />
            ) : (
              <Banknote size={20} color={isPaid ? colors.success : '#B45309'} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.customerName}>{item.customer}</Text>
            <Text style={styles.metaText}>
              {item.id} · {formatDateDisplay(item.date)} · {item.time}
            </Text>
            <Text style={styles.methodLabel}>
              {isPaid ? `Paid · ${item.method || 'Cash'}` : 'Pay after match (Unpaid)'}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 5 }}>
            <Text style={styles.amountVal}>₹{item.amount}</Text>
            <Badge value={item.payment} />
          </View>
        </View>

        {canCollect ? (
          <View style={styles.quickCollectBar}>
            <Text style={styles.quickCollectLabel}>Mark Paid:</Text>
            <Pressable
              onPress={() => quickMarkPaid(item, 'Cash')}
              style={({ pressed }) => [styles.quickCashBtn, pressed && { opacity: 0.78 }]}
            >
              <Banknote size={13} color={colors.success} />
              <Text style={styles.quickCashText}>Cash</Text>
            </Pressable>
            <Pressable
              onPress={() => quickMarkPaid(item, 'Online / QR')}
              style={({ pressed }) => [styles.quickQrBtn, pressed && { opacity: 0.78 }]}
            >
              <QrCode size={13} color={colors.red} />
              <Text style={styles.quickQrText}>Online / QR</Text>
            </Pressable>
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <Screen
      scroll={false}
      topColor={colors.red}
      contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}
      header={
        <RedHeader
          title="Payments"
          subtitle="Pay-at-court Cash & Online / QR ledger"
        />
      }
    >
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderPayment}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listPad}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ToastBanner message={feedback} onDismiss={() => setFeedback('')} />
            {/* Daily & Monthly + Pending Cards */}
            <View style={styles.summaryRow}>
              <View style={styles.redSummaryCard}>
                <Text style={styles.redCardLabel}>DAILY COLLECTION</Text>
                <Text style={styles.redCardVal}>
                  ₹{todayCollected.toLocaleString('en-IN')}
                </Text>
                <View style={styles.monthRow}>
                  <TrendingUp size={13} color={colors.red} />
                  <Text style={styles.monthText}>
                    Monthly: ₹{monthlyCollection.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>

              <Card style={styles.pendingCard}>
                <View style={styles.pendingIcon}>
                  <IndianRupee size={18} color="#B45309" />
                </View>
                <Text style={styles.pendingVal}>
                  ₹{totalPending.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.pendingLabel}>Pending Dues</Text>
              </Card>
            </View>

            {/* Cash vs Online / QR Split */}
            <Card style={styles.splitCard}>
              <View style={styles.splitHead}>
                <Text style={styles.splitTitle}>Collection Split (Recorded Paid)</Text>
                <Text style={styles.splitTotal}>₹{paidTotal.toLocaleString('en-IN')}</Text>
              </View>
              <ProgressBar
                percent={cashPct}
                color={colors.success}
                trackColor={colors.red}
                height={8}
              />
              <View style={styles.splitLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.success }]} />
                  <Text style={styles.legendText}>
                    Cash: ₹{cashTotal.toLocaleString('en-IN')} ({cashPct}%)
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.red }]} />
                  <Text style={styles.legendText}>
                    Online / QR: ₹{qrTotal.toLocaleString('en-IN')} ({100 - cashPct}%)
                  </Text>
                </View>
              </View>
            </Card>

            <View style={styles.courtNote}>
              <CreditCard size={15} color={colors.red} />
              <Text style={styles.courtNoteText}>
                Players pay at the court. Tap any booking below to record Cash or QR payment.
              </Text>
              <Pressable onPress={() => setTallyOpen(true)} style={styles.tallyPill}>
                <ClipboardCheck size={14} color={colors.white} />
                <Text style={styles.tallyPillText}>Day Tally</Text>
              </Pressable>
            </View>

            <SearchBox
              value={query}
              onChangeText={setQuery}
              placeholder="Search customer, booking ID, or time"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {['All', 'Unpaid', 'Paid', 'Cash', 'Online / QR'].map((f) => (
                <Chip
                  key={f}
                  label={f}
                  count={counts[f]}
                  active={filter === f}
                  onPress={() => setFilter(f)}
                />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="No payment records found"
            body="Try selecting another payment filter or clearing the search box."
          />
        }
      />

      {/* Today's Closing Tally Modal */}
      <Modal
        transparent
        visible={tallyOpen}
        animationType="fade"
        onRequestClose={() => setTallyOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.tallyTitle}>Today’s Closing Tally</Text>
            <Text style={styles.tallySub}>
              {todayTally.activeCount} active · {todayTally.todayCancelled} cancelled today
            </Text>

            <View style={styles.tallyTotalBanner}>
              <Text style={styles.tallyTotalLbl}>TOTAL COLLECTED TODAY</Text>
              <Text style={styles.tallyTotalVal}>
                ₹{todayTally.todayTotal.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.tallyTotalBreak}>
                Cash ₹{todayTally.todayCash.toLocaleString('en-IN')} + Online / QR ₹
                {todayTally.todayQr.toLocaleString('en-IN')}
              </Text>
            </View>

            <View style={styles.tallyGrid}>
              <View style={[styles.tallyBox, { backgroundColor: colors.successSoft }]}>
                <Text style={styles.tallyBoxLbl}>Cash</Text>
                <Text style={[styles.tallyBoxVal, { color: colors.success }]}>
                  ₹{todayTally.todayCash.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={[styles.tallyBox, { backgroundColor: colors.lightRed }]}>
                <Text style={styles.tallyBoxLbl}>Online / QR</Text>
                <Text style={[styles.tallyBoxVal, { color: colors.red }]}>
                  ₹{todayTally.todayQr.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={styles.tallyPendingBox}>
              <Text style={styles.tallyPendingHead}>
                Pending Today: ₹{todayTally.todayPending.toLocaleString('en-IN')} (
                {todayTally.todayUnpaidList.length})
              </Text>
              {todayTally.todayUnpaidList.length ? (
                todayTally.todayUnpaidList.map((b) => (
                  <Text key={b.id} style={styles.tallyPendingItem}>
                    • {b.customer} ({b.time}) — ₹{b.amount}
                  </Text>
                ))
              ) : (
                <Text style={styles.tallyPendingItem}>All today’s active bookings are settled!</Text>
              )}
            </View>

            <Button
              title="Send Tally on WhatsApp"
              icon={MessageCircle}
              variant="success"
              small
              onPress={async () => {
                try {
                  await openWhatsAppChat({ message: todayTally.message });
                  setTallyOpen(false);
                } catch {
                  setFeedback('Could not open WhatsApp. Try Copy Text.');
                }
              }}
              style={{ width: '100%', marginTop: 14 }}
            />
            <View style={styles.tallyActions}>
              <Button
                title="Copy Text"
                icon={Copy}
                variant="outline"
                small
                onPress={async () => {
                  try {
                    if (
                      Platform.OS === 'web' &&
                      typeof navigator !== 'undefined' &&
                      navigator.clipboard?.writeText
                    ) {
                      await navigator.clipboard.writeText(todayTally.message);
                      setTallyOpen(false);
                      setFeedback('Today’s Closing Tally copied to clipboard!');
                      return;
                    }
                    await Share.share({ message: todayTally.message });
                    setTallyOpen(false);
                  } catch {
                    setTallyOpen(false);
                  }
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Close"
                variant="ghost"
                small
                onPress={() => setTallyOpen(false)}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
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
        topColor={colors.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Payment Not Found" back navigation={navigation} />}
      >
        <EmptyState title="Record unavailable" body="This booking payment record could not be found." />
      </Screen>
    );
  }

  const handleSave = () => {
    const parsed = Math.max(0, Number(amountText) || payment.amount);
    updatePayment(payment.id, {
      payment: status,
      method,
      amount: parsed,
      note: note.trim(),
    });
    setFeedback(
      status === 'Paid'
        ? `Saved manually: ₹${parsed} Paid via ${method}.`
        : 'Updated payment status to Unpaid.',
    );
  };

  return (
    <Screen
      topColor={colors.red}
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
          <IndianRupee size={28} color={colors.red} />
        </View>
        <Text style={styles.receiptAmount}>₹{payment.amount}</Text>
        <Text style={styles.receiptCustomer}>{payment.customer}</Text>
        <Text style={styles.receiptSub}>
          {courtSettings.courtName} ({payment.court})
        </Text>

        <TicketDivider notchColor={colors.background} />

        <View style={styles.breakdown}>
          {[
            ['Booking ID', payment.id],
            ['Date & Time', `${formatDateDisplay(payment.date)}, ${payment.time}`],
            ['Booking Status', payment.status],
            ['Recorded Method', payment.method || 'Cash'],
            ['Payment Status', payment.payment],
          ].map(([label, val]) => (
            <View key={label} style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>{label}</Text>
              <Text style={styles.breakdownValue}>{val}</Text>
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
              <Icon size={24} color={active ? colors.white : colors.red} />
              <Text style={[styles.methodChoiceTitle, active && { color: colors.white }]}>
                {label}
              </Text>
              <Text style={[styles.methodChoiceSub, active && { color: '#FFE0E2' }]}>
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

      <Text style={styles.sectionHeading}>Manual Collection Details</Text>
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
          placeholder="e.g. Paid after match, GPay / Counter Cash"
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
          <CalendarDays size={18} color={colors.red} />
          <View style={{ flex: 1 }}>
            <Text style={styles.historyTitle}>Booking Created ({payment.source})</Text>
            <Text style={styles.historyTime}>{payment.createdAt || 'Today'}</Text>
          </View>
        </View>
        {payment.payment === 'Paid' ? (
          <View style={styles.historyRow}>
            <CheckCircle2 size={18} color={colors.success} />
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
  listPad: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 },
  headerBlock: { marginBottom: 4 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  redSummaryCard: {
    flex: 1.55,
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 16,
    ...shadow,
  },
  redCardLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  redCardVal: { color: colors.white, fontSize: 27, fontWeight: '900', marginVertical: 6 },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  monthText: { color: 'rgba(255,255,255,0.88)', fontSize: 11, fontWeight: '700' },

  pendingCard: { flex: 1, padding: 14, justifyContent: 'space-between' },
  pendingIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingVal: { color: colors.navy, fontSize: 19, fontWeight: '900', marginTop: 8 },
  pendingLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },

  splitCard: { padding: 14, gap: 10, marginBottom: 12 },
  splitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  splitTitle: { color: colors.navy, fontSize: 13, fontWeight: '800' },
  splitTotal: { color: colors.navy, fontSize: 14, fontWeight: '900' },
  splitLegend: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: colors.muted, fontSize: 11, fontWeight: '700' },

  courtNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.lightRed,
    borderWidth: 1,
    borderColor: colors.redBorder,
    borderRadius: 12,
    padding: 11,
    marginBottom: 12,
  },
  courtNoteText: { flex: 1, color: colors.navy, fontSize: 11, fontWeight: '600', lineHeight: 16 },

  chipsRow: { gap: 8, paddingVertical: 12 },

  paymentCardWrap: { marginBottom: 10, padding: 14 },
  paymentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quickCollectBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  quickCollectLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', flex: 1 },
  quickCashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  quickCashText: { color: colors.success, fontSize: 11, fontWeight: '800' },
  quickQrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.lightRed,
    borderWidth: 1,
    borderColor: colors.redBorder,
  },
  quickQrText: { color: colors.red, fontSize: 11, fontWeight: '800' },
  methodBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  customerName: { color: colors.navy, fontSize: 15, fontWeight: '800' },
  metaText: { color: colors.muted, fontSize: 11, marginTop: 3 },
  methodLabel: { color: colors.red, fontSize: 10, fontWeight: '800', marginTop: 4 },
  amountVal: { color: colors.navy, fontSize: 16, fontWeight: '900' },

  receiptCard: { alignItems: 'center', padding: 18 },
  receiptIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptAmount: { color: colors.navy, fontSize: 34, fontWeight: '900', marginTop: 10 },
  receiptCustomer: { color: colors.navy, fontSize: 16, fontWeight: '800', marginTop: 2 },
  receiptSub: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 2 },

  breakdown: { width: '100%', gap: 12 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { color: colors.muted, fontSize: 13 },
  breakdownValue: { color: colors.navy, fontSize: 13, fontWeight: '800' },

  sectionHeading: { color: colors.navy, fontSize: 15, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  methodRow: { flexDirection: 'row', gap: 10 },
  methodChoice: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 5,
    ...shadow,
  },
  methodChoiceActive: { backgroundColor: colors.red, borderColor: colors.red },
  methodChoiceTitle: { color: colors.navy, fontSize: 14, fontWeight: '800', marginTop: 4 },
  methodChoiceSub: { color: colors.muted, fontSize: 11, fontWeight: '600' },

  statusRow: { flexDirection: 'row', gap: 10 },

  policyNote: {
    marginTop: 16,
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
  policyTitle: { color: colors.navy, fontSize: 12, fontWeight: '900' },
  policyBody: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4 },

  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyTitle: { color: colors.navy, fontSize: 13, fontWeight: '700' },
  historyTime: { color: colors.muted, fontSize: 11, marginTop: 2 },

  tallyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.red,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  tallyPillText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 33, 61, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { padding: 20, borderRadius: 22 },
  tallyTitle: { color: colors.navy, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  tallySub: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 },
  tallyTotalBanner: {
    marginTop: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.navy,
    alignItems: 'center',
  },
  tallyTotalLbl: {
    color: '#CBD5E1',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  tallyTotalVal: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 3,
  },
  tallyTotalBreak: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  tallyGrid: { flexDirection: 'row', gap: 10, marginTop: 10 },
  tallyBox: { flex: 1, padding: 12, borderRadius: 14, alignItems: 'center' },
  tallyBoxLbl: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  tallyBoxVal: { fontSize: 20, fontWeight: '900', marginTop: 4 },
  tallyPendingBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    gap: 4,
  },
  tallyPendingHead: { color: '#B45309', fontSize: 12, fontWeight: '900' },
  tallyPendingItem: { color: colors.navy, fontSize: 11, fontWeight: '600' },
  tallyActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  qrHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  qrHeaderText: { color: colors.white, fontSize: 11.5, fontWeight: '800' },
  upiIdLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 10,
  },
});
