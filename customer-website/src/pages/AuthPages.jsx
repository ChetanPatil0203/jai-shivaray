import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UserRound,
} from 'lucide-react';
import courtLogo from '../assets/court-logo.png';
import { useCourt } from '../context/CourtContext';
import { COURT_IMAGES } from '../data/courtData';
import { publicApi } from '../services/api';

function AuthSideIllustration({ title, subtitle }) {
  return (
    <div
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
        minHeight: 420,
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
          Fast Mobile OTP Access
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

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateCustomerAuth } = useCourt();
  const redirectTarget = location.state?.from || '/book';
  const fromBookingFlow = location.state?.reason === 'booking_required';

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.requestOtp(digits);
      setChallengeToken(res.challengeToken || '');
      setDemoOtpHint(res.devOtp ? `Instant OTP (Demo SMS Mode): ${res.devOtp}` : '');
      setStep('otp');
    } catch (err) {
      setError(err?.message || 'Unable to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 4) {
      setError('Enter the 4-digit OTP code.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.verifyOtp(digits, cleanOtp, challengeToken);
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || '');
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Invalid OTP. Please check and try again.');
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
            title="Play Hard. Stay Fit. Enjoy Badminton!"
            subtitle="Sign in with your 10-digit mobile number and instant OTP to reserve slots and view your court bookings."
          />

          <div className="card" style={{ padding: 30, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span className="pill-badge badge-red" style={{ alignSelf: 'flex-start', marginBottom: 12 }}>
              Customer Login
            </span>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 900 }}>Welcome Back!</h1>
            <p style={{ color: 'var(--muted)', marginTop: 6, marginBottom: 18 }}>
              Login to book your badminton slot with mobile OTP verification.
            </p>

            {fromBookingFlow ? (
              <div className="alert alert-info" style={{ marginBottom: 18 }}>
                <ShieldCheck size={18} style={{ flexShrink: 0 }} />
                <span>
                  Please verify your mobile number with OTP to confirm your selected court slot.
                </span>
              </div>
            ) : null}

            {step === 'phone' ? (
              <form onSubmit={handleSendOtp}>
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
                  style={{ width: '100%' }}
                >
                  <Phone size={18} />
                  {loading ? 'Sending OTP...' : 'Login with OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp}>
                <div className="alert alert-info" style={{ marginBottom: 16 }}>
                  <KeyRound size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <div>
                      Enter the 4-digit OTP sent to <strong>+91 {phone.replace(/\D/g, '').slice(-10)}</strong>
                    </div>
                    {demoOtpHint ? (
                      <div style={{ marginTop: 4, fontWeight: 800, color: 'var(--navy)' }}>
                        {demoOtpHint}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="login-otp" className="form-label">
                    4-Digit OTP
                  </label>
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, ''));
                      setError('');
                    }}
                    placeholder="Enter 4-digit OTP"
                    className="form-input"
                    style={{ letterSpacing: '0.3em', fontWeight: 800, fontSize: '1.15rem' }}
                    required
                  />
                </div>

                {error ? (
                  <div className="alert alert-error" style={{ marginBottom: 16 }}>
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div style={{ display: 'grid', gap: 10 }}>
                  <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
                    <CheckCircle2 size={18} />
                    {loading ? 'Verifying...' : 'Verify OTP & Continue'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setError('');
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    Change Mobile Number
                  </button>
                </div>
              </form>
            )}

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
              <Link to="/forgot-password" style={{ color: 'var(--muted)', fontWeight: 600 }}>
                Having trouble logging in?
              </Link>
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
  const [agreed, setAgreed] = useState(true);
  const [otp, setOtp] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestRegistrationOtp = async (e) => {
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
    if (!agreed) {
      setError('Please accept the Terms & Conditions and Privacy Policy.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.requestOtp(digits);
      setChallengeToken(res.challengeToken || '');
      setDemoOtpHint(res.devOtp ? `Instant OTP (Demo SMS Mode): ${res.devOtp}` : '');
      setStep('otp');
    } catch (err) {
      setError(err?.message || 'Unable to send verification OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 4) {
      setError('Enter the 4-digit OTP code.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await publicApi.registerWithOtp({
        name: fullName.trim(),
        phone: digits,
        otp: cleanOtp,
        challengeToken,
      });
      if (res?.token) {
        updateCustomerAuth(res.token, res.phone || digits, res.name || fullName.trim(), email.trim());
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Verification failed. Please check the OTP.');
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
            title="Create Your Player Profile"
            subtitle="Register once with mobile OTP so your name and contact details auto-fill whenever you book a court."
          />

          <div className="card" style={{ padding: 30 }}>
            <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
              Player Registration
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 900 }}>Create Account</h1>
            <p style={{ color: 'var(--muted)', marginTop: 6, marginBottom: 20 }}>
              Quick mobile OTP sign-up — no password needed.
            </p>

            {step === 'details' ? (
              <form onSubmit={handleRequestRegistrationOtp}>
                <div className="form-group">
                  <label htmlFor="reg-name" className="form-label">
                    Full Name *
                  </label>
                  <div style={{ position: 'relative' }}>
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
                  style={{ width: '100%' }}
                >
                  <UserPlus size={18} />
                  {loading ? 'Sending OTP...' : 'Create Account via OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompleteRegistration}>
                <div className="alert alert-info" style={{ marginBottom: 16 }}>
                  <ShieldCheck size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <div>
                      Verify mobile <strong>+91 {phone.replace(/\D/g, '').slice(-10)}</strong> to
                      activate your profile.
                    </div>
                    {demoOtpHint ? (
                      <div style={{ marginTop: 4, fontWeight: 800, color: 'var(--navy)' }}>
                        {demoOtpHint}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-otp" className="form-label">
                    4-Digit Verification OTP
                  </label>
                  <input
                    id="reg-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, ''));
                      setError('');
                    }}
                    placeholder="Enter 4-digit OTP"
                    className="form-input"
                    style={{ letterSpacing: '0.3em', fontWeight: 800, fontSize: '1.15rem' }}
                    required
                  />
                </div>

                {error ? (
                  <div className="alert alert-error" style={{ marginBottom: 14 }}>
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div style={{ display: 'grid', gap: 10 }}>
                  <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
                    <CheckCircle2 size={18} />
                    {loading ? 'Creating Account...' : 'Verify & Complete Sign Up'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setOtp('');
                      setError('');
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    Edit Details
                  </button>
                </div>
              </form>
            )}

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
                Login with Mobile OTP
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function CustomerOtpHelpPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 620 }}>
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <div className="feature-icon" style={{ margin: '0 auto 16px' }}>
            <KeyRound size={24} />
          </div>
          <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
            Passwordless Security
          </span>
          <h1>No Password Required</h1>
          <p style={{ color: 'var(--muted)', marginTop: 12 }}>
            Jai Shivaray Kelivanam Customer Portal uses secure{' '}
            <strong>Mobile Number + 4-Digit OTP</strong> authentication. You never need to
            remember or reset a password to book a court or manage your bookings.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
            <Link to="/login" className="btn btn-primary">
              <Phone size={17} />
              Login with Mobile OTP
            </Link>
            <Link to="/register" className="btn btn-outline">
              <UserRound size={17} />
              Create Player Profile
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
