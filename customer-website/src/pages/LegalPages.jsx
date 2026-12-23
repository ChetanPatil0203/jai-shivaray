import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ShieldCheck } from 'lucide-react';
import { useCourt } from '../context/CourtContext';

export function PrivacyPolicyPage() {
  const { courtInfo } = useCourt();
  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <ShieldCheck size={14} />
            Privacy &amp; Data Protection
          </span>
          <h1>Privacy Policy</h1>
          <p>How {courtInfo.courtName} handles your booking information.</p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="card" style={{ padding: 28, display: 'grid', gap: 16 }}>
            <div>
              <h3>1. Information We Collect</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                When you reserve a badminton slot, we collect your Full Name, 10-digit Mobile
                Number, and optional Email address solely to confirm your court slot, prevent double
                bookings, and let you access your bookings through your password-protected account.
              </p>
            </div>
            <div>
              <h3>2. Customer Booking Isolation</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                Public availability views only show whether a time slot is Available, Booked, or
                Blocked. Other players’ names, mobile numbers, or personal details are never
                exposed publicly.
              </p>
            </div>
            <div>
              <h3>3. Pay at Court (No Card/Payment Gateway Storage)</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                This website does not collect credit card numbers, bank details, or online gateway
                credentials. All court fees (₹{courtInfo.pricePerHour}/hour) are settled directly at
                the court via Cash or UPI QR.
              </p>
            </div>
            <div>
              <h3>4. Contact for Privacy Questions</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                Reach us at {courtInfo.contactPhone} or visit {courtInfo.address}.
              </p>
            </div>
            <div>
              <Link to="/book" className="btn btn-primary btn-sm">
                Back to Slot Booking
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function TermsPage() {
  const { courtInfo } = useCourt();
  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <FileText size={14} />
            Court Rules &amp; Booking Terms
          </span>
          <h1>Terms &amp; Conditions</h1>
          <p>Guidelines for playing at {courtInfo.courtName}.</p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="card" style={{ padding: 28, display: 'grid', gap: 16 }}>
            <div>
              <h3>1. Court Hours &amp; Slot Duration</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                The court operates daily from {courtInfo.openingTime} to {courtInfo.closingTime}.
                Each online booking reserves 1 Premium Badminton Court for a 1-hour slot at ₹
                {courtInfo.pricePerHour}/hour.
              </p>
            </div>
            <div>
              <h3>2. Pay at Court Settlement</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                Please arrive 10 minutes before your slot time and settle your ₹
                {courtInfo.pricePerHour} court fee via Cash or Court UPI QR at the desk before
                entering the court.
              </p>
            </div>
            <div>
              <h3>3. Footwear &amp; Court Care</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                Clean non-marking badminton shoes are strongly recommended to preserve the indoor
                wooden court surface. Food and sugary drinks are not allowed inside the playing area.
              </p>
            </div>
            <div>
              <h3>4. Cancellations</h3>
              <p style={{ color: 'var(--muted)', marginTop: 6 }}>
                Upcoming slots can be cancelled anytime before the slot start time from the My
                Bookings page after logging into your account so other players can book the freed
                hour.
              </p>
            </div>
            <div>
              <Link to="/book" className="btn btn-primary btn-sm">
                Book a Slot
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
