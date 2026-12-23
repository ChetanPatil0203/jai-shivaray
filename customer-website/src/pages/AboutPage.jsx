import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Crown,
  IndianRupee,
  Layers,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sun,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';

const WHY_CHOOSE = [
  {
    title: 'Convenient Hourly Booking',
    body: 'Reserve exact 1-hour time slots online without waiting for phone confirmations.',
    icon: Clock,
  },
  {
    title: 'Easy Slot Reservation',
    body: 'See real-time Available, Booked, and Blocked status synced live with our court desk.',
    icon: CalendarCheck2,
  },
  {
    title: 'Daily Open Hours',
    body: 'Play early morning or late evening — open every day from 5:00 AM to 11:00 PM.',
    icon: Sun,
  },
  {
    title: 'Comfortable Playing Environment',
    body: 'Dedicated 1-court indoor privacy with wooden flooring and glare-free LED lighting.',
    icon: ShieldCheck,
  },
];

export default function AboutPage() {
  const { courtInfo } = useCourt();
  const waDigits = String(courtInfo.contactPhone || '8956320427').replace(/\D/g, '');
  const waLink = `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}?text=${encodeURIComponent(
    `Hello! I would like to inquire about badminton court slots at ${courtInfo.courtName}.`,
  )}`;

  const overviewCards = [
    {
      label: 'Facility',
      value: `${courtInfo.courtCount} Premium Badminton Court`,
      icon: Trophy,
      color: '#E51E2A',
      bg: '#FFF0F1',
    },
    {
      label: 'Daily Timings',
      value: `${courtInfo.openingTime} – ${courtInfo.closingTime}`,
      icon: Clock,
      color: '#D97706',
      bg: '#FFFBEB',
    },
    {
      label: 'Court Fee',
      value: `₹${courtInfo.pricePerHour} / Hour`,
      icon: IndianRupee,
      color: '#16A34A',
      bg: '#ECFDF3',
    },
    {
      label: 'Location',
      value: 'Dadawadi, Jalgaon',
      icon: MapPin,
      color: '#101D3A',
      bg: '#EEF2FF',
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
          src={COURT_IMAGES.hero}
          alt="Jai Shivaray Kelivanam Indoor Badminton Court"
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
                <span>About Our Venue</span>
              </div>

              <h1 className="booking-hero-title">
                <span className="booking-hero-title-white">About</span>
                <span className="booking-hero-title-gold">{courtInfo.shortName}</span>
              </h1>
              <p className="hero-tagline" style={{ marginBottom: 8 }}>
                Play Hard. Stay Fit. Enjoy Badminton!
              </p>
              <div className="hero-underline-bar" style={{ marginBottom: 12 }} />
              <p className="booking-hero-desc">
                Built in Dadawadi, Jalgaon for passionate badminton players, morning fitness squads,
                and friendly evening matches.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="booking-hero-aside"
            >
              <div className="hero-compact-preview">
                <img
                  src={COURT_IMAGES.realCourt2}
                  alt="Indoor badminton court playing hall"
                  style={{ width: '100%', height: 220, objectFit: 'cover' }}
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

      {/* Court Overview Cards & Story */}
      <section className="booking-sheet-wrap">
        <div className="container" style={{ display: 'grid', gap: 28 }}>
          <div className="stat-card-grid">
            {overviewCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="stat-metric-card"
                >
                  <div className="stat-metric-icon" style={{ background: card.bg, color: card.color }}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)' }}>
                      {card.label}
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 900, color: 'var(--navy)' }}>
                      {card.value}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Our Story */}
          <div className="booking-sheet-card">
            <div className="grid-2" style={{ alignItems: 'center', gap: 32 }}>
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4 }}
              >
                <span className="pill-badge badge-red" style={{ marginBottom: 12 }}>
                  <Award size={14} />
                  Our Story
                </span>
                <h2 className="section-title" style={{ marginBottom: 12 }}>
                  A Focused Arena Built for Real Badminton
                </h2>
                <p style={{ color: 'var(--muted)', marginBottom: 14 }}>
                  {courtInfo.courtName} was created to give Jalgaon players a clean, well-lit, and
                  dependable indoor badminton court without crowded multi-sport noise.
                </p>
                <p style={{ color: 'var(--muted)' }}>
                  During your reserved 1-hour slot, your group gets exclusive access to our single
                  wooden court — backed by live online scheduling and simple Pay at Court settlement.
                </p>
                <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
                  {[
                    `${courtInfo.courtCount} Dedicated Indoor Wooden Court`,
                    `Open 7 Days: ${courtInfo.openingTime} – ${courtInfo.closingTime}`,
                    `Transparent Rate: ₹${courtInfo.pricePerHour}/hour · Cash or UPI QR at Court`,
                  ].map((line) => (
                    <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
                      <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{line}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45 }}
                style={{ borderRadius: 20, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}
              >
                <img
                  src={COURT_IMAGES.realCourt1}
                  alt="Original indoor badminton court floor"
                  style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover' }}
                />
              </motion.div>
            </div>
          </div>

          {/* Why Choose Us */}
          <div>
            <div className="section-header" style={{ marginBottom: 20 }}>
              <div>
                <div className="section-eyebrow">Why Choose Us</div>
                <h2 className="section-title">Designed Around Players</h2>
              </div>
            </div>

            <div className="grid-4">
              {WHY_CHOOSE.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                    className="card feature-card"
                    style={{ borderRadius: 18 }}
                  >
                    <div className="feature-icon">
                      <Icon size={22} />
                    </div>
                    <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>{item.body}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Facilities & Hourly Booking CTA */}
          <div className="booking-sheet-card">
            <div className="grid-2" style={{ gap: 30, alignItems: 'center' }}>
              <div style={{ borderRadius: 18, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                <img
                  src={COURT_IMAGES.realEntrance}
                  alt="Jai Shivaray Kelivanam Badminton Court exterior entrance"
                  style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
                />
              </div>

              <div>
                <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
                  <Layers size={14} />
                  Facilities &amp; Hourly Slots
                </span>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 900 }}>
                  Everything You Need for a Great Match
                </h2>
                <p style={{ color: 'var(--muted)', marginTop: 10 }}>
                  Every session includes cushioned hardwood flooring, anti-glare LED illumination,
                  and a tidy seating space around the court.
                </p>

                <div style={{ display: 'grid', gap: 12, marginTop: 18 }}>
                  <div className="quick-stat-item">
                    <div className="quick-stat-icon">
                      <Wallet size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                        Hourly Court Booking — ₹{courtInfo.pricePerHour}/hour
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        Book any free 1-hour slot online from {courtInfo.openingTime} to{' '}
                        {courtInfo.closingTime} and pay via Cash or UPI QR at the court.
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
                  <Link
                    to="/book"
                    className="hero-cta-glow"
                    style={{ padding: '13px 26px', fontSize: '0.96rem' }}
                  >
                    <CalendarCheck2 size={18} />
                    <span>Book Your Slot</span>
                    <ArrowRight size={17} />
                  </Link>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                    style={{ borderRadius: 999 }}
                  >
                    <MessageCircle size={17} />
                    Message Court Desk
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
