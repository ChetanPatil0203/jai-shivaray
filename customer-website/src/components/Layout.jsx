import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck2, LogIn, LogOut, MapPin, Menu, Phone, Ticket, UserRound, X } from 'lucide-react';
import courtLogo from '../assets/court-logo.png';
import { useCourt } from '../context/CourtContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/book', label: 'Book a Slot' },
  { to: '/my-bookings', label: 'My Bookings' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout({ children }) {
  const { courtInfo, customerSession, logoutCustomer } = useCourt();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  React.useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const isLoggedIn = Boolean(customerSession?.token);
  const displayName =
    customerSession?.name?.split(' ')[0] ||
    (customerSession?.phone ? `+91 ${customerSession.phone.slice(-4)}` : 'Player');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="site-header">
        <div className="container nav-inner">
          <Link to="/" className="brand-link">
            <img src={courtLogo} alt="Jai Shivaray Kelivanam Badminton Court Logo" className="brand-logo" />
            <div className="brand-text-col">
              <span className="brand-title">Jai Shivaray Kelivanam</span>
              <span className="brand-sub">Badminton Court · Jalgaon</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            {isLoggedIn ? (
              <Link to="/my-bookings" className="btn btn-outline btn-sm desktop-only">
                <UserRound size={15} />
                {displayName}
              </Link>
            ) : (
              <Link to="/login" className="btn btn-outline btn-sm desktop-only">
                <LogIn size={15} />
                Login
              </Link>
            )}
            <Link to="/book" className="btn btn-primary btn-sm">
              <CalendarCheck2 size={16} />
              Book Slot
            </Link>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="mobile-drawer open"
              style={{ overflow: 'hidden' }}
            >
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 6 }}
                >
                  <LogOut size={15} />
                  Logout ({displayName})
                </button>
              ) : (
                <Link to="/login" className="btn btn-navy btn-sm" style={{ marginTop: 6 }}>
                  <LogIn size={15} />
                  Customer Login (OTP)
                </Link>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main style={{ flex: 1 }}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
        >
          {children}
        </motion.div>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <img
                  src={courtLogo}
                  alt="Court Logo"
                  style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }}
                />
                <div>
                  <div style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '1.05rem' }}>
                    {courtInfo.courtName}
                  </div>
                  <div style={{ color: '#FF9F1C', fontSize: '0.8rem', fontWeight: 700 }}>
                    Play Hard. Stay Fit. Enjoy Badminton!
                  </div>
                </div>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.72)', maxWidth: 330 }}>
                Premium indoor wooden badminton court in Dadawadi, Jalgaon. Instant online slot
                booking with Pay at Court (Cash / Online QR).
              </p>
            </div>

            <div>
              <div className="footer-title">Quick Links</div>
              <div className="footer-links">
                <Link to="/">Home</Link>
                <Link to="/book">Book a Slot</Link>
                <Link to="/my-bookings">My Bookings</Link>
                <Link to="/login">Customer Login</Link>
                <Link to="/gallery">Gallery</Link>
                <Link to="/about">About Us</Link>
              </div>
            </div>

            <div>
              <div className="footer-title">Information & Legal</div>
              <div className="footer-links">
                <Link to="/contact">Contact Us</Link>
                <Link to="/privacy-policy">Privacy Policy</Link>
                <Link to="/terms">Terms &amp; Conditions</Link>
                <span style={{ color: 'rgba(255,255,255,0.68)' }}>
                  Timings: {courtInfo.openingTime} – {courtInfo.closingTime}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.68)' }}>
                  Fee: ₹{courtInfo.pricePerHour}/hour · {courtInfo.courtCount} Court
                </span>
              </div>
            </div>

            <div>
              <div className="footer-title">Visit & Contact</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <MapPin size={17} style={{ color: '#E51E2A', flexShrink: 0, marginTop: 2 }} />
                  <span>{courtInfo.address}</span>
                </div>
                <a
                  href={`tel:${String(courtInfo.contactPhone || '').replace(/\s+/g, '')}`}
                  style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#FFFFFF', fontWeight: 700 }}
                >
                  <Phone size={16} style={{ color: '#FF9F1C' }} />
                  <span>{courtInfo.contactPhone}</span>
                </a>
                <Link
                  to="/my-bookings"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#FF9F1C', fontWeight: 700 }}
                >
                  <Ticket size={15} />
                  Manage My Bookings
                </Link>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {courtInfo.courtName}. All rights reserved.
            </span>
            <div style={{ display: 'flex', gap: 18 }}>
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/terms">Terms &amp; Conditions</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
