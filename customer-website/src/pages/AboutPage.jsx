import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Layers,
  MessageCircle,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';

export default function AboutPage() {
  const { courtInfo } = useCourt();
  const waDigits = String(courtInfo.contactPhone || '9876510001').replace(/\D/g, '');
  const waLink = `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}?text=${encodeURIComponent(
    `Hello! I would like details about coaching & monthly batches at ${courtInfo.courtName}.`,
  )}`;

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <Award size={14} />
            About Our Venue
          </span>
          <h1>About {courtInfo.courtName}</h1>
          <p>
            A dedicated indoor badminton court in Dadawadi, Jalgaon built for fitness lovers,
            morning squads, and competitive rallies.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'center', gap: 36 }}>
          <div className="card" style={{ padding: 12 }}>
            <img
              src={COURT_IMAGES.hero}
              alt="Jai Shivaray Kelivanam Badminton Court wooden surface"
              style={{ borderRadius: 12, width: '100%', aspectRatio: '16 / 10', objectFit: 'cover' }}
            />
          </div>

          <div>
            <div className="section-eyebrow">Court Introduction</div>
            <h2 className="section-title">Play Hard. Stay Fit. Enjoy Badminton!</h2>
            <p style={{ color: 'var(--muted)', marginTop: 14 }}>
              {courtInfo.courtName} offers a clean, focused single-court indoor badminton environment
              with professional maple hardwood flooring and balanced overhead lighting. Whether you
              are booking a casual weekend game with friends or sticking to a daily fitness routine,
              every 1-hour slot gives your group exclusive access to the court.
            </p>
            <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
              {[
                `${courtInfo.courtCount} Dedicated Premium Indoor Court`,
                `Open Daily: ${courtInfo.openingTime} – ${courtInfo.closingTime} (18 hourly slots)`,
                `Transparent Fee: ₹${courtInfo.pricePerHour}/hour · Pay at Court (Cash / Online QR)`,
              ].map((line) => (
                <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
                  <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Playing Environment &amp; Facilities</div>
              <h2 className="section-title">Built for Comfort &amp; Performance</h2>
            </div>
          </div>

          <div className="grid-3">
            <div className="card feature-card">
              <div className="feature-icon">
                <Layers size={22} />
              </div>
              <h3>Wooden Pro Surface</h3>
              <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '0.92rem' }}>
                Sprung hardwood flooring cushions footwork landings and reduces joint fatigue during
                fast singles and doubles rallies.
              </p>
            </div>

            <div className="card feature-card">
              <div className="feature-icon">
                <Sun size={22} />
              </div>
              <h3>Glare-Free Lighting</h3>
              <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '0.92rem' }}>
                Side-aligned indoor LED panels maintain crisp contrast against dark navy walls so
                you can track high clears cleanly.
              </p>
            </div>

            <div className="card feature-card">
              <div className="feature-icon">
                <ShieldCheck size={22} />
              </div>
              <h3>Clean &amp; Safe Arena</h3>
              <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '0.92rem' }}>
                Well-maintained net tension, dedicated player seating, drinking water access, and
                non-marking shoe discipline keep the court in top shape.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2" style={{ gap: 28, alignItems: 'center' }}>
          <div className="card" style={{ padding: 28 }}>
            <span className="pill-badge badge-red" style={{ marginBottom: 12 }}>
              <Users size={14} />
              Batches &amp; Regular Play
            </span>
            <h2 style={{ fontSize: '1.55rem' }}>Hourly Slots &amp; Regular Monthly Batches</h2>
            <p style={{ color: 'var(--muted)', marginTop: 12 }}>
              We support both instant online hourly bookings and fixed daily monthly court batches
              for morning &amp; evening groups.
            </p>

            <div style={{ display: 'grid', gap: 12, marginTop: 18 }}>
              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Clock size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    Hourly Pay &amp; Play — ₹{courtInfo.pricePerHour}/hour
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    Book any free 1-hour slot online from 5:00 AM to 11:00 PM.
                  </div>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="quick-stat-icon">
                  <Users size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                    Monthly Regular Batches &amp; Coaching Inquiry
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    Contact our court desk on WhatsApp or visit in person for morning/evening fixed
                    monthly passes and coaching availability.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
              <Link to="/book" className="btn btn-primary">
                <CalendarCheck2 size={17} />
                Book Hourly Slot
              </Link>
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <MessageCircle size={17} />
                Ask About Batches
              </a>
            </div>
          </div>

          <div className="card" style={{ padding: 12 }}>
            <img
              src={COURT_IMAGES.facility}
              alt="Court seating and indoor hall"
              style={{ borderRadius: 12, width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
