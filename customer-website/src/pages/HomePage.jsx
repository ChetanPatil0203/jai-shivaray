import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  Facebook,
  IndianRupee,
  Instagram,
  MapPin,
  Phone,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES, GALLERY_ITEMS, SOCIAL_LINKS } from '../data/courtData';
import { publicApi } from '../services/api';
import { addDaysToDateKey, formatReadableDate, getTodayDateKey } from '../utils/dates';

const FACILITY_CHECKS = [
  'Premium Court',
  'Great Lighting',
  'Clean & Spacious',
  'Comfortable Environment',
];

function ShuttlecockSvg({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M16 12L28 42L36 42L48 12L39 15L32 10L25 15L16 12Z" fill="#FFFFFF" />
      <path d="M22 14L30 40M32 11V40M42 14L34 40" stroke="#94A3B8" strokeWidth="1.5" />
      <path d="M26 42H38V48C38 51.5 35.3 54 32 54C28.7 54 26 51.5 26 48V42Z" fill="#E51E2A" />
      <rect x="26" y="39" width="12" height="4" rx="1.5" fill="#FF9F1C" />
    </svg>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { courtInfo, setSelectedSlot, customerSession } = useCourt();
  const isLoggedIn = Boolean(customerSession?.token);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const maxDateKey = useMemo(() => addDaysToDateKey(todayKey, 60), [todayKey]);

  const [widgetDate, setWidgetDate] = useState(todayKey);
  const [slots, setSlots] = useState([]);
  const [pricePerHour, setPricePerHour] = useState(courtInfo.pricePerHour || 300);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotError, setSlotError] = useState('');
  const [pickedTime, setPickedTime] = useState('');

  const loadWidgetSlots = useCallback(async (dateKey) => {
    setLoadingSlots(true);
    setSlotError('');
    try {
      const res = await publicApi.getSlots(dateKey);
      const list = Array.isArray(res?.slots) ? res.slots : [];
      setSlots(list);
      if (res?.pricePerHour) setPricePerHour(Number(res.pricePerHour));
      setPickedTime((prev) => {
        const match = list.find((s) => s.time === prev);
        return match && match.selectable ? prev : '';
      });
    } catch (err) {
      setSlotError(err?.message || 'Unable to sync live slots');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    loadWidgetSlots(widgetDate);
  }, [widgetDate, loadWidgetSlots]);

  const slotCounts = useMemo(
    () => ({
      available: slots.filter((s) => s.selectable).length,
      booked: slots.filter((s) => s.status === 'Booked').length,
      blocked: slots.filter((s) => s.status === 'Blocked').length,
    }),
    [slots],
  );

  // Pick a crisp 6-slot highlight window starting from upcoming slots today (or morning slots on future dates)
  const featuredSlots = useMemo(() => {
    if (!slots.length) return [];
    const upcoming = slots.filter((s) => !s.isPast);
    const pool = upcoming.length >= 4 ? upcoming : slots.slice(-6);
    return pool.slice(0, 6);
  }, [slots]);

  const handleWidgetContinue = () => {
    if (!pickedTime) {
      navigate('/book');
      return;
    }
    const payload = {
      date: widgetDate,
      time: pickedTime,
      amount: pricePerHour,
      court: 'Court 1',
    };
    setSelectedSlot(payload);
    try {
      sessionStorage.setItem('jsk_selected_slot', JSON.stringify(payload));
    } catch {
      // ignore storage failure
    }
    if (!isLoggedIn) {
      navigate('/login', {
        state: { from: '/checkout', reason: 'booking_required' },
      });
      return;
    }
    navigate('/checkout');
  };

  const previewPhotos = GALLERY_ITEMS.slice(0, 3);

  return (
    <div>
      {/* Full-Width Dark Navy Stadium Hero Section */}
      <section className="hero-stadium-section">
        <motion.img
          initial={{ scale: 1.05 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.15, ease: 'easeOut' }}
          src={COURT_IMAGES.stadium}
          alt="Indoor Badminton Stadium Arena"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />

        <div className="container" style={{ position: 'relative', zIndex: 4 }}>
          <div className="hero-stadium-grid">
            {/* LEFT COLUMN: Branding, Info Strip & Primary CTA */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55 }}
            >
              <div className="hero-kicker">
                <Crown size={15} color="#FFD166" />
                <span>Premium Indoor Badminton Court</span>
              </div>

              <h1 className="hero-display-stack">
                <span className="hero-word-white">Jai Shivaray</span>
                <span className="hero-word-saffron">Kelivanam</span>
                <span className="hero-sub-court">Badminton Court</span>
              </h1>

              <p className="hero-tagline">Play Hard. Stay Fit. Enjoy Badminton!</p>
              <div className="hero-underline-bar" />

              <p className="hero-desc">
                Pro wooden indoor court with anti-glare arena lighting and live admin-synced slot
                availability. Instant online booking with Pay at Court convenience.
              </p>

              {/* 4-Item Quick Info Bar */}
              <div className="hero-meta-bar">
                <div className="hero-meta-item">
                  <Trophy size={16} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>{courtInfo.courtCount} Premium Court</span>
                </div>
                <div className="hero-meta-item">
                  <Clock size={16} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>
                    {courtInfo.openingTime} – {courtInfo.closingTime}
                  </span>
                </div>
                <div className="hero-meta-item">
                  <IndianRupee size={16} color="#FFBE0B" style={{ flexShrink: 0 }} />
                  <span>₹{pricePerHour} / Hour</span>
                </div>
                <div className="hero-meta-item">
                  <MapPin size={16} color="#FF6B6B" style={{ flexShrink: 0 }} />
                  <span>Dadawadi, Jalgaon</span>
                </div>
              </div>

              <div className="hero-actions-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link to="/book" className="hero-cta-glow">
                    <CalendarCheck2 size={20} />
                    <span>Book Your Slot</span>
                    <ArrowRight size={19} />
                  </Link>
                </motion.div>
                <Link to="/my-bookings" className="btn btn-outline-light">
                  My Bookings
                </Link>
              </div>
            </motion.div>

            {/* CENTER COLUMN: Dynamic Leaping Player + Motion Trails + Shuttlecock */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="hero-player-stage"
            >
              <div className="player-spotlight-glow" />

              {/* Animated Golden-Orange Energy Arc Trails */}
              <svg
                viewBox="0 0 400 440"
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
                  d="M 55 320 C 120 390, 315 350, 355 215 C 375 145, 315 95, 250 110"
                  fill="none"
                  stroke="url(#arcGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [0.35, 0.95, 0.45] }}
                  transition={{
                    pathLength: { duration: 1.1, ease: 'easeOut' },
                    opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                  }}
                />
                <motion.path
                  d="M 45 270 C 105 345, 295 320, 338 205"
                  fill="none"
                  stroke="rgba(229, 30, 42, 0.65)"
                  strokeWidth="2"
                  strokeDasharray="8 8"
                  animate={{ strokeDashoffset: [0, -32] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                />
                <defs>
                  <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FF9F1C" stopOpacity="0.1" />
                    <stop offset="50%" stopColor="#FFD166" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#E51E2A" stopOpacity="0.85" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Floating Animated Shuttlecock Badge */}
              <motion.div
                className="shuttle-float-pill"
                animate={{ y: [0, -8, 0], rotate: [0, -4, 2, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ShuttlecockSvg size={22} />
                <span>Live Court Action</span>
              </motion.div>

              <motion.div
                className="player-cutout-frame"
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img
                  src={COURT_IMAGES.playerAction}
                  alt="Indian badminton player jumping overhead smash"
                  className="player-cutout-img"
                />
              </motion.div>
            </motion.div>

            {/* RIGHT COLUMN: Live Floating Booking Widget Connected to Backend */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              whileHover={{ y: -3 }}
              className="live-booking-widget"
            >
              <div className="widget-red-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 800 }}>
                  <CalendarCheck2 size={19} />
                  <span>Book Your Slot</span>
                </div>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    background: 'rgba(255,255,255,0.2)',
                    padding: '4px 10px',
                    borderRadius: 999,
                  }}
                >
                  ₹{pricePerHour}/hour
                </span>
              </div>

              <div className="widget-body">
                {/* Date Picker */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <label
                    htmlFor="hero-widget-date"
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: 'var(--muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <CalendarDays size={14} color="#E51E2A" />
                    Select Date
                  </label>
                  <button
                    type="button"
                    onClick={() => loadWidgetSlots(widgetDate)}
                    disabled={loadingSlots}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--navy)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <RefreshCw size={12} className={loadingSlots ? 'spin' : ''} />
                    Sync
                  </button>
                </div>

                <input
                  id="hero-widget-date"
                  type="date"
                  min={todayKey}
                  max={maxDateKey}
                  value={widgetDate}
                  onChange={(e) => {
                    if (e.target.value && e.target.value >= todayKey) {
                      setWidgetDate(e.target.value);
                      setPickedTime('');
                    }
                  }}
                  className="form-input"
                  style={{ padding: '9px 12px', fontSize: '0.88rem', fontWeight: 700 }}
                />

                {/* Status Chips */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginTop: 12,
                    marginBottom: 6,
                    fontSize: '0.74rem',
                    fontWeight: 800,
                  }}
                >
                  <span style={{ color: 'var(--navy)' }}>Available Slots</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ color: '#15803d' }}>● {slotCounts.available} Open</span>
                    <span style={{ color: '#b91c1c' }}>● {slotCounts.booked} Booked</span>
                    <span style={{ color: '#64748b' }}>● {slotCounts.blocked} Blocked</span>
                  </div>
                </div>

                {/* Live Slot Pills */}
                {loadingSlots ? (
                  <div className="widget-slots-grid">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="skeleton-shimmer" style={{ height: 35, borderRadius: 999 }} />
                    ))}
                  </div>
                ) : slotError ? (
                  <div className="alert alert-error" style={{ padding: '10px 12px', fontSize: '0.8rem', marginTop: 8 }}>
                    <span>{slotError}</span>
                  </div>
                ) : (
                  <div className="widget-slots-grid">
                    {featuredSlots.map((slot) => {
                      const isSelected = pickedTime === slot.time;
                      const stateCls = isSelected
                        ? 'selected'
                        : slot.selectable
                          ? 'available'
                          : slot.status === 'Booked'
                            ? 'booked'
                            : slot.status === 'Blocked'
                              ? 'blocked'
                              : 'past';
                      return (
                        <motion.button
                          key={slot.time}
                          type="button"
                          whileTap={slot.selectable ? { scale: 0.96 } : undefined}
                          disabled={!slot.selectable}
                          onClick={() => setPickedTime(slot.time)}
                          className={`widget-slot-pill ${stateCls}`}
                          title={
                            slot.status === 'Booked'
                              ? 'Already Booked'
                              : slot.status === 'Blocked'
                                ? 'Blocked by Court Desk'
                                : slot.isPast
                                  ? 'Slot Passed'
                                  : `Book ${slot.time}`
                          }
                        >
                          {slot.time}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 12,
                    fontSize: '0.78rem',
                    color: 'var(--muted)',
                    fontWeight: 700,
                  }}
                >
                  <span>
                    {pickedTime
                      ? `Selected: ${pickedTime}`
                      : formatReadableDate(widgetDate)}
                  </span>
                  <Link to="/book" style={{ color: 'var(--red)', fontWeight: 800 }}>
                    View All 18 Slots →
                  </Link>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleWidgetContinue}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    marginTop: 12,
                    borderRadius: 999,
                    background: 'linear-gradient(135deg, #e51e2a 0%, #ff3b30 100%)',
                  }}
                >
                  <span>{pickedTime ? (isLoggedIn ? 'Continue' : 'Login & Continue') : 'Explore All Slots'}</span>
                  <ArrowRight size={17} />
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Sleek Red + White Curved Wave Divider */}
        <div className="hero-wave-transition">
          <svg
            viewBox="0 0 1440 78"
            preserveAspectRatio="none"
            style={{ width: '100%', height: 56, display: 'block' }}
            aria-hidden="true"
          >
            <path
              d="M0,26 C320,76 920,-10 1440,34 L1440,78 L0,78 Z"
              fill="#E51E2A"
            />
            <path
              d="M0,40 C340,82 940,8 1440,48 L1440,78 L0,78 Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      </section>

      {/* Bottom White Showcase Strip Matching Reference */}
      <section className="showcase-band">
        <div className="container">
          <div className="showcase-grid">
            {/* Racket & Court Thumbnail */}
            <div style={{ borderRadius: 18, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
              <img
                src={COURT_IMAGES.rally}
                alt="Badminton court rally closeup"
                style={{ width: '100%', height: 122, objectFit: 'cover' }}
              />
            </div>

            {/* About Our Court */}
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 900, marginBottom: 6 }}>
                About Our Court
              </h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 12 }}>
                A premium indoor wooden badminton court in Dadawadi, Jalgaon with excellent
                facilities, ideal for players of all levels.
              </p>
              <Link to="/about" className="btn btn-navy btn-sm" style={{ borderRadius: 999 }}>
                Know More
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* Our Facilities + Mini Preview */}
            <div className="showcase-divider" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 155px' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 900, marginBottom: 8 }}>
                  Our Facilities
                </h2>
                <div style={{ display: 'grid', gap: 5, fontSize: '0.84rem', fontWeight: 700, color: 'var(--navy)' }}>
                  {FACILITY_CHECKS.map((item) => (
                    <span key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={15} color="#16A34A" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                to="/gallery"
                style={{
                  width: 132,
                  height: 92,
                  borderRadius: 14,
                  overflow: 'hidden',
                  flexShrink: 0,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <img
                  src={COURT_IMAGES.realCourt2}
                  alt="Indoor court facilities"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </Link>
            </div>

            {/* Follow Us */}
            <div className="showcase-divider">
              <h2 style={{ fontSize: '1.12rem', fontWeight: 900, marginBottom: 4 }}>Follow Us</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 10 }}>
                Stay Connected
              </p>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="social-pill-btn social-ig"
                  aria-label="Instagram"
                >
                  <Instagram size={17} strokeWidth={2.2} />
                </a>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="social-pill-btn social-fb"
                  aria-label="Facebook"
                >
                  <Facebook size={17} strokeWidth={2.2} />
                </a>
                <Link
                  to="/contact"
                  className="social-pill-btn"
                  style={{ background: 'var(--navy)' }}
                  aria-label="Location and Phone"
                >
                  <Phone size={15} />
                </Link>
              </div>
            </div>

            {/* Signature Script Callout */}
            <div style={{ textAlign: 'center' }}>
              <div className="showcase-script-callout">
                Play Badminton...
                <br />
                Stay Healthy...
              </div>
              <div
                style={{
                  width: 110,
                  height: 3,
                  borderRadius: 999,
                  background: '#E51E2A',
                  margin: '6px auto 0',
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Court Gallery Preview */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Court Gallery Preview</div>
              <h2 className="section-title">Inside {courtInfo.shortName}</h2>
              <p className="section-subtitle">
                Tournament-grade indoor wooden surface, bright anti-glare LEDs, and spacious arena.
              </p>
            </div>
            <Link to="/gallery" className="btn btn-outline">
              View Full Gallery
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="grid-3">
            {previewPhotos.map((photo, idx) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
              >
                <Link to="/gallery" className="gallery-card" style={{ display: 'block' }}>
                  <img src={photo.src} alt={photo.title} loading="lazy" />
                  <div className="gallery-caption">
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#FF9F1C',
                        textTransform: 'uppercase',
                        marginBottom: 3,
                      }}
                    >
                      {photo.category}
                    </span>
                    <div style={{ fontWeight: 800, fontSize: '1rem' }}>{photo.title}</div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
