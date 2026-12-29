import {
  AlertCircle,
  Ban,
  Bus,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, setAdminToken } from '../api.js';
import { formatCurrency, generateBusLayout, LAYOUT_TEMPLATES } from '../shared/seatLayout.js';
import BusSeatMap from './BusSeatMap.jsx';

const AMENITY_OPTIONS = [
  'Wi-Fi',
  'Charging Ports',
  'Water Bottle',
  'Blanket',
  'Live GPS',
  'Recliner',
  'Reading Light',
  'Washroom',
];

const IMAGE_PRESETS = [
  { label: 'Coastal Luxury Coach', url: '/images/hero-coach.jpg' },
  { label: 'Mountain Highway', url: '/images/mountain-route.jpg' },
  { label: 'Heritage Palace Route', url: '/images/heritage-route.jpg' },
  { label: 'Executive Cabin Interior', url: '/images/coach-interior.jpg' },
];

function emptyBusDraft() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return {
    code: '',
    name: '',
    operator: 'SafarLine Signature',
    busType: 'AC Executive Coach',
    origin: '',
    destination: '',
    departureDate: d.toISOString().slice(0, 10),
    departureTime: '20:00',
    arrivalTime: '06:30',
    duration: '10h 30m',
    layoutType: '2+2',
    seatCapacity: 36,
    basePrice: 1200,
    windowSurcharge: 100,
    upperDeckDiscount: 150,
    amenities: ['Charging Ports', 'Water Bottle', 'Live GPS', 'Recliner'],
    pickupPointsText: '20:00 | Central Bus Terminal',
    dropPointsText: '06:30 | Destination City Center',
    image: '/images/hero-coach.jpg',
    active: true,
    featured: false,
  };
}

function parsePoints(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [time, ...rest] = line.split('|');
      return rest.length > 0
        ? { time: time.trim(), location: rest.join('|').trim() }
        : { time: '00:00', location: line };
    });
}

function formatPoints(points = []) {
  return points.map((p) => `${p.time} | ${p.location}`).join('\n');
}

export default function AdminPortal({ settings, onSettingsUpdated }) {
  const [admin, setAdmin] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState('admin@safarline.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilter, setBookingFilter] = useState('all');

  const [busModalOpen, setBusModalOpen] = useState(false);
  const [editingBusId, setEditingBusId] = useState(null);
  const [busDraft, setBusDraft] = useState(emptyBusDraft());
  const [savingBus, setSavingBus] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const [inspectBusId, setInspectBusId] = useState(null);
  const [inspectData, setInspectData] = useState(null);
  const [selectedSeatInfo, setSelectedSeatInfo] = useState(null);

  const [paymentData, setPaymentData] = useState(null);
  const [paymentDraft, setPaymentDraft] = useState({});
  const [savingPayment, setSavingPayment] = useState(false);
  const [testWebhookBooking, setTestWebhookBooking] = useState('');
  const [webhookTestResult, setWebhookTestResult] = useState('');

  const [settingsDraft, setSettingsDraft] = useState(settings || {});
  const [savingSettings, setSavingSettings] = useState(false);

  const sym = settings?.currencySymbol || '₹';
  const code = settings?.currencyCode || 'INR';

  const showNotice = (type, text) => {
    setBanner({ type, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    setSettingsDraft(settings || {});
  }, [settings]);

  useEffect(() => {
    if (!getAdminToken()) {
      // Try cookie-based session
      api
        .adminMe()
        .then((res) => setAdmin(res.admin))
        .catch(() => setAdmin(null))
        .finally(() => setAuthChecked(true));
    } else {
      api
        .adminMe()
        .then((res) => setAdmin(res.admin))
        .catch(() => {
          setAdminToken('');
          setAdmin(null);
        })
        .finally(() => setAuthChecked(true));
    }
  }, []);

  const refreshOverview = async () => {
    const res = await api.adminOverview();
    setOverview(res);
  };

  const refreshBookings = async (q = bookingSearch, status = bookingFilter) => {
    const res = await api.adminBookings({ q, status });
    setBookings(res.bookings || []);
  };

  const refreshPaymentConfig = async () => {
    const res = await api.adminGetPaymentConfig();
    setPaymentData(res);
    setPaymentDraft({
      mode: res.config.mode,
      providerName: res.config.providerName,
      apiUrl: res.config.apiUrl,
      httpMethod: res.config.httpMethod,
      authHeaderName: res.config.authHeaderName,
      authScheme: res.config.authScheme,
      apiKey: '',
      webhookSecret: '',
      checkoutUrlPath: res.config.checkoutUrlPath,
      transactionIdPath: res.config.transactionIdPath,
      payloadTemplate: res.config.payloadTemplate,
    });
  };

  useEffect(() => {
    if (!admin) return;
    refreshOverview().catch(() => {});
    refreshBookings().catch(() => {});
    refreshPaymentConfig().catch(() => {});
  }, [admin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await api.adminLogin(loginEmail, loginPassword);
      setAdminToken(res.token);
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api.adminLogout().catch(() => {});
    setAdminToken('');
    setAdmin(null);
  };

  const openAddBus = () => {
    setEditingBusId(null);
    setBusDraft(emptyBusDraft());
    setBusModalOpen(true);
  };

  const openEditBus = (bus) => {
    setEditingBusId(bus.id);
    setBusDraft({
      code: bus.code || '',
      name: bus.name || '',
      operator: bus.operator || '',
      busType: bus.busType || '',
      origin: bus.origin || '',
      destination: bus.destination || '',
      departureDate: bus.departureDate || '',
      departureTime: bus.departureTime || '20:00',
      arrivalTime: bus.arrivalTime || '06:30',
      duration: bus.duration || '10h',
      layoutType: bus.layoutType || '2+2',
      seatCapacity: bus.seatCapacity || 36,
      basePrice: bus.basePrice || 1000,
      windowSurcharge: bus.windowSurcharge || 0,
      upperDeckDiscount: bus.upperDeckDiscount || 0,
      amenities: bus.amenities || [],
      pickupPointsText: formatPoints(bus.pickupPoints),
      dropPointsText: formatPoints(bus.dropPoints),
      image: bus.image || '/images/hero-coach.jpg',
      active: bus.active !== false,
      featured: Boolean(bus.featured),
    });
    setBusModalOpen(true);
  };

  const previewLayout = useMemo(
    () =>
      generateBusLayout({
        layoutType: busDraft.layoutType,
        seatCapacity: busDraft.seatCapacity,
        basePrice: busDraft.basePrice,
        windowSurcharge: busDraft.windowSurcharge,
        upperDeckDiscount: busDraft.upperDeckDiscount,
      }),
    [
      busDraft.layoutType,
      busDraft.seatCapacity,
      busDraft.basePrice,
      busDraft.windowSurcharge,
      busDraft.upperDeckDiscount,
    ]
  );

  const handleSaveBus = async (e) => {
    e.preventDefault();
    setSavingBus(true);
    try {
      const payload = {
        ...busDraft,
        seatCapacity: Number(busDraft.seatCapacity),
        basePrice: Number(busDraft.basePrice),
        windowSurcharge: Number(busDraft.windowSurcharge) || 0,
        upperDeckDiscount: Number(busDraft.upperDeckDiscount) || 0,
        pickupPoints: parsePoints(busDraft.pickupPointsText),
        dropPoints: parsePoints(busDraft.dropPointsText),
      };
      if (editingBusId) {
        await api.adminUpdateBus(editingBusId, payload);
        showNotice('success', `Updated coach "${payload.name}".`);
      } else {
        await api.adminCreateBus(payload);
        showNotice('success', `Added new coach "${payload.name}" with ${payload.seatCapacity} seats.`);
      }
      setBusModalOpen(false);
      await refreshOverview();
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setSavingBus(false);
    }
  };

  const handleDeleteBus = async (bus) => {
    if (!window.confirm(`Delete "${bus.name}" (${bus.code}) from the fleet?`)) return;
    try {
      await api.adminDeleteBus(bus.id);
      showNotice('success', `Removed ${bus.name} from fleet.`);
      await refreshOverview();
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  const openInspector = async (busId) => {
    setInspectBusId(busId);
    setSelectedSeatInfo(null);
    const res = await api.adminBusManifest(busId);
    setInspectData(res);
  };

  const handleInspectorSeatClick = async (seat, state, pax) => {
    if (state === 'booked' || state === 'held') {
      setSelectedSeatInfo({ seat, state, pax });
      return;
    }
    const res = await api.adminToggleBlockSeat(inspectBusId, seat.id);
    setInspectData((prev) => ({
      ...prev,
      seatStatus: { ...prev.seatStatus, blockedSeats: res.blockedSeats },
    }));
    setSelectedSeatInfo({
      seat,
      state: res.blockedSeats.includes(seat.id) ? 'blocked' : 'available',
      pax: null,
    });
    refreshOverview().catch(() => {});
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      await api.adminUpdateBookingStatus(bookingId, status);
      showNotice('success', `Booking marked as ${status}.`);
      await Promise.all([refreshBookings(), refreshOverview()]);
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['PNR', 'Bus', 'Route', 'Seats', 'Passenger', 'Email', 'Phone', 'Total', 'Status', 'Payment Ref'];
    const rows = bookings.map((b) => [
      b.pnr,
      b.bus?.code || '',
      b.bus ? `${b.bus.origin} -> ${b.bus.destination}` : '',
      (b.seats || []).join(' '),
      b.contactName,
      b.contactEmail,
      b.contactPhone,
      b.totalAmount,
      b.status,
      b.paymentRef || '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safarline-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePaymentConfig = async (e) => {
    e.preventDefault();
    setSavingPayment(true);
    try {
      await api.adminSavePaymentConfig(paymentDraft);
      await refreshPaymentConfig();
      onSettingsUpdated?.();
      showNotice('success', 'Payment gateway settings saved securely.');
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setSavingPayment(false);
    }
  };

  const handleTestWebhook = async () => {
    setWebhookTestResult('');
    try {
      const target = testWebhookBooking.trim() || bookings[0]?.pnr;
      if (!target) {
        setWebhookTestResult('Create at least one booking first or enter a PNR.');
        return;
      }
      const res = await api.adminTestWebhook(target, 'paid');
      setWebhookTestResult(`Webhook succeeded: ${JSON.stringify(res)}`);
      await Promise.all([refreshPaymentConfig(), refreshBookings(), refreshOverview()]);
    } catch (err) {
      setWebhookTestResult(`Webhook error: ${err.message}`);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.adminSaveSettings(settingsDraft);
      onSettingsUpdated?.();
      showNotice('success', 'Brand & currency settings updated.');
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const copyText = (value) => {
    navigator.clipboard?.writeText(value);
    showNotice('info', `Copied to clipboard: ${value}`);
  };

  if (!authChecked) {
    return (
      <div className="container section" style={{ textAlign: 'center', padding: 60 }}>
        Checking admin session…
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="container section">
        <div
          className="panel"
          style={{ maxWidth: 460, margin: '28px auto', padding: 32, boxShadow: 'var(--shadow-md)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div className="brand-logo-box" style={{ background: 'var(--brand)' }}>
              <Lock size={18} />
            </div>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: 0 }}>
                Admin Console
              </h1>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Manage buses, seat layouts, bookings &amp; payment API
              </div>
            </div>
          </div>

          <div className="alert alert-info" style={{ margin: '18px 0' }}>
            <div style={{ fontSize: 12.5 }}>
              <strong>Default Demo Login:</strong><br />
              Email: <span className="mono">admin@safarline.com</span><br />
              Password: <span className="mono">Admin@123</span>
            </div>
          </div>

          {loginError && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="admin-email">Admin email</label>
              <input
                id="admin-email"
                type="email"
                className="input"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                className="input"
                required
                placeholder="Enter admin password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <button id="admin-login-btn" type="submit" className="btn btn-dark btn-lg btn-full" disabled={loggingIn}>
              {loggingIn ? 'Signing in…' : 'Sign in to Admin Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="admin-layout">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          <div style={{ padding: '8px 10px 12px', borderBottom: '1px solid var(--border)', marginBottom: 6 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>{admin.name}</div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{admin.email}</div>
          </div>

          <button
            type="button"
            className={`admin-nav-item ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <LayoutDashboard size={17} /> Overview
          </button>
          <button
            id="admin-tab-fleet"
            type="button"
            className={`admin-nav-item ${tab === 'fleet' ? 'active' : ''}`}
            onClick={() => setTab('fleet')}
          >
            <Bus size={17} /> Fleet &amp; Buses
          </button>
          <button
            id="admin-tab-bookings"
            type="button"
            className={`admin-nav-item ${tab === 'bookings' ? 'active' : ''}`}
            onClick={() => setTab('bookings')}
          >
            <Ticket size={17} /> Bookings
          </button>
          <button
            id="admin-tab-payment"
            type="button"
            className={`admin-nav-item ${tab === 'payment' ? 'active' : ''}`}
            onClick={() => setTab('payment')}
          >
            <CreditCard size={17} /> Payment Gateway
          </button>
          <button
            type="button"
            className={`admin-nav-item ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Settings size={17} /> Settings
          </button>

          <button
            type="button"
            className="admin-nav-item"
            style={{ marginTop: 12, color: 'var(--danger)' }}
            onClick={handleLogout}
          >
            <LogOut size={17} /> Sign out
          </button>
        </aside>

        {/* Main Content */}
        <main style={{ minWidth: 0 }}>
          {banner.text && (
            <div
              className={`alert ${
                banner.type === 'error'
                  ? 'alert-error'
                  : banner.type === 'info'
                    ? 'alert-info'
                    : 'alert-success'
              }`}
              style={{ marginBottom: 18, justifyContent: 'space-between' }}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner({ type: '', text: '' })}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <div>
              <div className="section-header" style={{ marginBottom: 18 }}>
                <div>
                  <h1 className="section-title">Fleet Overview</h1>
                  <p className="section-sub">Live tour bus availability, reservations, and revenue</p>
                </div>
                <button id="admin-add-bus-cta" type="button" className="btn btn-primary" onClick={openAddBus}>
                  <Plus size={16} /> Add New Bus
                </button>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Active Coaches</div>
                  <div className="kpi-val">{overview.stats.activeBuses}</div>
                  <div className="kpi-sub">{overview.stats.totalBuses} total in fleet</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Seats Sold</div>
                  <div className="kpi-val">{overview.stats.totalSeatsSold}</div>
                  <div className="kpi-sub">
                    {overview.stats.occupancyRate}% of {overview.stats.totalCapacity} capacity
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Confirmed Bookings</div>
                  <div className="kpi-val">{overview.stats.confirmedBookings}</div>
                  <div className="kpi-sub">{overview.stats.pendingBookings} awaiting payment</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Total Revenue</div>
                  <div className="kpi-val" style={{ color: 'var(--teal)' }}>
                    {formatCurrency(overview.stats.totalRevenue, sym, code)}
                  </div>
                  <div className="kpi-sub">Paid reservations</div>
                </div>
              </div>

              <div className="panel">
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 19, margin: '0 0 14px' }}>
                  Recent Reservations
                </h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>PNR</th>
                        <th>Route</th>
                        <th>Passenger</th>
                        <th>Seats</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentBookings.map((b) => (
                        <tr key={b.id}>
                          <td className="mono" style={{ fontWeight: 600 }}>{b.pnr}</td>
                          <td>{b.bus ? `${b.bus.origin} → ${b.bus.destination}` : 'Removed bus'}</td>
                          <td>{b.contactName}</td>
                          <td className="mono">{(b.seats || []).join(', ')}</td>
                          <td className="mono">{formatCurrency(b.totalAmount, sym, code)}</td>
                          <td>
                            <span
                              className={`badge ${
                                b.status === 'confirmed'
                                  ? 'badge-success'
                                  : b.status === 'pending_payment'
                                    ? 'badge-warning'
                                    : 'badge-neutral'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* FLEET & BUSES */}
          {tab === 'fleet' && overview && (
            <div>
              <div className="section-header" style={{ marginBottom: 18 }}>
                <div>
                  <h1 className="section-title">Fleet &amp; Bus Tours</h1>
                  <p className="section-sub">
                    Add buses with custom seat capacity, layout type (2+2, 2+1, Sleeper, Mini), and pricing
                  </p>
                </div>
                <button id="fleet-add-bus-btn" type="button" className="btn btn-primary" onClick={openAddBus}>
                  <Plus size={16} /> Add Bus
                </button>
              </div>

              <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Coach</th>
                        <th>Route &amp; Schedule</th>
                        <th>Layout / Capacity</th>
                        <th>Price</th>
                        <th>Booked</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.buses.map((bus) => (
                        <tr key={bus.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{bus.name}</div>
                            <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                              {bus.code} · {bus.busType}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {bus.origin} → {bus.destination}
                            </div>
                            <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                              {bus.departureDate} · {bus.departureTime}
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-neutral">{bus.layoutLabel}</span>
                            <div className="mono" style={{ fontSize: 12, marginTop: 4 }}>
                              {bus.totalSeats} seats
                            </div>
                          </td>
                          <td className="mono" style={{ fontWeight: 600 }}>
                            {formatCurrency(bus.basePrice, sym, code)}
                          </td>
                          <td className="mono">
                            {bus.bookedCount} / {bus.totalSeats}
                          </td>
                          <td>
                            <span className={`badge ${bus.active ? 'badge-success' : 'badge-neutral'}`}>
                              {bus.active ? 'Active' : 'Paused'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Inspect seat map & manifest"
                                onClick={() => openInspector(bus.id)}
                              >
                                <Eye size={14} /> Seats
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Edit bus"
                                onClick={() => openEditBus(bus)}
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                title="Delete bus"
                                onClick={() => handleDeleteBus(bus)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {tab === 'bookings' && (
            <div>
              <div className="section-header" style={{ marginBottom: 18 }}>
                <div>
                  <h1 className="section-title">Bookings &amp; Manifest</h1>
                  <p className="section-sub">Search reservations, confirm payments, or cancel to release seats</p>
                </div>
                <button type="button" className="btn btn-secondary" onClick={exportCsv}>
                  <Download size={15} /> Export CSV
                </button>
              </div>

              <div className="panel" style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="Search PNR, passenger name, email, phone, seat…"
                  value={bookingSearch}
                  onChange={(e) => {
                    setBookingSearch(e.target.value);
                    refreshBookings(e.target.value, bookingFilter);
                  }}
                />
                <select
                  className="select"
                  style={{ width: 190 }}
                  value={bookingFilter}
                  onChange={(e) => {
                    setBookingFilter(e.target.value);
                    refreshBookings(bookingSearch, e.target.value);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending_payment">Pending Payment</option>
                  <option value="payment_failed">Payment Failed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="expired">Expired</option>
                </select>
                <button type="button" className="btn btn-secondary" onClick={() => refreshBookings()}>
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>PNR</th>
                        <th>Coach / Route</th>
                        <th>Customer</th>
                        <th>Seats</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
                            No bookings match this filter.
                          </td>
                        </tr>
                      ) : (
                        bookings.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <div className="mono" style={{ fontWeight: 700 }}>{b.pnr}</div>
                              <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                                {b.paymentRef || '—'}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>
                                {b.bus ? `${b.bus.origin} → ${b.bus.destination}` : '—'}
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                                {b.bus?.name}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{b.contactName}</div>
                              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{b.contactPhone}</div>
                            </td>
                            <td className="mono" style={{ fontWeight: 600 }}>
                              {(b.seats || []).join(', ')}
                            </td>
                            <td className="mono">{formatCurrency(b.totalAmount, sym, code)}</td>
                            <td>
                              <span
                                className={`badge ${
                                  b.status === 'confirmed'
                                    ? 'badge-success'
                                    : b.status === 'pending_payment'
                                      ? 'badge-warning'
                                      : 'badge-neutral'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                {b.status !== 'confirmed' && (
                                  <button
                                    type="button"
                                    className="btn btn-teal btn-sm"
                                    onClick={() => handleBookingStatus(b.id, 'confirmed')}
                                  >
                                    Confirm
                                  </button>
                                )}
                                {b.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleBookingStatus(b.id, 'cancelled')}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PAYMENT GATEWAY */}
          {tab === 'payment' && paymentData && (
            <div>
              <div className="section-header" style={{ marginBottom: 18 }}>
                <div>
                  <h1 className="section-title">Payment Gateway API</h1>
                  <p className="section-sub">
                    Test with the built-in sandbox or plug in your own hosted Payment Page API &amp; webhook secret
                  </p>
                </div>
              </div>

              <div className="panel" style={{ marginBottom: 20 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>
                  Callback &amp; Webhook URLs (paste these into your payment provider dashboard)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    ['Webhook POST URL', paymentData.endpoints.webhookUrl],
                    ['Success Return URL', paymentData.endpoints.returnUrlPattern],
                    ['Cancel URL', paymentData.endpoints.cancelUrlPattern],
                  ].map(([label, url]) => (
                    <div
                      key={label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '9px 12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>{label}</div>
                        <div className="mono" style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{url}</div>
                      </div>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyText(url)}>
                        <Copy size={13} /> Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form className="panel" onSubmit={handleSavePaymentConfig} style={{ marginBottom: 20 }}>
                <div className="form-grid-2" style={{ marginBottom: 16 }}>
                  <div className="field">
                    <label htmlFor="pg-mode">Active Gateway Mode</label>
                    <select
                      id="pg-mode"
                      className="select"
                      value={paymentDraft.mode || 'sandbox'}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, mode: e.target.value })}
                    >
                      <option value="sandbox">Sandbox — Built-in Test Checkout Page</option>
                      <option value="custom_api">Live — Custom Payment Page API</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="pg-provider">Display Name (shown to passengers)</label>
                    <input
                      id="pg-provider"
                      className="input"
                      value={paymentDraft.providerName || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, providerName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginBottom: 16 }}>
                  <div className="field">
                    <label htmlFor="pg-url">Payment Page API Endpoint URL</label>
                    <input
                      id="pg-url"
                      className="input mono"
                      placeholder="https://api.yourgateway.com/v1/payment-links"
                      value={paymentDraft.apiUrl || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, apiUrl: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pg-method">HTTP Method</label>
                    <select
                      id="pg-method"
                      className="select"
                      value={paymentDraft.httpMethod || 'POST'}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, httpMethod: e.target.value })}
                    >
                      <option value="POST">POST (JSON Body)</option>
                      <option value="GET">GET</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-3" style={{ marginBottom: 16 }}>
                  <div className="field">
                    <label htmlFor="pg-auth-header">Auth Header Name</label>
                    <input
                      id="pg-auth-header"
                      className="input mono"
                      placeholder="Authorization"
                      value={paymentDraft.authHeaderName || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, authHeaderName: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pg-auth-scheme">Auth Scheme (optional)</label>
                    <input
                      id="pg-auth-scheme"
                      className="input mono"
                      placeholder="Bearer"
                      value={paymentDraft.authScheme ?? ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, authScheme: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pg-api-key">
                      API Key {paymentData.config.hasApiKey ? `(${paymentData.config.apiKeyMasked})` : ''}
                    </label>
                    <input
                      id="pg-api-key"
                      type="password"
                      className="input mono"
                      placeholder={paymentData.config.hasApiKey ? 'Leave blank to keep current' : 'sk_live_...'}
                      value={paymentDraft.apiKey || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, apiKey: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-3" style={{ marginBottom: 16 }}>
                  <div className="field">
                    <label htmlFor="pg-wh-secret">
                      Webhook HMAC Secret {paymentData.config.hasWebhookSecret ? `(${paymentData.config.webhookSecretMasked})` : ''}
                    </label>
                    <input
                      id="pg-wh-secret"
                      type="password"
                      className="input mono"
                      placeholder="Optional SHA-256 secret"
                      value={paymentDraft.webhookSecret || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, webhookSecret: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pg-url-path">Response Checkout URL Path</label>
                    <input
                      id="pg-url-path"
                      className="input mono"
                      placeholder="payment_url or data.url"
                      value={paymentDraft.checkoutUrlPath || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, checkoutUrlPath: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pg-txn-path">Response Transaction ID Path</label>
                    <input
                      id="pg-txn-path"
                      className="input mono"
                      placeholder="transaction_id or data.id"
                      value={paymentDraft.transactionIdPath || ''}
                      onChange={(e) => setPaymentDraft({ ...paymentDraft, transactionIdPath: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field" style={{ marginBottom: 16 }}>
                  <label htmlFor="pg-template">JSON Payload Template sent to your Payment Page API</label>
                  <textarea
                    id="pg-template"
                    rows={12}
                    className="textarea"
                    value={paymentDraft.payloadTemplate || ''}
                    onChange={(e) => setPaymentDraft({ ...paymentDraft, payloadTemplate: e.target.value })}
                  />
                  <div className="field-hint">
                    Supported variables: <span className="mono">{'{{booking_id}}'}</span>, <span className="mono">{'{{pnr}}'}</span>, <span className="mono">{'{{amount}}'}</span>, <span className="mono">{'{{currency}}'}</span>, <span className="mono">{'{{seats}}'}</span>, <span className="mono">{'{{seats_array}}'}</span>, <span className="mono">{'{{customer_name}}'}</span>, <span className="mono">{'{{customer_email}}'}</span>, <span className="mono">{'{{customer_phone}}'}</span>, <span className="mono">{'{{return_url}}'}</span>, <span className="mono">{'{{cancel_url}}'}</span>, <span className="mono">{'{{webhook_url}}'}</span>
                  </div>
                </div>

                <div className="alert alert-info" style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12.5 }}>
                    <strong>Production tip:</strong> You can also override these via environment variables on Render/Railway/Fly.io: <span className="mono">PAYMENT_MODE</span>, <span className="mono">PAYMENT_API_URL</span>, <span className="mono">PAYMENT_API_KEY</span>, <span className="mono">PAYMENT_WEBHOOK_SECRET</span>. All gateway adapter logic lives cleanly in <span className="mono">server/paymentGateway.js</span>.
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg" disabled={savingPayment}>
                  <CheckCircle2 size={17} /> {savingPayment ? 'Saving…' : 'Save Payment Gateway Configuration'}
                </button>
              </form>

              <div className="panel">
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 19, margin: '0 0 10px' }}>
                  Webhook Simulator &amp; Logs
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 0 }}>
                  Send a signed test POST request to <span className="mono">/api/payments/webhook</span> to verify automatic ticket confirmation.
                </p>
                <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  <input
                    className="input mono"
                    style={{ maxWidth: 260 }}
                    placeholder="PNR (defaults to latest)"
                    value={testWebhookBooking}
                    onChange={(e) => setTestWebhookBooking(e.target.value)}
                  />
                  <button type="button" className="btn btn-teal" onClick={handleTestWebhook}>
                    <Send size={15} /> Send Test Paid Webhook
                  </button>
                </div>
                {webhookTestResult && (
                  <div className="alert alert-success mono" style={{ fontSize: 12, marginBottom: 14 }}>
                    {webhookTestResult}
                  </div>
                )}

                {paymentData.webhookLogs?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {paymentData.webhookLogs.map((log) => (
                      <div
                        key={log.id}
                        className="mono"
                        style={{
                          fontSize: 12,
                          background: 'var(--bg)',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          padding: 10,
                          overflowX: 'auto',
                        }}
                      >
                        <strong>{log.receivedAt}</strong> · sig:{' '}
                        {log.signatureVerified ? 'valid' : 'INVALID'} · {JSON.stringify(log.payload)}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    No webhook calls received yet.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === 'settings' && (
            <form className="panel" onSubmit={handleSaveSettings}>
              <h1 className="section-title" style={{ marginBottom: 6 }}>Brand &amp; Booking Settings</h1>
              <p className="section-sub" style={{ marginBottom: 20 }}>
                Customize currency, service tax, and seat-hold duration across the entire app
              </p>

              <div className="form-grid-2" style={{ marginBottom: 14 }}>
                <div className="field">
                  <label>Brand Name</label>
                  <input
                    className="input"
                    value={settingsDraft.brandName || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Tagline</label>
                  <input
                    className="input"
                    value={settingsDraft.tagline || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3" style={{ marginBottom: 14 }}>
                <div className="field">
                  <label>Currency Code</label>
                  <input
                    className="input mono"
                    value={settingsDraft.currencyCode || 'INR'}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, currencyCode: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Currency Symbol</label>
                  <input
                    className="input mono"
                    value={settingsDraft.currencySymbol || '₹'}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, currencySymbol: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Service Tax / GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    className="input mono"
                    value={settingsDraft.taxPercent ?? 5}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, taxPercent: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3" style={{ marginBottom: 20 }}>
                <div className="field">
                  <label>Seat Hold Lock (minutes)</label>
                  <input
                    type="number"
                    min="3"
                    max="30"
                    className="input mono"
                    value={settingsDraft.holdMinutes ?? 10}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, holdMinutes: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Support Email</label>
                  <input
                    className="input"
                    value={settingsDraft.supportEmail || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Support Phone</label>
                  <input
                    className="input"
                    value={settingsDraft.supportPhone || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg" disabled={savingSettings}>
                {savingSettings ? 'Saving…' : 'Save Settings'}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* ADD / EDIT BUS MODAL WITH LIVE SEAT MAP PREVIEW */}
      {busModalOpen && (
        <div className="modal-backdrop" onClick={() => setBusModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: 0 }}>
                  {editingBusId ? 'Edit Tour Coach' : 'Add New Tour Coach'}
                </h2>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Set seat capacity, cabin layout, and fare — the seating layout updates live on the right.
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBusModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <form className="modal-grid-2" onSubmit={handleSaveBus}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-grid-3">
                    <div className="field" style={{ gridColumn: 'span 2' }}>
                      <label htmlFor="bus-name-input">Coach / Tour Name *</label>
                      <input
                        id="bus-name-input"
                        className="input"
                        required
                        placeholder="e.g. Deccan Royal Express"
                        value={busDraft.name}
                        onChange={(e) => setBusDraft({ ...busDraft, name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-code-input">Bus Code</label>
                      <input
                        id="bus-code-input"
                        className="input mono"
                        placeholder="SL-701"
                        value={busDraft.code}
                        onChange={(e) => setBusDraft({ ...busDraft, code: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="bus-origin-input">Origin City *</label>
                      <input
                        id="bus-origin-input"
                        className="input"
                        required
                        placeholder="e.g. Hyderabad"
                        value={busDraft.origin}
                        onChange={(e) => setBusDraft({ ...busDraft, origin: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-dest-input">Destination City *</label>
                      <input
                        id="bus-dest-input"
                        className="input"
                        required
                        placeholder="e.g. Hampi"
                        value={busDraft.destination}
                        onChange={(e) => setBusDraft({ ...busDraft, destination: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="field">
                      <label htmlFor="bus-date-input">Departure Date *</label>
                      <input
                        id="bus-date-input"
                        type="date"
                        className="input mono"
                        required
                        value={busDraft.departureDate}
                        onChange={(e) => setBusDraft({ ...busDraft, departureDate: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-deptime-input">Departs</label>
                      <input
                        id="bus-deptime-input"
                        type="time"
                        className="input mono"
                        value={busDraft.departureTime}
                        onChange={(e) => setBusDraft({ ...busDraft, departureTime: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-arrtime-input">Arrives</label>
                      <input
                        id="bus-arrtime-input"
                        type="time"
                        className="input mono"
                        value={busDraft.arrivalTime}
                        onChange={(e) => setBusDraft({ ...busDraft, arrivalTime: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="bus-layout-select">Cabin Seat Layout</label>
                      <select
                        id="bus-layout-select"
                        className="select"
                        value={busDraft.layoutType}
                        onChange={(e) => {
                          const tpl = LAYOUT_TEMPLATES.find((t) => t.id === e.target.value);
                          setBusDraft({
                            ...busDraft,
                            layoutType: e.target.value,
                            seatCapacity: tpl ? tpl.defaultCapacity : busDraft.seatCapacity,
                          });
                        }}
                      >
                        {LAYOUT_TEMPLATES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="bus-capacity-input">Exact Seat Capacity (8–64) *</label>
                      <input
                        id="bus-capacity-input"
                        type="number"
                        min="8"
                        max="64"
                        className="input mono"
                        required
                        value={busDraft.seatCapacity}
                        onChange={(e) => setBusDraft({ ...busDraft, seatCapacity: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="field">
                      <label htmlFor="bus-price-input">Base Price ({sym}) *</label>
                      <input
                        id="bus-price-input"
                        type="number"
                        min="1"
                        className="input mono"
                        required
                        value={busDraft.basePrice}
                        onChange={(e) => setBusDraft({ ...busDraft, basePrice: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-win-surcharge">Window Extra ({sym})</label>
                      <input
                        id="bus-win-surcharge"
                        type="number"
                        min="0"
                        className="input mono"
                        value={busDraft.windowSurcharge}
                        onChange={(e) => setBusDraft({ ...busDraft, windowSurcharge: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bus-upper-disc">Upper Deck Off ({sym})</label>
                      <input
                        id="bus-upper-disc"
                        type="number"
                        min="0"
                        className="input mono"
                        value={busDraft.upperDeckDiscount}
                        onChange={(e) => setBusDraft({ ...busDraft, upperDeckDiscount: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Bus Type Label</label>
                      <input
                        className="input"
                        value={busDraft.busType}
                        onChange={(e) => setBusDraft({ ...busDraft, busType: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Route Cover Image</label>
                      <select
                        className="select"
                        value={busDraft.image}
                        onChange={(e) => setBusDraft({ ...busDraft, image: e.target.value })}
                      >
                        {IMAGE_PRESETS.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label>Amenities</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {AMENITY_OPTIONS.map((am) => {
                        const checked = (busDraft.amenities || []).includes(am);
                        return (
                          <label
                            key={am}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 10px',
                              borderRadius: 6,
                              border: `1px solid ${checked ? 'var(--teal)' : 'var(--border-strong)'}`,
                              background: checked ? 'var(--teal-soft)' : 'var(--surface)',
                              fontSize: 12.5,
                              cursor: 'pointer',
                              fontWeight: 500,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setBusDraft({
                                  ...busDraft,
                                  amenities: checked
                                    ? busDraft.amenities.filter((x) => x !== am)
                                    : [...busDraft.amenities, am],
                                })
                              }
                            />
                            {am}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Pickup Points (one per line: HH:MM | Location)</label>
                      <textarea
                        rows={3}
                        className="textarea"
                        value={busDraft.pickupPointsText}
                        onChange={(e) => setBusDraft({ ...busDraft, pickupPointsText: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Drop Points (one per line: HH:MM | Location)</label>
                      <textarea
                        rows={3}
                        className="textarea"
                        value={busDraft.dropPointsText}
                        onChange={(e) => setBusDraft({ ...busDraft, dropPointsText: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
                    <button id="save-bus-btn" type="submit" className="btn btn-primary btn-lg" disabled={savingBus}>
                      {savingBus ? 'Saving coach…' : editingBusId ? 'Save Changes' : 'Create Bus Tour'}
                    </button>
                    <button type="button" className="btn btn-secondary btn-lg" onClick={() => setBusModalOpen(false)}>
                      Cancel
                    </button>
                  </div>
                </div>

                {/* Live Airplane-Style Cabin Preview */}
                <div
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 16,
                    padding: 18,
                    position: 'sticky',
                    top: 12,
                  }}
                >
                  <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>Live Cabin Preview</div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--teal)' }}>
                      {previewLayout.template.shortLabel} · {previewLayout.capacity} seats generated
                    </div>
                  </div>
                  <BusSeatMap
                    layout={previewLayout}
                    currencySymbol={sym}
                    currencyCode={code}
                    mode="preview"
                    compact
                  />
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN SEAT MAP INSPECTOR MODAL */}
      {inspectBusId && inspectData && (
        <div className="modal-backdrop" onClick={() => setInspectBusId(null)}>
          <div className="modal-card narrow" style={{ width: 'min(100%, 720px)' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 21, margin: 0 }}>
                  {inspectData.bus.name} — Seat Manifest
                </h2>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Click any empty seat to block/unblock for maintenance. Click booked seats to see passenger details.
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInspectBusId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <BusSeatMap
                layout={inspectData.layout}
                seatStatus={inspectData.seatStatus}
                onToggleSeat={handleInspectorSeatClick}
                currencySymbol={sym}
                currencyCode={code}
                mode="admin"
              />
              {selectedSeatInfo && (
                <div
                  className="panel"
                  style={{ marginTop: 16, background: 'var(--bg)', padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
                >
                  <div>
                    <div className="mono" style={{ fontWeight: 700 }}>
                      Seat {selectedSeatInfo.seat.code} · {selectedSeatInfo.state.toUpperCase()}
                    </div>
                    {selectedSeatInfo.pax ? (
                      <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                        <Users size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        {selectedSeatInfo.pax.name} · PNR <span className="mono">{selectedSeatInfo.pax.pnr}</span> ·{' '}
                        {selectedSeatInfo.pax.phone}
                      </div>
                    ) : (
                      <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                        <Ban size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        Toggled maintenance block status.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
