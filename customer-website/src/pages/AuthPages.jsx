import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import courtLogo from '../assets/court-logo.png';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';
import { publicApi } from '../services/api';

function AuthSideIllustration({ title, subtitle }) {
  return (
    <div
      className="auth-illustration-card"
      style={{
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        background: 'linear-gradient(155deg, #091229 0%, #101D3A 60%, #1B2C54 100%)',
        color: '#FFFFFF',
        padding: 28,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <img
        src={COURT_IMAGES.smash}
        alt="Badminton court smash"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.28,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(16,29,58,0.82) 0%, rgba(16,29,58,0.58) 55%, rgba(9,18,41,0.95) 100%)',
        }}
      />

      <div style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={courtLogo}
            alt="Jai Shivaray Logo"
            style={{ width: 46, height: 46, borderRadius: 12, objectFit: 'cover' }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>Jai Shivaray Kelivanam</div>
            <div style={{ color: '#FF9F1C', fontSize: '0.78rem', fontWeight: 700 }}>
              Badminton Court · Jalgaon
            </div>
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', zIndex: 2, marginTop: 32 }}>
        <span
          className="pill-badge"
          style={{
            background: 'rgba(229, 30, 42, 0.26)',
            border: '1px solid rgba(255, 130, 138, 0.45)',
            color: '#FFD6D9',
            marginBottom: 14,
          }}
        >
          <Sparkles size={13} />
          Secure Player Account
        </span>
        <h2 style={{ color: '#FFFFFF', fontSize: '1.75rem', fontWeight: 900 }}>{title}</h2>
        <p style={{ color: 'rgba(255,255,255,0.82)', marginTop: 10, fontSize: '0.94rem' }}>
          {subtitle}
        </p>

        <div
          className="glass-panel"
          style={{ padding: 14, marginTop: 20, display: 'grid', gap: 8, fontSize: '0.84rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#4ADE80" />
            <span>Instant 1-hour slot booking (5:00 AM – 11:00 PM)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#4ADE80" />
            <span>Manage, reschedule, or cancel bookings anytime</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#4ADE80" />
            <span>Pay at Court (Cash / Online QR) · ₹300/hour</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, placeholder, show, onToggle }) {
  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="form-input"
          style={{ paddingRight: 44 }}
          required
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? 'Hide password' : 'Show password'}
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            border: 'none',
            background: 'transparent',
            color: 'var(--muted)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateCustomerAuth } = useCourt();
  const redirectTarget = location.state?.from || '/book';
  const fromBookingFlow = location.state?.reason === 'booking_required';

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowHint, setSlowHint] = useState('');
  const [error, setError] = useState('');

  // Wake cloud server silently while user fills mobile & password
  useEffect(() => {
    publicApi.getInfo().catch(() => {});
  }, []);

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 6) {
      setError('Please enter your password (minimum 6 characters).');
      return;
    }

    setError('');
    setSlowHint('');
    setLoading(true);
    const slowTimer = setTimeout(() => {
      setSlowHint('Connecting to cloud server (first request after sleep may take ~15s)...');
    }, 2000);
    try {
      const res = await publicApi.loginWithPassword({ phone: digits, password });
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || '', res.email || '');
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Unable to login. Check mobile number and password.');
    } finally {
      clearTimeout(slowTimer);
      setSlowHint('');
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 980 }}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="grid-2"
          style={{ gap: 26, alignItems: 'stretch' }}
        >
          <AuthSideIllustration
            title="Play Hard. Stay Fit. Enjoy Badminton!"
            subtitle="Login with your registered mobile number and password to reserve court slots and manage your bookings."
          />

          <div
            className="card auth-form-card"
            style={{ padding: 26, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
          >
            <span className="pill-badge badge-red" style={{ alignSelf: 'flex-start', marginBottom: 12 }}>
              Customer Login
            </span>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 900 }}>Welcome Back!</h1>
            <p style={{ color: 'var(--muted)', marginTop: 6, marginBottom: 18 }}>
              Login with your mobile number and password.
            </p>

            {fromBookingFlow ? (
              <div className="alert alert-info" style={{ marginBottom: 18 }}>
                <ShieldCheck size={18} style={{ flexShrink: 0 }} />
                <span>
                  Please login first to confirm your selected badminton court slot booking.
                </span>
              </div>
            ) : null}

            <form onSubmit={handlePasswordLogin}>
              <div className="form-group">
                <label htmlFor="login-mobile" className="form-label">
                  Mobile Number
                </label>
                <input
                  id="login-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter 10-digit mobile number"
                  className="form-input"
                  required
                />
              </div>

              <PasswordField
                id="login-password"
                label="Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter your password"
                show={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />

              <div style={{ textAlign: 'right', marginTop: -8, marginBottom: 16 }}>
                <Link
                  to="/forgot-password"
                  state={location.state}
                  style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--red)' }}
                >
                  Forgot Password?
                </Link>
              </div>

              {error ? (
                <div className="alert alert-error" style={{ marginBottom: 16 }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', borderRadius: 999 }}
              >
                <Lock size={17} />
                {loading ? 'Logging in...' : 'Login'}
              </button>

              {slowHint ? (
                <p
                  style={{
                    textAlign: 'center',
                    fontSize: '0.8rem',
                    color: 'var(--muted)',
                    marginTop: 10,
                    fontWeight: 600,
                  }}
                >
                  {slowHint}
                </p>
              ) : null}
            </form>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                marginTop: 24,
                paddingTop: 18,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                fontSize: '0.88rem',
              }}
            >
              <span style={{ color: 'var(--muted)' }}>New player?</span>
              <Link
                to="/register"
                state={location.state}
                style={{
                  color: 'var(--red)',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                Create Account
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function CustomerRegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateCustomerAuth } = useCourt();
  const redirectTarget = location.state?.from || '/book';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!agreed) {
      setError('Please accept the Terms & Conditions and Privacy Policy.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.registerWithPassword({
        name: cleanName,
        phone: digits,
        email: cleanEmail,
        password,
      });
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || cleanName, cleanEmail);
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Unable to create account right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 980 }}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="grid-2"
          style={{ gap: 26, alignItems: 'stretch' }}
        >
          <AuthSideIllustration
            title="Create Your Player Account"
            subtitle="Sign up with your mobile number and password to book badminton slots instantly."
          />

          <div className="card auth-form-card" style={{ padding: 26 }}>
            <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
              Player Registration
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 900 }}>Create Account</h1>
            <p style={{ color: 'var(--muted)', marginTop: 6, marginBottom: 18 }}>
              Enter your details and choose a password.
            </p>

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label htmlFor="reg-name" className="form-label">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your full name"
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-phone" className="form-label">
                  Mobile Number *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError('');
                  }}
                  placeholder="10-digit mobile number"
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-email" className="form-label">
                  Email Address (Optional)
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="you@example.com (optional)"
                  className="form-input"
                />
              </div>

              <PasswordField
                id="reg-password"
                label="Password * (min 6 characters)"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Create a password"
                show={showPass}
                onToggle={() => setShowPass((v) => !v)}
              />

              <PasswordField
                id="reg-confirm-password"
                label="Confirm Password *"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="Re-enter your password"
                show={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  fontSize: '0.85rem',
                  color: 'var(--muted)',
                  marginBottom: 18,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  style={{ marginTop: 3 }}
                />
                <span>
                  I accept the{' '}
                  <Link to="/terms" style={{ color: 'var(--red)', fontWeight: 700 }}>
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" style={{ color: 'var(--red)', fontWeight: 700 }}>
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {error ? (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', borderRadius: 999 }}
              >
                <UserPlus size={18} />
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                marginTop: 22,
                paddingTop: 16,
                textAlign: 'center',
                fontSize: '0.9rem',
                color: 'var(--muted)',
              }}
            >
              Already have an account?{' '}
              <Link to="/login" state={location.state} style={{ color: 'var(--red)', fontWeight: 800 }}>
                Login
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function CustomerForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateCustomerAuth } = useCourt();
  const redirectTarget = location.state?.from || '/login';

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanName = name.trim();

    if (digits.length !== 10) {
      setError('Please enter your registered 10-digit mobile number.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Please enter your registered full name.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.resetPassword({
        phone: digits,
        name: cleanName,
        newPassword,
      });
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || cleanName, res.email || '');
      }
      setDone(true);
    } catch (err) {
      setError(err?.message || 'Could not reset password. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="card card-pad-responsive">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="feature-icon" style={{ marginBottom: 0 }}>
              <KeyRound size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 900 }}>Reset Password</h1>
              <p style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                Confirm your registered mobile number and full name to set a new password.
              </p>
            </div>
          </div>

          {!done ? (
            <form onSubmit={handleResetSubmit}>
              <div className="form-group">
                <label htmlFor="reset-phone" className="form-label">
                  Registered Mobile Number *
                </label>
                <input
                  id="reset-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter 10-digit mobile number"
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="reset-name" className="form-label">
                  Registered Full Name *
                </label>
                <input
                  id="reset-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your registered full name"
                  className="form-input"
                  required
                />
              </div>

              <PasswordField
                id="reset-new-password"
                label="Create New Password * (min 6 characters)"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter new password"
                show={showNew}
                onToggle={() => setShowNew((v) => !v)}
              />

              <PasswordField
                id="reset-confirm-password"
                label="Confirm New Password *"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="Confirm new password"
                show={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />

              {error ? (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', borderRadius: 999 }}
              >
                <CheckCircle2 size={18} />
                {loading ? 'Updating Password...' : 'Save New Password'}
              </button>
            </form>
          ) : (
            <div style={{ textAlign: 'center', padding: '14px 0' }}>
              <div className="alert alert-success" style={{ marginBottom: 18 }}>
                <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                <span>Your password has been updated and you are now logged in!</span>
              </div>
              <button
                type="button"
                onClick={() => navigate(redirectTarget === '/login' ? '/book' : redirectTarget)}
                className="btn btn-primary btn-lg"
                style={{ borderRadius: 999 }}
              >
                Continue to Book a Slot
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border)',
              marginTop: 20,
              paddingTop: 14,
              textAlign: 'center',
              fontSize: '0.88rem',
            }}
          >
            <Link to="/login" state={location.state} style={{ color: 'var(--red)', fontWeight: 800 }}>
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
