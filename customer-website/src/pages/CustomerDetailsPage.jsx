import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  Lock,
  Phone,
  QrCode,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
} from 'lucide-react';
import courtUpiQrImg from '../assets/court-upi-qr.jpg';
import { useCourt } from '../context/CourtContext';
import { publicApi } from '../services/api';
import { formatReadableDate } from '../utils/dates';
import { compressPaymentScreenshot } from '../utils/imageCompress';

export default function CustomerDetailsPage() {
  const navigate = useNavigate();
  const {
    courtInfo,
    selectedSlot,
    setSelectedSlot,
    setLastConfirmedBooking,
    customerSession,
    updateCustomerAuth,
    logoutCustomer,
  } = useCourt();
  const token = customerSession?.token || '';
  const verifiedPhone = customerSession?.phone || '';

  const [slotInfo, setSlotInfo] = useState(() => {
    if (selectedSlot?.date && selectedSlot?.time) return selectedSlot;
    try {
      const saved = sessionStorage.getItem('jsk_selected_slot');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (selectedSlot?.date && selectedSlot?.time) {
      setSlotInfo(selectedSlot);
    }
  }, [selectedSlot]);

  const [fullName, setFullName] = useState(customerSession?.name || '');
  const [phone, setPhone] = useState(verifiedPhone || '');
  const [email, setEmail] = useState(customerSession?.email || '');
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [compressingImg, setCompressingImg] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (verifiedPhone) {
      setPhone(verifiedPhone);
    }
    if (customerSession?.name) {
      setFullName((prev) => prev || customerSession.name);
    }
    if (customerSession?.email) {
      setEmail((prev) => prev || customerSession.email);
    }
  }, [verifiedPhone, customerSession?.name, customerSession?.email]);

  if (!token) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card" style={{ padding: 34, textAlign: 'center' }}>
            <div className="feature-icon" style={{ margin: '0 auto 14px' }}>
              <Lock size={22} />
            </div>
            <span className="pill-badge badge-red" style={{ marginBottom: 10 }}>
              Login Required
            </span>
            <h2>Login to Complete Your Booking</h2>
            <p style={{ color: 'var(--muted)', marginTop: 10, marginBottom: 20 }}>
              Booking without logging in is disabled. Please login with your mobile number and
              password first
              {slotInfo?.date && slotInfo?.time
                ? ` to lock ${formatReadableDate(slotInfo.date)} (${slotInfo.time}).`
                : '.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link
                to="/login"
                state={{ from: '/checkout', reason: 'booking_required' }}
                className="btn btn-primary"
              >
                <Phone size={17} />
                Login Now
              </Link>
              <Link
                to="/register"
                state={{ from: '/checkout', reason: 'booking_required' }}
                className="btn btn-outline"
              >
                <UserPlus size={17} />
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!slotInfo?.date || !slotInfo?.time) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card" style={{ padding: 34, textAlign: 'center' }}>
            <h2>No Slot Selected</h2>
            <p style={{ color: 'var(--muted)', marginTop: 10, marginBottom: 20 }}>
              Please select a booking date and 1-hour time slot before entering your details.
            </p>
            <Link to="/book" className="btn btn-primary">
              Choose Date &amp; Slot
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const selectedTimes =
    Array.isArray(slotInfo.times) && slotInfo.times.length
      ? slotInfo.times
      : slotInfo.time
        ? String(slotInfo.time)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];
  const slotCount = Math.max(1, selectedTimes.length);
  const perSlotFee = Number(courtInfo.pricePerHour || 300);
  const fee = Number(slotInfo.amount || perSlotFee * slotCount);
  const activeUpiId = courtInfo.upiId || 'Getepay.jjtsblqr1088776@axisbank';
  const upiPayHref = `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
    courtInfo.shortName || 'Jai Shivaray Kelivanam',
  )}&am=${encodeURIComponent(String(fee))}&cu=INR&tn=${encodeURIComponent(
    `Badminton ${slotInfo.date} (${slotCount} slot${slotCount > 1 ? 's' : ''})`,
  )}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleScreenshotPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setCompressingImg(true);
    try {
      const compressed = await compressPaymentScreenshot(file);
      setPaymentScreenshot(compressed);
      setScreenshotName(file.name || 'payment-screenshot.jpg');
    } catch (err) {
      setError(err?.message || 'Unable to process selected screenshot.');
    } finally {
      setCompressingImg(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const digits = phone.replace(/\D/g, '').slice(-10);
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address or leave it empty.');
      return;
    }
    if (!paymentScreenshot) {
      setError(`Please scan & pay ₹${fee} using the UPI QR code and upload your payment screenshot first.`);
      return;
    }
    if (!agreed) {
      setError('Please accept the court booking Terms & Conditions to continue.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await publicApi.createBooking(
        {
          customer: cleanName,
          phone: verifiedPhone || digits,
          email: cleanEmail,
          date: slotInfo.date,
          time: selectedTimes[0] || slotInfo.time,
          times: selectedTimes,
          paymentMethod: 'Online / QR',
          paymentScreenshot,
          utrNumber: utrNumber.trim(),
        },
        token,
      );

      if (res?.customerToken) {
        updateCustomerAuth(res.customerToken, verifiedPhone || digits, cleanName, cleanEmail);
      }
      if (res?.booking) {
        const batchList = Array.isArray(res.bookings) && res.bookings.length ? res.bookings : [res.booking];
        const bookingWithProof = {
          ...res.booking,
          batchBookings: batchList,
          displayIds: batchList.map((b) => b.id).join(', '),
          displayTimes: batchList.map((b) => b.time).join(', '),
          totalAmount: Number(res.totalAmount || fee),
          paymentScreenshot: res.booking.paymentScreenshot || paymentScreenshot,
        };
        setLastConfirmedBooking(bookingWithProof);
        try {
          sessionStorage.setItem('jsk_last_booking', JSON.stringify(bookingWithProof));
          sessionStorage.removeItem('jsk_selected_slot');
        } catch {
          // ignore storage errors
        }
        setSelectedSlot(null);
      }
      navigate('/confirmation');
    } catch (err) {
      if (err?.status === 401) {
        logoutCustomer();
        navigate('/login', {
          state: { from: '/checkout', reason: 'booking_required' },
        });
        return;
      }
      setError(
        err?.message || 'Unable to submit booking right now. Please check slot availability.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <Link
            to="/book"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'rgba(255,255,255,0.85)',
              fontSize: '0.88rem',
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            <ArrowLeft size={16} />
            Change Date or Slot
          </Link>
          <h1>Pay &amp; Confirm Court Slot</h1>
          <p>
            Scan the official Court UPI QR to pay ₹{fee}, upload your payment screenshot, and lock
            your slot.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* Customer Details Form */}
          <form onSubmit={handleSubmit} className="card card-pad-responsive">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div className="feature-icon" style={{ marginBottom: 0 }}>
                <UserRound size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Customer Information</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Used for booking confirmation and My Bookings account access.
                </p>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="full-name" className="form-label">
                Full Name *
              </label>
              <input
                id="full-name"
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
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label htmlFor="mobile-number" className="form-label" style={{ marginBottom: 0 }}>
                  Verified Mobile Number *
                </label>
                <Link
                  to="/login"
                  state={{ from: '/checkout', reason: 'booking_required' }}
                  style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--red)' }}
                >
                  Change Account
                </Link>
              </div>
              <input
                id="mobile-number"
                type="tel"
                inputMode="numeric"
                maxLength={13}
                value={phone}
                readOnly
                className="form-input"
                style={{ background: '#F1F5F9', fontWeight: 700, color: 'var(--navy)' }}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email-address" className="form-label">
                Email Address (Optional)
              </label>
              <input
                id="email-address"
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

            {/* Step 1: UPI QR Payment Box */}
            <div
              style={{
                borderRadius: 16,
                border: '1.5px solid #FDBA74',
                background: 'linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)',
                padding: 18,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <QrCode size={19} style={{ color: 'var(--red)' }} />
                  <strong style={{ color: 'var(--navy)', fontSize: '1rem' }}>
                    Step 1: Pay ₹{fee} via UPI QR
                  </strong>
                </div>
                <span className="pill-badge badge-warning">Payment Required</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 14,
                    padding: 10,
                    border: '1px solid var(--border)',
                    textAlign: 'center',
                    maxWidth: 230,
                    margin: '0 auto',
                  }}
                >
                  <img
                    src={courtUpiQrImg}
                    alt="Jai Shivaray Kelivanam UPI QR Code"
                    style={{
                      width: '100%',
                      maxWidth: 205,
                      borderRadius: 10,
                      display: 'block',
                      margin: '0 auto',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  <div style={{ fontSize: '0.86rem', color: 'var(--navy)', lineHeight: 1.5 }}>
                    Scan using <strong>GPay, PhonePe, Paytm or BHIM</strong> and pay{' '}
                    <strong style={{ color: 'var(--red)' }}>₹{fee}</strong>.
                  </div>

                  <div
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color: 'var(--navy)',
                        wordBreak: 'break-all',
                      }}
                    >
                      {activeUpiId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="btn btn-outline btn-sm"
                      style={{ padding: '4px 9px', fontSize: '0.74rem', flexShrink: 0 }}
                    >
                      {copiedUpi ? <Check size={13} /> : <Copy size={13} />}
                      {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <a
                    href={upiPayHref}
                    className="btn btn-navy btn-sm"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <Smartphone size={15} />
                    Open UPI App to Pay ₹{fee}
                  </a>
                </div>
              </div>
            </div>

            {/* Step 2: Upload Payment Screenshot */}
            <div className="form-group">
              <label className="form-label">
                Step 2: Upload Payment Screenshot * (Mandatory to Confirm)
              </label>

              {!paymentScreenshot ? (
                <label
                  htmlFor="payment-screenshot-input"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '22px 16px',
                    borderRadius: 14,
                    border: '2px dashed var(--red)',
                    background: 'var(--light-red)',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--red)',
                    }}
                  >
                    <ImagePlus size={22} />
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.94rem' }}>
                    {compressingImg
                      ? 'Preparing your screenshot...'
                      : 'Tap to Upload Payment Screenshot'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Upload GPay / PhonePe / Paytm ₹{fee} payment confirmation image
                  </div>
                  <input
                    id="payment-screenshot-input"
                    type="file"
                    accept="image/*"
                    onChange={handleScreenshotPick}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div
                  style={{
                    borderRadius: 14,
                    border: '1.5px solid #22C55E',
                    background: '#F0FDF4',
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#15803D',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                      }}
                    >
                      <CheckCircle2 size={16} />
                      Screenshot attached ({screenshotName})
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <label
                        htmlFor="payment-screenshot-replace"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 10px', fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        <Upload size={13} />
                        Change
                        <input
                          id="payment-screenshot-replace"
                          type="file"
                          accept="image/*"
                          onChange={handleScreenshotPick}
                          style={{ display: 'none' }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentScreenshot('');
                          setScreenshotName('');
                        }}
                        className="btn btn-outline btn-sm"
                        style={{
                          padding: '4px 9px',
                          fontSize: '0.76rem',
                          color: 'var(--red)',
                          borderColor: '#FECACA',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <img
                    src={paymentScreenshot}
                    alt="Uploaded payment screenshot preview"
                    style={{
                      width: '100%',
                      maxHeight: 240,
                      objectFit: 'contain',
                      borderRadius: 10,
                      background: '#FFFFFF',
                      border: '1px solid #BBF7D0',
                    }}
                  />
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="utr-number" className="form-label">
                UPI Transaction / UTR Ref No. (Optional)
              </label>
              <input
                id="utr-number"
                type="text"
                maxLength={40}
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g. 12-digit UTR number from UPI receipt"
                className="form-input"
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                fontSize: '0.86rem',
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
                I agree to the{' '}
                <Link to="/terms" style={{ color: 'var(--red)', fontWeight: 700 }}>
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" style={{ color: 'var(--red)', fontWeight: 700 }}>
                  Privacy Policy
                </Link>
                , and understand my booking is confirmed after admin verifies my ₹{fee} payment
                screenshot.
              </span>
            </label>

            {error ? (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div>{error}</div>
                  {error.toLowerCase().includes('booked') ||
                  error.toLowerCase().includes('blocked') ? (
                    <Link
                      to="/book"
                      style={{ display: 'inline-block', marginTop: 6, textDecoration: 'underline' }}
                    >
                      Pick another available time slot
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || compressingImg || !paymentScreenshot}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
            >
              <CheckCircle2 size={20} />
              {submitting
                ? 'Submitting Payment & Booking...'
                : !paymentScreenshot
                  ? `Upload Screenshot Above to Confirm (₹${fee})`
                  : `Submit Payment & Book Slot (₹${fee})`}
            </button>
          </form>

          {/* Booking Summary Sidebar */}
          <div className="card card-pad-responsive">
            <span className="pill-badge badge-navy" style={{ marginBottom: 12 }}>
              Booking Summary
            </span>
            <h2 style={{ fontSize: '1.25rem', marginBottom: 18 }}>{courtInfo.courtName}</h2>

            <div style={{ display: 'grid', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CalendarDays size={16} /> Date
                </span>
                <strong style={{ color: 'var(--navy)' }}>{formatReadableDate(slotInfo.date)}</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
                  <Clock size={16} /> {slotCount > 1 ? `Time Slots (${slotCount})` : 'Time Slot'}
                </span>
                <strong style={{ color: 'var(--navy)', textAlign: 'right' }}>
                  {selectedTimes.join(', ')}
                </strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)' }}>Court &amp; Duration</span>
                <strong style={{ color: 'var(--navy)' }}>
                  Court 1 ({slotCount} {slotCount === 1 ? 'Hour' : 'Hours'})
                </strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ color: 'var(--muted)' }}>Payment Mode</span>
                <strong style={{ color: 'var(--navy)' }}>UPI QR (Screenshot Proof)</strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 4,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--navy)' }}>
                  Total Booking Fee
                </span>
                <span style={{ fontWeight: 900, fontSize: '1.5rem', color: 'var(--red)' }}>
                  ₹{fee}
                </span>
              </div>
            </div>

            <div className="alert alert-info" style={{ marginTop: 20 }}>
              <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.84rem' }}>
                <strong>Anti-Fake Slot Protection:</strong> Scan the UPI QR, pay ₹{fee}, and attach
                your payment screenshot. Your slot is reserved immediately for Admin verification.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
