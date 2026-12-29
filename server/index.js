import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { generateBusLayout } from '../src/shared/seatLayout.js';
import {
  createAdminMiddleware,
  extractBearerToken,
  signToken,
  verifyPassword,
  verifyToken,
} from './auth.js';
import {
  expireStaleHolds,
  getBusSeatStatus,
  loadDb,
  persistDb,
} from './db.js';
import {
  createPaymentSession,
  getEffectivePaymentConfig,
  maskSecret,
  verifyWebhookSignature,
} from './paymentGateway.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3001;

const db = loadDb();
const getSecret = () => process.env.SESSION_SECRET || db.meta.sessionSecret;
const requireAdmin = createAdminMiddleware(getSecret);

const app = express();
app.disable('x-powered-by');

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Preserve raw body for webhook HMAC verification
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function getBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host');
  return `${proto}://${host}`;
}

function generatePnr() {
  const num = crypto.randomInt(10000, 99999);
  return `SF${num}`;
}

function enrichBusSummary(bus) {
  const layout = generateBusLayout(bus);
  const status = getBusSeatStatus(bus);
  const unavailable = new Set([
    ...status.bookedSeats,
    ...status.heldSeats,
    ...status.blockedSeats,
  ]);
  const availableCount = layout.allSeats.filter((s) => !unavailable.has(s.id)).length;
  const minPrice = layout.allSeats.reduce((m, s) => Math.min(m, s.price), bus.basePrice);
  const maxPrice = layout.allSeats.reduce((m, s) => Math.max(m, s.price), bus.basePrice);

  return {
    ...bus,
    totalSeats: layout.capacity,
    availableSeats: availableCount,
    bookedCount: status.bookedSeats.length,
    heldCount: status.heldSeats.length,
    blockedCount: status.blockedSeats.length,
    minPrice,
    maxPrice,
    isDualDeck: layout.isDualDeck,
    layoutLabel: layout.template.shortLabel,
  };
}

// ---------------------------------------------------------------------------
// Health & Public Settings
// ---------------------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'safarline-bus-booking',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/public/settings', (_req, res) => {
  const effectivePayment = getEffectivePaymentConfig(db.paymentConfig);
  res.json({
    ...db.settings,
    paymentMode: effectivePayment.mode === 'custom_api' && effectivePayment.apiUrl ? 'custom_api' : 'sandbox',
    paymentProviderName:
      effectivePayment.mode === 'custom_api' && effectivePayment.apiUrl
        ? effectivePayment.providerName
        : 'SafarLine Sandbox Checkout',
  });
});

// ---------------------------------------------------------------------------
// Public Buses & Seat Maps
// ---------------------------------------------------------------------------

app.get('/api/buses', (req, res) => {
  expireStaleHolds();
  const { origin, destination, date, layout, q, includeInactive } = req.query;

  let list = db.buses.slice();
  if (includeInactive !== 'true') {
    list = list.filter((b) => b.active !== false);
  }
  if (origin && String(origin).trim()) {
    const term = String(origin).trim().toLowerCase();
    list = list.filter((b) => b.origin.toLowerCase().includes(term));
  }
  if (destination && String(destination).trim()) {
    const term = String(destination).trim().toLowerCase();
    list = list.filter((b) => b.destination.toLowerCase().includes(term));
  }
  if (date && String(date).trim()) {
    list = list.filter((b) => b.departureDate === String(date).trim());
  }
  if (layout && String(layout).trim() && layout !== 'all') {
    list = list.filter((b) => b.layoutType === String(layout).trim());
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (b) =>
        b.name.toLowerCase().includes(term) ||
        b.origin.toLowerCase().includes(term) ||
        b.destination.toLowerCase().includes(term) ||
        b.code.toLowerCase().includes(term) ||
        b.busType.toLowerCase().includes(term)
    );
  }

  list.sort((a, b) => {
    const ad = `${a.departureDate} ${a.departureTime}`;
    const bd = `${b.departureDate} ${b.departureTime}`;
    return ad.localeCompare(bd);
  });

  res.json({
    buses: list.map(enrichBusSummary),
    routes: Array.from(
      new Set(db.buses.filter((b) => b.active !== false).flatMap((b) => [b.origin, b.destination]))
    ).sort(),
  });
});

app.get('/api/buses/:id', (req, res) => {
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found.' });

  const layout = generateBusLayout(bus);
  const status = getBusSeatStatus(bus);

  res.json({
    bus: enrichBusSummary(bus),
    layout: {
      template: layout.template,
      capacity: layout.capacity,
      isDualDeck: layout.isDualDeck,
      decks: layout.decks,
    },
    seatStatus: {
      bookedSeats: status.bookedSeats,
      heldSeats: status.heldSeats,
      blockedSeats: status.blockedSeats,
    },
  });
});

// ---------------------------------------------------------------------------
// Public Booking Creation, Lookup & Payment Checkout
// ---------------------------------------------------------------------------

app.post('/api/bookings', async (req, res) => {
  try {
    expireStaleHolds();
    const {
      busId,
      seats,
      passengers,
      contactName,
      contactEmail,
      contactPhone,
      pickupPoint,
      dropPoint,
    } = req.body || {};

    const bus = db.buses.find((b) => b.id === busId && b.active !== false);
    if (!bus) return res.status(404).json({ error: 'Selected bus tour is no longer available.' });

    if (!Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ error: 'Please select at least one seat.' });
    }
    if (seats.length > 8) {
      return res.status(400).json({ error: 'Maximum 8 seats can be booked per transaction.' });
    }
    if (!contactName?.trim() || !contactEmail?.trim() || !contactPhone?.trim()) {
      return res.status(400).json({ error: 'Contact name, email, and phone number are required.' });
    }

    const uniqueSeats = Array.from(new Set(seats.map((s) => String(s).trim())));
    const layout = generateBusLayout(bus);
    const status = getBusSeatStatus(bus);
    const unavailable = new Set([
      ...status.bookedSeats,
      ...status.heldSeats,
      ...status.blockedSeats,
    ]);

    let subtotal = 0;
    for (const seatCode of uniqueSeats) {
      const seatObj = layout.seatMap[seatCode];
      if (!seatObj) {
        return res.status(400).json({ error: `Invalid seat code: ${seatCode}` });
      }
      if (unavailable.has(seatCode)) {
        return res.status(409).json({
          error: `Seat ${seatCode} was just taken or is unavailable. Please choose another seat.`,
          conflictSeat: seatCode,
        });
      }
      subtotal += seatObj.price;
    }

    const taxPercent = Number(db.settings.taxPercent) || 0;
    const taxes = Math.round((subtotal * taxPercent) / 100);
    const totalAmount = subtotal + taxes;
    const holdMinutes = Math.max(3, Math.min(30, Number(db.settings.holdMinutes) || 10));

    const cleanPassengers = uniqueSeats.map((seatCode, idx) => {
      const input = Array.isArray(passengers)
        ? passengers.find((p) => p.seat === seatCode) || passengers[idx] || {}
        : {};
      return {
        seat: seatCode,
        name: String(input.name || contactName).trim(),
        age: input.age ? Number(input.age) : '',
        gender: ['Male', 'Female', 'Other'].includes(input.gender) ? input.gender : 'Other',
      };
    });

    const booking = {
      id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      pnr: generatePnr(),
      busId: bus.id,
      seats: uniqueSeats,
      passengers: cleanPassengers,
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim().toLowerCase(),
      contactPhone: contactPhone.trim(),
      pickupPoint: pickupPoint || bus.pickupPoints?.[0]?.location || bus.origin,
      dropPoint: dropPoint || bus.dropPoints?.[bus.dropPoints.length - 1]?.location || bus.destination,
      subtotal,
      taxes,
      totalAmount,
      currency: db.settings.currencyCode || 'INR',
      status: 'pending_payment',
      paymentStatus: 'pending',
      paymentMode: 'sandbox',
      paymentRef: null,
      createdAt: new Date().toISOString(),
      paidAt: null,
      expiresAt: new Date(Date.now() + holdMinutes * 60 * 1000).toISOString(),
    };

    // Reserve seats immediately before calling external payment gateway
    db.bookings.unshift(booking);
    await persistDb();

    let paymentSession;
    try {
      paymentSession = await createPaymentSession({
        booking,
        bus,
        baseUrl: getBaseUrl(req),
        paymentConfig: db.paymentConfig,
      });
    } catch (gatewayErr) {
      booking.status = 'payment_failed';
      booking.paymentStatus = 'failed';
      booking.paymentError = gatewayErr.message;
      booking.expiresAt = null;
      await persistDb();
      return res.status(502).json({
        error: gatewayErr.message,
        bookingId: booking.id,
      });
    }

    booking.paymentMode = paymentSession.mode;
    booking.paymentRef = paymentSession.externalRef;
    await persistDb();

    res.status(201).json({
      booking,
      payment: paymentSession,
    });
  } catch (err) {
    console.error('Booking creation error:', err);
    res.status(500).json({ error: 'Unable to create booking. Please try again.' });
  }
});

app.get('/api/bookings/lookup/:query', (req, res) => {
  expireStaleHolds();
  const q = String(req.params.query || '').trim().toLowerCase();
  const booking = db.bookings.find(
    (b) => b.id.toLowerCase() === q || b.pnr.toLowerCase() === q
  );
  if (!booking) return res.status(404).json({ error: 'No booking found for that PNR or ID.' });
  const bus = db.buses.find((x) => x.id === booking.busId) || null;
  res.json({ booking, bus, settings: db.settings });
});

app.get('/api/bookings/:id', (req, res) => {
  expireStaleHolds();
  const booking = db.bookings.find((b) => b.id === req.params.id || b.pnr === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  const bus = db.buses.find((x) => x.id === booking.busId) || null;
  res.json({ booking, bus, settings: db.settings });
});

// Sandbox payment completion endpoint (used by built-in test checkout page)
app.post('/api/payments/sandbox/complete', async (req, res) => {
  expireStaleHolds();
  const { bookingId, outcome, method } = req.body || {};
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  if (booking.status === 'confirmed') {
    return res.json({ booking, message: 'Booking already confirmed.' });
  }
  if (booking.status === 'expired' || booking.status === 'cancelled') {
    return res.status(409).json({
      error: 'This seat hold has expired or been cancelled. Please select seats again.',
    });
  }

  if (outcome === 'success') {
    booking.status = 'confirmed';
    booking.paymentStatus = 'paid';
    booking.paymentMethod = method || 'UPI / Card (Sandbox)';
    booking.paymentRef = booking.paymentRef || `SBX_${booking.pnr}`;
    booking.paidAt = new Date().toISOString();
    booking.expiresAt = null;
  } else if (outcome === 'cancel') {
    booking.status = 'cancelled';
    booking.paymentStatus = 'cancelled';
    booking.expiresAt = null;
  } else {
    booking.status = 'payment_failed';
    booking.paymentStatus = 'failed';
    booking.expiresAt = null;
  }

  await persistDb();
  const bus = db.buses.find((x) => x.id === booking.busId) || null;
  res.json({ booking, bus });
});

// Universal Payment Gateway Webhook Handler (for user's real Payment Page API)
app.post('/api/payments/webhook', async (req, res) => {
  const effective = getEffectivePaymentConfig(db.paymentConfig);
  const sigHeader =
    req.headers['x-webhook-signature'] ||
    req.headers['x-signature'] ||
    req.headers['x-razorpay-signature'] ||
    '';

  const sigCheck = verifyWebhookSignature(req.rawBody || '', String(sigHeader), effective.webhookSecret);

  const payload = req.body || {};
  const logEntry = {
    id: `wh-${Date.now()}`,
    receivedAt: new Date().toISOString(),
    signatureVerified: sigCheck.verified,
    signatureSkipped: Boolean(sigCheck.skipped),
    payload,
  };
  db.webhookLogs.unshift(logEntry);
  if (db.webhookLogs.length > 30) db.webhookLogs.length = 30;

  if (!sigCheck.verified) {
    await persistDb();
    return res.status(401).json({ error: `Invalid webhook signature: ${sigCheck.reason}` });
  }

  const bookingRef =
    payload.booking_id ||
    payload.order_id ||
    payload.pnr ||
    payload.data?.booking_id ||
    payload.data?.order_id;
  const rawStatus = String(
    payload.status || payload.payment_status || payload.event || payload.data?.status || ''
  ).toLowerCase();
  const txnId =
    payload.transaction_id ||
    payload.payment_id ||
    payload.data?.transaction_id ||
    null;

  const booking = db.bookings.find((b) => b.id === bookingRef || b.pnr === bookingRef);
  if (!booking) {
    await persistDb();
    return res.status(404).json({ error: 'Booking not found for webhook reference.', bookingRef });
  }

  if (['paid', 'success', 'succeeded', 'completed', 'captured', 'payment.captured', 'payment.success'].includes(rawStatus)) {
    booking.status = 'confirmed';
    booking.paymentStatus = 'paid';
    booking.paidAt = new Date().toISOString();
    booking.expiresAt = null;
    if (txnId) booking.paymentRef = String(txnId);
  } else if (['failed', 'error', 'declined', 'payment.failed'].includes(rawStatus)) {
    if (booking.status !== 'confirmed') {
      booking.status = 'payment_failed';
      booking.paymentStatus = 'failed';
      booking.expiresAt = null;
    }
  } else if (['cancelled', 'canceled', 'expired'].includes(rawStatus)) {
    if (booking.status !== 'confirmed') {
      booking.status = 'cancelled';
      booking.paymentStatus = 'cancelled';
      booking.expiresAt = null;
    }
  }

  await persistDb();
  res.json({ ok: true, bookingId: booking.id, status: booking.status });
});

// ---------------------------------------------------------------------------
// Admin Authentication
// ---------------------------------------------------------------------------

app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body || {};
  const admin = db.admins.find((a) => a.email === String(email || '').trim().toLowerCase());
  if (!admin || !verifyPassword(String(password || ''), admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = signToken(
    { sub: admin.id, email: admin.email, name: admin.name, role: 'admin' },
    getSecret(),
    24
  );
  res.setHeader(
    'Set-Cookie',
    `safarline_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
  );
  res.json({
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  });
});

app.post('/api/admin/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'safarline_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/admin/session', (req, res) => {
  const token = extractBearerToken(req);
  const decoded = verifyToken(token, getSecret());
  if (!decoded || decoded.role !== 'admin') {
    return res.json({ authenticated: false, admin: null });
  }
  res.json({ authenticated: true, admin: decoded });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

// ---------------------------------------------------------------------------
// Admin Overview & Fleet Management
// ---------------------------------------------------------------------------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  expireStaleHolds();
  const activeBuses = db.buses.filter((b) => b.active !== false);
  const confirmedBookings = db.bookings.filter((b) => b.status === 'confirmed');
  const pendingBookings = db.bookings.filter((b) => b.status === 'pending_payment');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
  const totalSeatsSold = confirmedBookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);
  const totalCapacity = activeBuses.reduce((sum, b) => sum + (Number(b.seatCapacity) || 0), 0);
  const occupancyRate = totalCapacity > 0 ? Math.round((totalSeatsSold / totalCapacity) * 100) : 0;

  res.json({
    stats: {
      totalBuses: db.buses.length,
      activeBuses: activeBuses.length,
      confirmedBookings: confirmedBookings.length,
      pendingBookings: pendingBookings.length,
      totalSeatsSold,
      totalCapacity,
      occupancyRate,
      totalRevenue,
    },
    recentBookings: db.bookings.slice(0, 8).map((b) => ({
      ...b,
      bus: db.buses.find((x) => x.id === b.busId) || null,
    })),
    buses: db.buses.map(enrichBusSummary),
  });
});

app.post('/api/admin/buses', requireAdmin, async (req, res) => {
  const payload = req.body || {};
  const required = ['name', 'origin', 'destination', 'departureDate', 'departureTime'];
  for (const field of required) {
    if (!String(payload[field] || '').trim()) {
      return res.status(400).json({ error: `${field} is required.` });
    }
  }

  const capacity = Math.max(8, Math.min(64, Math.floor(Number(payload.seatCapacity) || 40)));
  const basePrice = Math.max(1, Math.round(Number(payload.basePrice) || 999));

  const bus = {
    id: `bus-${crypto.randomUUID().slice(0, 8)}`,
    code: String(payload.code || `SL-${crypto.randomInt(100, 999)}`).trim().toUpperCase(),
    name: String(payload.name).trim(),
    operator: String(payload.operator || db.settings.brandName || 'SafarLine').trim(),
    busType: String(payload.busType || 'AC Executive Coach').trim(),
    origin: String(payload.origin).trim(),
    destination: String(payload.destination).trim(),
    departureDate: String(payload.departureDate).trim(),
    departureTime: String(payload.departureTime).trim(),
    arrivalTime: String(payload.arrivalTime || '07:00').trim(),
    duration: String(payload.duration || '8h 00m').trim(),
    layoutType: ['2+2', '2+1', 'sleeper', 'mini'].includes(payload.layoutType)
      ? payload.layoutType
      : '2+2',
    seatCapacity: capacity,
    basePrice,
    windowSurcharge: Math.max(0, Math.round(Number(payload.windowSurcharge) || 0)),
    upperDeckDiscount: Math.max(0, Math.round(Number(payload.upperDeckDiscount) || 0)),
    rating: Number(payload.rating) || 4.8,
    amenities: Array.isArray(payload.amenities) ? payload.amenities : ['Charging Ports', 'Water Bottle'],
    pickupPoints: Array.isArray(payload.pickupPoints) && payload.pickupPoints.length > 0
      ? payload.pickupPoints
      : [{ time: String(payload.departureTime).trim(), location: `${String(payload.origin).trim()} Main Bus Bay` }],
    dropPoints: Array.isArray(payload.dropPoints) && payload.dropPoints.length > 0
      ? payload.dropPoints
      : [{ time: String(payload.arrivalTime || '07:00').trim(), location: `${String(payload.destination).trim()} Central Stand` }],
    blockedSeats: Array.isArray(payload.blockedSeats) ? payload.blockedSeats : [],
    active: payload.active !== false,
    featured: Boolean(payload.featured),
    image: String(payload.image || '/images/hero-coach.jpg'),
    createdAt: new Date().toISOString(),
  };

  db.buses.unshift(bus);
  await persistDb();
  res.status(201).json({ bus: enrichBusSummary(bus) });
});

app.put('/api/admin/buses/:id', requireAdmin, async (req, res) => {
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found.' });

  const p = req.body || {};
  const fields = [
    'code', 'name', 'operator', 'busType', 'origin', 'destination',
    'departureDate', 'departureTime', 'arrivalTime', 'duration', 'image',
  ];
  for (const f of fields) {
    if (p[f] !== undefined) bus[f] = String(p[f]).trim();
  }
  if (p.layoutType && ['2+2', '2+1', 'sleeper', 'mini'].includes(p.layoutType)) {
    bus.layoutType = p.layoutType;
  }
  if (p.seatCapacity !== undefined) {
    bus.seatCapacity = Math.max(8, Math.min(64, Math.floor(Number(p.seatCapacity))));
  }
  if (p.basePrice !== undefined) bus.basePrice = Math.max(1, Math.round(Number(p.basePrice)));
  if (p.windowSurcharge !== undefined) bus.windowSurcharge = Math.max(0, Math.round(Number(p.windowSurcharge)));
  if (p.upperDeckDiscount !== undefined) bus.upperDeckDiscount = Math.max(0, Math.round(Number(p.upperDeckDiscount)));
  if (Array.isArray(p.amenities)) bus.amenities = p.amenities;
  if (Array.isArray(p.pickupPoints)) bus.pickupPoints = p.pickupPoints;
  if (Array.isArray(p.dropPoints)) bus.dropPoints = p.dropPoints;
  if (Array.isArray(p.blockedSeats)) bus.blockedSeats = p.blockedSeats;
  if (p.active !== undefined) bus.active = Boolean(p.active);
  if (p.featured !== undefined) bus.featured = Boolean(p.featured);

  bus.updatedAt = new Date().toISOString();
  await persistDb();
  res.json({ bus: enrichBusSummary(bus) });
});

app.get('/api/admin/buses/:id/manifest', requireAdmin, (req, res) => {
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found.' });
  const layout = generateBusLayout(bus);
  const status = getBusSeatStatus(bus);
  res.json({
    bus: enrichBusSummary(bus),
    layout,
    seatStatus: status,
  });
});

app.post('/api/admin/buses/:id/toggle-block', requireAdmin, async (req, res) => {
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ error: 'Bus not found.' });
  const seatId = String(req.body?.seatId || '').trim();
  if (!seatId) return res.status(400).json({ error: 'seatId is required.' });

  const list = new Set(Array.isArray(bus.blockedSeats) ? bus.blockedSeats : []);
  if (list.has(seatId)) list.delete(seatId);
  else list.add(seatId);
  bus.blockedSeats = Array.from(list);
  await persistDb();
  res.json({ blockedSeats: bus.blockedSeats });
});

app.delete('/api/admin/buses/:id', requireAdmin, async (req, res) => {
  const idx = db.buses.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Bus not found.' });
  const [removed] = db.buses.splice(idx, 1);
  await persistDb();
  res.json({ deleted: removed.id });
});

// ---------------------------------------------------------------------------
// Admin Bookings Management
// ---------------------------------------------------------------------------

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  expireStaleHolds();
  const { status, busId, q } = req.query;
  let list = db.bookings.slice();
  if (status && status !== 'all') list = list.filter((b) => b.status === status);
  if (busId && busId !== 'all') list = list.filter((b) => b.busId === busId);
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (b) =>
        b.pnr.toLowerCase().includes(term) ||
        b.contactName.toLowerCase().includes(term) ||
        b.contactEmail.toLowerCase().includes(term) ||
        b.contactPhone.toLowerCase().includes(term) ||
        b.seats.some((s) => s.toLowerCase().includes(term))
    );
  }
  res.json({
    bookings: list.map((b) => ({
      ...b,
      bus: db.buses.find((x) => x.id === b.busId) || null,
    })),
  });
});

app.patch('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  const { status } = req.body || {};
  if (!['confirmed', 'cancelled', 'pending_payment'].includes(status)) {
    return res.status(400).json({ error: 'Unsupported status transition.' });
  }
  booking.status = status;
  if (status === 'confirmed') {
    booking.paymentStatus = 'paid';
    booking.paidAt = booking.paidAt || new Date().toISOString();
    booking.expiresAt = null;
  } else if (status === 'cancelled') {
    booking.paymentStatus = booking.paymentStatus === 'paid' ? 'refunded' : 'cancelled';
    booking.expiresAt = null;
  }
  await persistDb();
  res.json({ booking });
});

// ---------------------------------------------------------------------------
// Admin Payment Gateway & App Settings
// ---------------------------------------------------------------------------

app.get('/api/admin/payment-config', requireAdmin, (req, res) => {
  const effective = getEffectivePaymentConfig(db.paymentConfig);
  const baseUrl = getBaseUrl(req);
  res.json({
    config: {
      mode: effective.mode,
      providerName: effective.providerName,
      apiUrl: effective.apiUrl,
      httpMethod: effective.httpMethod,
      authHeaderName: effective.authHeaderName,
      authScheme: effective.authScheme,
      apiKeyMasked: maskSecret(effective.apiKey),
      hasApiKey: Boolean(effective.apiKey),
      webhookSecretMasked: maskSecret(effective.webhookSecret),
      hasWebhookSecret: Boolean(effective.webhookSecret),
      checkoutUrlPath: effective.checkoutUrlPath,
      transactionIdPath: effective.transactionIdPath,
      payloadTemplate: effective.payloadTemplate,
      envOverrides: effective.envOverrides,
      updatedAt: effective.updatedAt,
    },
    endpoints: {
      webhookUrl: `${baseUrl}/api/payments/webhook`,
      returnUrlPattern: `${baseUrl}/booking/:bookingId/status?result=return`,
      cancelUrlPattern: `${baseUrl}/booking/:bookingId/status?result=cancel`,
    },
    webhookLogs: db.webhookLogs.slice(0, 12),
  });
});

app.put('/api/admin/payment-config', requireAdmin, async (req, res) => {
  const p = req.body || {};
  if (p.mode && ['sandbox', 'custom_api'].includes(p.mode)) {
    db.paymentConfig.mode = p.mode;
  }
  if (p.providerName !== undefined) db.paymentConfig.providerName = String(p.providerName).trim();
  if (p.apiUrl !== undefined) db.paymentConfig.apiUrl = String(p.apiUrl).trim();
  if (p.httpMethod && ['POST', 'GET'].includes(String(p.httpMethod).toUpperCase())) {
    db.paymentConfig.httpMethod = String(p.httpMethod).toUpperCase();
  }
  if (p.authHeaderName !== undefined) db.paymentConfig.authHeaderName = String(p.authHeaderName).trim();
  if (p.authScheme !== undefined) db.paymentConfig.authScheme = String(p.authScheme).trim();
  if (typeof p.apiKey === 'string' && p.apiKey.trim() !== '') {
    db.paymentConfig.apiKey = p.apiKey.trim();
  }
  if (p.clearApiKey === true) db.paymentConfig.apiKey = '';
  if (typeof p.webhookSecret === 'string' && p.webhookSecret.trim() !== '') {
    db.paymentConfig.webhookSecret = p.webhookSecret.trim();
  }
  if (p.clearWebhookSecret === true) db.paymentConfig.webhookSecret = '';
  if (p.checkoutUrlPath !== undefined) db.paymentConfig.checkoutUrlPath = String(p.checkoutUrlPath).trim();
  if (p.transactionIdPath !== undefined) db.paymentConfig.transactionIdPath = String(p.transactionIdPath).trim();
  if (p.payloadTemplate !== undefined) {
    try {
      // Validate template roughly by replacing tokens with dummy JSON values
      const testStr = String(p.payloadTemplate).replace(/\{\{[^}]+\}\}/g, '1');
      JSON.parse(testStr);
      db.paymentConfig.payloadTemplate = String(p.payloadTemplate);
    } catch (err) {
      return res.status(400).json({ error: `Invalid JSON payload template: ${err.message}` });
    }
  }
  db.paymentConfig.updatedAt = new Date().toISOString();
  await persistDb();
  res.json({ ok: true, updatedAt: db.paymentConfig.updatedAt });
});

app.post('/api/admin/payment-config/test-webhook', requireAdmin, async (req, res) => {
  const effective = getEffectivePaymentConfig(db.paymentConfig);
  const { bookingId, status = 'paid' } = req.body || {};
  const target = db.bookings.find((b) => b.id === bookingId || b.pnr === bookingId);
  if (!target) return res.status(404).json({ error: 'Booking ID or PNR not found.' });

  const body = JSON.stringify({
    booking_id: target.id,
    pnr: target.pnr,
    status,
    transaction_id: `WH_TEST_${Date.now()}`,
  });
  const headers = { 'Content-Type': 'application/json' };
  if (effective.webhookSecret) {
    headers['x-webhook-signature'] = crypto
      .createHmac('sha256', effective.webhookSecret)
      .update(body)
      .digest('hex');
  }

  try {
    const resp = await fetch(`http://127.0.0.1:${PORT}/api/payments/webhook`, {
      method: 'POST',
      headers,
      body,
    });
    const data = await resp.json();
    res.status(resp.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const p = req.body || {};
  const fields = ['brandName', 'tagline', 'currencyCode', 'currencySymbol', 'supportEmail', 'supportPhone'];
  for (const f of fields) {
    if (p[f] !== undefined) db.settings[f] = String(p[f]).trim();
  }
  if (p.taxPercent !== undefined) db.settings.taxPercent = Math.max(0, Math.min(30, Number(p.taxPercent) || 0));
  if (p.holdMinutes !== undefined) db.settings.holdMinutes = Math.max(3, Math.min(30, Number(p.holdMinutes) || 10));
  await persistDb();
  res.json({ settings: db.settings });
});

// ---------------------------------------------------------------------------
// Static SPA serving (production single-port deployment)
// ---------------------------------------------------------------------------

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint not found.' });
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SafarLine Bus Booking API running on http://0.0.0.0:${PORT}`);
  console.log(`Default admin login: ${process.env.ADMIN_EMAIL || 'admin@safarline.com'} / ${process.env.ADMIN_PASSWORD ? '(from env)' : 'Admin@123'}`);
});
