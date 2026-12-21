import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  MousePointerClick,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES, FACILITIES, GALLERY_ITEMS } from '../data/courtData';

const FACILITY_ICONS = {
  layers: Layers,
  sun: Sun,
  clock: Clock,
  wallet: Wallet,
};

const WHY_CHOOSE = [
  {
    title: 'Exclusive 1-Court Privacy',
    body: 'Play without distraction or adjacent-court crowding — the entire indoor arena is yours during your 1-hour slot.',
    icon: Trophy,
  },
  {
    title: 'Pro Hardwood Flooring',
    body: 'Shock-absorbing indoor maple wood surface protects knees and delivers crisp, predictable footwork grip.',
    icon: Layers,
  },
  {
    title: 'Live Admin-Synced Slots',
    body: 'Real-time availability directly connected with the court desk prevents double bookings automatically.',
    icon: ShieldCheck,
  },
  {
    title: 'Zero Gateway Fees',
    body: 'Reserve online instantly for free and pay ₹300/hour directly at the court via Cash or UPI QR.',
    icon: Wallet,
  },
];

const BOOKING_STEPS = [
  {
    step: '01',
    title: 'Pick Date & 1-Hour Slot',
    body: 'Browse Today, Tomorrow, or upcoming dates between 5:00 AM and 11:00 PM with real-time slot status.',
    icon: MousePointerClick,
  },
  {
    step: '02',
    title: 'Enter Player Details',
    body: 'Verify or enter your name, 10-digit mobile number, and select Cash or UPI QR at the court.',
    icon: UserCheck,
  },
  {
    step: '03',
    title: 'Confirm & Hit the Court',
    body: 'Receive your unique Booking ID immediately, share on WhatsApp, and pay ₹300 at the court desk.',
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  const { courtInfo } = useCourt();
  const previewPhotos = GALLERY_ITEMS.slice(0, 3);

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <motion.img
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          src={COURT_IMAGES.hero}
          alt="Jai Shivaray Kelivanam Badminton Court indoor arena"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />

        <div className="container hero-content">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div className="hero-kicker">
              <Sparkles size={15} />
              <span>Premium Court · Dadawadi, Jalgaon</span>
            </div>
            <h1 className="hero-title">{courtInfo.courtName}</h1>
            <p className="hero-tagline">Play Hard. Stay Fit. Enjoy Badminton!</p>
            <p className="hero-desc">
              Reserve your 1-hour indoor court slot online in seconds with real-time slot
              availability synced directly with the court admin desk. Open daily{' '}
              <strong>
                {courtInfo.openingTime} – {courtInfo.closingTime}
              </strong>{' '}
              at <strong>₹{courtInfo.pricePerHour}/hour</strong>.
            </p>
            <div className="hero-cta-row">
              <Link to="/book" className="btn btn-primary btn-lg">
                <CalendarCheck2 size={20} />
                Book Your Slot
              </Link>
              <Link to="/my-bookings" className="btn btn-outline-light btn-lg">
                My Bookings
                <ArrowRight size={18} />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            style={{ display: 'grid', gap: 16 }}
          >
            {/* Action Spotlight Photo Card */}
            <div
              className="glass-panel"
              style={{ padding: 10, overflow: 'hidden', position: 'relative' }}
            >
              <img
                src={COURT_IMAGES.smash}
                alt="Badminton player executing an indoor smash"
                style={{
                  width: '100%',
                  height: 185,
                  objectFit: 'cover',
                  borderRadius: 12,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 20,
                  bottom: 20,
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: 'rgba(16, 29, 58, 0.85)',
                  backdropFilter: 'blur(8px)',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                }}
              >
                {courtInfo.courtCount} Premium Indoor Court · ₹{courtInfo.pricePerHour}/hr
              </div>
            </div>

            <div className="hero-quick-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <span className="pill-badge badge-red">Live Court Snapshot</span>
                <span className="pill-badge badge-success">
                  <CheckCircle2 size={13} />
                  Pay at Court
                </span>
              </div>
              <div className="quick-stat-list" style={{ marginBottom: 16 }}>
                <div className="quick-stat-item">
                  <div className="quick-stat-icon">
                    <Clock size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
                      Opening Hours
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                      {courtInfo.openingTime} – {courtInfo.closingTime} (Daily)
                    </div>
                  </div>
                </div>

                <div className="quick-stat-item">
                  <div className="quick-stat-icon">
                    <Wallet size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
                      Court Fee &amp; Duration
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                      ₹{courtInfo.pricePerHour} / hour · {courtInfo.courtCount} Premium Court
                    </div>
                  </div>
                </div>
              </div>

              <Link to="/book" className="btn btn-navy" style={{ width: '100%' }}>
                Check Live Slots
                <ArrowRight size={17} />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Why Choose Our Court */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Why Choose Us</div>
              <h2 className="section-title">Why Choose {courtInfo.shortName}?</h2>
              <p className="section-subtitle">
                Engineered for serious rallies, morning fitness routines, and effortless online
                slot reservations in Dadawadi, Jalgaon.
              </p>
            </div>
          </div>

          <div className="grid-4">
            {WHY_CHOOSE.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="card feature-card"
                >
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Booking Process */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">How It Works</div>
              <h2 className="section-title">Book Your Court in 3 Easy Steps</h2>
              <p className="section-subtitle">
                No phone calls required. Check live availability and reserve your slot anytime.
              </p>
            </div>
            <Link to="/book" className="btn btn-primary">
              Start Booking Now
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="grid-3">
            {BOOKING_STEPS.map((s, idx) => {
              const Icon = s.icon;
              return (
                <motion.div
                  key={s.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.08 }}
                  className="card feature-card"
                  style={{ position: 'relative' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <div className="feature-icon" style={{ marginBottom: 0 }}>
                      <Icon size={22} />
                    </div>
                    <span
                      style={{
                        fontFamily: 'Outfit, sans-serif',
                        fontSize: '1.65rem',
                        fontWeight: 900,
                        color: 'rgba(16, 29, 58, 0.14)',
                      }}
                    >
                      {s.step}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>{s.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>{s.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Court Facilities */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Court Facilities</div>
              <h2 className="section-title">Designed for Comfort &amp; Performance</h2>
            </div>
            <Link to="/about" className="btn btn-outline">
              Explore About Us
            </Link>
          </div>

          <div className="grid-4">
            {FACILITIES.map((item) => {
              const Icon = FACILITY_ICONS[item.iconKey] || ShieldCheck;
              return (
                <div key={item.title} className="card feature-card">
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Court Gallery</div>
              <h2 className="section-title">Inside {courtInfo.shortName}</h2>
              <p className="section-subtitle">
                Indoor wooden court photography, stadium lighting, and action highlights.
              </p>
            </div>
            <Link to="/gallery" className="btn btn-outline">
              View Full Gallery
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="grid-3">
            {previewPhotos.map((photo) => (
              <Link key={photo.id} to="/gallery" className="gallery-card">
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
            ))}
          </div>
        </div>
      </section>

      {/* Contact & CTA */}
      <section className="section-compact">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(125deg, #101D3A 0%, #1C2E5A 100%)',
              color: '#FFFFFF',
              padding: '34px 30px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 24,
              alignItems: 'center',
              border: 'none',
            }}
          >
            <div>
              <span
                className="pill-badge"
                style={{ background: 'rgba(229,30,42,0.24)', color: '#FFD6D9' }}
              >
                <MapPin size={14} />
                Jalgaon Location
              </span>
              <h2 style={{ color: '#FFFFFF', marginTop: 12, fontSize: '1.75rem' }}>
                Ready to Hit the Court Today?
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.82)', marginTop: 10, fontSize: '0.95rem' }}>
                {courtInfo.address}
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 12,
                  fontWeight: 700,
                }}
              >
                <Phone size={16} style={{ color: '#FF9F1C' }} />
                <span>{courtInfo.contactPhone}</span>
                <span style={{ opacity: 0.5 }}>·</span>
                <span>
                  {courtInfo.openingTime} – {courtInfo.closingTime}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <Link to="/contact" className="btn btn-outline-light">
                Directions &amp; Contact
              </Link>
              <Link to="/book" className="btn btn-primary btn-lg">
                <CalendarCheck2 size={19} />
                Book Your Slot
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
