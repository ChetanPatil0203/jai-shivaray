import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import courtLogo from '../assets/court-logo.png';
import { COURT_IMAGES } from '../data/courtData';

const PARTICLES = [
  { left: '12%', top: '24%', size: 4, delay: 0.1, color: '#FFD166' },
  { left: '22%', top: '68%', size: 5, delay: 0.35, color: '#60A5FA' },
  { left: '34%', top: '18%', size: 3, delay: 0.2, color: '#FFFFFF' },
  { left: '46%', top: '78%', size: 4, delay: 0.45, color: '#FF9F1C' },
  { left: '62%', top: '22%', size: 5, delay: 0.15, color: '#FFD166' },
  { left: '74%', top: '64%', size: 4, delay: 0.5, color: '#60A5FA' },
  { left: '84%', top: '34%', size: 3, delay: 0.25, color: '#FFFFFF' },
  { left: '88%', top: '74%', size: 5, delay: 0.4, color: '#E51E2A' },
  { left: '18%', top: '46%', size: 3, delay: 0.3, color: '#FFFFFF' },
  { left: '78%', top: '48%', size: 4, delay: 0.55, color: '#FF9F1C' },
];

function RealisticShuttlecock({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {/* Feathers */}
      <path
        d="M28 16L18 46L34 52L46 14L38 19L33 12L28 16Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
        stroke="#CBD5E1"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M46 14L34 52L50 48L62 22L54 21L52 14L46 14Z"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Quill ribs */}
      <path
        d="M24 22L28 48M33 14L34 50M44 17L39 49M56 22L44 48"
        stroke="#94A3B8"
        strokeWidth="1.2"
      />
      {/* Red/Black Band */}
      <ellipse cx="40" cy="52" rx="11" ry="4" transform="rotate(-14 40 52)" fill="#0F172A" />
      <ellipse cx="41" cy="55" rx="10.5" ry="3.2" transform="rotate(-14 41 55)" fill="#E51E2A" />
      {/* Cork Base */}
      <path
        d="M31 56C33 65 44 69 50 61C52 58 51 54 49 52L31 56Z"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export default function SplashIntro({ visible, onComplete }) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return undefined;
    const durationMs = prefersReduced ? 1400 : 2850;
    const timer = setTimeout(() => {
      onComplete();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [visible, prefersReduced, onComplete]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="splash-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReduced ? 1 : 1.02 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          role="dialog"
          aria-label="Welcome to Jai Shivaray Kelivanam Badminton Court"
        >
          {/* STEP 1: Stadium Backdrop Reveal + Spotlights + Floor Reflections */}
          <motion.img
            src={COURT_IMAGES.stadium}
            alt=""
            aria-hidden="true"
            className="splash-stadium-bg"
            initial={{ opacity: 0, scale: prefersReduced ? 1 : 1.08 }}
            animate={{ opacity: 0.5, scale: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
          <div className="splash-scrim" />

          <motion.div
            className="splash-spotlight-left"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.95, 0.72] }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
          />
          <motion.div
            className="splash-spotlight-right"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.95, 0.72] }}
            transition={{ duration: 1.4, delay: 0.12, ease: 'easeOut' }}
          />
          <div className="splash-floor-glow" />

          {/* Corner Sport Accent Ribbons */}
          <motion.div
            className="splash-corner-ribbon-tl"
            initial={{ x: -60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.55 }}
          />
          <motion.div
            className="splash-corner-ribbon-br"
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.55 }}
          />

          {/* Subtle Glowing Dust Particles */}
          {!prefersReduced
            ? PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: p.left,
                    top: p.top,
                    width: p.size,
                    height: p.size,
                    borderRadius: '50%',
                    background: p.color,
                    boxShadow: `0 0 10px ${p.color}`,
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: [0, 0.75, 0.25], y: [10, -14, -22] }}
                  transition={{
                    duration: 2.6,
                    delay: p.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))
            : null}

          {/* Left Dynamic Smash Player Silhouette Accent (Desktop/Tablet) */}
          <motion.div
            className="splash-player-left"
            initial={{ opacity: 0, x: -28 }}
            animate={{ opacity: 0.88, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
          >
            <img
              src={COURT_IMAGES.playerAction}
              alt=""
              aria-hidden="true"
              style={{ width: '100%', height: 'auto', objectFit: 'cover' }}
            />
          </motion.div>

          {/* STEP 2: Diagonal Shuttlecock Entry + Glowing Curved Trail */}
          {!prefersReduced ? (
            <>
              <svg
                viewBox="0 0 1200 700"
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
                <defs>
                  <linearGradient id="splashTrailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFE082" stopOpacity="0.95" />
                    <stop offset="55%" stopColor="#FF9F1C" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#E51E2A" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M 1090 110 C 890 185, 725 255, 595 295"
                  fill="none"
                  stroke="url(#splashTrailGrad)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [0, 0.95, 0.35] }}
                  transition={{ duration: 1.05, delay: 0.22, ease: 'easeOut' }}
                />
              </svg>

              <motion.div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '12%',
                  right: '9%',
                  zIndex: 4,
                  pointerEvents: 'none',
                  filter: 'drop-shadow(0 0 18px rgba(255, 159, 28, 0.65))',
                }}
                initial={{ x: 180, y: -110, rotate: 38, opacity: 0, scale: 0.7 }}
                animate={{ x: [180, 12, 0], y: [-110, 6, 0], rotate: [38, -8, -4], opacity: 1, scale: 1 }}
                transition={{ duration: 0.95, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <RealisticShuttlecock size={64} />
                </motion.div>
              </motion.div>
            </>
          ) : null}

          {/* Accessible Skip Button */}
          <button
            type="button"
            onClick={onComplete}
            style={{
              position: 'absolute',
              top: 18,
              right: 18,
              zIndex: 10,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 15px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(7, 19, 41, 0.65)',
              color: '#FFFFFF',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              backdropFilter: 'blur(10px)',
            }}
          >
            Skip Intro
            <ArrowRight size={14} />
          </button>

          {/* CENTER STAGE: Logo + Brand Name + Tagline + Loader */}
          <div
            style={{
              position: 'relative',
              zIndex: 5,
              textAlign: 'center',
              maxWidth: 620,
              width: '100%',
            }}
          >
            {/* STEP 3: Existing Logo Reveal with Subtle Light Sweep */}
            <motion.div
              className="splash-logo-frame"
              initial={{ scale: prefersReduced ? 1 : 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <img
                src={courtLogo}
                alt="Jai Shivaray Kelivanam Logo"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 20,
                  objectFit: 'cover',
                }}
              />
              {!prefersReduced ? (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-130%' }}
                  animate={{ x: '210%' }}
                  transition={{ duration: 0.85, delay: 0.78, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(115deg, transparent 25%, rgba(255,255,255,0.55) 50%, transparent 75%)',
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
            </motion.div>

            {/* STEP 4: Brand Name Staggered Reveal */}
            <div>
              <motion.span
                className="splash-title-white"
                initial={{ opacity: 0, y: prefersReduced ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.72 }}
              >
                JAI SHIVARAY
              </motion.span>
              <motion.span
                className="splash-title-saffron"
                initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.92, y: prefersReduced ? 0 : 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.88 }}
              >
                KELIVANAM
              </motion.span>
              <motion.div
                initial={{ opacity: 0, y: prefersReduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 1.02 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  marginTop: 6,
                }}
              >
                <span
                  style={{
                    width: 42,
                    height: 2,
                    background: 'linear-gradient(90deg, transparent, #E51E2A)',
                  }}
                />
                <span className="splash-court-ribbon">Badminton Court</span>
                <span
                  style={{
                    width: 42,
                    height: 2,
                    background: 'linear-gradient(90deg, #E51E2A, transparent)',
                  }}
                />
              </motion.div>
            </div>

            {/* STEP 5: Tagline Reveal */}
            <motion.div
              initial={{ opacity: 0, y: prefersReduced ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.22 }}
            >
              <p className="splash-tagline">Play Hard. Stay Fit. Enjoy Badminton!</p>
              <div
                style={{
                  width: 150,
                  height: 2.5,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, transparent, #FF9F1C, #E51E2A, transparent)',
                  margin: '4px auto 0',
                }}
              />
            </motion.div>

            {/* STEP 6: Small Shuttlecock Ring + Animated Loading Line */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.95 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                marginTop: 22,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: 44,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <motion.div
                  aria-hidden="true"
                  animate={prefersReduced ? undefined : { rotate: 360 }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: '2.5px solid rgba(255, 255, 255, 0.14)',
                    borderTopColor: '#FF9F1C',
                    borderRightColor: '#E51E2A',
                    boxShadow: '0 0 14px rgba(255, 159, 28, 0.35)',
                  }}
                />
                <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <path d="M18 14L28 42H36L46 14L38 17L32 11L26 17L18 14Z" fill="#FFFFFF" />
                  <path d="M27 42H37V48C37 51 34.8 53 32 53C29.2 53 27 51 27 48V42Z" fill="#E51E2A" />
                </svg>
              </div>

              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: 'rgba(255,255,255,0.78)',
                  textTransform: 'uppercase',
                }}
              >
                Loading Arena...
              </span>

              <div
                style={{
                  width: 'min(260px, 78vw)',
                  height: 5,
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.14)',
                  overflow: 'hidden',
                }}
              >
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{
                    duration: prefersReduced ? 1.1 : 2.35,
                    delay: 0.2,
                    ease: 'easeInOut',
                  }}
                  style={{
                    height: '100%',
                    borderRadius: 999,
                    background: 'linear-gradient(90deg, #FF9F1C 0%, #E51E2A 100%)',
                    boxShadow: '0 0 14px rgba(255, 159, 28, 0.75)',
                  }}
                />
              </div>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
