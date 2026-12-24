import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Clock,
  MapPin,
  MessageCircle,
  Share2,
  Ticket,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { buildWhatsAppBookingUrl, formatReadableDate } from '../utils/dates';
import { dataUrlToFile } from '../utils/imageCompress';

export default function ConfirmationPage() {
  const { courtInfo, lastConfirmedBooking } = useCourt();

  const booking = React.useMemo(() => {
    if (lastConfirmedBooking?.id) return lastConfirmedBooking;
    try {
      const saved = sessionStorage.getItem('jsk_last_booking');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, [lastConfirmedBooking]);

  if (!booking?.id) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card" style={{ padding: 34, textAlign: 'center' }}>
            <h2>No Recent Booking Found</h2>
            <p style={{ color: 'var(--muted)', marginTop: 10, marginBottom: 22 }}>
              Book a new court slot or login to check your previous bookings.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/book" className="btn btn-primary">
                Book a Slot
              </Link>
              <Link to="/my-bookings" className="btn btn-outline">
                My Bookings
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const waUrl = buildWhatsAppBookingUrl(courtInfo.contactPhone, booking, courtInfo);
  const isPendingVerification = booking.status === 'Pending';
  const displayBookingIds = booking.displayIds || booking.id;
  const displayTimes = booking.displayTimes || booking.time;
  const displayTotal = Number(booking.totalAmount || booking.amount || 300);
  const slotCount = Array.isArray(booking.batchBookings) ? booking.batchBookings.length : 1;

  const handleShareScreenshotToWhatsApp = async () => {
    const shareText = [
      `Jai Shivaray Kelivanam Badminton Court`,
      `Booking ID${slotCount > 1 ? 's' : ''}: ${displayBookingIds}`,
      `Player: ${booking.customer} (${booking.phone || ''})`,
      `Date: ${formatReadableDate(booking.date)}`,
      `Slot${slotCount > 1 ? `s (${slotCount})` : ''}: ${displayTimes}`,
      `Amount: ₹${displayTotal} (UPI QR Payment)`,
      booking.paymentNote ? `Note: ${booking.paymentNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (booking.paymentScreenshot && typeof navigator !== 'undefined' && navigator.share) {
        const file = dataUrlToFile(booking.paymentScreenshot, `${booking.id}-payment.jpg`);
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Payment Screenshot - ${booking.id}`,
            text: shareText,
          });
          return;
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 740 }}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="card"
          style={{ overflow: 'hidden' }}
        >
          {/* Animated Success Banner */}
          <div
            className="confirm-card-header"
            style={{
              background: 'linear-gradient(125deg, #101D3A 0%, #0F2F3C 100%)',
              color: '#FFFFFF',
              textAlign: 'center',
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              style={{
                width: 82,
                height: 82,
                borderRadius: '50%',
                background: 'rgba(22, 163, 74, 0.2)',
                border: '2px solid #22C55E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="#4ADE80"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.2 }}
                />
              </svg>
            </motion.div>

            <span
              className="pill-badge"
              style={{
                background: isPendingVerification ? 'rgba(255, 159, 28, 0.22)' : 'rgba(34, 197, 94, 0.2)',
                color: isPendingVerification ? '#FDE68A' : '#86EFAC',
                marginBottom: 10,
              }}
            >
              {isPendingVerification
                ? 'Payment Proof Uploaded · Awaiting Admin Verification'
                : 'Confirmed · Synced with Court Desk'}
            </span>
            <h1 style={{ color: '#FFFFFF', fontSize: '2rem', marginTop: 6 }}>
              {isPendingVerification ? 'Booking Submitted!' : 'Booking Successful!'}
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.82)', marginTop: 8 }}>
              {isPendingVerification
                ? `Your slot at ${courtInfo.courtName} is held while Admin verifies your UPI payment.`
                : `Your badminton court slot is reserved at ${courtInfo.courtName}.`}
            </p>
          </div>

          <div className="confirm-card-body">
            <div
              style={{
                background: 'var(--light-red)',
                border: '1px dashed var(--red)',
                borderRadius: 14,
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 22,
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>
                  {slotCount > 1 ? `UNIQUE BOOKING IDs (${slotCount} SLOTS)` : 'UNIQUE BOOKING ID'}
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--red)' }}>
                  {displayBookingIds}
                </div>
              </div>
              <span
                className={`pill-badge ${
                  isPendingVerification ? 'badge-warning' : 'badge-success'
                }`}
              >
                Status: {booking.status}
              </span>
            </div>

            <div className="grid-2" style={{ gap: 16, marginBottom: 24 }}>
              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <UserRound size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Customer Name</div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>{booking.customer}</div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Booking Date</div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    {formatReadableDate(booking.date)}
                  </div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Clock size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                    {slotCount > 1 ? `Booking Times (${slotCount} Hours)` : 'Booking Time'}
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>{displayTimes}</div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Wallet size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                    Total Amount · {booking.paymentLabel || 'UPI QR Payment'}
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    ₹{displayTotal} ·{' '}
                    <span
                      style={{
                        color: booking.payment === 'Paid' ? 'var(--success)' : 'var(--warning)',
                      }}
                    >
                      {booking.paymentStatusLabel || 'Verification Pending'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {booking.paymentScreenshot ? (
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    color: 'var(--navy)',
                    marginBottom: 8,
                  }}
                >
                  Uploaded Payment Proof (Sent to Admin App)
                </div>
                <img
                  src={booking.paymentScreenshot}
                  alt="Uploaded UPI Payment Screenshot"
                  style={{
                    width: '100%',
                    maxHeight: 220,
                    objectFit: 'contain',
                    borderRadius: 10,
                    background: '#FFFFFF',
                    border: '1px solid var(--border)',
                  }}
                />
              </div>
            ) : null}

            <div
              style={{
                background: 'var(--bg)',
                borderRadius: 12,
                padding: '12px 16px',
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                marginBottom: 24,
                fontSize: '0.88rem',
              }}
            >
              <MapPin size={18} style={{ color: 'var(--red)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Court Location:</strong> {courtInfo.address}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button
                type="button"
                onClick={handleShareScreenshotToWhatsApp}
                className="btn btn-whatsapp"
                style={{ flex: '1 1 220px' }}
              >
                <Share2 size={18} />
                Send Screenshot on WhatsApp
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ flex: '1 1 180px' }}
              >
                <MessageCircle size={18} />
                Message Admin ({courtInfo.contactPhone || '8956320427'})
              </a>

              <Link to="/my-bookings" className="btn btn-navy" style={{ flex: '1 1 180px' }}>
                <Ticket size={18} />
                View My Bookings
              </Link>

              <Link to="/book" className="btn btn-outline" style={{ flex: '1 1 150px' }}>
                Book Another Slot
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
