import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import courtLogo from '../assets/court-logo.png';

export default function SplashIntro({ visible, onComplete }) {
  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      onComplete();
    }, 2300);
    return () => clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="splash-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          role="dialog"
          aria-label="Welcome to Jai Shivaray Kelivanam Badminton Court"
        >
          {/* Decorative court geometry arcs */}
          <svg
            width="520"
            height="520"
            viewBox="0 0 520 520"
            fill="none"
            style={{
              position: 'absolute',
              opacity: 0.12,
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          >
            <rect x="60" y="60" width="400" height="400" rx="28" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="60" y1="260" x2="460" y2="260" stroke="#FF9F1C" strokeWidth="2.5" strokeDasharray="8 8" />
            <circle cx="260" cy="260" r="140" stroke="#E51E2A" strokeWidth="2" />
          </svg>

          {/* Skip Button */}
          <button
            type="button"
            onClick={onComplete}
            style={{
              position: 'absolute',
              top: 22,
              right: 22,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 15px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.25)',
              background: 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
            }}
          >
            Skip Intro
            <ArrowRight size={14} />
          </button>

          {/* Animated Shuttlecock + Logo Reveal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              maxWidth: 520,
              position: 'relative',
              zIndex: 2,
            }}
          >
            <motion.div
              initial={{ y: -26, rotate: -14, opacity: 0 }}
              animate={{ y: [0, -8, 0], rotate: [0, 4, 0], opacity: 1 }}
              transition={{
                opacity: { duration: 0.5 },
                y: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
                rotate: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
              }}
              style={{ marginBottom: 14 }}
            >
              {/* Crisp Badminton Shuttlecock SVG */}
              <svg width="54" height="54" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path
                  d="M22 36L12 10L24 15L32 7L40 15L52 10L42 36H22Z"
                  fill="#FFFFFF"
                  fillOpacity="0.96"
                  stroke="#FF9F1C"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path d="M27 36L20 14M32 36V9M37 36L44 14" stroke="#101D3A" strokeOpacity="0.35" strokeWidth="1.6" />
                <rect x="21" y="36" width="22" height="5" rx="2" fill="#E51E2A" />
                <circle cx="32" cy="48" r="8" fill="#FFFFFF" stroke="#FF9F1C" strokeWidth="2.5" />
              </svg>
            </motion.div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.55 }}
              style={{
                padding: 8,
                borderRadius: 26,
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.18)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
                marginBottom: 20,
              }}
            >
              <img
                src={courtLogo}
                alt="Jai Shivaray Kelivanam Logo"
                style={{ width: 88, height: 88, borderRadius: 20, objectFit: 'cover' }}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.5 }}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '5px 14px',
                  borderRadius: 999,
                  background: 'rgba(229, 30, 42, 0.25)',
                  border: '1px solid rgba(255, 130, 138, 0.45)',
                  color: '#FFD6D9',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: 12,
                }}
              >
                Badminton Court · Jalgaon
              </span>
              <h1 style={{ color: '#FFFFFF', fontSize: 'clamp(1.9rem, 4.5vw, 2.9rem)', fontWeight: 900 }}>
                Jai Shivaray Kelivanam
              </h1>
              <p style={{ color: '#FF9F1C', fontWeight: 800, fontSize: '1.1rem', marginTop: 10 }}>
                Play Hard. Stay Fit. Enjoy Badminton!
              </p>
            </motion.div>

            {/* Sleek Loading Bar */}
            <div
              style={{
                width: 220,
                height: 5,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.14)',
                overflow: 'hidden',
                marginTop: 28,
              }}
            >
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 2.0, ease: 'easeInOut' }}
                style={{
                  height: '100%',
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #E51E2A 0%, #FF9F1C 100%)',
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
