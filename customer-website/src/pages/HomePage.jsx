import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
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

export default function HomePage() {
  const { courtInfo } = useCourt();
  const previewPhotos = GALLERY_ITEMS.slice(0, 3);

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <img
          src={COURT_IMAGES.hero}
          alt="Jai Shivaray Kelivanam Badminton Court indoor arena"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />

        <div className="container hero-content">
          <div className="animate-fade-up">
            <div className="hero-kicker">
              <Sparkles size={15} />
              <span>Dadawadi, Jalgaon · {courtInfo.courtCount} Premium Indoor Court</span>
            </div>
            <h1 className="hero-title">{courtInfo.courtName}</h1>
            <p className="hero-tagline">Play Hard. Stay Fit. Enjoy Badminton!</p>
            <p className="hero-desc">
              Reserve your 1-hour indoor court slot online in seconds with real-time slot
              availability synced directly with the court desk. Open every day from{' '}
              <strong>
                {courtInfo.openingTime} to {courtInfo.closingTime}
              </strong>{' '}
              at just <strong>₹{courtInfo.pricePerHour}/hour</strong>.
            </p>
            <div className="hero-cta-row">
              <Link to="/book" className="btn btn-primary btn-lg">
                <CalendarCheck2 size={20} />
                Book Your Slot
              </Link>
              <Link to="/my-bookings" className="btn btn-outline-light btn-lg">
                Check My Bookings
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <div className="hero-quick-card animate-fade-up">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span className="pill-badge badge-red">Live Court Booking</span>
              <span className="pill-badge badge-success">
                <CheckCircle2 size={13} />
                Pay at Court
              </span>
            </div>
            <h3>Court Snapshot</h3>
            <div className="quick-stat-list">
              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Clock size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>
                    Court Timings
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
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>
                    Court Fee
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    ₹{courtInfo.pricePerHour} / hour · {courtInfo.slotDuration} Slots
                  </div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Trophy size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>
                    Arena Setup
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    {courtInfo.courtCount} Premium Badminton Court
                  </div>
                </div>
              </div>
            </div>

            <Link to="/book" className="btn btn-navy" style={{ width: '100%' }}>
              View Available Slots
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* About the Court */}
      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'center', gap: 36 }}>
          <div>
            <div className="section-eyebrow">About The Court</div>
            <h2 className="section-title">Designed for Serious Rallies &amp; Daily Fitness</h2>
            <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: '1rem' }}>
              Located conveniently in Dadawadi, Jalgaon, {courtInfo.courtName} brings a dedicated,
              well-lit indoor wooden badminton venue for morning fitness regulars, students, and
              evening club players alike.
            </p>
            <div style={{ display: 'grid', gap: 12, marginTop: 22 }}>
              {[
                'Single-court private indoor focus — zero crowding on court',
                'Instant real-time slot locking synced with court administration',
                'No payment gateway fees — pay Cash or UPI QR directly at the court',
              ].map((item) => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={19} style={{ color: 'var(--success)', flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{item}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 26, flexWrap: 'wrap' }}>
              <Link to="/about" className="btn btn-outline">
                Explore Court Details
              </Link>
              <Link to="/book" className="btn btn-primary">
                Book 1-Hour Slot (₹{courtInfo.pricePerHour})
              </Link>
            </div>
          </div>

          <div className="card" style={{ padding: 12, overflow: 'hidden' }}>
            <img
              src={COURT_IMAGES.facility}
              alt="Indoor badminton facility interior"
              style={{ borderRadius: 12, width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>

      {/* Facilities */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Court Facilities</div>
              <h2 className="section-title">Everything You Need for a Great Game</h2>
              <p className="section-subtitle">
                Built for comfort, consistent shuttle flight, and hassle-free hourly booking.
              </p>
            </div>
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
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Court Gallery</div>
              <h2 className="section-title">Inside {courtInfo.shortName}</h2>
              <p className="section-subtitle">
                Take a quick look at our indoor wooden court, arena lighting, and match environment.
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
                      color: '#FF9F43',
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

      {/* Location & CTA */}
      <section className="section-compact">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(125deg, #14213D 0%, #1F325C 100%)',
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
              <span className="pill-badge" style={{ background: 'rgba(229,30,42,0.24)', color: '#FFD6D9' }}>
                <MapPin size={14} />
                Jalgaon Location
              </span>
              <h2 style={{ color: '#FFFFFF', marginTop: 12, fontSize: '1.75rem' }}>
                Ready to Hit the Court Today?
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.82)', marginTop: 10, fontSize: '0.95rem' }}>
                {courtInfo.address}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, fontWeight: 700 }}>
                <Phone size={16} style={{ color: '#FF9F43' }} />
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
