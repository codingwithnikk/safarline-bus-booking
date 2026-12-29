import { AlertCircle, ArrowRight, CheckCircle2, Clock, Printer, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatCurrency } from '../shared/seatLayout.js';
import TicketQR from './TicketQR.jsx';

export default function TicketView({ initialQuery = '', onNavigate }) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialQuery));
  const [error, setError] = useState('');

  const fetchTicket = async (q) => {
    const clean = String(q || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const resp = await api.lookupBooking(clean);
      setResult(resp);
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      fetchTicket(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchTicket(query);
  };

  const booking = result?.booking;
  const bus = result?.bus;
  const settings = result?.settings;
  const sym = settings?.currencySymbol || '₹';
  const code = settings?.currencyCode || 'INR';

  const statusMeta = {
    confirmed: { label: 'Confirmed', cls: 'badge-success', icon: <CheckCircle2 size={14} /> },
    pending_payment: { label: 'Pending Payment', cls: 'badge-warning', icon: <Clock size={14} /> },
    payment_failed: { label: 'Payment Failed', cls: 'badge-danger', icon: <XCircle size={14} /> },
    cancelled: { label: 'Cancelled', cls: 'badge-neutral', icon: <XCircle size={14} /> },
    expired: { label: 'Hold Expired', cls: 'badge-neutral', icon: <Clock size={14} /> },
  };

  return (
    <div className="container section">
      <div className="no-print" style={{ maxWidth: 640, margin: '0 auto 30px', textAlign: 'center' }}>
        <h1 className="section-title" style={{ marginBottom: 6 }}>
          Manage &amp; print your e-ticket
        </h1>
        <p className="section-sub" style={{ marginBottom: 18 }}>
          Enter your PNR number (for example <span className="mono">SF84219</span>) to view boarding details and QR pass.
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10 }}>
          <input
            id="ticket-lookup-input"
            className="input mono"
            placeholder="Enter PNR (e.g. SF84219)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={16} /> Find Ticket
          </button>
        </form>
      </div>

      {error && (
        <div className="alert alert-error" style={{ maxWidth: 640, margin: '0 auto 20px' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
          Looking up reservation…
        </div>
      )}

      {booking && (
        <div>
          <div className="boarding-pass">
            <div className="bp-main">
              <div className="bp-header">
                <div>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)', fontWeight: 700 }}>
                    {settings?.brandName || 'SafarLine'} Coach Boarding Pass
                  </div>
                  <div className="mono" style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>
                    PNR {booking.pnr}
                  </div>
                </div>
                <span className={`badge ${statusMeta[booking.status]?.cls || 'badge-neutral'}`}>
                  {statusMeta[booking.status]?.icon}
                  {statusMeta[booking.status]?.label || booking.status}
                </span>
              </div>

              <div className="bp-route">
                <div>
                  <div className="bp-city">{bus?.origin || 'Origin'}</div>
                  <div className="mono" style={{ fontSize: 14, color: 'var(--ink-secondary)' }}>
                    {bus?.departureTime || '--:--'}
                  </div>
                </div>
                <ArrowRight size={22} color="var(--brand)" />
                <div>
                  <div className="bp-city">{bus?.destination || 'Destination'}</div>
                  <div className="mono" style={{ fontSize: 14, color: 'var(--ink-secondary)' }}>
                    {bus?.arrivalTime || '--:--'}
                  </div>
                </div>
              </div>

              <div className="bp-meta-grid">
                <div>
                  <div className="bp-label">Travel Date</div>
                  <div className="bp-value mono">{bus?.departureDate || '—'}</div>
                </div>
                <div>
                  <div className="bp-label">Coach</div>
                  <div className="bp-value">{bus?.name || '—'}</div>
                </div>
                <div>
                  <div className="bp-label">Seats</div>
                  <div className="bp-value mono" style={{ color: 'var(--brand)' }}>
                    {booking.seats.join(', ')}
                  </div>
                </div>
                <div>
                  <div className="bp-label">Boarding Point</div>
                  <div className="bp-value" style={{ fontSize: 13 }}>{booking.pickupPoint}</div>
                </div>
                <div>
                  <div className="bp-label">Drop Point</div>
                  <div className="bp-value" style={{ fontSize: 13 }}>{booking.dropPoint}</div>
                </div>
                <div>
                  <div className="bp-label">Total Paid</div>
                  <div className="bp-value mono">
                    {formatCurrency(booking.totalAmount, sym, code)}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div className="bp-label" style={{ marginBottom: 8 }}>Passengers</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {(booking.passengers || []).map((p) => (
                    <div
                      key={p.seat}
                      style={{
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '6px 12px',
                        fontSize: 13,
                      }}
                    >
                      <strong className="mono" style={{ color: 'var(--teal)' }}>{p.seat}</strong> ·{' '}
                      {p.name}
                      {p.age ? `, ${p.age}` : ''} ({p.gender})
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bp-stub">
              <div style={{ width: '100%' }}>
                <div className="bp-label">Scan at Boarding</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                  {bus?.code || 'COACH'}
                </div>
              </div>

              <TicketQR value={`${booking.pnr}:${booking.seats.join('-')}`} size={130} />

              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                Ref: <span className="mono">{booking.paymentRef || 'Pending'}</span>
              </div>

              <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                {booking.status === 'pending_payment' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-full btn-sm"
                    onClick={() => onNavigate(`/pay/${booking.id}`)}
                  >
                    Complete Payment
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-dark btn-full btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={15} /> Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
