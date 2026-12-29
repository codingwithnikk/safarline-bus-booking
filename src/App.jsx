import {
  ArrowRight,
  Bus,
  Calendar,
  Compass,
  MapPin,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from './api.js';
import AdminPortal from './components/AdminPortal.jsx';
import BookingView from './components/BookingView.jsx';
import PaymentSandbox from './components/PaymentSandbox.jsx';
import TicketView from './components/TicketView.jsx';
import { formatCurrency } from './shared/seatLayout.js';

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';
const BASE = import.meta.env.BASE_URL || '/';

function getCurrentPath() {
  if (IS_DEMO) {
    return window.location.hash.replace(/^#/, '') || '/';
  }
  return window.location.pathname;
}

function parseRoute(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/admin') return { page: 'admin' };
  if (clean === '/tickets') return { page: 'ticket', query: '' };
  if (clean.startsWith('/ticket/')) return { page: 'ticket', query: decodeURIComponent(clean.slice(8)) };
  if (clean.startsWith('/book/')) return { page: 'book', busId: decodeURIComponent(clean.slice(6)) };
  if (clean.startsWith('/pay/')) return { page: 'pay', bookingId: decodeURIComponent(clean.slice(5)) };
  if (clean.startsWith('/booking/') && clean.endsWith('/status')) {
    const id = clean.split('/')[2];
    return { page: 'ticket', query: decodeURIComponent(id) };
  }
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(getCurrentPath()));
  const [settings, setSettings] = useState({
    brandName: 'SafarLine',
    tagline: 'Curated Tour & Coach Reservations',
    currencySymbol: '₹',
    currencyCode: 'INR',
    taxPercent: 5,
    holdMinutes: 10,
    paymentProviderName: 'SafarLine Sandbox Checkout',
  });

  const [buses, setBuses] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingBuses, setLoadingBuses] = useState(true);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [layoutFilter, setLayoutFilter] = useState('all');

  const navigate = (to) => {
    if (IS_DEMO) {
      window.location.hash = to;
    } else if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(parseRoute(to));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchSettings = () => {
    api
      .getPublicSettings()
      .then((res) => setSettings(res))
      .catch(() => {});
  };

  const fetchBuses = (overrides = {}) => {
    setLoadingBuses(true);
    api
      .getBuses({
        origin: overrides.origin ?? origin,
        destination: overrides.destination ?? destination,
        date: overrides.date ?? date,
        layout: overrides.layout ?? layoutFilter,
      })
      .then((res) => {
        setBuses(res.buses || []);
        if (res.routes?.length) setCities(res.routes);
      })
      .finally(() => setLoadingBuses(false));
  };

  useEffect(() => {
    fetchSettings();
    fetchBuses({});
    const onPop = () => setRoute(parseRoute(getCurrentPath()));
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  useEffect(() => {
    if (route.page === 'home') {
      fetchBuses({});
    }
  }, [route.page]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBuses({ origin, destination, date, layout: layoutFilter });
    document.getElementById('tours-listing')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleClearFilters = () => {
    setOrigin('');
    setDestination('');
    setDate('');
    setLayoutFilter('all');
    fetchBuses({ origin: '', destination: '', date: '', layout: 'all' });
  };

  const sym = settings.currencySymbol || '₹';
  const code = settings.currencyCode || 'INR';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Site Header */}
      <header className="site-header">
        <div className="container nav-inner">
          <button type="button" className="brand-mark" onClick={() => navigate('/')}>
            <span className="brand-logo-box">
              <Bus size={20} />
            </span>
            <span>
              <div className="brand-text-name">{settings.brandName}</div>
              <div className="brand-text-sub">{settings.tagline}</div>
            </span>
          </button>

          <nav className="nav-links" aria-label="Main navigation">
            <button
              type="button"
              className={`nav-link ${route.page === 'home' ? 'active' : ''}`}
              onClick={() => navigate('/')}
            >
              <Compass size={16} /> Explore Tours
            </button>
            <button
              type="button"
              className={`nav-link ${route.page === 'ticket' ? 'active' : ''}`}
              onClick={() => navigate('/tickets')}
            >
              <Ticket size={16} /> My Ticket
            </button>
            <button
              id="nav-admin-btn"
              type="button"
              className={`nav-link nav-link-admin ${route.page === 'admin' ? 'active' : ''}`}
              onClick={() => navigate('/admin')}
            >
              <Shield size={15} /> Admin Portal
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div style={{ flex: 1 }}>
        {route.page === 'home' && (
          <>
            {/* Editorial Hero */}
            <section className="hero">
              <img
                className="hero-bg"
                src={`${BASE}images/hero-coach.jpg`}
                alt="Luxury touring coach on scenic coastal highway"
              />
              <div className="hero-scrim" />
              <div className="container hero-content">
                <div className="hero-copy">
                  <h1 className="hero-title">
                    Pick your exact seat on every scenic tour.
                  </h1>
                  <p className="hero-subtitle">
                    Interactive airplane-style cabin maps for luxury executive coaches, 2+1 pushback liners, and dual-deck AC sleepers. Instant booking confirmation and printable boarding passes.
                  </p>
                </div>

                <form className="search-panel" onSubmit={handleSearch}>
                  <div className="field">
                    <label htmlFor="search-origin">From city</label>
                    <input
                      id="search-origin"
                      className="input"
                      list="city-options"
                      placeholder="Any origin"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="search-destination">To destination</label>
                    <input
                      id="search-destination"
                      className="input"
                      list="city-options"
                      placeholder="Any destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="search-date">Travel date</label>
                    <input
                      id="search-date"
                      type="date"
                      className="input mono"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="search-layout">Cabin style</label>
                    <select
                      id="search-layout"
                      className="select"
                      value={layoutFilter}
                      onChange={(e) => setLayoutFilter(e.target.value)}
                    >
                      <option value="all">All Coaches</option>
                      <option value="2+1">2+1 Luxury</option>
                      <option value="2+2">2+2 Seater</option>
                      <option value="sleeper">AC Sleeper</option>
                      <option value="mini">Mini Coach</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary btn-lg" style={{ height: 44 }}>
                    <Search size={17} /> Search Buses
                  </button>
                  <datalist id="city-options">
                    {cities.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </form>

                <div className="search-stats-strip">
                  <span className="search-stat">
                    <ShieldCheck size={16} color="#5eead4" /> Real-time seat locking
                  </span>
                  <span className="search-stat">
                    <Sparkles size={16} color="#fcd34d" /> Visual window &amp; berth picker
                  </span>
                  <span className="search-stat">
                    <Ticket size={16} color="#fda4af" /> QR boarding pass e-tickets
                  </span>
                </div>
              </div>
            </section>

            {/* Available Tours List */}
            <section id="tours-listing" className="container section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Upcoming tour departures</h2>
                  <p className="section-sub">
                    {buses.length} {buses.length === 1 ? 'coach' : 'coaches'} available with live seat maps
                  </p>
                </div>

                <div className="filter-tabs" role="tablist" aria-label="Filter by coach layout">
                  {[
                    ['all', 'All Layouts'],
                    ['2+1', '2+1 Luxury'],
                    ['2+2', '2+2 Seater'],
                    ['sleeper', 'Dual-Deck Sleeper'],
                    ['mini', 'Mini Coach'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`filter-tab ${layoutFilter === val ? 'active' : ''}`}
                      onClick={() => {
                        setLayoutFilter(val);
                        fetchBuses({ layout: val });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingBuses ? (
                <div className="panel" style={{ textAlign: 'center', padding: 50, color: 'var(--ink-muted)' }}>
                  Loading available tour coaches…
                </div>
              ) : buses.length === 0 ? (
                <div className="panel" style={{ textAlign: 'center', padding: 52 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8 }}>
                    No tours matched your search
                  </div>
                  <p style={{ color: 'var(--ink-secondary)', margin: '0 0 18px' }}>
                    Try clearing a filter or ask the admin to add a new coach route.
                  </p>
                  <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                    Show all tours
                  </button>
                </div>
              ) : (
                <div className="bus-list">
                  {buses.map((bus) => (
                    <article key={bus.id} className="bus-card">
                      <div className="bus-card-media">
                        <img src={bus.image || `${BASE}images/hero-coach.jpg`} alt={`${bus.name} tour bus`} />
                        <span className="bus-code-tag">{bus.code}</span>
                      </div>

                      <div className="bus-card-body">
                        <div>
                          <div className="bus-title-row">
                            <h3 className="bus-name">{bus.name}</h3>
                            <span className="badge badge-neutral">{bus.layoutLabel}</span>
                          </div>
                          <div className="bus-meta" style={{ marginTop: 4 }}>
                            <span>{bus.busType}</span>
                            <span>·</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Calendar size={13} /> {bus.departureDate}
                            </span>
                            <span>·</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--amber)' }}>
                              <Star size={13} fill="currentColor" /> {bus.rating}
                            </span>
                          </div>
                        </div>

                        <div className="route-timeline">
                          <div>
                            <div className="time-block-time">{bus.departureTime}</div>
                            <div className="time-block-city">{bus.origin}</div>
                          </div>
                          <div className="timeline-track">
                            <span className="timeline-duration">{bus.duration}</span>
                            <div className="timeline-line" />
                            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Direct Tour Coach</span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="time-block-time">{bus.arrivalTime}</div>
                            <div className="time-block-city">{bus.destination}</div>
                          </div>
                        </div>

                        <div className="amenities-row">
                          {(bus.amenities || []).slice(0, 5).map((a) => (
                            <span key={a} className="amenity-chip">
                              {a}
                            </span>
                          ))}
                          <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 4 }}>
                            <MapPin size={12} style={{ verticalAlign: '-1px', marginRight: 2 }} />
                            {bus.pickupPoints?.length || 1} pickup stops
                          </span>
                        </div>
                      </div>

                      <div className="bus-card-cta">
                        <div>
                          <div className="price-from">Starting from</div>
                          <div className="price-value">{formatCurrency(bus.minPrice, sym, code)}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>per seat</div>
                        </div>

                        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                          <div className={`seats-left ${bus.availableSeats <= 6 ? 'low' : ''}`}>
                            {bus.availableSeats} of {bus.totalSeats} seats open
                          </div>
                          <button
                            id={`select-seats-${bus.id}`}
                            type="button"
                            className="btn btn-primary btn-full"
                            onClick={() => navigate(`/book/${bus.id}`)}
                            disabled={bus.availableSeats === 0}
                          >
                            {bus.availableSeats === 0 ? 'Sold Out' : 'Select Seats'}
                            {bus.availableSeats > 0 && <ArrowRight size={15} />}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Cabin Craft Highlight Band */}
            <section className="container section" style={{ paddingTop: 12 }}>
              <div className="cabin-feature-band">
                <div className="cabin-feature-media">
                  <img
                    src={`${BASE}images/coach-interior.jpg`}
                    alt="Luxury 2+1 reclining tour coach cabin interior"
                  />
                </div>
                <div className="cabin-feature-text">
                  <h2 className="section-title" style={{ marginBottom: 12 }}>
                    Built for operators and travelers alike.
                  </h2>
                  <p style={{ color: 'var(--ink-secondary)', marginBottom: 20 }}>
                    Every bus added in the Admin Portal automatically generates an interactive cabin seat map matching your exact seat capacity — whether it’s an 18-seat hill traveller, 30-seat 2+1 Volvo, 40-seat executive seater, or dual-deck sleeper. Plug in your live Payment Page API whenever you’re ready.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-dark" onClick={() => navigate('/admin')}>
                      <Shield size={16} /> Open Admin Portal
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/tickets')}>
                      <Ticket size={16} /> Sample E-Ticket (SF84219)
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {route.page === 'book' && (
          <BookingView
            busId={route.busId}
            settings={settings}
            onBack={() => navigate('/')}
            onNavigate={navigate}
          />
        )}

        {route.page === 'pay' && (
          <PaymentSandbox bookingId={route.bookingId} onNavigate={navigate} />
        )}

        {route.page === 'ticket' && (
          <TicketView initialQuery={route.query} onNavigate={navigate} />
        )}

        {route.page === 'admin' && (
          <AdminPortal settings={settings} onSettingsUpdated={fetchSettings} />
        )}
      </div>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: 'var(--ink)' }}>
              {settings.brandName}
            </strong>{' '}
            · {settings.tagline}
          </div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <span>Support: {settings.supportEmail}</span>
            <span className="mono">{settings.supportPhone}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
