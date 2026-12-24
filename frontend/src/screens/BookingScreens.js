import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Image as ImageIcon,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  Share2,
  SlidersHorizontal,
  UserRound,
  X,
  XCircle,
} from 'lucide-react-native';
import { ReceiptShareModal } from '../components/BookingReceiptCard';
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
import { formatDateDisplay, normalizeDateKey, toDateKey } from '../utils/dates';
import { openWhatsAppChat } from '../utils/whatsapp';
import {
  COURT_ADDON_CATALOG,
  formatHourRange,
  getBookingDurationLabel,
  parseTimeRangeHours,
  UPCOMING_BOOKING_DATES,
} from '../data/mockData';
import { colors, radius, shadow } from '../theme';

export function BookingsScreen({ navigation }) {
  const { bookings, courtSettings, syncing, syncWithBackend } = useApp();

  useFocusEffect(
    useCallback(() => {
      syncWithBackend({ silent: true });
    }, [syncWithBackend]),
  );
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All Dates');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const counts = useMemo(
    () => ({
      All: bookings.length,
      Confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
      Pending: bookings.filter((b) => b.status === 'Pending').length,
      Cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
    }),
    [bookings],
  );

  const activeExtraCount =
    (dateFilter !== 'All Dates' ? 1 : 0) + (paymentFilter !== 'All' ? 1 : 0);

  const results = useMemo(
    () =>
      bookings.filter((b) => {
        const matchStatus = statusFilter === 'All' || b.status === statusFilter;
        const matchDate = dateFilter === 'All Dates' || b.date === dateFilter;
        const matchPayment = paymentFilter === 'All' || b.payment === paymentFilter;
        const matchQuery = `${b.customer} ${b.id} ${b.phone} ${b.time}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return matchStatus && matchDate && matchPayment && matchQuery;
      }),
    [bookings, statusFilter, dateFilter, paymentFilter, query],
  );

  const renderBooking = ({ item: booking }) => {
    const StatusIcon =
      booking.status === 'Confirmed'
        ? CheckCircle2
        : booking.status === 'Cancelled'
          ? XCircle
          : Clock3;
    const statusColor =
      booking.status === 'Confirmed'
        ? colors.success
        : booking.status === 'Cancelled'
          ? colors.danger
          : colors.warning;

    return (
      <Card
        style={styles.ticketCard}
        onPress={() => navigation.navigate('BookingDetails', { id: booking.id })}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.idSourceRow}>
            <Avatar name={booking.customer} size={38} tone="navy" />
            <View>
              <View style={styles.idBadgeInline}>
                <Text style={styles.bookingId}>{booking.id}</Text>
                <View style={styles.durationMiniPill}>
                  <Text style={styles.durationMiniText}>
                    {getBookingDurationLabel(booking.time, courtSettings.slotDuration)}
                  </Text>
                </View>
              </View>
              <Text style={styles.customerName} numberOfLines={1}>
                {booking.customer}
              </Text>
            </View>
          </View>
          <View style={styles.statusIconWrap}>
            <StatusIcon size={14} color={statusColor} />
            <Badge value={booking.status} />
          </View>
        </View>

        <View style={styles.metaLine}>
          <Phone size={12} color={colors.muted} />
          <Text style={styles.metaText}>{booking.phone}</Text>
          <Text style={styles.dotSep}>·</Text>
          <Clock3 size={12} color={colors.muted} />
          <Text style={styles.metaText}>
            {formatDateDisplay(booking.date)}, {booking.time}
          </Text>
        </View>

        <TicketDivider notchColor={colors.background} />

        <View style={styles.cardFootRow}>
          <View>
            <Text style={styles.courtSmall}>
              {courtSettings.shortName} · {booking.court}
            </Text>
            <Text style={styles.amountText}>
              ₹{booking.amount}{' '}
              <Text style={styles.durationText}>
                / {getBookingDurationLabel(booking.time, courtSettings.slotDuration)}
              </Text>
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Badge value={booking.payment} />
            {booking.payment === 'Paid' ? (
              <Text style={styles.methodHint}>{booking.method}</Text>
            ) : booking.paymentScreenshot ? (
              <Text style={[styles.methodHint, { color: colors.saffron, fontWeight: '800' }]}>
                Screenshot · Verify
              </Text>
            ) : null}
          </View>
        </View>
      </Card>
    );
  };

  const resetAllFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setDateFilter('All Dates');
    setPaymentFilter('All');
  };

  return (
    <Screen
      scroll={false}
      topColor={colors.red}
      contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}
      header={
        <RedHeader
          title="Bookings"
          subtitle={`${counts.All} total · ${counts.Confirmed} confirmed · ${counts.Pending} pending`}
          action={
            <Button
              title="New"
              icon={Plus}
              small
              variant="darkRed"
              onPress={() => navigation.navigate('AddBooking')}
              style={styles.headerNewBtn}
            />
          }
        />
      }
    >
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={renderBooking}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listPad}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => syncWithBackend({ silent: false })}
            colors={[colors.red]}
            tintColor={colors.red}
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <SearchBox
              value={query}
              onChangeText={setQuery}
              placeholder="Search player, mobile, or booking ID"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {['All', 'Confirmed', 'Pending', 'Cancelled'].map((item) => (
                <Chip
                  key={item}
                  label={item}
                  count={counts[item]}
                  active={statusFilter === item}
                  onPress={() => setStatusFilter(item)}
                />
              ))}
            </ScrollView>

            <View style={styles.filterToolbar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.datePillsRow}
              >
                {[
                  { key: 'All Dates', label: 'All Dates' },
                  { key: toDateKey(0), label: 'Today' },
                  { key: toDateKey(1), label: 'Tomorrow' },
                  { key: toDateKey(-1), label: 'Yesterday' },
                ].map((d) => {
                  const active = dateFilter === d.key;
                  return (
                    <Pressable
                      key={d.key}
                      onPress={() => setDateFilter(d.key)}
                      style={[styles.datePillBtn, active && styles.datePillBtnActive]}
                    >
                      <Text style={[styles.datePillText, active && styles.datePillTextActive]}>
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Pressable
                onPress={() => setFilterModalOpen(true)}
                style={[styles.filterTriggerBtn, activeExtraCount > 0 && styles.filterTriggerActive]}
              >
                <SlidersHorizontal
                  size={15}
                  color={activeExtraCount > 0 ? colors.white : colors.navy}
                />
                <Text
                  style={[
                    styles.filterTriggerText,
                    activeExtraCount > 0 && { color: colors.white },
                  ]}
                >
                  Filter
                </Text>
                {activeExtraCount > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeExtraCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          syncing && bookings.length === 0 ? (
            <EmptyState
              title="Syncing bookings from cloud..."
              body="Connecting to Jai Shivaray cloud database. Please wait a moment."
              actionLabel="Retry Sync"
              onAction={() => syncWithBackend({ silent: false })}
            />
          ) : (
            <EmptyState
              title="No matching bookings"
              body="Try clearing search keywords or switching status, date, or payment filters."
              actionLabel="Reset Filters"
              onAction={resetAllFilters}
            />
          )
        }
      />

      <Modal
        transparent
        visible={filterModalOpen}
        animationType="fade"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={[styles.modalCard, { alignItems: 'stretch' }]}>
            <View style={styles.filterSheetHead}>
              <Text style={styles.filterSheetTitle}>Filter Bookings</Text>
              <Pressable onPress={() => setFilterModalOpen(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>

            <Text style={styles.drawerTitle}>Booking Date</Text>
            <View style={styles.wrapRow}>
              {[
                { key: 'All Dates', label: 'All Dates' },
                { key: toDateKey(0), label: 'Today' },
                { key: toDateKey(1), label: 'Tomorrow' },
                { key: toDateKey(-1), label: 'Yesterday' },
              ].map((d) => (
                <Chip
                  key={d.key}
                  label={d.label}
                  active={dateFilter === d.key}
                  onPress={() => setDateFilter(d.key)}
                />
              ))}
            </View>

            <Text style={[styles.drawerTitle, { marginTop: 16 }]}>Payment Status</Text>
            <View style={styles.wrapRow}>
              {['All', 'Paid', 'Unpaid'].map((pay) => (
                <Chip
                  key={pay}
                  label={pay === 'All' ? 'All Payments' : pay}
                  active={paymentFilter === pay}
                  onPress={() => setPaymentFilter(pay)}
                />
              ))}
            </View>

            <View style={[styles.modalActions, { marginTop: 22 }]}>
              <Button
                title="Reset"
                variant="outline"
                small
                onPress={resetAllFilters}
                style={{ flex: 1 }}
              />
              <Button
                title={`Show ${results.length} Booking${results.length === 1 ? '' : 's'}`}
                small
                onPress={() => setFilterModalOpen(false)}
                style={{ flex: 1.6 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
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
  } = useApp();
  const booking = bookings.find((b) => b.id === route.params?.id);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [proofModalOpen, setProofModalOpen] = useState(false);
  const [whatsappDraft, setWhatsappDraft] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(Boolean(route.params?.showReceipt));
  const [receiptOverrideStatus, setReceiptOverrideStatus] = useState(null);
  const [feedback, setFeedback] = useState('');

  if (!booking) {
    return (
      <Screen
        topColor={colors.red}
        edges={['top', 'bottom']}
        header={<RedHeader title="Booking Not Found" back navigation={navigation} />}
      >
        <EmptyState
          title="Booking unavailable"
          body="This booking may have been removed."
          actionLabel="Back to Bookings"
          onAction={() => navigation.goBack()}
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

  const buildWhatsappText = (kind, overrideStatus) => {
    const effectiveStatus = overrideStatus || booking.status;
    if (kind === 'reminder') {
      return [
        `🏸 *${courtSettings.courtName}*`,
        `Hi ${booking.customer},`,
        `Payment reminder for your badminton booking:`,
        `🆔 *Booking ID:* ${booking.id}`,
        `📅 *Date & Slot:* ${formatDateDisplay(booking.date)}, ${booking.time}`,
        `💰 *Pending Amount:* ₹${booking.amount}`,
        '',
        'You can pay via *Cash* or *Court QR* at the counter. Thank you!',
      ].join('\n');
    }
    if (effectiveStatus === 'Cancelled') {
      return [
        `🏸 *${courtSettings.courtName}*`,
        `Hi ${booking.customer},`,
        `Your booking *${booking.id}* for *${formatDateDisplay(booking.date)}, ${booking.time}* has been *Cancelled*.`,
        '',
        'Message us anytime to book another slot!',
      ].join('\n');
    }
    return [
      `🏸 *${courtSettings.courtName}*`,
      `✅ *Booking ${effectiveStatus}!*`,
      `👤 *Player:* ${booking.customer}`,
      `🆔 *Booking ID:* ${booking.id}`,
      `📅 *Date:* ${formatDateDisplay(booking.date)}`,
      `⏰ *Slot:* ${booking.time} (${getBookingDurationLabel(booking.time, courtSettings.slotDuration)})`,
      `🏟️ *Court:* ${booking.court}`,
      `💰 *Fee:* ₹${booking.amount} (${
        booking.payment === 'Paid' ? `Paid · ${booking.method}` : 'Pay at Court after match'
      })`,
      '',
      'Please arrive 5 minutes before your slot. See you on court!',
    ].join('\n');
  };

  const openWhatsappPreview = (kind, overrideStatus) => {
    setWhatsappDraft({
      title:
        kind === 'reminder'
          ? 'WhatsApp Payment Reminder'
          : (overrideStatus || booking.status) === 'Cancelled'
            ? 'WhatsApp Cancellation Notice'
            : 'WhatsApp Booking Confirmation',
      message: buildWhatsappText(kind, overrideStatus),
    });
  };

  const handleCopyDraft = async () => {
    if (!whatsappDraft) return;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(whatsappDraft.message);
        setWhatsappDraft(null);
        setFeedback('WhatsApp message copied to clipboard!');
        return;
      }
      await Share.share({ message: whatsappDraft.message });
      setWhatsappDraft(null);
    } catch {
      setWhatsappDraft(null);
      setFeedback('Copy the message manually from the preview.');
    }
  };

  const handleShareDraft = async () => {
    if (!whatsappDraft) return;
    try {
      await Share.share({ message: whatsappDraft.message });
      setWhatsappDraft(null);
    } catch {
      setFeedback('Could not open share sheet. Use Copy Text instead.');
    }
  };

  const handleOpenWhatsAppDirect = async (messageText) => {
    try {
      await openWhatsAppChat({
        phone: booking.phone,
        message: messageText,
      });
      setWhatsappDraft(null);
    } catch {
      setFeedback('Could not open WhatsApp. Try Copy Text or Share instead.');
    }
  };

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
            <View>
              <Text style={styles.infoLabel}>Date</Text>
              <Text style={styles.infoVal}>{formatDateDisplay(booking.date)} ({booking.date})</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <Clock3 size={17} color={colors.red} />
            </View>
            <View>
              <Text style={styles.infoLabel}>
                {getBookingDurationLabel(booking.time, '1 Hour')} Slot
              </Text>
              <Text style={styles.infoVal}>{booking.time}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <MapPin size={17} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Venue & Court</Text>
              <Text style={styles.infoVal}>
                {courtSettings.courtName} ({booking.court})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.fareStrip}>
          <View>
            <Text style={styles.fareLabel}>
              Court Fee ₹{booking.courtFee ?? booking.amount}
              {booking.addonsTotal > 0
                ? ` + Add-ons ₹${booking.addonsTotal}`
                : ` (${getBookingDurationLabel(booking.time, courtSettings.slotDuration)})`}
            </Text>
            <Text style={styles.fareAmount}>₹{booking.amount}</Text>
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

      {/* WhatsApp Reply & Reminder Card */}
      <Card style={styles.waCard}>
        <View style={styles.waHead}>
          <View style={styles.waIconBox}>
            <MessageCircle size={18} color={colors.success} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionLabel}>WhatsApp Reply Helper</Text>
            <Text style={styles.paySub}>
              Generate ready-to-send confirmation or payment message for {booking.customer}
            </Text>
          </View>
        </View>
        <View style={styles.quickPayRow}>
          <Button
            title={
              booking.status === 'Cancelled'
                ? 'Open Cancellation in WA'
                : booking.payment === 'Paid'
                  ? 'Open Receipt in WhatsApp'
                  : 'Open in WhatsApp'
            }
            icon={MessageCircle}
            small
            variant="success"
            onPress={() => handleOpenWhatsAppDirect(buildWhatsappText('confirm'))}
            style={{ flex: 1 }}
          />
          {booking.payment === 'Unpaid' && booking.status !== 'Cancelled' ? (
            <Button
              title={`Remind ₹${booking.amount}`}
              icon={MessageCircle}
              small
              variant="outline"
              onPress={() => handleOpenWhatsAppDirect(buildWhatsappText('reminder'))}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>
        <View style={[styles.quickPayRow, { marginTop: 8 }]}>
          <Button
            title="Send Receipt Image (WhatsApp)"
            icon={ImageIcon}
            small
            variant="primary"
            onPress={() => {
              setReceiptOverrideStatus(null);
              setReceiptModalOpen(true);
            }}
            style={{ flex: 1 }}
          />
          <Button
            title="Preview Text"
            icon={Share2}
            small
            variant="ghost"
            onPress={() => openWhatsappPreview('confirm')}
          />
        </View>
      </Card>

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
                setReceiptOverrideStatus('Confirmed');
                setReceiptModalOpen(true);
              }}
            />
          ) : (
            <Button
              title="Confirm & Send Receipt Image"
              icon={CheckCircle2}
              variant="success"
              onPress={() => {
                confirmBooking(booking.id);
                setFeedback('Booking confirmed and locked on court schedule.');
                setReceiptOverrideStatus('Confirmed');
                setReceiptModalOpen(true);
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
      {/* WhatsApp Message Preview Modal */}
      <Modal
        transparent
        visible={Boolean(whatsappDraft)}
        animationType="fade"
        onRequestClose={() => setWhatsappDraft(null)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={[styles.modalCard, { alignItems: 'stretch' }]}>
            <Text style={styles.modalTitle}>{whatsappDraft?.title}</Text>
            <Text style={styles.modalSub}>
              Ready to paste into {booking.customer}’s WhatsApp chat ({booking.phone})
            </Text>
            <View style={styles.waPreviewBox}>
              <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
                <Text selectable style={styles.waPreviewText}>
                  {whatsappDraft?.message}
                </Text>
              </ScrollView>
            </View>
            <Button
              title="Open in WhatsApp"
              icon={MessageCircle}
              variant="success"
              small
              onPress={() => handleOpenWhatsAppDirect(whatsappDraft?.message || '')}
              style={{ marginTop: 14 }}
            />
            <View style={[styles.modalActions, { marginTop: 8 }]}>
              <Button
                title="Copy Text"
                icon={Copy}
                variant="outline"
                small
                onPress={handleCopyDraft}
                style={{ flex: 1 }}
              />
              <Button
                title="Share"
                icon={Share2}
                small
                onPress={handleShareDraft}
                style={{ flex: 1 }}
              />
            </View>
            <Button
              title="Close"
              variant="ghost"
              small
              onPress={() => setWhatsappDraft(null)}
              style={{ marginTop: 8 }}
            />
          </Card>
        </View>
      </Modal>

      <ReceiptShareModal
        visible={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        booking={booking}
        courtSettings={courtSettings}
        overrideStatus={receiptOverrideStatus}
        textMessage={buildWhatsappText('confirm', receiptOverrideStatus)}
        onFeedback={(msg) => setFeedback(msg)}
      />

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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
                    style={[
                      styles.slotChoiceTime,
                      disabled && { color: colors.subtle },
                      active && { color: colors.white },
                    ]}
                  >
                    {slot.displayTime}
                  </Text>
                  <Text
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
  headerNewBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  listPad: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 },
  listHeader: { marginBottom: 6 },
  chipsRow: { gap: 8, paddingTop: 12, paddingBottom: 8 },
  filterToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  datePillsRow: {
    gap: 6,
    paddingVertical: 2,
    paddingRight: 4,
  },
  datePillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  datePillBtnActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  datePillText: {
    color: colors.navy,
    fontSize: 11.5,
    fontWeight: '700',
  },
  datePillTextActive: {
    color: colors.white,
  },
  filterTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  filterTriggerActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  filterTriggerText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  filterBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: colors.red,
    fontSize: 10,
    fontWeight: '900',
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

  ticketCard: { marginBottom: 12, padding: 15 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  idSourceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  idBadgeInline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusIconWrap: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bookingId: { color: colors.red, fontSize: 12.5, fontWeight: '900' },
  customerName: { color: colors.navy, fontSize: 16, fontWeight: '800', marginTop: 3 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, flexWrap: 'wrap' },
  metaText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  dotSep: { color: colors.subtle, fontWeight: '800' },
  cardFootRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  courtSmall: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  amountText: { color: colors.navy, fontSize: 18, fontWeight: '900', marginTop: 2 },
  durationText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  methodHint: { color: colors.muted, fontSize: 10, fontWeight: '700' },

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
