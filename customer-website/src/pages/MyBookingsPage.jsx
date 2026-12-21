import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  KeyRound,
  LogOut,
  Phone,
  RefreshCw,
  ShieldCheck,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { publicApi } from '../services/api';
import { addDaysToDateKey, formatReadableDate, getTodayDateKey } from '../utils/dates';

const TABS = ['Upcoming', 'Completed', 'Cancelled'];

export default function MyBookingsPage() {
  const { customerSession, updateCustomerAuth, logoutCustomer } = useCourt();
  const token = customerSession?.token || '';
  const verifiedPhone = customerSession?.phone || '';

  // OTP Login state
  const [phoneInput, setPhoneInput] = useState(verifiedPhone || '');
  const [otpInput, setOtpInput] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [otpStep, setOtpStep] = useState('phone');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Bookings list state
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [listError, setListError] = useState('');
  const [actionBanner, setActionBanner] = useState('');

  // Modals: View Details, Cancel, Reschedule
  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState('');

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const maxDateKey = useMemo(() => addDaysToDateKey(todayKey, 60), [todayKey]);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [reschedDate, setReschedDate] = useState(todayKey);
  const [reschedSlots, setReschedSlots] = useState([]);
  const [reschedLoading, setReschedLoading] = useState(false);
  const [reschedTime, setReschedTime] = useState('');
  const [reschedSubmitting, setReschedSubmitting] = useState(false);
  const [reschedError, setReschedError] = useState('');

  const fetchBookings = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      setLoadingBookings(true);
      setListError('');
      try {
        const res = await publicApi.getMyBookings(activeToken);
        setBookings(Array.isArray(res?.bookings) ? res.bookings : []);
      } catch (err) {
        if (err?.status === 401) {
          logoutCustomer();
          setOtpStep('phone');
          setAuthError(err.message || 'Verification session expired. Verify OTP again.');
        } else {
          setListError(err?.message || 'Unable to load your bookings right now.');
        }
      } finally {
        setLoadingBookings(false);
      }
    },
    [logoutCustomer],
  );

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
        updateCustomerAuth(res.token, res.phone || digits, res.name || '');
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
    logoutCustomer();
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

  const loadRescheduleSlots = useCallback(async (dateVal) => {
    setReschedLoading(true);
    setReschedError('');
    try {
      const res = await publicApi.getSlots(dateVal);
      setReschedSlots(Array.isArray(res?.slots) ? res.slots : []);
    } catch (err) {
      setReschedError(err?.message || 'Unable to load available slots.');
    } finally {
      setReschedLoading(false);
    }
  }, []);

  const openRescheduleModal = (booking) => {
    const startDate = booking.date >= todayKey ? booking.date : todayKey;
    setRescheduleTarget(booking);
    setReschedDate(startDate);
    setReschedTime('');
    setReschedError('');
    loadRescheduleSlots(startDate);
  };

  const handleRescheduleDateChange = (nextDate) => {
    if (!nextDate || nextDate < todayKey) return;
    setReschedDate(nextDate);
    setReschedTime('');
    loadRescheduleSlots(nextDate);
  };

  const handleSubmitReschedule = async () => {
    if (!rescheduleTarget || !reschedTime || !token) return;
    setReschedSubmitting(true);
    setReschedError('');
    try {
      await publicApi.rescheduleMyBooking(
        rescheduleTarget.id,
        { date: reschedDate, time: reschedTime },
        token,
      );
      setActionBanner(
        `Booking ${rescheduleTarget.id} rescheduled to ${formatReadableDate(reschedDate)}, ${reschedTime}.`,
      );
      setRescheduleTarget(null);
      await fetchBookings(token);
    } catch (err) {
      setReschedError(err?.message || 'Unable to reschedule booking.');
    } finally {
      setReschedSubmitting(false);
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
            Customer Dashboard
          </span>
          <h1>My Court Bookings</h1>
          <p>
            Securely view upcoming, completed, and cancelled bookings, reschedule slots, or cancel
            online with mobile OTP verification.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container" style={{ maxWidth: 920 }}>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="pill-badge badge-success">
                    <ShieldCheck size={14} />
                    Verified: +91 {verifiedPhone}
                  </span>
                  {customerSession?.name ? (
                    <span className="pill-badge badge-navy">{customerSession.name}</span>
                  ) : null}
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
                  <button
                    type="button"
                    onClick={handleSwitchMobile}
                    className="btn btn-outline btn-sm"
                  >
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
                <div className="card" style={{ padding: 24, display: 'grid', gap: 12 }}>
                  <div className="skeleton-shimmer" style={{ height: 84 }} />
                  <div className="skeleton-shimmer" style={{ height: 84 }} />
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
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
                        >
                          <strong style={{ color: 'var(--red)', fontSize: '1rem' }}>
                            {booking.id}
                          </strong>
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
                            Payment:{' '}
                            {booking.payment === 'Paid'
                              ? `Paid (${booking.method})`
                              : 'Pending · Pay at Court'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.92rem' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontWeight: 700,
                              color: 'var(--navy)',
                            }}
                          >
                            <CalendarDays size={15} style={{ color: 'var(--red)' }} />
                            {formatReadableDate(booking.date)}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontWeight: 700,
                              color: 'var(--navy)',
                            }}
                          >
                            <Clock size={15} style={{ color: 'var(--red)' }} />
                            {booking.time}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                          Player: {booking.customer} · {booking.court} · Fee: ₹{booking.amount}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setDetailTarget(booking)}
                          className="btn btn-outline btn-sm"
                        >
                          <Eye size={15} />
                          View Details
                        </button>

                        {booking.canCancel ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openRescheduleModal(booking)}
                              className="btn btn-navy btn-sm"
                            >
                              <CalendarClock size={15} />
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelTarget(booking)}
                              disabled={cancellingId === booking.id}
                              className="btn btn-danger-soft btn-sm"
                            >
                              <XCircle size={15} />
                              Cancel
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* View Details Modal */}
      {detailTarget ? (
        <div
          onClick={() => setDetailTarget(null)}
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
          <div
            onClick={(e) => e.stopPropagation()}
            className="card"
            style={{ maxWidth: 460, width: '100%', padding: 26 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.25rem' }}>Booking {detailTarget.id}</h3>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="btn btn-outline btn-sm"
                style={{ padding: 6 }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 10, fontSize: '0.92rem' }}>
              <div><strong>Player:</strong> {detailTarget.customer} ({detailTarget.phone})</div>
              <div><strong>Court:</strong> {detailTarget.court}</div>
              <div><strong>Date:</strong> {formatReadableDate(detailTarget.date)}</div>
              <div><strong>Time Slot:</strong> {detailTarget.time}</div>
              <div><strong>Booking Status:</strong> {detailTarget.status}</div>
              <div>
                <strong>Payment:</strong> ₹{detailTarget.amount} ·{' '}
                {detailTarget.payment === 'Paid'
                  ? `Paid (${detailTarget.method})`
                  : `Pending (${detailTarget.paymentLabel || 'Pay at Court'})`}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Reschedule Modal */}
      {rescheduleTarget ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 20, 40, 0.62)',
            zIndex: 210,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 26, maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: '1.2rem' }}>Reschedule {rescheduleTarget.id}</h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="btn btn-outline btn-sm"
                style={{ padding: 6 }}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 14 }}>
              Current slot: <strong>{formatReadableDate(rescheduleTarget.date)}</strong> · {rescheduleTarget.time}
            </p>

            <div className="form-group">
              <label htmlFor="resched-date" className="form-label">Select New Date</label>
              <input
                id="resched-date"
                type="date"
                min={todayKey}
                max={maxDateKey}
                value={reschedDate}
                onChange={(e) => handleRescheduleDateChange(e.target.value)}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>Available 1-Hour Slots</div>
              {reschedLoading ? (
                <div className="skeleton-shimmer" style={{ height: 96 }} />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 8 }}>
                  {reschedSlots
                    .filter((s) => s.selectable)
                    .map((s) => {
                      const picked = reschedTime === s.time;
                      return (
                        <button
                          key={s.time}
                          type="button"
                          onClick={() => setReschedTime(s.time)}
                          className={`slot-card available ${picked ? 'selected' : ''}`}
                          style={{ padding: '10px 12px' }}
                        >
                          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--navy)' }}>
                            {s.time}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
              {!reschedLoading && reschedSlots.filter((s) => s.selectable).length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>
                  No free slots left on this date. Pick another date.
                </p>
              ) : null}
            </div>

            {reschedError ? (
              <div className="alert alert-error" style={{ marginBottom: 12 }}>
                <AlertCircle size={17} />
                <span>{reschedError}</span>
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="btn btn-outline btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reschedTime || reschedSubmitting}
                onClick={handleSubmitReschedule}
                className="btn btn-primary btn-sm"
              >
                {reschedSubmitting ? 'Updating...' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
