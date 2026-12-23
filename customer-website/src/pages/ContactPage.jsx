import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Facebook,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES, SOCIAL_LINKS } from '../data/courtData';

export default function ContactPage() {
  const { courtInfo, customerSession } = useCourt();
  const cleanDigits = String(courtInfo.contactPhone || '8956320427').replace(/\D/g, '');
  const telHref = `tel:${cleanDigits}`;
  const waBase = `https://wa.me/${cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits}`;
  const waDirectHref = `${waBase}?text=${encodeURIComponent(
    `Hello! I am inquiring about booking a badminton slot at ${courtInfo.courtName}.`,
  )}`;

  const [fullName, setFullName] = useState(customerSession?.name || '');
  const [phone, setPhone] = useState(customerSession?.phone || '');
  const [email, setEmail] = useState(customerSession?.email || '');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const phoneDigits = phone.replace(/\D/g, '').slice(-10);
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (phoneDigits.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (cleanMessage.length < 6) {
      setFormError('Please write a brief message so our court team can help you.');
      return;
    }

    setFormError('');
    setSubmittedMsg(
      `Thanks, ${cleanName}! Your inquiry has been prepared for our court desk (+91 ${phoneDigits}). Tap "Send via WhatsApp" below or call us directly for the fastest reply.`,
    );
  };

  const composedWaUrl = `${waBase}?text=${encodeURIComponent(
    [
      `Hello ${courtInfo.shortName}!`,
      `Name: ${fullName.trim()}`,
      `Mobile: ${phone.replace(/\D/g, '').slice(-10)}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      `Message: ${message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n'),
  )}`;

  const contactCards = [
    {
      label: 'Phone Number',
      value: courtInfo.contactPhone,
      href: telHref,
      icon: Phone,
      bg: '#FFF0F1',
      color: '#E51E2A',
    },
    {
      label: 'WhatsApp Desk',
      value: 'Chat with Court Desk',
      href: waDirectHref,
      external: true,
      icon: MessageCircle,
      bg: '#ECFDF3',
      color: '#16A34A',
    },
    {
      label: 'Court Address',
      value: 'Service Road, beside Jain Mandir & behind Gujral Petrol Pump, Dadawadi, Jalgaon',
      icon: MapPin,
      bg: '#EEF2FF',
      color: '#101D3A',
    },
    {
      label: 'Opening Hours',
      value: `${courtInfo.openingTime} – ${courtInfo.closingTime} (Daily)`,
      icon: Clock,
      bg: '#FFFBEB',
      color: '#D97706',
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
          alt="Badminton arena background"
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
                <span>Dadawadi, Jalgaon</span>
              </div>

              <h1 className="booking-hero-title">
                <span className="booking-hero-title-white">Get In</span>
                <span className="booking-hero-title-gold">Touch</span>
              </h1>
              <p className="hero-tagline" style={{ marginBottom: 8 }}>
                We are ready to welcome you to our court
              </p>
              <div className="hero-underline-bar" style={{ marginBottom: 12 }} />
              <p className="booking-hero-desc">
                Need help with slot timings, directions, or group matches? Call, WhatsApp, or visit
                us directly in Dadawadi, Jalgaon.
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
                  src={COURT_IMAGES.rally}
                  alt="Badminton players rallying"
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

      {/* Main Content */}
      <section className="booking-sheet-wrap">
        <div className="container" style={{ display: 'grid', gap: 26 }}>
          {/* 4 Contact Information Cards */}
          <div className="grid-4">
            {contactCards.map((item, idx) => {
              const Icon = item.icon;
              const inner = (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    className="stat-metric-icon"
                    style={{ background: item.bg, color: item.color }}
                  >
                    <Icon size={21} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--muted)' }}>
                      {item.label}
                    </div>
                    <div
                      style={{
                        fontSize: '0.92rem',
                        fontWeight: 800,
                        color: 'var(--navy)',
                        marginTop: 3,
                        wordBreak: 'break-word',
                      }}
                    >
                      {item.value}
                    </div>
                  </div>
                </div>
              );

              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="card feature-card"
                  style={{ borderRadius: 18, padding: 18 }}
                >
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                    >
                      {inner}
                    </a>
                  ) : (
                    inner
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* 2-Column Contact Form + Interactive Map */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
              gap: 24,
              alignItems: 'stretch',
            }}
          >
            {/* Contact Inquiry Form */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="booking-sheet-card"
            >
              <span className="pill-badge badge-red" style={{ marginBottom: 10 }}>
                Send a Message
              </span>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 900, marginBottom: 6 }}>
                Contact Court Desk
              </h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: 18 }}>
                Fill in your details below to reach out directly via WhatsApp or phone.
              </p>

              <form onSubmit={handleContactSubmit}>
                <div className="form-group">
                  <label htmlFor="contact-name" className="form-label">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setFormError('');
                      setSubmittedMsg('');
                    }}
                    placeholder="Enter your full name"
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-phone" className="form-label">
                    Mobile Number *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={13}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFormError('');
                      setSubmittedMsg('');
                    }}
                    placeholder="10-digit mobile number"
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-email" className="form-label">
                    Email (Optional)
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFormError('');
                    }}
                    placeholder="you@example.com (optional)"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-message" className="form-label">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setFormError('');
                      setSubmittedMsg('');
                    }}
                    placeholder="How can we help you?"
                    className="form-input"
                    style={{ resize: 'vertical' }}
                    required
                  />
                </div>

                {formError ? (
                  <div className="alert alert-error" style={{ marginBottom: 14 }}>
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <span>{formError}</span>
                  </div>
                ) : null}

                {submittedMsg ? (
                  <div className="alert alert-success" style={{ marginBottom: 14, flexDirection: 'column' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{submittedMsg}</span>
                    </div>
                    <a
                      href={composedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-whatsapp btn-sm"
                      style={{ marginTop: 8 }}
                    >
                      <MessageCircle size={16} />
                      Send via WhatsApp Now
                    </a>
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  style={{
                    width: '100%',
                    borderRadius: 999,
                    background: 'linear-gradient(135deg, #e51e2a 0%, #ff3b30 100%)',
                  }}
                >
                  <Send size={17} />
                  Submit Inquiry
                </button>
              </form>
            </motion.div>

            {/* Map + Directions + Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="booking-sheet-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div>
                <span className="pill-badge badge-navy" style={{ marginBottom: 8 }}>
                  Find Us on Google Maps
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 900 }}>Court Location</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: 4 }}>
                  Service Road, beside Jain Mandir and behind Gujral Petrol Pump, Dadawadi, Jalgaon
                </p>
              </div>

              <iframe
                title="Jai Shivaray Kelivanam Badminton Court Map Location"
                src={SOCIAL_LINKS.mapsEmbed}
                className="contact-map-frame"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />

              <a
                href={SOCIAL_LINKS.mapsQuery}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-navy"
                style={{ width: '100%', borderRadius: 999 }}
              >
                <ExternalLink size={17} />
                Get Directions in Google Maps
              </a>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--muted)', marginBottom: 10 }}>
                  CONNECT WITH US
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                    style={{ borderRadius: 999 }}
                  >
                    <Instagram size={16} style={{ color: '#E1306C' }} />
                    Instagram
                  </a>
                  <a
                    href={SOCIAL_LINKS.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                    style={{ borderRadius: 999 }}
                  >
                    <Facebook size={16} style={{ color: '#1877F2' }} />
                    Facebook
                  </a>
                  <a
                    href={waDirectHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp btn-sm"
                    style={{ borderRadius: 999 }}
                  >
                    <MessageCircle size={16} />
                    WhatsApp
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
