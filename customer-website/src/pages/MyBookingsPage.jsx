import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Trophy,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';
import { publicApi } from '../services/api';
import { addDaysToDateKey, formatReadableDate, getTodayDateKey } from '../utils/dates';

const TABS = ['Upcoming', 'Completed', 'Cancelled'];

export default function MyBookingsPage() {
  const { courtInfo, customerSession, updateCustomerAuth, logoutCustomer } = useCourt();
  const token = customerSession?.token || '';
  const verifiedPhone = customerSession?.phone || '';

  // Login gate state
  const [phoneInput, setPhoneInput] = useState(verifiedPhone || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [showGatePass, setShowGatePass] = useState(false);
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
          setAuthError(err.message || 'Session expired. Please login again.');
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

  const handlePasswordGateLogin = async (e) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setAuthError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (passwordInput.length < 6) {
      setAuthError('Please enter your password (minimum 6 characters).');
      return;
    }

    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await publicApi.loginWithPassword({ phone: digits, password: passwordInput });
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || '', res.email || '');
        setPasswordInput('');
      }
    } catch (err) {
      setAuthError(err?.message || 'Incorrect mobile number or password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchMobile = () => {
    logoutCustomer();
    setBookings([]);
    setPasswordInput('');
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
      Total: bookings.length,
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

  const statCards = [
    {
      label: 'Total Bookings',
      value: counts.Total,
      icon: Ticket,
      bg: '#EEF2FF',
      color: '#101D3A',
    },
    {
      label: 'Upcoming',
      value: counts.Upcoming,
      icon: CalendarCheck2,
      bg: '#ECFDF3',
      color: '#16A34A',
    },
    {
      label: 'Completed',
      value: counts.Completed,
      icon: Trophy,
      bg: '#FFF5E6',
      color: '#D97706',
    },
    {
      label: 'Cancelled',
      value: counts.Cancelled,
      icon: XCircle,
      bg: '#FEF2F2',
      color: '#E51E2A',
    },
  ];

  return (
    <div style={{ background: 'var(--bg)' }}>
      {/* Stadium Hero Header */}
      <section className="booking-hero-section">
        <motion.img
          initial={{ scale: 1.05 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          src={COURT_IMAGES.stadium}
          alt="Badminton stadium background"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />

        <div className="container" style={{ position: 'relative', zIndex: 4 }}>
          <div className="booking-hero-grid">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
            >
              <div className="hero-kicker" style={{ marginBottom: 12 }}>
                <Crown size={14} color="#FFD166" />
                <span>Player Dashboard</span>
              </div>

              <h1 className="booking-hero-title">
                <span className="booking-hero-title-white">My</span>
                <span className="booking-hero-title-gold">Bookings</span>
              </h1>
              <p className="hero-tagline" style={{ marginBottom: 8 }}>
                Manage your badminton court reservations
              </p>
              <div className="hero-underline-bar" style={{ marginBottom: 12 }} />
              <p className="booking-hero-desc">
                Track upcoming matches, view payment status (Pay at Court), reschedule time slots,
                or cancel online cleanly synced with {courtInfo.shortName}.
              </p>
            </motion.div>

            {/* Right Sports Action Visual */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="booking-hero-aside"
            >
              <div className="hero-compact-preview">
                <img
                  src={COURT_IMAGES.smash}
                  alt="Badminton court smash action"
                  style={{ width: '100%', height: 210, objectFit: 'cover' }}
                />
              </div>
            </motion.div>
          </div>
        </div>

        <div className="hero-wave-transition">
          <svg
            viewBox="0 0 1440 68"
            preserveAspectRatio="none"
            style={{ width: '100%', height: 48, display: 'block' }}
            aria-hidden="true"
          >
            <path d="M0,22 C360,64 1020,-4 1440,28 L1440,68 L0,68 Z" fill="#E51E2A" />
            <path d="M0,34 C380,72 1040,12 1440,42 L1440,68 L0,68 Z" fill="#F4F6FB" />
          </svg>
        </div>
      </section>

      {/* Main Content */}
      <section className="booking-sheet-wrap">
        <div className="container">
          {!token ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="booking-sheet-card"
              style={{ maxWidth: 500, margin: '0 auto' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div className="feature-icon" style={{ marginBottom: 0 }}>
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 900 }}>Customer Login</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                    Sign in with your mobile number and password to view your bookings.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePasswordGateLogin}>
                <div className="form-group">
                  <label htmlFor="mb-login-phone" className="form-label">
                    Registered Mobile Number
                  </label>
                  <input
                    id="mb-login-phone"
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

                <div className="form-group">
                  <label htmlFor="mb-login-password" className="form-label">
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="mb-login-password"
                      type={showGatePass ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Enter your password"
                      className="form-input"
                      style={{ paddingRight: 44 }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowGatePass((v) => !v)}
                      aria-label={showGatePass ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--muted)',
                        cursor: 'pointer',
                        padding: 4,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {showGatePass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: -6,
                    marginBottom: 14,
                    fontSize: '0.82rem',
                  }}
                >
                  <Link to="/register" style={{ fontWeight: 700, color: 'var(--navy)' }}>
                    Create Account
                  </Link>
                  <Link to="/forgot-password" style={{ fontWeight: 700, color: 'var(--red)' }}>
                    Forgot Password?
                  </Link>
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
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', borderRadius: 999 }}
                >
                  <Lock size={17} />
                  {authLoading ? 'Logging in...' : 'Login & View Bookings'}
                </button>
              </form>
            </motion.div>
          ) : (
            <div style={{ display: 'grid', gap: 20 }}>
              {/* Live Computed Booking Statistics */}
              <div className="stat-card-grid">
                {statCards.map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      className="stat-metric-card"
                    >
                      <div
                        className="stat-metric-icon"
                        style={{ background: stat.bg, color: stat.color }}
                      >
                        <Icon size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>
                          {stat.label}
                        </div>
                        <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--navy)' }}>
                          {loadingBookings ? '—' : stat.value}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="booking-sheet-card" style={{ display: 'grid', gap: 18 }}>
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
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    borderBottom: '1px solid var(--border)',
                    paddingBottom: 14,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {TABS.map((tab) => {
                      const active = activeTab === tab;
                      return (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={tab}
                          type="button"
                          onClick={() => setActiveTab(tab)}
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                          style={{ borderRadius: 999 }}
                        >
                          {tab} ({counts[tab]})
                        </motion.button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => fetchBookings(token)}
                      disabled={loadingBookings}
                      className="btn btn-outline btn-sm"
                      style={{ borderRadius: 999 }}
                    >
                      <RefreshCw size={14} className={loadingBookings ? 'spin' : ''} />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchMobile}
                      className="btn btn-outline btn-sm"
                      style={{ borderRadius: 999 }}
                    >
                      <LogOut size={14} />
                      Switch Mobile
                    </button>
                    <Link to="/book" className="btn btn-navy btn-sm" style={{ borderRadius: 999 }}>
                      Book Another Slot
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>

                {/* Bookings List / Skeletons / Empty State */}
                {loadingBookings ? (
                  <div style={{ display: 'grid', gap: 12 }}>
                    <div className="skeleton-shimmer" style={{ height: 108 }} />
                    <div className="skeleton-shimmer" style={{ height: 108 }} />
                  </div>
                ) : visibleBookings.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                      padding: '38px 20px',
                      textAlign: 'center',
                      background: '#F8FAFC',
                      borderRadius: 18,
                      border: '1px dashed var(--border)',
                    }}
                  >
                    <div className="feature-icon" style={{ margin: '0 auto 12px' }}>
                      <Ticket size={22} />
                    </div>
                    <h3>No {activeTab} Bookings</h3>
                    <p style={{ color: 'var(--muted)', marginTop: 8, marginBottom: 18 }}>
                      {activeTab === 'Upcoming'
                        ? 'You have no upcoming matches scheduled right now.'
                        : `No ${activeTab.toLowerCase()} bookings found for +91 ${verifiedPhone}.`}
                    </p>
                    <Link to="/book" className="btn btn-primary" style={{ borderRadius: 999 }}>
                      <CalendarCheck2 size={17} />
                      Book a Court Slot
                    </Link>
                  </motion.div>
                ) : (
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    style={{ display: 'grid', gap: 14 }}
                  >
                    {visibleBookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="card"
                        style={{
                          padding: 20,
                          borderRadius: 18,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 16,
                        }}
                      >
                        <div style={{ display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: 999,
                                background: 'var(--light-red)',
                                color: 'var(--red)',
                                fontWeight: 900,
                                fontSize: '0.88rem',
                              }}
                            >
                              {booking.id}
                            </span>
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
                              <Wallet size={12} />
                              {booking.payment === 'Paid'
                                ? `Paid (${booking.method})`
                                : booking.status === 'Pending'
                                  ? 'QR Uploaded · Verifying'
                                  : 'Pending'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.94rem' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontWeight: 800,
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
                                fontWeight: 800,
                                color: 'var(--navy)',
                              }}
                            >
                              <Clock size={15} style={{ color: 'var(--red)' }} />
                              {booking.time}
                            </span>
                          </div>

                          <div style={{ fontSize: '0.84rem', color: 'var(--muted)', fontWeight: 600 }}>
                            Court: <strong style={{ color: 'var(--navy)' }}>{booking.court}</strong> ·
                            Duration: <strong style={{ color: 'var(--navy)' }}>{booking.durationHours || 1} Hour</strong> ·
                            Amount: <strong style={{ color: 'var(--red)' }}>₹{booking.amount}</strong>
                          </div>
                        </div>

                        <div className="booking-card-actions">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(booking)}
                            className="btn btn-outline btn-sm"
                            style={{ borderRadius: 999 }}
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
                                style={{ borderRadius: 999 }}
                              >
                                <CalendarClock size={15} />
                                Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(booking)}
                                disabled={cancellingId === booking.id}
                                className="btn btn-danger-soft btn-sm"
                                style={{ borderRadius: 999 }}
                              >
                                <XCircle size={15} />
                                Cancel Booking
                              </button>
                            </>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </div>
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
            background: 'rgba(11, 20, 40, 0.66)',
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
            style={{ maxWidth: 460, width: '100%', padding: 26, borderRadius: 20 }}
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
              <div><strong>Player:</strong> {detailTarget.customer} (+91 {detailTarget.phone})</div>
              <div><strong>Court:</strong> {detailTarget.court}</div>
              <div><strong>Date:</strong> {formatReadableDate(detailTarget.date)}</div>
              <div><strong>Time Slot:</strong> {detailTarget.time}</div>
              <div><strong>Slot Duration:</strong> {detailTarget.durationHours || 1} Hour</div>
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
            background: 'rgba(11, 20, 40, 0.66)',
            zIndex: 210,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 26, borderRadius: 20, maxHeight: '88vh', overflowY: 'auto' }}>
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
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(132px, 100%), 1fr))', gap: 8 }}>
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
                Close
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

      {/* Cancel Confirmation Dialog */}
      {cancelTarget ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 20, 40, 0.66)',
            zIndex: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="card" style={{ maxWidth: 420, width: '100%', padding: 26, borderRadius: 20 }}>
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
