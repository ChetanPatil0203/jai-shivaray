import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  Phone,
  QrCode,
  ShieldCheck,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { publicApi } from '../services/api';
import { formatReadableDate } from '../utils/dates';

export default function CustomerDetailsPage() {
  const navigate = useNavigate();
  const {
    courtInfo,
    selectedSlot,
    setSelectedSlot,
    setLastConfirmedBooking,
    customerSession,
    updateCustomerAuth,
    logoutCustomer,
  } = useCourt();
  const token = customerSession?.token || '';
  const verifiedPhone = customerSession?.phone || '';

  const [slotInfo, setSlotInfo] = useState(() => {
    if (selectedSlot?.date && selectedSlot?.time) return selectedSlot;
    try {
      const saved = sessionStorage.getItem('jsk_selected_slot');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (selectedSlot?.date && selectedSlot?.time) {
      setSlotInfo(selectedSlot);
    }
  }, [selectedSlot]);

  const [fullName, setFullName] = useState(customerSession?.name || '');
  const [phone, setPhone] = useState(verifiedPhone || '');
  const [email, setEmail] = useState(customerSession?.email || '');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (verifiedPhone) {
      setPhone(verifiedPhone);
    }
    if (customerSession?.name && !fullName) {
      setFullName(customerSession.name);
    }
    if (customerSession?.email && !email) {
      setEmail(customerSession.email);
    }
  }, [verifiedPhone, customerSession?.name, customerSession?.email, fullName, email]);

  if (!token) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card" style={{ padding: 34, textAlign: 'center' }}>
            <div className="feature-icon" style={{ margin: '0 auto 14px' }}>
              <Lock size={22} />
            </div>
            <span className="pill-badge badge-red" style={{ marginBottom: 10 }}>
              Login Required
            </span>
            <h2>Login to Complete Your Booking</h2>
            <p style={{ color: 'var(--muted)', marginTop: 10, marginBottom: 20 }}>
              Booking without logging in is disabled. Please login with your 10-digit mobile number
              and OTP first
              {slotInfo?.date && slotInfo?.time
                ? ` to lock ${formatReadableDate(slotInfo.date)} (${slotInfo.time}).`
                : '.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link
                to="/login"
                state={{ from: '/checkout', reason: 'booking_required' }}
                className="btn btn-primary"
              >
                <Phone size={17} />
                Login with Mobile OTP
              </Link>
              <Link
                to="/register"
                state={{ from: '/checkout', reason: 'booking_required' }}
                className="btn btn-outline"
              >
                <UserPlus size={17} />
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!slotInfo?.date || !slotInfo?.time) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card" style={{ padding: 34, textAlign: 'center' }}>
            <h2>No Slot Selected</h2>
            <p style={{ color: 'var(--muted)', marginTop: 10, marginBottom: 20 }}>
              Please select a booking date and 1-hour time slot before entering your details.
            </p>
            <Link to="/book" className="btn btn-primary">
              Choose Date &amp; Slot
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const fee = Number(slotInfo.amount || courtInfo.pricePerHour || 300);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address or leave it empty.');
      return;
    }
    if (!agreed) {
      setError('Please accept the court booking Terms & Conditions to continue.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await publicApi.createBooking(
        {
          customer: cleanName,
          phone: verifiedPhone || digits,
          email: cleanEmail,
          date: slotInfo.date,
          time: slotInfo.time,
          paymentMethod,
        },
        token,
      );

      if (res?.customerToken) {
        updateCustomerAuth(res.customerToken, verifiedPhone || digits, cleanName, cleanEmail);
      }
      if (res?.booking) {
        setLastConfirmedBooking(res.booking);
        try {
          sessionStorage.setItem('jsk_last_booking', JSON.stringify(res.booking));
          sessionStorage.removeItem('jsk_selected_slot');
        } catch {
          // ignore storage errors
        }
        setSelectedSlot(null);
      }
      navigate('/confirmation');
    } catch (err) {
      if (err?.status === 401) {
        logoutCustomer();
        navigate('/login', {
          state: { from: '/checkout', reason: 'booking_required' },
        });
        return;
      }
      setError(
        err?.message || 'Unable to confirm booking right now. Please check slot availability.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <Link
            to="/book"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'rgba(255,255,255,0.85)',
              fontSize: '0.88rem',
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            <ArrowLeft size={16} />
            Change Date or Slot
          </Link>
          <h1>Player Details &amp; Confirmation</h1>
          <p>
            Enter your details to lock your badminton court slot instantly. Pay directly at the
            court.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* Customer Details Form */}
          <form onSubmit={handleSubmit} className="card" style={{ padding: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div className="feature-icon" style={{ marginBottom: 0 }}>
                <UserRound size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Customer Information</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Used only for booking confirmation and My Bookings OTP lookup.
                </p>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="full-name" className="form-label">
                Full Name *
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setError('');
                }}
                placeholder="Enter your full name"
                className="form-input"
                required
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label htmlFor="mobile-number" className="form-label" style={{ marginBottom: 0 }}>
                  Verified Mobile Number *
                </label>
                <Link
                  to="/login"
                  state={{ from: '/checkout', reason: 'booking_required' }}
                  style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--red)' }}
                >
                  Change Account
                </Link>
              </div>
              <input
                id="mobile-number"
                type="tel"
                inputMode="numeric"
                maxLength={13}
                value={phone}
                readOnly
                className="form-input"
                style={{ background: '#F1F5F9', fontWeight: 700, color: 'var(--navy)' }}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email-address" className="form-label">
                Email Address (Optional)
              </label>
              <input
                id="email-address"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com (optional)"
                className="form-input"
              />
            </div>

            <div className="form-group">
              <span className="form-label">Preferred Pay-at-Court Method</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Cash')}
                  className="slot-card"
                  style={{
                    borderColor: paymentMethod === 'Cash' ? 'var(--red)' : 'var(--border)',
                    background: paymentMethod === 'Cash' ? 'var(--light-red)' : 'var(--white)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontWeight: 800,
                      color: 'var(--navy)',
                    }}
                  >
                    <Banknote size={17} style={{ color: 'var(--success)' }} />
                    Cash at Court
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Pay at court desk
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Online / QR')}
                  className="slot-card"
                  style={{
                    borderColor:
                      paymentMethod === 'Online / QR' ? 'var(--red)' : 'var(--border)',
                    background:
                      paymentMethod === 'Online / QR' ? 'var(--light-red)' : 'var(--white)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontWeight: 800,
                      color: 'var(--navy)',
                    }}
                  >
                    <QrCode size={17} style={{ color: 'var(--red)' }} />
                    Online QR at Court
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Scan court UPI QR
                  </span>
                </button>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                fontSize: '0.86rem',
                color: 'var(--muted)',
                marginBottom: 18,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span>
                I agree to the{' '}
                <Link to="/terms" style={{ color: 'var(--red)', fontWeight: 700 }}>
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" style={{ color: 'var(--red)', fontWeight: 700 }}>
                  Privacy Policy
                </Link>
                , and will pay ₹{fee} at the court.
              </span>
            </label>

            {error ? (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div>{error}</div>
                  {error.toLowerCase().includes('booked') ||
                  error.toLowerCase().includes('blocked') ? (
                    <Link
                      to="/book"
                      style={{ display: 'inline-block', marginTop: 6, textDecoration: 'underline' }}
                    >
                      Pick another available time slot
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
            >
              <CheckCircle2 size={20} />
              {submitting ? 'Confirming Your Slot...' : `Confirm Booking (₹${fee})`}
            </button>
          </form>

          {/* Booking Summary Sidebar */}
          <div className="card" style={{ padding: 26 }}>
            <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
              Booking Summary
            </span>
            <h2 style={{ fontSize: '1.25rem', marginBottom: 18 }}>{courtInfo.courtName}</h2>

            <div style={{ display: 'grid', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CalendarDays size={16} /> Date
                </span>
                <strong style={{ color: 'var(--navy)' }}>{formatReadableDate(slotInfo.date)}</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Clock size={16} /> Time Slot
                </span>
                <strong style={{ color: 'var(--navy)' }}>{slotInfo.time}</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)' }}>Court</span>
                <strong style={{ color: 'var(--navy)' }}>Court 1 ({courtInfo.slotDuration})</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)' }}>Payment Mode</span>
                <strong style={{ color: 'var(--navy)' }}>Pay at Court ({paymentMethod})</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 4,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--navy)' }}>
                  Total Booking Fee
                </span>
                <span style={{ fontWeight: 900, fontSize: '1.5rem', color: 'var(--red)' }}>
                  ₹{fee}
                </span>
              </div>
            </div>

            <div className="alert alert-info" style={{ marginTop: 20 }}>
              <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.84rem' }}>
                <strong>Pay at Court Only:</strong> No online payment gateway is charged now. Settle
                ₹{fee} via Cash or UPI QR when you arrive at the court.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
