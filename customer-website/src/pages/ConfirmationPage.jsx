import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Clock,
  MapPin,
  MessageCircle,
  Ticket,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { buildWhatsAppBookingUrl, formatReadableDate } from '../utils/dates';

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
              style={{ background: 'rgba(34, 197, 94, 0.2)', color: '#86EFAC', marginBottom: 10 }}
            >
              Confirmed · Synced with Court Desk
            </span>
            <h1 style={{ color: '#FFFFFF', fontSize: '2rem', marginTop: 6 }}>Booking Successful!</h1>
            <p style={{ color: 'rgba(255,255,255,0.82)', marginTop: 8 }}>
              Your badminton court slot is reserved at {courtInfo.courtName}.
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
                  UNIQUE BOOKING ID
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--red)' }}>
                  {booking.id}
                </div>
              </div>
              <span className="pill-badge badge-success">Status: {booking.status}</span>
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
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Booking Time</div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>{booking.time}</div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Wallet size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                    Amount · Pay at Court ({booking.method || 'Cash'})
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    ₹{booking.amount} ·{' '}
                    <span style={{ color: 'var(--warning)' }}>
                      {booking.paymentStatusLabel || 'Pending'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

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
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
                style={{ flex: '1 1 200px' }}
              >
                <MessageCircle size={18} />
                WhatsApp Confirmation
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
