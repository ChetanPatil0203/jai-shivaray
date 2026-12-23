import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Film,
  X,
} from 'lucide-react';
import { COURT_IMAGES, GALLERY_ITEMS } from '../data/courtData';

const CATEGORIES = ['All Photos', 'Our Court', 'Playing Area', 'Facilities'];

export default function GalleryPage() {
  const [category, setCategory] = useState('All Photos');
  const [activeIndex, setActiveIndex] = useState(-1);

  const filtered = useMemo(
    () =>
      category === 'All Photos'
        ? GALLERY_ITEMS
        : GALLERY_ITEMS.filter((item) => item.category === category),
    [category],
  );

  const activePhoto = activeIndex >= 0 ? filtered[activeIndex] || null : null;

  const showPrev = useCallback(() => {
    setActiveIndex((idx) => (idx <= 0 ? filtered.length - 1 : idx - 1));
  }, [filtered.length]);

  const showNext = useCallback(() => {
    setActiveIndex((idx) => (idx >= filtered.length - 1 ? 0 : idx + 1));
  }, [filtered.length]);

  useEffect(() => {
    if (activeIndex < 0) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveIndex(-1);
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, showPrev, showNext]);

  return (
    <div style={{ background: 'var(--bg)' }}>
      {/* Stadium Hero Header */}
      <section className="booking-hero-section">
        <motion.img
          initial={{ scale: 1.05 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          src={COURT_IMAGES.stadium}
          alt="Badminton stadium gallery backdrop"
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
                <Camera size={14} color="#FFD166" />
                <span>Venue Photography</span>
              </div>

              <h1 className="booking-hero-title">
                <span className="booking-hero-title-white">Our Court</span>
                <span className="booking-hero-title-gold">Gallery</span>
              </h1>
              <p className="hero-tagline" style={{ marginBottom: 8 }}>
                Experience the excitement of badminton
              </p>
              <div className="hero-underline-bar" style={{ marginBottom: 12 }} />
              <p className="booking-hero-desc">
                Explore our wooden indoor badminton court, anti-glare arena lighting, seating hall,
                and high-energy rally highlights.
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
                  src={COURT_IMAGES.realCourt1}
                  alt="Jai Shivaray Kelivanam real indoor badminton court"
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

      {/* Gallery Filter & Masonry Sheet */}
      <section className="booking-sheet-wrap">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42 }}
            className="booking-sheet-card"
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
                marginBottom: 24,
              }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {CATEGORIES.map((cat) => (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setActiveIndex(-1);
                    }}
                    className={`btn btn-sm ${category === cat ? 'btn-primary' : 'btn-outline'}`}
                    style={{ borderRadius: 999 }}
                  >
                    {cat}
                  </motion.button>
                ))}
              </div>
              <Link to="/book" className="btn btn-navy btn-sm" style={{ borderRadius: 999 }}>
                <CalendarCheck2 size={15} />
                Book This Court
                <ArrowRight size={14} />
              </Link>
            </div>

            <motion.div
              key={category}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              className="gallery-masonry-grid"
            >
              {filtered.map((photo, idx) => (
                <motion.button
                  key={photo.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  onClick={() => setActiveIndex(idx)}
                  className="gallery-card"
                  style={{ padding: 0, textAlign: 'left', borderRadius: 18 }}
                >
                  <img src={photo.src} alt={photo.title} loading="lazy" />
                  <div
                    style={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'rgba(16, 29, 58, 0.72)',
                      backdropFilter: 'blur(8px)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Expand size={15} />
                  </div>
                  <div className="gallery-caption">
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        color: '#FF9F1C',
                        textTransform: 'uppercase',
                        marginBottom: 4,
                      }}
                    >
                      {photo.category}
                    </span>
                    <div style={{ fontWeight: 800, fontSize: '1.04rem' }}>{photo.title}</div>
                    <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.82)', marginTop: 4 }}>
                      {photo.description}
                    </p>
                  </div>
                </motion.button>
              ))}
            </motion.div>

            {/* Real Indoor Court Video Tour */}
            <div
              style={{
                marginTop: 28,
                paddingTop: 24,
                borderTop: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                gap: 22,
                alignItems: 'center',
              }}
            >
              <div>
                <span className="pill-badge badge-red" style={{ marginBottom: 10 }}>
                  <Film size={14} />
                  Original Court Walkthrough
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: 8 }}>
                  Inside Jai Shivaray Kelivanam Court
                </h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: 14 }}>
                  Watch a quick real tour of our indoor badminton court, lighting setup, seating
                  deck, air cooler, and drinking water area before booking your slot.
                </p>
                <Link to="/book" className="btn btn-primary btn-sm" style={{ borderRadius: 999 }}>
                  <CalendarCheck2 size={15} />
                  Book Your Slot Now
                </Link>
              </div>

              <div
                style={{
                  borderRadius: 18,
                  overflow: 'hidden',
                  background: '#091229',
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                <video
                  src={COURT_IMAGES.tourVideo}
                  poster={COURT_IMAGES.realCourt2}
                  controls
                  playsInline
                  preload="metadata"
                  style={{ width: '100%', maxHeight: 340, display: 'block', objectFit: 'contain' }}
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Fullscreen Lightbox with Prev/Next */}
      <AnimatePresence>
        {activePhoto ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveIndex(-1)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(9, 18, 41, 0.92)',
              zIndex: 250,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: 920,
                width: '100%',
                background: '#0B1428',
                borderRadius: 20,
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.16)',
                boxShadow: '0 28px 70px rgba(0, 0, 0, 0.6)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 18px',
                  color: '#FFFFFF',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FF9F1C', textTransform: 'uppercase' }}>
                    {activePhoto.category} · {activeIndex + 1} / {filtered.length}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{activePhoto.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.74)' }}>
                    {activePhoto.description}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex(-1)}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'rgba(255,255,255,0.1)',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-label="Close lightbox"
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ position: 'relative', background: '#050914' }}>
                <img
                  src={activePhoto.src}
                  alt={activePhoto.title}
                  style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain' }}
                />

                {filtered.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous image"
                      style={{
                        position: 'absolute',
                        left: 14,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        border: '1px solid rgba(255,255,255,0.28)',
                        background: 'rgba(16, 29, 58, 0.8)',
                        color: '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ChevronLeft size={22} />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next image"
                      style={{
                        position: 'absolute',
                        right: 14,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        border: '1px solid rgba(255,255,255,0.28)',
                        background: 'rgba(16, 29, 58, 0.8)',
                        color: '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ChevronRight size={22} />
                    </button>
                  </>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
