import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Phone,
  RefreshCw,
  ShieldCheck,
  Ticket,
  XCircle,
} from 'lucide-react';
import { getCustomerSession, publicApi, setCustomerSession } from '../services/api';
import { formatReadableDate } from '../utils/dates';

const TABS = ['Upcoming', 'Completed', 'Cancelled'];

export default function MyBookingsPage() {
  const initialSession = useMemo(() => getCustomerSession(), []);
  const [token, setToken] = useState(initialSession.token);
  const [verifiedPhone, setVerifiedPhone] = useState(initialSession.phone);

  // OTP Login state
  const [phoneInput, setPhoneInput] = useState(initialSession.phone || '');
  const [otpInput, setOtpInput] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [otpStep, setOtpStep] = useState('phone'); // 'phone' | 'otp'
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Bookings list state
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [listError, setListError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState('');
  const [actionBanner, setActionBanner] = useState('');

  const fetchBookings = useCallback(async (activeToken) => {
    if (!activeToken) return;
    setLoadingBookings(true);
    setListError('');
    try {
      const res = await publicApi.getMyBookings(activeToken);
      setBookings(Array.isArray(res?.bookings) ? res.bookings : []);
      if (res?.phone) setVerifiedPhone(res.phone);
    } catch (err) {
      if (err?.status === 401) {
        setCustomerSession('', '');
        setToken('');
        setVerifiedPhone('');
        setOtpStep('phone');
        setAuthError(err.message || 'Verification session expired. Verify OTP again.');
      } else {
        setListError(err?.message || 'Unable to load your bookings right now.');
      }
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchBookings(token);
    }
  }, [token, fetchBookings]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setAuthError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await publicApi.requestOtp(digits);
      setChallengeToken(res.challengeToken || '');
      setDemoOtpHint(res.devOtp ? `Instant Verification Code (SMS Demo Mode): ${res.devOtp}` : '');
      setOtpStep('otp');
    } catch (err) {
      setAuthError(err?.message || 'Failed to send verification OTP.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    const cleanOtp = otpInput.trim();
    if (cleanOtp.length !== 4) {
      setAuthError('Enter the 4-digit OTP code.');
      return;
    }

    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await publicApi.verifyOtp(digits, cleanOtp, challengeToken);
      if (res?.token) {
        setCustomerSession(res.token, res.phone || digits);
        setToken(res.token);
        setVerifiedPhone(res.phone || digits);
        setOtpInput('');
        setDemoOtpHint('');
      }
    } catch (err) {
      setAuthError(err?.message || 'Invalid OTP. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchMobile = () => {
    setCustomerSession('', '');
    setToken('');
    setVerifiedPhone('');
    setBookings([]);
    setOtpStep('phone');
    setOtpInput('');
    setDemoOtpHint('');
    setAuthError('');
    setActionBanner('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !token) return;
    setCancellingId(cancelTarget.id);
    setListError('');
    try {
      await publicApi.cancelMyBooking(cancelTarget.id, token);
      setActionBanner(`Booking ${cancelTarget.id} has been cancelled and the slot is now open.`);
      setCancelTarget(null);
      await fetchBookings(token);
    } catch (err) {
      setListError(err?.message || 'Unable to cancel booking.');
      setCancelTarget(null);
    } finally {
      setCancellingId('');
    }
  };

  const counts = useMemo(
    () => ({
      Upcoming: bookings.filter((b) => b.category === 'Upcoming').length,
      Completed: bookings.filter((b) => b.category === 'Completed').length,
      Cancelled: bookings.filter((b) => b.category === 'Cancelled').length,
    }),
    [bookings],
  );

  const visibleBookings = useMemo(
    () => bookings.filter((b) => b.category === activeTab),
    [bookings, activeTab],
  );

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <Ticket size={14} />
            Customer Portal
          </span>
          <h1>My Court Bookings</h1>
          <p>
            Securely view upcoming, completed, and cancelled bookings using mobile OTP verification.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container" style={{ maxWidth: 880 }}>
          {!token ? (
            <div className="card" style={{ maxWidth: 480, margin: '12px auto', padding: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div className="feature-icon" style={{ marginBottom: 0 }}>
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem' }}>Verify Your Mobile Number</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    Only bookings linked to your verified mobile are shown.
                  </p>
                </div>
              </div>

              {otpStep === 'phone' ? (
                <form onSubmit={handleRequestOtp}>
                  <div className="form-group">
                    <label htmlFor="otp-phone" className="form-label">
                      Registered Mobile Number
                    </label>
                    <input
                      id="otp-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={13}
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Enter 10-digit mobile number"
                      className="form-input"
                      required
                    />
                  </div>

                  {authError ? (
                    <div className="alert alert-error" style={{ marginBottom: 14 }}>
                      <AlertCircle size={18} style={{ flexShrink: 0 }} />
                      <span>{authError}</span>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                  >
                    <Phone size={17} />
                    {authLoading ? 'Sending OTP...' : 'Send Verification OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp}>
                  <div className="alert alert-info" style={{ marginBottom: 14 }}>
                    <KeyRound size={18} style={{ flexShrink: 0 }} />
                    <div>
                      <div>
                        Enter the 4-digit OTP for <strong>{phoneInput}</strong>
                      </div>
                      {demoOtpHint ? (
                        <div style={{ marginTop: 4, fontWeight: 800, color: 'var(--navy)' }}>
                          {demoOtpHint}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="otp-code" className="form-label">
                      4-Digit OTP
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => {
                        setOtpInput(e.target.value.replace(/\D/g, ''));
                        setAuthError('');
                      }}
                      placeholder="Enter 4-digit code"
                      className="form-input"
                      style={{ letterSpacing: '0.28em', fontWeight: 800, fontSize: '1.1rem' }}
                      required
                    />
                  </div>

                  {authError ? (
                    <div className="alert alert-error" style={{ marginBottom: 14 }}>
                      <AlertCircle size={18} style={{ flexShrink: 0 }} />
                      <span>{authError}</span>
                    </div>
                  ) : null}

                  <div style={{ display: 'grid', gap: 10 }}>
                    <button type="submit" disabled={authLoading} className="btn btn-primary">
                      <CheckCircle2 size={17} />
                      {authLoading ? 'Verifying...' : 'Verify & View My Bookings'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep('phone');
                        setOtpInput('');
                        setAuthError('');
                      }}
                      className="btn btn-outline btn-sm"
                    >
                      Change Mobile Number
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 18 }}>
              {/* Session Header */}
              <div
                className="card"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="pill-badge badge-success">
                    <ShieldCheck size={14} />
                    Verified: +91 {verifiedPhone}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => fetchBookings(token)}
                    disabled={loadingBookings}
                    className="btn btn-outline btn-sm"
                  >
                    <RefreshCw size={15} className={loadingBookings ? 'spin' : ''} />
                    Refresh
                  </button>
                  <button type="button" onClick={handleSwitchMobile} className="btn btn-outline btn-sm">
                    <LogOut size={15} />
                    Switch Mobile
                  </button>
                </div>
              </div>

              {actionBanner ? (
                <div className="alert alert-success">
                  <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                  <span>{actionBanner}</span>
                </div>
              ) : null}

              {listError ? (
                <div className="alert alert-error">
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{listError}</span>
                </div>
              ) : null}

              {/* Category Tabs */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {TABS.map((tab) => {
                  const active = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`btn btn-sm ${active ? 'btn-navy' : 'btn-outline'}`}
                    >
                      {tab} ({counts[tab]})
                    </button>
                  );
                })}
              </div>

              {/* Bookings List */}
              {loadingBookings ? (
                <div className="card" style={{ padding: 36, textAlign: 'center' }}>
                  <RefreshCw size={24} className="spin" style={{ color: 'var(--red)', margin: '0 auto 10px' }} />
                  <p style={{ fontWeight: 700, color: 'var(--navy)' }}>Loading your bookings...</p>
                </div>
              ) : visibleBookings.length === 0 ? (
                <div className="card" style={{ padding: 36, textAlign: 'center' }}>
                  <h3>No {activeTab} Bookings</h3>
                  <p style={{ color: 'var(--muted)', marginTop: 8, marginBottom: 18 }}>
                    {activeTab === 'Upcoming'
                      ? 'You do not have any upcoming court reservations yet.'
                      : `No ${activeTab.toLowerCase()} bookings found for +91 ${verifiedPhone}.`}
                  </p>
                  <Link to="/book" className="btn btn-primary">
                    Book a Court Slot
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  {visibleBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="card"
                      style={{
                        padding: 20,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 16,
                      }}
                    >
                      <div style={{ display: 'grid', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--red)', fontSize: '1rem' }}>{booking.id}</strong>
                          <span
                            className={`pill-badge ${
                              booking.status === 'Cancelled'
                                ? 'badge-danger'
                                : booking.status === 'Confirmed'
                                  ? 'badge-success'
                                  : 'badge-warning'
                            }`}
                          >
                            {booking.status}
                          </span>
                          <span
                            className={`pill-badge ${
                              booking.payment === 'Paid' ? 'badge-success' : 'badge-warning'
                            }`}
                          >
                            Payment: {booking.payment === 'Paid' ? `Paid (${booking.method})` : 'Pending · Pay at Court'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.92rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--navy)' }}>
                            <CalendarDays size={15} style={{ color: 'var(--red)' }} />
                            {formatReadableDate(booking.date)}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--navy)' }}>
                            <Clock size={15} style={{ color: 'var(--red)' }} />
                            {booking.time}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                          Player: {booking.customer} · {booking.court} · Fee: ₹{booking.amount}
                        </div>
                      </div>

                      {booking.canCancel ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          disabled={cancellingId === booking.id}
                          className="btn btn-danger-soft btn-sm"
                        >
                          <XCircle size={16} />
                          Cancel Booking
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Cancel Confirmation Modal */}
      {cancelTarget ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 20, 40, 0.62)',
            zIndex: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 420, width: '100%', padding: 26 }}>
            <h3 style={{ fontSize: '1.25rem' }}>Cancel Booking {cancelTarget.id}?</h3>
            <p style={{ color: 'var(--muted)', marginTop: 10, fontSize: '0.92rem' }}>
              Are you sure you want to cancel your slot on{' '}
              <strong>{formatReadableDate(cancelTarget.date)}</strong> ({cancelTarget.time})? The
              slot will immediately become available for other players.
            </p>
            <div style={{ display: 'flex', gap: 10, marginTop: 22, justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="btn btn-outline btn-sm"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={Boolean(cancellingId)}
                className="btn btn-primary btn-sm"
              >
                {cancellingId ? 'Cancelling...' : 'Yes, Cancel Slot'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
