import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  IndianRupee,
  Lock,
  LogIn,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  Sunrise,
  Trophy,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';
import { publicApi } from '../services/api';
import {
  addDaysToDateKey,
  formatReadableDate,
  formatShortChip,
  getTodayDateKey,
} from '../utils/dates';

const PERIOD_META = [
  {
    key: 'Morning',
    stepNo: '2',
    label: 'Morning Sessions (5:00 AM – 12:00 PM)',
    icon: Sunrise,
    accent: '#E51E2A',
  },
  {
    key: 'Afternoon',
    stepNo: '3',
    label: 'Afternoon Sessions (12:00 PM – 5:00 PM)',
    icon: Sun,
    accent: '#FF9F1C',
  },
  {
    key: 'Evening',
    stepNo: '4',
    label: 'Evening Sessions (5:00 PM – 11:00 PM)',
    icon: Moon,
    accent: '#101D3A',
  },
];

function MiniShuttleSvg() {
  return (
    <svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M16 12L28 42L36 42L48 12L39 15L32 10L25 15L16 12Z" fill="#FFFFFF" />
      <path d="M22 14L30 40M32 11V40M42 14L34 40" stroke="#94A3B8" strokeWidth="1.5" />
      <path d="M26 42H38V48C38 51.5 35.3 54 32 54C28.7 54 26 51.5 26 48V42Z" fill="#E51E2A" />
      <rect x="26" y="39" width="12" height="4" rx="1.5" fill="#FF9F1C" />
    </svg>
  );
}

export default function BookSlotPage() {
  const navigate = useNavigate();
  const dateScrollRef = useRef(null);
  const { courtInfo, selectedSlot, setSelectedSlot, customerSession } = useCourt();
  const isLoggedIn = Boolean(customerSession?.token);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const maxDateKey = useMemo(() => addDaysToDateKey(todayKey, 60), [todayKey]);
  const quickDates = useMemo(
    () => Array.from({ length: 21 }, (_, idx) => addDaysToDateKey(todayKey, idx)),
    [todayKey],
  );

  const [selectedDate, setSelectedDate] = useState(
    selectedSlot?.date && selectedSlot.date >= todayKey ? selectedSlot.date : todayKey,
  );
  const [slots, setSlots] = useState([]);
  const [pricePerHour, setPricePerHour] = useState(courtInfo.pricePerHour || 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [pickedTimes, setPickedTimes] = useState(() => {
    if (selectedSlot?.date !== selectedDate) return [];
    if (Array.isArray(selectedSlot?.times) && selectedSlot.times.length) return selectedSlot.times;
    return selectedSlot?.time ? [selectedSlot.time] : [];
  });

  const loadAvailability = useCallback(async (dateKey, { silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await publicApi.getSlots(dateKey);
      const list = Array.isArray(res?.slots) ? res.slots : [];
      setSlots(list);
      if (res?.pricePerHour) setPricePerHour(Number(res.pricePerHour));
      setLastUpdated(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      );
      setPickedTimes((currentPicked) =>
        currentPicked.filter((t) => {
          const match = list.find((s) => s.time === t);
          return Boolean(match && match.selectable);
        }),
      );
    } catch (err) {
      setError(
        err?.message || 'Unable to load live court availability. Please refresh and try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAvailability(selectedDate);
  }, [selectedDate, loadAvailability]);

  const counts = useMemo(() => {
    const available = slots.filter((s) => s.selectable).length;
    const booked = slots.filter((s) => s.status === 'Booked').length;
    const blocked = slots.filter((s) => s.status === 'Blocked').length;
    const past = slots.filter((s) => s.isPast && s.status === 'Available').length;
    return { available, booked, blocked, past };
  }, [slots]);

  const orderedPickedTimes = useMemo(() => {
    const orderMap = new Map(slots.map((s) => [s.time, s.hour]));
    return [...pickedTimes].sort((a, b) => (orderMap.get(a) ?? 99) - (orderMap.get(b) ?? 99));
  }, [pickedTimes, slots]);

  const totalSelectedAmount = orderedPickedTimes.length * pricePerHour;

  const toggleSlotTime = (timeStr) => {
    setPickedTimes((prev) => {
      if (prev.includes(timeStr)) {
        return prev.filter((t) => t !== timeStr);
      }
      if (prev.length >= 6) {
        setError('You can select up to 6 slots in one booking.');
        return prev;
      }
      setError('');
      return [...prev, timeStr];
    });
  };

  const handleDateChange = (nextDate) => {
    if (!nextDate) return;
    if (nextDate < todayKey) {
      setError('Past dates cannot be selected. Showing today’s schedule.');
      setSelectedDate(todayKey);
      return;
    }
    setSelectedDate(nextDate);
    setPickedTimes([]);
  };

  const scrollDates = (direction) => {
    const el = dateScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 280, behavior: 'smooth' });
  };

  const handleContinue = () => {
    if (!orderedPickedTimes.length) return;
    const payload = {
      date: selectedDate,
      times: orderedPickedTimes,
      time: orderedPickedTimes.join(', '),
      durationHours: orderedPickedTimes.length,
      amount: totalSelectedAmount,
      court: 'Court 1',
    };
    setSelectedSlot(payload);
    try {
      sessionStorage.setItem('jsk_selected_slot', JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    if (!isLoggedIn) {
      navigate('/login', {
        state: { from: '/checkout', reason: 'booking_required' },
      });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div style={{ background: 'var(--bg)' }}>
      {/* Compact Premium Stadium Hero Banner */}
      <section className="booking-hero-section">
        <motion.img
          initial={{ scale: 1.05 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          src={COURT_IMAGES.stadium}
          alt="Badminton stadium arena"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />

        <div className="container" style={{ position: 'relative', zIndex: 4 }}>
          <div className="booking-hero-grid">
            {/* Left Info & Title */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.48 }}
            >
              <div className="hero-kicker" style={{ marginBottom: 12 }}>
                <Crown size={14} color="#FFD166" />
                <span>Premium Indoor Court</span>
              </div>

              <h1 className="booking-hero-title">
                <span className="booking-hero-title-white">Book Your</span>
                <span className="booking-hero-title-gold">Badminton Slot</span>
              </h1>

              <p className="hero-tagline" style={{ marginBottom: 8 }}>
                Play Hard. Stay Fit. Enjoy Badminton!
              </p>
              <div className="hero-underline-bar" style={{ marginBottom: 14 }} />

              <div className="hero-meta-bar" style={{ marginBottom: 0 }}>
                <div className="hero-meta-item">
                  <Trophy size={15} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>{courtInfo.courtCount} Premium Court</span>
                </div>
                <div className="hero-meta-item">
                  <Clock size={15} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>
                    {courtInfo.openingTime} – {courtInfo.closingTime}
                  </span>
                </div>
                <div className="hero-meta-item">
                  <IndianRupee size={15} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>₹{pricePerHour} / Hour</span>
                </div>
                <div className="hero-meta-item">
                  <MapPin size={15} color="#FF6B6B" style={{ flexShrink: 0 }} />
                  <span>Dadawadi, Jalgaon</span>
                </div>
              </div>
            </motion.div>

            {/* Center Player Image + Motion Trail */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="booking-hero-player-wrap"
            >
              <div className="player-spotlight-glow" style={{ width: 220, height: 220 }} />
              <svg
                viewBox="0 0 300 260"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
                aria-hidden="true"
              >
                <motion.path
                  d="M 30 205 C 95 240, 235 215, 268 128"
                  fill="none"
                  stroke="#FF9F1C"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [0.35, 0.9, 0.45] }}
                  transition={{
                    pathLength: { duration: 1.0 },
                    opacity: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
                  }}
                />
              </svg>
              <div className="booking-hero-player-frame">
                <img
                  src={COURT_IMAGES.playerAction}
                  alt="Badminton player ready for smash"
                  className="booking-hero-player-img"
                />
              </div>
            </motion.div>

            {/* Right Script Callout */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="booking-smash-col"
            >
              <div className="booking-smash-script">
                Smash
                <br />
                Your Limits
              </div>
              <div
                style={{
                  width: 110,
                  height: 3,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #E51E2A, #FF9F1C)',
                  margin: '8px auto 0',
                }}
              />
            </motion.div>
          </div>
        </div>

        {/* Red + Light Background Wave Transition */}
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

      {/* Main White Floating Interactive Sheet */}
      <section className="booking-sheet-wrap">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="booking-sheet-card"
          >
            {/* 1. Choose Booking Date */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 14,
                flexWrap: 'wrap',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 13,
                    background: 'var(--light-red)',
                    color: 'var(--red)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CalendarDays size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 900 }}>1. Choose Booking Date</h2>
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: 2 }}>
                    Selected:{' '}
                    <strong style={{ color: 'var(--navy)' }}>
                      {formatReadableDate(selectedDate)}
                    </strong>
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label
                  htmlFor="booking-date-picker"
                  style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}
                >
                  Jump to date:
                </label>
                <input
                  id="booking-date-picker"
                  type="date"
                  min={todayKey}
                  max={maxDateKey}
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="form-input"
                  style={{ width: 'auto', padding: '8px 12px', fontWeight: 700 }}
                />
                <button
                  type="button"
                  onClick={() => loadAvailability(selectedDate)}
                  disabled={loading}
                  className="btn btn-outline btn-sm"
                >
                  <RefreshCw size={14} className={loading ? 'spin' : ''} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Horizontal Date Cards Carousel */}
            <div className="date-strip-row">
              <button
                type="button"
                onClick={() => scrollDates(-1)}
                className="date-scroll-arrow"
                aria-label="Scroll dates left"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="date-strip" ref={dateScrollRef}>
                {quickDates.map((dKey) => {
                  const { dayLabel, dateLabel } = formatShortChip(dKey);
                  const active = selectedDate === dKey;
                  return (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      key={dKey}
                      type="button"
                      onClick={() => handleDateChange(dKey)}
                      className={`date-card-v2${active ? ' active' : ''}`}
                    >
                      {active ? (
                        <span className="date-card-check" aria-hidden="true">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      ) : null}
                      <CalendarDays
                        size={14}
                        style={{ opacity: active ? 0.95 : 0.55, marginBottom: 2 }}
                      />
                      <span className="date-card-day">{dayLabel}</span>
                      <span className="date-card-date">{dateLabel}</span>
                    </motion.button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollDates(1)}
                className="date-scroll-arrow"
                aria-label="Scroll dates right"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Status Legend & Fee Bar */}
            <div className="booking-legend-bar">
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="legend-dot-item">
                  <span className="legend-dot" style={{ background: '#16A34A' }} />
                  Available ({counts.available})
                </span>
                <span className="legend-dot-item">
                  <span className="legend-dot" style={{ background: '#E51E2A' }} />
                  Booked ({counts.booked})
                </span>
                <span className="legend-dot-item">
                  <span className="legend-dot" style={{ background: '#F97316' }} />
                  Blocked ({counts.blocked})
                </span>
                {counts.past > 0 ? (
                  <span className="legend-dot-item" style={{ color: 'var(--muted)' }}>
                    <span className="legend-dot" style={{ background: '#94A3B8' }} />
                    Past ({counts.past})
                  </span>
                ) : null}
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--muted)', fontWeight: 700 }}>
                Fee: <strong style={{ color: 'var(--navy)' }}>₹{pricePerHour} / hour</strong> · Tap
                1 or more slots to book multiple hours
                {lastUpdated ? ` · Synced ${lastUpdated}` : ''}
              </div>
            </div>

            {!isLoggedIn ? (
              <div className="alert alert-info" style={{ marginBottom: 18 }}>
                <Lock size={17} style={{ flexShrink: 0 }} />
                <span>
                  Customer login (Mobile Number &amp; Password) is required before confirming a
                  booking. Pick your preferred slot below and login in 1 step!
                </span>
              </div>
            ) : null}

            {error ? (
              <div className="alert alert-error" style={{ marginBottom: 18 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1 }}>{error}</div>
                <button
                  type="button"
                  onClick={() => loadAvailability(selectedDate)}
                  className="btn btn-sm btn-outline"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {/* Slots Grid / Loading Skeleton */}
            {loading ? (
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <RefreshCw size={18} className="spin" style={{ color: 'var(--red)' }} />
                  <strong style={{ color: 'var(--navy)' }}>
                    Fetching live availability for {formatReadableDate(selectedDate)}...
                  </strong>
                </div>
                <div className="slots-grid">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="skeleton-shimmer" style={{ height: 74 }} />
                  ))}
                </div>
              </div>
            ) : (
              <motion.div
                key={selectedDate}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                style={{ display: 'grid', gap: 24 }}
              >
                {PERIOD_META.map(({ key, stepNo, label, icon: Icon, accent }) => {
                  const groupSlots = slots.filter((s) => s.period === key);
                  if (!groupSlots.length) return null;
                  const openInGroup = groupSlots.filter((s) => s.selectable).length;

                  return (
                    <div key={key}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginBottom: 12,
                          paddingBottom: 8,
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <Icon size={18} style={{ color: accent }} />
                          <h3 style={{ fontSize: '1.06rem', fontWeight: 800 }}>
                            {stepNo}. {label}
                          </h3>
                        </div>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>
                          {openInGroup} open
                        </span>
                      </div>

                      <div className="slots-grid">
                        {groupSlots.map((slot) => {
                          const isSelected = pickedTimes.includes(slot.time);
                          const statusClass = isSelected
                            ? 'selected'
                            : slot.selectable
                              ? 'available'
                              : slot.status === 'Booked'
                                ? 'booked'
                                : slot.status === 'Blocked'
                                  ? 'blocked'
                                  : 'past';

                          let statusText = 'Available';
                          let dotColor = '#16A34A';
                          let textColor = '#15803D';

                          if (slot.status === 'Booked') {
                            statusText = 'Booked';
                            dotColor = '#E51E2A';
                            textColor = '#B91C1C';
                          } else if (slot.status === 'Blocked') {
                            statusText = 'Blocked';
                            dotColor = '#F97316';
                            textColor = '#C2410C';
                          } else if (slot.isPast) {
                            statusText = 'Passed';
                            dotColor = '#94A3B8';
                            textColor = '#64748B';
                          } else if (isSelected) {
                            statusText = 'Selected';
                            dotColor = '#E51E2A';
                            textColor = '#E51E2A';
                          }

                          return (
                            <motion.button
                              whileHover={slot.selectable ? { y: -2, scale: 1.01 } : undefined}
                              whileTap={slot.selectable ? { scale: 0.97 } : undefined}
                              key={slot.time}
                              type="button"
                              disabled={!slot.selectable}
                              onClick={() => toggleSlotTime(slot.time)}
                              className={`slot-card ${statusClass}`}
                            >
                              <div className="slot-time">{slot.time}</div>
                              <div className="slot-meta-row">
                                <span
                                  style={{
                                    color: textColor,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                  }}
                                >
                                  {slot.status === 'Blocked' ? (
                                    <Lock size={12} color={dotColor} />
                                  ) : isSelected ? (
                                    <CheckCircle2 size={13} color={dotColor} />
                                  ) : (
                                    <span
                                      className="legend-dot"
                                      style={{ width: 8, height: 8, background: dotColor }}
                                    />
                                  )}
                                  {statusText}
                                </span>

                                {slot.selectable ? (
                                  <span className="slot-price-chip">₹{pricePerHour}</span>
                                ) : (
                                  <span style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>
                                    {slot.status === 'Booked' ? 'Full' : '—'}
                                  </span>
                                )}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </motion.div>

          {/* Sticky Bottom Booking Summary Bar */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={`booking-sticky-bar${orderedPickedTimes.length ? ' has-selection' : ''}`}
          >
            <div className="booking-sticky-brand">
              <MiniShuttleSvg />
              <div className="booking-sticky-script">
                Book Smart.
                <br />
                Play Better!
              </div>
            </div>

            <div className="booking-sticky-content">
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                <div>
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: 'var(--muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {orderedPickedTimes.length > 1
                      ? `Selected Slots (${orderedPickedTimes.length})`
                      : 'Selected Slot'}
                  </div>
                  {orderedPickedTimes.length ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginTop: 2,
                      }}
                    >
                      <strong style={{ color: 'var(--navy)', fontSize: '0.96rem' }}>
                        {formatReadableDate(selectedDate)} · {orderedPickedTimes.join(', ')}
                      </strong>
                      <span
                        className="pill-badge badge-navy"
                        style={{ padding: '3px 9px', fontSize: '0.72rem' }}
                      >
                        {orderedPickedTimes.length}{' '}
                        {orderedPickedTimes.length === 1 ? 'Hour' : 'Hours'}
                      </span>
                    </div>
                  ) : (
                    <div
                      style={{
                        fontWeight: 700,
                        color: 'var(--navy)',
                        fontSize: '0.92rem',
                        marginTop: 2,
                      }}
                    >
                      Tap 1 or more green Available slots above
                    </div>
                  )}
                </div>

                <div className="booking-sticky-amount">
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: 'var(--muted)',
                      textTransform: 'uppercase',
                    }}
                  >
                    Booking Amount
                  </div>
                  <div
                    style={{
                      fontSize: '1.35rem',
                      fontWeight: 900,
                      color: 'var(--red)',
                      lineHeight: 1.15,
                    }}
                  >
                    ₹{orderedPickedTimes.length ? totalSelectedAmount : pricePerHour}
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={orderedPickedTimes.length ? { scale: 1.02 } : undefined}
                whileTap={orderedPickedTimes.length ? { scale: 0.98 } : undefined}
                type="button"
                disabled={!orderedPickedTimes.length}
                onClick={handleContinue}
                className="btn btn-primary btn-lg booking-sticky-cta"
                style={{
                  borderRadius: 999,
                  background: orderedPickedTimes.length
                    ? 'linear-gradient(135deg, #e51e2a 0%, #ff3b30 100%)'
                    : undefined,
                }}
              >
                {isLoggedIn ? (
                  <>
                    <span>
                      Continue
                      {orderedPickedTimes.length > 1 ? ` (${orderedPickedTimes.length})` : ''}
                    </span>
                    <ArrowRight size={18} />
                  </>
                ) : (
                  <>
                    <LogIn size={18} />
                    <span>Continue &amp; Login</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
