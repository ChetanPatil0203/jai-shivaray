import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  LogIn,
  Moon,
  RefreshCw,
  Sun,
  Sunrise,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { publicApi } from '../services/api';
import {
  addDaysToDateKey,
  formatReadableDate,
  formatShortChip,
  getTodayDateKey,
} from '../utils/dates';

const PERIOD_META = [
  { key: 'Morning', label: 'Morning Sessions (5:00 AM – 12:00 PM)', icon: Sunrise },
  { key: 'Afternoon', label: 'Afternoon Sessions (12:00 PM – 5:00 PM)', icon: Sun },
  { key: 'Evening', label: 'Evening & Night Sessions (5:00 PM – 11:00 PM)', icon: Moon },
];

export default function BookSlotPage() {
  const navigate = useNavigate();
  const { courtInfo, selectedSlot, setSelectedSlot, customerSession } = useCourt();
  const isLoggedIn = Boolean(customerSession?.token);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const maxDateKey = useMemo(() => addDaysToDateKey(todayKey, 60), [todayKey]);
  const quickDates = useMemo(
    () => Array.from({ length: 14 }, (_, idx) => addDaysToDateKey(todayKey, idx)),
    [todayKey],
  );

  const [selectedDate, setSelectedDate] = useState(selectedSlot?.date || todayKey);
  const [slots, setSlots] = useState([]);
  const [pricePerHour, setPricePerHour] = useState(courtInfo.pricePerHour || 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [pickedTime, setPickedTime] = useState(
    selectedSlot?.date === selectedDate ? selectedSlot?.time : '',
  );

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
      setPickedTime((currentPicked) => {
        const match = list.find((s) => s.time === currentPicked);
        return match && match.selectable ? currentPicked : '';
      });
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
    return { available, booked, blocked };
  }, [slots]);

  const handleDateChange = (nextDate) => {
    if (!nextDate) return;
    if (nextDate < todayKey) {
      setError('Past dates cannot be selected. Showing today’s schedule.');
      setSelectedDate(todayKey);
      return;
    }
    setSelectedDate(nextDate);
    setPickedTime('');
  };

  const handleContinue = () => {
    if (!pickedTime) return;
    const payload = {
      date: selectedDate,
      time: pickedTime,
      amount: pricePerHour,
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
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <CalendarDays size={14} />
            Real-Time Court Schedule
          </span>
          <h1>Book Your Badminton Slot</h1>
          <p>
            Select a date and pick any available 1-hour slot between {courtInfo.openingTime} and{' '}
            {courtInfo.closingTime}. Live availability is synced with the court admin desk.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container" style={{ display: 'grid', gap: 22 }}>
          {/* Date Selector Card */}
          <div className="card" style={{ padding: 20 }}>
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
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>1. Choose Booking Date</h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginTop: 2 }}>
                  Selected:{' '}
                  <strong style={{ color: 'var(--navy)' }}>
                    {formatReadableDate(selectedDate)}
                  </strong>
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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
                  style={{ width: 'auto', padding: '8px 12px' }}
                />
                <button
                  type="button"
                  onClick={() => loadAvailability(selectedDate)}
                  disabled={loading}
                  className="btn btn-outline btn-sm"
                >
                  <RefreshCw size={15} className={loading ? 'spin' : ''} />
                  Refresh
                </button>
              </div>
            </div>

            <div className="date-strip">
              {quickDates.map((dKey) => {
                const { dayLabel, dateLabel } = formatShortChip(dKey);
                const active = selectedDate === dKey;
                return (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={dKey}
                    type="button"
                    onClick={() => handleDateChange(dKey)}
                    className={`date-chip${active ? ' active' : ''}`}
                  >
                    <div className="date-chip-day">{dayLabel}</div>
                    <div className="date-chip-date">{dateLabel}</div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Status Legend + Counts */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="pill-badge badge-success">Available ({counts.available})</span>
              <span className="pill-badge badge-red">Booked ({counts.booked})</span>
              <span className="pill-badge badge-warning">Blocked ({counts.blocked})</span>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--muted)', fontWeight: 600 }}>
              Fee: <strong style={{ color: 'var(--navy)' }}>₹{pricePerHour}/hour</strong> · Pay at
              Court{lastUpdated ? ` · Updated ${lastUpdated}` : ''}
            </div>
          </div>

          {error ? (
            <div className="alert alert-error">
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

          {/* Slots Container / Loading Skeleton */}
          {loading ? (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <RefreshCw size={18} className="spin" style={{ color: 'var(--red)' }} />
                <strong style={{ color: 'var(--navy)' }}>
                  Loading live availability for {formatReadableDate(selectedDate)}...
                </strong>
              </div>
              <div className="slots-grid">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div key={idx} className="skeleton-shimmer" style={{ height: 72 }} />
                ))}
              </div>
            </div>
          ) : (
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              style={{ display: 'grid', gap: 22 }}
            >
              {PERIOD_META.map(({ key, label, icon: Icon }) => {
                const groupSlots = slots.filter((s) => s.period === key);
                if (!groupSlots.length) return null;
                return (
                  <div key={key} className="card" style={{ padding: 20 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        marginBottom: 14,
                        paddingBottom: 10,
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <Icon size={18} style={{ color: 'var(--red)' }} />
                      <h3 style={{ fontSize: '1.05rem' }}>{label}</h3>
                    </div>

                    <div className="slots-grid">
                      {groupSlots.map((slot) => {
                        const isSelected = pickedTime === slot.time;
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
                        let statusColor = 'var(--success)';
                        if (slot.status === 'Booked') {
                          statusText = 'Booked';
                          statusColor = 'var(--red)';
                        } else if (slot.status === 'Blocked') {
                          statusText = 'Blocked';
                          statusColor = 'var(--warning)';
                        } else if (slot.isPast) {
                          statusText = 'Passed';
                          statusColor = 'var(--muted)';
                        } else if (isSelected) {
                          statusText = 'Selected';
                          statusColor = 'var(--red)';
                        }

                        return (
                          <motion.button
                            whileHover={slot.selectable ? { y: -2 } : undefined}
                            whileTap={slot.selectable ? { scale: 0.97 } : undefined}
                            key={slot.time}
                            type="button"
                            disabled={!slot.selectable}
                            onClick={() => setPickedTime(slot.time)}
                            className={`slot-card ${statusClass}`}
                          >
                            <div className="slot-time">{slot.time}</div>
                            <div className="slot-meta-row">
                              <span
                                style={{
                                  color: statusColor,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                {slot.status === 'Blocked' ? <Lock size={12} /> : null}
                                {isSelected ? <CheckCircle2 size={12} /> : null}
                                {statusText}
                              </span>
                              <span style={{ color: 'var(--navy)' }}>
                                {slot.selectable ? `₹${pricePerHour}` : '—'}
                              </span>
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

          {/* Bottom Summary Bar */}
          <div
            className="card"
            style={{
              padding: 20,
              borderColor: pickedTime ? 'var(--red)' : 'var(--border)',
              background: pickedTime ? 'var(--light-red)' : 'var(--white)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              position: 'sticky',
              bottom: 14,
              zIndex: 20,
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--muted)' }}>
                SELECTED BOOKING SLOT
              </div>
              {pickedTime ? (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 10,
                    marginTop: 4,
                  }}
                >
                  <span style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '1.05rem' }}>
                    {formatReadableDate(selectedDate)}
                  </span>
                  <span className="pill-badge badge-navy">
                    <Clock size={13} />
                    {pickedTime}
                  </span>
                  <span className="pill-badge badge-red">₹{pricePerHour} · Pay at Court</span>
                </div>
              ) : (
                <div style={{ fontWeight: 700, color: 'var(--navy)', marginTop: 4 }}>
                  Tap any green Available 1-hour slot above to continue
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!pickedTime}
              onClick={handleContinue}
              className="btn btn-primary btn-lg"
            >
              {isLoggedIn ? (
                <>
                  Continue to Details
                  <ArrowRight size={18} />
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  Login to Book Slot
                </>
              )}
            </button>
          </div>
          {!isLoggedIn ? (
            <div className="alert alert-info">
              <Lock size={17} style={{ flexShrink: 0 }} />
              <span>
                Customer login (Mobile Number + OTP) is required before confirming any court
                booking. Select your preferred slot above and sign in to lock it.
              </span>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
