import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { formatCurrency } from '../shared/seatLayout.js';
import BusSeatMap from './BusSeatMap.jsx';

export default function BookingView({ busId, settings, onBack, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengers, setPassengers] = useState({});
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [pickupPoint, setPickupPoint] = useState('');
  const [dropPoint, setDropPoint] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBus = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await api.getBusDetail(busId);
      setData(resp);
      setPickupPoint((prev) => prev || resp.bus.pickupPoints?.[0]?.location || resp.bus.origin);
      setDropPoint(
        (prev) =>
          prev ||
          resp.bus.dropPoints?.[resp.bus.dropPoints.length - 1]?.location ||
          resp.bus.destination
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBus();
  }, [busId]);

  const seatLookup = useMemo(() => {
    const map = {};
    data?.layout?.decks?.forEach((d) => {
      d.seats.forEach((s) => {
        map[s.id] = s;
      });
    });
    return map;
  }, [data]);

  const toggleSeat = (seat) => {
    setError('');
    setSelectedSeats((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 8) {
        setError('You can reserve up to 8 seats per booking.');
        return prev;
      }
      return [...prev, seat.id];
    });
    setPassengers((prev) =>
      prev[seat.id] ? prev : { ...prev, [seat.id]: { name: '', age: '', gender: 'Male' } }
    );
  };

  const updatePassenger = (seatId, field, value) => {
    setPassengers((prev) => ({
      ...prev,
      [seatId]: {
        ...(prev[seatId] || { name: '', age: '', gender: 'Male' }),
        [field]: value,
      },
    }));
  };

  const subtotal = selectedSeats.reduce((sum, id) => sum + (seatLookup[id]?.price || 0), 0);
  const taxPercent = Number(settings?.taxPercent) || 0;
  const taxes = Math.round((subtotal * taxPercent) / 100);
  const totalAmount = subtotal + taxes;
  const sym = settings?.currencySymbol || '₹';
  const code = settings?.currencyCode || 'INR';

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (selectedSeats.length === 0) {
      setError('Select at least one seat from the bus cabin map.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const resp = await api.createBooking({
        busId,
        seats: selectedSeats,
        passengers: selectedSeats.map((seatId) => ({
          seat: seatId,
          name: passengers[seatId]?.name?.trim() || contactName.trim(),
          age: passengers[seatId]?.age ? Number(passengers[seatId].age) : '',
          gender: passengers[seatId]?.gender || 'Other',
        })),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        pickupPoint,
        dropPoint,
      });

      const redirectUrl = resp.payment?.redirectUrl;
      if (redirectUrl && /^https?:\/\//i.test(redirectUrl)) {
        // Real external Payment Page API redirect
        window.location.href = redirectUrl;
      } else {
        onNavigate(redirectUrl || `/pay/${resp.booking.id}`);
      }
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        loadBus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="panel" style={{ textAlign: 'center', padding: 56, color: 'var(--ink-muted)' }}>
          Loading live bus seating layout…
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Bus not found.'}</div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 16 }} onClick={onBack}>
          <ArrowLeft size={16} /> Back to Tours
        </button>
      </div>
    );
  }

  const { bus, layout, seatStatus } = data;

  return (
    <div className="container section" style={{ paddingTop: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> All Tour Coaches
        </button>
        <div className="badge badge-success">
          <ShieldCheck size={14} /> Instant Seat Hold · {settings?.holdMinutes || 10} min lock during checkout
        </div>
      </div>

      {/* Route Summary Banner */}
      <div
        className="panel"
        style={{
          marginBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span className="badge badge-neutral mono">{bus.code}</span>
            <span style={{ fontSize: 13, color: 'var(--ink-muted)', fontWeight: 600 }}>
              {bus.busType} · {bus.layoutLabel}
            </span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: 0, letterSpacing: '-0.025em' }}>
            {bus.name}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8, color: 'var(--ink-secondary)', fontSize: 14, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--ink)' }}>
              {bus.origin} <ArrowRight size={14} /> {bus.destination}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={14} /> {bus.departureDate}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={14} /> {bus.departureTime} – {bus.arrivalTime} ({bus.duration})
            </span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="price-from">Available</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 600, color: 'var(--teal)' }}>
            {bus.availableSeats} / {bus.totalSeats}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            From {formatCurrency(bus.minPrice, sym, code)} per seat
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 18 }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="booking-grid">
        {/* Left: Airplane-Style Bus Seat Selector */}
        <section className="panel">
          <div style={{ marginBottom: 18 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 21, margin: '0 0 4px' }}>
              Choose your seats
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Tap available seats inside the coach cabin below. Window &amp; solo seats are marked with exact pricing.
            </p>
          </div>
          <BusSeatMap
            layout={layout}
            seatStatus={seatStatus}
            selectedSeats={selectedSeats}
            onToggleSeat={toggleSeat}
            currencySymbol={sym}
            currencyCode={code}
            mode="booking"
          />
        </section>

        {/* Right: Passenger Form & Fare Summary */}
        <form className="panel" onSubmit={handleCheckout} style={{ position: 'sticky', top: 88 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 21, margin: '0 0 12px' }}>
            Trip &amp; passenger details
          </h2>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)', marginBottom: 8 }}>
              Selected seats ({selectedSeats.length})
            </div>
            {selectedSeats.length === 0 ? (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: '1px dashed var(--border-strong)',
                  background: 'var(--bg)',
                  color: 'var(--ink-muted)',
                  fontSize: 13.5,
                }}
              >
                No seats chosen yet — click seats in the cabin diagram.
              </div>
            ) : (
              <div className="selected-chips">
                {selectedSeats.map((id) => (
                  <span key={id} className="seat-chip">
                    {id} ({formatCurrency(seatLookup[id]?.price, sym, code)})
                    <button
                      type="button"
                      onClick={() => setSelectedSeats((prev) => prev.filter((x) => x !== id))}
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'grid', color: 'inherit' }}
                      aria-label={`Remove seat ${id}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="form-grid-2" style={{ marginBottom: 16 }}>
            <div className="field">
              <label htmlFor="pickup-select">
                <MapPin size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                Boarding point
              </label>
              <select
                id="pickup-select"
                className="select"
                value={pickupPoint}
                onChange={(e) => setPickupPoint(e.target.value)}
              >
                {(bus.pickupPoints || []).map((pt) => (
                  <option key={pt.location} value={pt.location}>
                    {pt.time} — {pt.location}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="drop-select">
                <MapPin size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                Drop-off point
              </label>
              <select
                id="drop-select"
                className="select"
                value={dropPoint}
                onChange={(e) => setDropPoint(e.target.value)}
              >
                {(bus.dropPoints || []).map((pt) => (
                  <option key={pt.location} value={pt.location}>
                    {pt.time} — {pt.location}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedSeats.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Passenger manifest
              </div>
              {selectedSeats.map((seatId) => (
                <div key={seatId} className="passenger-card">
                  <div className="field">
                    <label>Seat</label>
                    <div
                      className="mono"
                      style={{
                        padding: '9px 8px',
                        borderRadius: 8,
                        background: 'var(--amber-soft)',
                        color: '#92400e',
                        fontWeight: 600,
                        textAlign: 'center',
                        fontSize: 13,
                      }}
                    >
                      {seatId}
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor={`pax-name-${seatId}`}>Full name</label>
                    <input
                      id={`pax-name-${seatId}`}
                      className="input"
                      placeholder="Same as ID"
                      value={passengers[seatId]?.name || ''}
                      onChange={(e) => updatePassenger(seatId, 'name', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`pax-age-${seatId}`}>Age</label>
                    <input
                      id={`pax-age-${seatId}`}
                      type="number"
                      min="1"
                      max="110"
                      className="input"
                      placeholder="28"
                      value={passengers[seatId]?.age || ''}
                      onChange={(e) => updatePassenger(seatId, 'age', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`pax-gender-${seatId}`}>Gender</label>
                    <select
                      id={`pax-gender-${seatId}`}
                      className="select"
                      value={passengers[seatId]?.gender || 'Male'}
                      onChange={(e) => updatePassenger(seatId, 'gender', e.target.value)}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              Contact &amp; e-ticket delivery
            </div>
            <div className="field">
              <label htmlFor="contact-name">Primary contact name *</label>
              <input
                id="contact-name"
                className="input"
                required
                placeholder="e.g. Rohan Sharma"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="contact-email">Email *</label>
                <input
                  id="contact-email"
                  type="email"
                  className="input"
                  required
                  placeholder="rohan@example.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="contact-phone">Mobile number *</label>
                <input
                  id="contact-phone"
                  type="tel"
                  className="input"
                  required
                  placeholder="+91 98201 00000"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="summary-list">
            <div className="summary-row">
              <span style={{ color: 'var(--ink-secondary)' }}>
                Base fare ({selectedSeats.length} {selectedSeats.length === 1 ? 'seat' : 'seats'})
              </span>
              <span className="mono">{formatCurrency(subtotal, sym, code)}</span>
            </div>
            <div className="summary-row">
              <span style={{ color: 'var(--ink-secondary)' }}>GST / Service tax ({taxPercent}%)</span>
              <span className="mono">{formatCurrency(taxes, sym, code)}</span>
            </div>
            <div className="summary-row total">
              <span>Total payable</span>
              <span className="mono">{formatCurrency(totalAmount, sym, code)}</span>
            </div>
          </div>

          <button
            id="proceed-to-payment-btn"
            type="submit"
            className="btn btn-primary btn-lg btn-full"
            disabled={submitting || selectedSeats.length === 0}
          >
            <CreditCard size={18} />
            {submitting
              ? 'Connecting to payment gateway…'
              : `Proceed to Pay ${selectedSeats.length ? formatCurrency(totalAmount, sym, code) : ''}`}
          </button>

          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--ink-muted)', textAlign: 'center', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
            <Lock size={12} />
            Gateway: <strong style={{ color: 'var(--ink-secondary)' }}>{settings?.paymentProviderName || 'Sandbox Checkout'}</strong>
          </div>
        </form>
      </div>
    </div>
  );
}
