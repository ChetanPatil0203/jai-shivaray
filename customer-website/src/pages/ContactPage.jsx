import React from 'react';
import {
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { SOCIAL_LINKS } from '../data/courtData';

export default function ContactPage() {
  const { courtInfo } = useCourt();
  const cleanDigits = String(courtInfo.contactPhone || '9876510001').replace(/\D/g, '');
  const telHref = `tel:${cleanDigits}`;
  const waHref = `https://wa.me/${cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits}?text=${encodeURIComponent(
    `Hello! I am inquiring about booking a badminton slot at ${courtInfo.courtName}.`,
  )}`;

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <MapPin size={14} />
            Visit Us in Jalgaon
          </span>
          <h1>Contact &amp; Location</h1>
          <p>
            Reach out for court directions, group bookings, or regular monthly badminton batches.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          {/* Contact Details Card */}
          <div className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <span className="pill-badge badge-navy" style={{ marginBottom: 10 }}>
                {courtInfo.courtName}
              </span>
              <h2 style={{ fontSize: '1.45rem' }}>Court Desk &amp; Address</h2>
            </div>

            <div className="quick-stat-item" style={{ alignItems: 'flex-start' }}>
              <div className="quick-stat-icon">
                <MapPin size={19} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                  COURT ADDRESS
                </div>
                <div style={{ fontWeight: 700, color: 'var(--navy)', marginTop: 2 }}>
                  Service Road, beside Jain Mandir and behind Gujral Petrol Pump, Dadawadi, Jalgaon
                </div>
              </div>
            </div>

            <div className="quick-stat-item">
              <div className="quick-stat-icon">
                <Clock size={19} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                  BUSINESS TIMINGS
                </div>
                <div style={{ fontWeight: 800, color: 'var(--navy)', marginTop: 2 }}>
                  {courtInfo.openingTime} – {courtInfo.closingTime} (Monday – Sunday)
                </div>
              </div>
            </div>

            <div className="quick-stat-item">
              <div className="quick-stat-icon">
                <Phone size={19} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                  CONTACT NUMBER
                </div>
                <a
                  href={telHref}
                  style={{ fontWeight: 800, color: 'var(--red)', fontSize: '1.08rem', display: 'inline-block', marginTop: 2 }}
                >
                  {courtInfo.contactPhone}
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href={telHref} className="btn btn-primary" style={{ flex: 1 }}>
                <Phone size={17} />
                Call Court
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
                style={{ flex: 1 }}
              >
                <MessageCircle size={17} />
                WhatsApp
              </a>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 10 }}>
                FOLLOW US
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Instagram size={16} style={{ color: '#E1306C' }} />
                  Instagram
                </a>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Facebook size={16} style={{ color: '#1877F2' }} />
                  Facebook
                </a>
              </div>
            </div>
          </div>

          {/* Map Card */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <iframe
              title="Jai Shivaray Kelivanam Badminton Court Map Location"
              src={SOCIAL_LINKS.mapsEmbed}
              style={{
                width: '100%',
                minHeight: 360,
                flex: 1,
                border: 0,
                borderRadius: 12,
              }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              href={SOCIAL_LINKS.mapsQuery}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-navy"
              style={{ width: '100%' }}
            >
              <ExternalLink size={17} />
              Open Directions in Google Maps
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
