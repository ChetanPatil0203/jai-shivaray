import React, { useRef, useState } from 'react';
import { Modal, Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { CheckCircle2, Image as ImageIcon, MessageCircle, Share2 } from 'lucide-react-native';
import { Button, Card, TicketDivider, UpiQrCode } from './ui';
import { getBookingDurationLabel } from '../data/mockData';
import { formatDateDisplay } from '../utils/dates';
import { colors, radius } from '../theme';

const NativeViewShot =
  Platform.OS === 'web' ? null : require('react-native-view-shot').default;

export function BookingReceiptCard({ booking, courtSettings, overrideStatus }) {
  if (!booking) return null;

  const effectiveStatus = overrideStatus || booking.status || 'Confirmed';
  const durationLabel = getBookingDurationLabel(
    booking.time,
    courtSettings?.slotDuration || '1 Hour',
  );
  const courtFee = Number(booking.courtFee ?? booking.amount ?? 0);
  const addons = Array.isArray(booking.addons) ? booking.addons : [];
  const isPaid = booking.payment === 'Paid';
  const isCancelled = effectiveStatus === 'Cancelled';

  const statusColors =
    effectiveStatus === 'Confirmed'
      ? { bg: '#DCFCE7', fg: '#15803D', label: 'CONFIRMED' }
      : effectiveStatus === 'Cancelled'
        ? { bg: '#FEE2E2', fg: '#B91C1C', label: 'CANCELLED' }
        : { bg: '#FEF3C7', fg: '#B45309', label: 'PENDING' };

  const upiId = courtSettings?.upiId || 'jaishivaray@upi';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    courtSettings?.courtName || 'Jai Shivaray Kelivanam',
  )}&am=${Number(booking.amount || 0)}&cu=INR&tn=${encodeURIComponent(booking.id)}`;

  return (
    <View collapsable={false} style={styles.receiptOuter}>
      {/* Top Crimson Accent Line */}
      <View style={styles.topCrimsonBar} />

      {/* Navy Venue Header */}
      <View style={styles.receiptHeader}>
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Text style={styles.logoMarkText}>JSK</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandTitle} numberOfLines={1}>
              {courtSettings?.shortName || 'Jai Shivaray Kelivanam'}
            </Text>
            <Text style={styles.brandSub}>BADMINTON COURT · BOOKING RECEIPT</Text>
          </View>
          <View style={[styles.stampPill, { backgroundColor: statusColors.bg }]}>
            <Text style={[styles.stampText, { color: statusColors.fg }]}>
              {statusColors.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Receipt Meta Strip */}
      <View style={styles.metaStrip}>
        <View>
          <Text style={styles.metaSmall}>BOOKING ID</Text>
          <Text style={styles.receiptId}>{booking.id}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.metaSmall}>BOOKING SOURCE</Text>
          <Text style={styles.metaRightVal}>{booking.source || 'Admin'}</Text>
        </View>
      </View>

      <TicketDivider notchColor="#FFFFFF" />

      {/* Match & Player Details */}
      <View style={styles.bodyPad}>
        <View style={styles.detailsBox}>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Player Name</Text>
            <Text style={styles.detailVal}>{booking.customer}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Mobile</Text>
            <Text style={styles.detailVal}>{booking.phone}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Match Date</Text>
            <Text style={styles.detailVal}>
              {formatDateDisplay(booking.date)} ({booking.date})
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Time Slot</Text>
            <Text style={[styles.detailVal, { color: colors.red }]}>{booking.time}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Duration</Text>
            <Text style={styles.detailVal}>{durationLabel}</Text>
          </View>
          <View style={[styles.detailRow, { marginBottom: 0 }]}>
            <Text style={styles.detailKey}>Court</Text>
            <Text style={styles.detailVal}>{booking.court || 'Court 1'}</Text>
          </View>
        </View>

        {/* Itemized Charges */}
        <View style={styles.chargesSection}>
          <View style={styles.chargeRow}>
            <Text style={styles.chargeLabel}>Court Fee ({durationLabel})</Text>
            <Text style={styles.chargeAmount}>₹{courtFee}</Text>
          </View>
          {addons.map((addon, idx) => (
            <View key={`${addon.key || addon.name}-${idx}`} style={styles.chargeRow}>
              <Text style={styles.chargeLabel}>
                {addon.name} × {addon.qty}
              </Text>
              <Text style={styles.chargeAmount}>
                ₹{Number(addon.qty || 1) * Number(addon.price || 0)}
              </Text>
            </View>
          ))}

          <View style={styles.dashedLine} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>₹{booking.amount}</Text>
          </View>
        </View>

        {/* Payment Banner */}
        {isCancelled ? (
          <View style={[styles.paymentBanner, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <Text style={[styles.paymentBannerTitle, { color: '#B91C1C' }]}>
              BOOKING CANCELLED
            </Text>
            <Text style={styles.paymentBannerSub}>This court slot has been released.</Text>
          </View>
        ) : isPaid ? (
          <View style={[styles.paymentBanner, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
            <View style={styles.paidRow}>
              <CheckCircle2 size={16} color="#15803D" />
              <Text style={[styles.paymentBannerTitle, { color: '#15803D' }]}>
                PAID · {booking.method || 'Cash'}
              </Text>
            </View>
            <Text style={styles.paymentBannerSub}>
              Thank you! Payment collected for {booking.id}.
            </Text>
          </View>
        ) : (
          <View style={styles.unpaidQrBox}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.paymentBannerTitle, { color: '#B45309' }]}>
                PAY AT COURT · UNPAID
              </Text>
              <Text style={styles.paymentBannerSub}>
                Pay ₹{booking.amount} via Cash or scan Court UPI QR:
              </Text>
              <Text style={styles.upiText}>{upiId}</Text>
            </View>
            <View style={styles.miniQrWrap}>
              <UpiQrCode value={upiUri} size={64} />
            </View>
          </View>
        )}
      </View>

      {/* Footer Venue Info */}
      <View style={styles.receiptFooter}>
        <Text style={styles.footerAddress} numberOfLines={2}>
          {courtSettings?.location || 'Dadawadi, Jalgaon'}
        </Text>
        <Text style={styles.footerNote}>
          Please arrive 5 mins early · Non-marking shoes recommended
        </Text>
      </View>
    </View>
  );
}

export function ReceiptShareModal({
  visible,
  onClose,
  booking,
  courtSettings,
  overrideStatus,
  textMessage,
  onFeedback,
}) {
  const shotRef = useRef(null);
  const [sharing, setSharing] = useState(false);

  if (!booking) return null;

  const handleShareReceiptImage = async () => {
    if (Platform.OS === 'web' || !NativeViewShot) {
      try {
        await Share.share({ message: textMessage || `Booking ${booking.id} - ₹${booking.amount}` });
      } catch {
        // ignore web cancel
      }
      onFeedback?.('Image receipt sharing works directly on Android APK. Shared text summary.');
      onClose?.();
      return;
    }

    setSharing(true);
    try {
      const uri = await shotRef.current?.capture?.();
      if (!uri) {
        throw new Error('Could not capture receipt image.');
      }
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        throw new Error('Sharing is unavailable on this device.');
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: `Send Receipt (${booking.id}) on WhatsApp`,
        UTI: 'public.png',
      });
      onFeedback?.(`Receipt image ready for ${booking.customer}!`);
      onClose?.();
    } catch (err) {
      onFeedback?.(err?.message || 'Could not generate receipt image.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Card style={styles.modalCard}>
          <View style={styles.modalTopHead}>
            <View style={styles.modalIconBox}>
              <ImageIcon size={18} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Booking Receipt Image</Text>
              <Text style={styles.modalSub}>
                Send official receipt card directly on {booking.customer}’s WhatsApp
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.previewScroll}
            contentContainerStyle={{ paddingVertical: 4 }}
            showsVerticalScrollIndicator={false}
          >
            {NativeViewShot ? (
              <NativeViewShot
                ref={shotRef}
                options={{
                  format: 'png',
                  quality: 1,
                  result: 'tmpfile',
                  fileName: `JSK-Receipt-${booking.id}`,
                }}
                style={{ backgroundColor: '#FFFFFF', borderRadius: 16 }}
              >
                <BookingReceiptCard
                  booking={booking}
                  courtSettings={courtSettings}
                  overrideStatus={overrideStatus}
                />
              </NativeViewShot>
            ) : (
              <BookingReceiptCard
                booking={booking}
                courtSettings={courtSettings}
                overrideStatus={overrideStatus}
              />
            )}
          </ScrollView>

          <Button
            title="Send Receipt Image (WhatsApp)"
            icon={Share2}
            variant="success"
            loading={sharing}
            onPress={handleShareReceiptImage}
            style={{ width: '100%', marginTop: 14 }}
          />

          {textMessage ? (
            <Button
              title="Send Text Message Instead"
              icon={MessageCircle}
              variant="outline"
              small
              onPress={async () => {
                try {
                  await Share.share({ message: textMessage });
                } catch {
                  // ignore
                }
              }}
              style={{ width: '100%', marginTop: 8 }}
            />
          ) : null}

          <Button
            title="Close"
            variant="ghost"
            small
            onPress={onClose}
            style={{ width: '100%', marginTop: 6 }}
          />
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  receiptOuter: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  topCrimsonBar: {
    height: 5,
    backgroundColor: colors.red,
  },
  receiptHeader: {
    backgroundColor: colors.navy,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  brandSub: {
    color: '#CBD5E1',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  stampPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  stampText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  metaStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  metaSmall: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  receiptId: {
    color: colors.red,
    fontSize: 15,
    fontWeight: '900',
    marginTop: 1,
  },
  metaRightVal: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 1,
  },
  bodyPad: {
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  detailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  detailKey: {
    color: '#64748B',
    fontSize: 11.5,
    fontWeight: '600',
  },
  detailVal: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },
  chargesSection: {
    marginTop: 12,
    paddingHorizontal: 2,
  },
  chargeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  chargeLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  chargeAmount: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  dashedLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: colors.navy,
    fontSize: 13.5,
    fontWeight: '900',
  },
  totalValue: {
    color: colors.red,
    fontSize: 19,
    fontWeight: '900',
  },
  paymentBanner: {
    marginTop: 11,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  paidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentBannerTitle: {
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  paymentBannerSub: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  unpaidQrBox: {
    marginTop: 11,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  upiText: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 3,
  },
  miniQrWrap: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  receiptFooter: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    alignItems: 'center',
  },
  footerAddress: {
    color: colors.navy,
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  footerNote: {
    color: '#64748B',
    fontSize: 9.5,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 33, 61, 0.62)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    padding: 16,
    borderRadius: 22,
    maxHeight: '92%',
  },
  modalTopHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  modalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  modalSub: {
    color: colors.muted,
    fontSize: 11.5,
    marginTop: 1,
  },
  previewScroll: {
    maxHeight: 460,
  },
});
