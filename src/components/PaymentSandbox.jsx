import { AlertCircle, Building2, CheckCircle2, CreditCard, Lock, Smartphone, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatCurrency } from '../shared/seatLayout.js';

export default function PaymentSandbox({ bookingId, onNavigate }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('UPI');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getBooking(bookingId)
      .then((res) => setInfo(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const submitOutcome = async (outcome) => {
    setProcessing(true);
    setError('');
    try {
      await api.completeSandboxPayment({ bookingId, outcome, method });
      onNavigate(`/ticket/${info.booking.pnr}`);
    } catch (err) {
      setError(err.message);
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', padding: 60 }}>
        Initializing secure payment session…
      </div>
    );
  }

  if (!info?.booking) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Payment session not found.'}</div>
      </div>
    );
  }

  const { booking, bus, settings } = info;
  const sym = settings?.currencySymbol || '₹';
  const code = settings?.currencyCode || 'INR';

  if (booking.status === 'confirmed') {
    return (
      <div className="payment-shell">
        <div className="payment-head">
          <div>
            <div style={{ fontSize: 12, opacity: 0.72, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Payment Complete
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
              Booking {booking.pnr} is already paid
            </div>
          </div>
          <CheckCircle2 size={28} color="#4ade80" />
        </div>
        <div style={{ padding: 28, textAlign: 'center' }}>
          <button type="button" className="btn btn-teal btn-lg" onClick={() => onNavigate(`/ticket/${booking.pnr}`)}>
            View Boarding Pass E-Ticket
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="payment-shell">
        <div className="payment-head">
          <div>
            <div style={{ fontSize: 11.5, opacity: 0.75, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <Lock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              Hosted Payment Page · Sandbox Mode
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 23, marginTop: 4 }}>
              {bus ? `${bus.origin} → ${bus.destination}` : 'Tour Bus Booking'}
            </div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>
              PNR <span className="mono">{booking.pnr}</span> · Seats:{' '}
              <span className="mono">{booking.seats.join(', ')}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11.5, opacity: 0.75 }}>Amount Due</div>
            <div className="mono" style={{ fontSize: 26, fontWeight: 700 }}>
              {formatCurrency(booking.totalAmount, sym, code)}
            </div>
          </div>
        </div>

        <div style={{ padding: '24px 28px 28px' }}>
          <div className="alert alert-info" style={{ marginBottom: 18 }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Test Checkout Mode:</strong> Your real Payment Page API is not attached yet, so this built-in checkout simulates payment callbacks. You can connect your live API endpoint &amp; secret key under <strong>Admin → Payment Gateway</strong>.
            </div>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
            Select payment method
          </div>
          <div className="payment-methods">
            <button
              type="button"
              className={`pm-btn ${method === 'UPI' ? 'active' : ''}`}
              onClick={() => setMethod('UPI')}
            >
              <Smartphone size={20} /> UPI / QR
            </button>
            <button
              type="button"
              className={`pm-btn ${method === 'Card' ? 'active' : ''}`}
              onClick={() => setMethod('Card')}
            >
              <CreditCard size={20} /> Card
            </button>
            <button
              type="button"
              className={`pm-btn ${method === 'Netbanking' ? 'active' : ''}`}
              onClick={() => setMethod('Netbanking')}
            >
              <Building2 size={20} /> Netbanking
            </button>
          </div>

          <div
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 16,
              marginBottom: 20,
              fontSize: 13.5,
              color: 'var(--ink-secondary)',
            }}
          >
            {method === 'UPI' && (
              <div>
                Simulated UPI VPA: <strong className="mono" style={{ color: 'var(--ink)' }}>traveler@okaxis</strong> — Click <em>Pay {formatCurrency(booking.totalAmount, sym, code)} &amp; Confirm Seats</em> below to simulate instant settlement.
              </div>
            )}
            {method === 'Card' && (
              <div>
                Test Card: <strong className="mono" style={{ color: 'var(--ink)' }}>4111 •••• •••• 1111</strong> · Exp 12/30 · CVV 123
              </div>
            )}
            {method === 'Netbanking' && (
              <div>
                Simulated Bank: <strong style={{ color: 'var(--ink)' }}>Demo Test Bank · Instant IMPS</strong>
              </div>
            )}
          </div>

          <button
            id="sandbox-pay-success-btn"
            type="button"
            className="btn btn-teal btn-lg btn-full"
            disabled={processing}
            onClick={() => submitOutcome('success')}
          >
            <CheckCircle2 size={18} />
            {processing
              ? 'Confirming payment…'
              : `Pay ${formatCurrency(booking.totalAmount, sym, code)} & Confirm Seats`}
          </button>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button
              type="button"
              className="btn btn-danger btn-full"
              disabled={processing}
              onClick={() => submitOutcome('failed')}
            >
              <XCircle size={16} /> Simulate Failed Payment
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              disabled={processing}
              onClick={() => submitOutcome('cancel')}
            >
              Cancel &amp; Release Seats
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
