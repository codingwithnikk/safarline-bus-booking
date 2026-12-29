import { generateBusLayout } from './shared/seatLayout.js';

const STORAGE_KEY = 'safarline_gh_pages_demo_v1';

function dateOnly(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function asset(name) {
  return `${import.meta.env.BASE_URL}images/${name}`;
}

function createSeed() {
  return {
    settings: {
      brandName: 'SafarLine',
      tagline: 'Curated Tour & Coach Reservations',
      currencyCode: 'INR',
      currencySymbol: '₹',
      taxPercent: 5,
      holdMinutes: 10,
      supportEmail: 'support@safarline.com',
      supportPhone: '+91 1800 102 7232',
      paymentMode: 'sandbox',
      paymentProviderName: 'SafarLine Sandbox Checkout (Demo)',
    },
    paymentConfig: {
      mode: 'sandbox',
      providerName: 'Custom Payment Page API',
      apiUrl: '',
      httpMethod: 'POST',
      authHeaderName: 'Authorization',
      authScheme: 'Bearer',
      apiKeyMasked: '',
      hasApiKey: false,
      webhookSecretMasked: '',
      hasWebhookSecret: false,
      checkoutUrlPath: 'payment_url',
      transactionIdPath: 'transaction_id',
      payloadTemplate: JSON.stringify(
        {
          order_id: '{{booking_id}}',
          pnr: '{{pnr}}',
          amount: '{{amount}}',
          currency: '{{currency}}',
          description: 'Bus ticket {{pnr}} ({{seats}})',
          customer: {
            name: '{{customer_name}}',
            email: '{{customer_email}}',
            phone: '{{customer_phone}}',
          },
          return_url: '{{return_url}}',
          cancel_url: '{{cancel_url}}',
          webhook_url: '{{webhook_url}}',
        },
        null,
        2
      ),
      envOverrides: {},
      updatedAt: new Date().toISOString(),
    },
    buses: [
      {
        id: 'bus-goa-01',
        code: 'SL-101',
        name: 'Konkan Coastal Express',
        operator: 'SafarLine Signature',
        busType: 'Volvo Multi-Axle AC',
        origin: 'Mumbai',
        destination: 'Goa',
        departureDate: dateOnly(2),
        departureTime: '20:30',
        arrivalTime: '07:45',
        duration: '11h 15m',
        layoutType: '2+1',
        seatCapacity: 30,
        basePrice: 1450,
        windowSurcharge: 150,
        upperDeckDiscount: 0,
        rating: 4.9,
        amenities: ['Wi-Fi', 'Charging Ports', 'Water Bottle', 'Blanket', 'Live GPS', 'Recliner'],
        pickupPoints: [
          { time: '20:00', location: 'Dadar East – Swaminarayan Temple' },
          { time: '20:30', location: 'Vashi Plaza Bus Bay' },
          { time: '21:10', location: 'Panvel McDonald’s Junction' },
        ],
        dropPoints: [
          { time: '06:50', location: 'Mapusa KTC Stand' },
          { time: '07:20', location: 'Calangute Circle' },
          { time: '07:45', location: 'Panaji Kadamba Terminus' },
        ],
        blockedSeats: ['10C'],
        active: true,
        featured: true,
        image: asset('hero-coach.jpg'),
      },
      {
        id: 'bus-manali-02',
        code: 'SL-204',
        name: 'Himalayan Star Sleeper',
        operator: 'SafarLine Alpine',
        busType: 'AC Dual-Deck Sleeper',
        origin: 'Delhi',
        destination: 'Manali',
        departureDate: dateOnly(3),
        departureTime: '19:15',
        arrivalTime: '08:30',
        duration: '13h 15m',
        layoutType: 'sleeper',
        seatCapacity: 30,
        basePrice: 1850,
        windowSurcharge: 100,
        upperDeckDiscount: 200,
        rating: 4.8,
        amenities: ['Blanket', 'Reading Light', 'Charging Ports', 'Water Bottle', 'Live GPS', 'Washroom'],
        pickupPoints: [
          { time: '18:45', location: 'Majnu Ka Tilla – Volvo Bay' },
          { time: '19:15', location: 'ISBT Kashmere Gate Gate 4' },
        ],
        dropPoints: [
          { time: '07:40', location: 'Kullu Bhuntar Bridge' },
          { time: '08:30', location: 'Manali Private Volvo Stand' },
        ],
        blockedSeats: [],
        active: true,
        featured: true,
        image: asset('mountain-route.jpg'),
      },
      {
        id: 'bus-udaipur-03',
        code: 'SL-308',
        name: 'Mewar Royal Heritage Coach',
        operator: 'SafarLine Classics',
        busType: 'AC Executive Seater',
        origin: 'Jaipur',
        destination: 'Udaipur',
        departureDate: dateOnly(2),
        departureTime: '07:00',
        arrivalTime: '13:45',
        duration: '6h 45m',
        layoutType: '2+2',
        seatCapacity: 40,
        basePrice: 890,
        windowSurcharge: 80,
        upperDeckDiscount: 0,
        rating: 4.7,
        amenities: ['Wi-Fi', 'Charging Ports', 'Water Bottle', 'Recliner', 'Live GPS'],
        pickupPoints: [
          { time: '06:40', location: 'Sindhi Camp Metro Gate 2' },
          { time: '07:00', location: '200 Feet Bypass Ajmer Road' },
        ],
        dropPoints: [
          { time: '13:15', location: 'Udiapole Circle' },
          { time: '13:45', location: 'Fateh Sagar Lake Promenade' },
        ],
        blockedSeats: ['1A'],
        active: true,
        featured: true,
        image: asset('heritage-route.jpg'),
      },
      {
        id: 'bus-ooty-04',
        code: 'SL-412',
        name: 'Nilgiri Mist Luxury Liner',
        operator: 'SafarLine Signature',
        busType: 'Scania Multi-Axle Semi-Sleeper',
        origin: 'Bengaluru',
        destination: 'Ooty',
        departureDate: dateOnly(4),
        departureTime: '22:00',
        arrivalTime: '06:15',
        duration: '8h 15m',
        layoutType: '2+2',
        seatCapacity: 36,
        basePrice: 1120,
        windowSurcharge: 100,
        upperDeckDiscount: 0,
        rating: 4.8,
        amenities: ['Blanket', 'Charging Ports', 'Water Bottle', 'Reading Light', 'Live GPS'],
        pickupPoints: [
          { time: '21:30', location: 'Indiranagar 100ft Road' },
          { time: '22:00', location: 'Majestic Anand Rao Circle' },
        ],
        dropPoints: [
          { time: '05:45', location: 'Coonoor Bus Stand' },
          { time: '06:15', location: 'Ooty Charing Cross' },
        ],
        blockedSeats: [],
        active: true,
        featured: false,
        image: asset('coach-interior.jpg'),
      },
      {
        id: 'bus-maha-05',
        code: 'SL-509',
        name: 'Sahyadri Weekend Traveller',
        operator: 'SafarLine Boutique',
        busType: 'Luxury Mini Coach',
        origin: 'Pune',
        destination: 'Mahabaleshwar',
        departureDate: dateOnly(1),
        departureTime: '06:30',
        arrivalTime: '10:15',
        duration: '3h 45m',
        layoutType: 'mini',
        seatCapacity: 18,
        basePrice: 650,
        windowSurcharge: 50,
        upperDeckDiscount: 0,
        rating: 4.9,
        amenities: ['Charging Ports', 'Water Bottle', 'Recliner', 'Live GPS'],
        pickupPoints: [
          { time: '06:15', location: 'Shivajinagar Bank of Maharashtra' },
          { time: '06:30', location: 'Swargate ST Stand Gate 1' },
        ],
        dropPoints: [
          { time: '09:50', location: 'Panchgani Table Land Stop' },
          { time: '10:15', location: 'Mahabaleshwar Main Market' },
        ],
        blockedSeats: [],
        active: true,
        featured: false,
        image: asset('mountain-route.jpg'),
      },
      {
        id: 'bus-pond-06',
        code: 'SL-615',
        name: 'Coromandel Breeze Coach',
        operator: 'SafarLine Coastal',
        busType: 'Volvo AC Seater',
        origin: 'Chennai',
        destination: 'Pondicherry',
        departureDate: dateOnly(2),
        departureTime: '07:30',
        arrivalTime: '11:00',
        duration: '3h 30m',
        layoutType: '2+1',
        seatCapacity: 27,
        basePrice: 580,
        windowSurcharge: 70,
        upperDeckDiscount: 0,
        rating: 4.6,
        amenities: ['Wi-Fi', 'Charging Ports', 'Water Bottle', 'Recliner'],
        pickupPoints: [
          { time: '07:00', location: 'Koyambedu Omni Bus Stand' },
          { time: '07:30', location: 'Thiruvanmiyur ECR Signal' },
        ],
        dropPoints: [
          { time: '10:40', location: 'Auroville Visitor Junction' },
          { time: '11:00', location: 'White Town Rock Beach' },
        ],
        blockedSeats: [],
        active: true,
        featured: false,
        image: asset('hero-coach.jpg'),
      },
    ],
    bookings: [
      {
        id: 'bkg-seed-1',
        pnr: 'SF84219',
        busId: 'bus-goa-01',
        seats: ['1A', '2A', '2B', '2C'],
        passengers: [
          { seat: '1A', name: 'Aarav Mehta', age: 29, gender: 'Male' },
          { seat: '2A', name: 'Diya Nair', age: 27, gender: 'Female' },
          { seat: '2B', name: 'Kabir Shah', age: 31, gender: 'Male' },
          { seat: '2C', name: 'Meera Shah', age: 28, gender: 'Female' },
        ],
        contactName: 'Aarav Mehta',
        contactEmail: 'aarav.mehta@example.com',
        contactPhone: '+91 98201 44510',
        pickupPoint: 'Dadar East – Swaminarayan Temple',
        dropPoint: 'Panaji Kadamba Terminus',
        subtotal: 6100,
        taxes: 305,
        totalAmount: 6405,
        currency: 'INR',
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMode: 'sandbox',
        paymentRef: 'TXN_SL_881204',
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      },
      {
        id: 'bkg-seed-3',
        pnr: 'SF91004',
        busId: 'bus-manali-02',
        seats: ['L1A', 'L2B', 'L2C', 'U1A', 'U3C'],
        passengers: [
          { seat: 'L1A', name: 'Ananya Verma', age: 26, gender: 'Female' },
          { seat: 'L2B', name: 'Dev Kapoor', age: 28, gender: 'Male' },
          { seat: 'L2C', name: 'Riya Kapoor', age: 25, gender: 'Female' },
          { seat: 'U1A', name: 'Siddharth Sen', age: 32, gender: 'Male' },
          { seat: 'U3C', name: 'Neha Gill', age: 27, gender: 'Female' },
        ],
        contactName: 'Ananya Verma',
        contactEmail: 'ananya.v@example.com',
        contactPhone: '+91 99102 77881',
        pickupPoint: 'ISBT Kashmere Gate Gate 4',
        dropPoint: 'Manali Private Volvo Stand',
        subtotal: 8950,
        taxes: 448,
        totalAmount: 9398,
        currency: 'INR',
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMode: 'sandbox',
        paymentRef: 'TXN_SL_904112',
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      },
      {
        id: 'bkg-seed-4',
        pnr: 'SF72011',
        busId: 'bus-udaipur-03',
        seats: ['1C', '1D', '2A', '2B', '3D'],
        passengers: [
          { seat: '1C', name: 'Priya Rathore', age: 30, gender: 'Female' },
          { seat: '1D', name: 'Karan Rathore', age: 32, gender: 'Male' },
          { seat: '2A', name: 'Ishita Jain', age: 24, gender: 'Female' },
          { seat: '2B', name: 'Tushar Jain', age: 26, gender: 'Male' },
          { seat: '3D', name: 'Maya Sharma', age: 41, gender: 'Female' },
        ],
        contactName: 'Priya Rathore',
        contactEmail: 'priya.r@example.com',
        contactPhone: '+91 94140 22198',
        pickupPoint: 'Sindhi Camp Metro Gate 2',
        dropPoint: 'Fateh Sagar Lake Promenade',
        subtotal: 4610,
        taxes: 231,
        totalAmount: 4841,
        currency: 'INR',
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMode: 'sandbox',
        paymentRef: 'TXN_SL_701988',
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      },
    ],
    webhookLogs: [],
    adminLoggedIn: false,
  };
}

function readDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const seed = createSeed();
  writeDb(seed);
  return seed;
}

function writeDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

function getSeatStatus(db, bus) {
  const booked = new Set();
  const held = new Set();
  const passengersBySeat = {};
  for (const b of db.bookings) {
    if (b.busId !== bus.id) continue;
    if (b.status === 'confirmed') {
      for (const s of b.seats) {
        booked.add(s);
        const p = (b.passengers || []).find((x) => x.seat === s);
        passengersBySeat[s] = {
          pnr: b.pnr,
          bookingId: b.id,
          name: p?.name || b.contactName,
          phone: b.contactPhone,
          status: 'confirmed',
        };
      }
    } else if (b.status === 'pending_payment') {
      for (const s of b.seats) held.add(s);
    }
  }
  return {
    bookedSeats: Array.from(booked),
    heldSeats: Array.from(held),
    blockedSeats: Array.isArray(bus.blockedSeats) ? bus.blockedSeats : [],
    passengersBySeat,
  };
}

function enrichBus(db, bus) {
  const layout = generateBusLayout(bus);
  const status = getSeatStatus(db, bus);
  const taken = new Set([...status.bookedSeats, ...status.heldSeats, ...status.blockedSeats]);
  const availableSeats = layout.allSeats.filter((s) => !taken.has(s.id)).length;
  const minPrice = layout.allSeats.reduce((m, s) => Math.min(m, s.price), bus.basePrice);
  const maxPrice = layout.allSeats.reduce((m, s) => Math.max(m, s.price), bus.basePrice);
  return {
    ...bus,
    image: bus.image?.startsWith('/images/')
      ? `${import.meta.env.BASE_URL}${bus.image.slice(1)}`
      : bus.image,
    totalSeats: layout.capacity,
    availableSeats,
    bookedCount: status.bookedSeats.length,
    heldCount: status.heldSeats.length,
    blockedCount: status.blockedSeats.length,
    minPrice,
    maxPrice,
    isDualDeck: layout.isDualDeck,
    layoutLabel: layout.template.shortLabel,
  };
}

function normalizeImageForSave(url) {
  if (!url) return asset('hero-coach.jpg');
  if (url.startsWith('/images/')) return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  return url;
}

const adminUser = {
  id: 'admin-1',
  name: 'Fleet Administrator',
  email: 'admin@safarline.com',
  role: 'admin',
};

export const demoApi = {
  getPublicSettings: async () => readDb().settings,

  getBuses: async (params = {}) => {
    const db = readDb();
    let list = db.buses.filter((b) => b.active !== false);
    if (params.origin?.trim()) {
      const q = params.origin.toLowerCase();
      list = list.filter((b) => b.origin.toLowerCase().includes(q));
    }
    if (params.destination?.trim()) {
      const q = params.destination.toLowerCase();
      list = list.filter((b) => b.destination.toLowerCase().includes(q));
    }
    if (params.date?.trim()) list = list.filter((b) => b.departureDate === params.date.trim());
    if (params.layout && params.layout !== 'all') {
      list = list.filter((b) => b.layoutType === params.layout);
    }
    return {
      buses: list.map((b) => enrichBus(db, b)),
      routes: Array.from(new Set(db.buses.flatMap((b) => [b.origin, b.destination]))).sort(),
    };
  },

  getBusDetail: async (id) => {
    const db = readDb();
    const bus = db.buses.find((b) => b.id === id);
    if (!bus) throw new Error('Bus not found.');
    const layout = generateBusLayout(bus);
    const status = getSeatStatus(db, bus);
    return {
      bus: enrichBus(db, bus),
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
    };
  },

  createBooking: async (payload) => {
    const db = readDb();
    const bus = db.buses.find((b) => b.id === payload.busId);
    if (!bus) throw new Error('Selected bus not found.');
    const layout = generateBusLayout(bus);
    const status = getSeatStatus(db, bus);
    const taken = new Set([...status.bookedSeats, ...status.heldSeats, ...status.blockedSeats]);
    let subtotal = 0;
    for (const s of payload.seats || []) {
      const seatObj = layout.seatMap[s];
      if (!seatObj || taken.has(s)) {
        const err = new Error(`Seat ${s} is no longer available.`);
        err.status = 409;
        throw err;
      }
      subtotal += seatObj.price;
    }
    const taxes = Math.round((subtotal * (Number(db.settings.taxPercent) || 5)) / 100);
    const pnr = `SF${Math.floor(10000 + Math.random() * 89999)}`;
    const booking = {
      id: `bkg-${Date.now().toString(36)}`,
      pnr,
      busId: bus.id,
      seats: payload.seats,
      passengers: payload.passengers || [],
      contactName: payload.contactName,
      contactEmail: payload.contactEmail,
      contactPhone: payload.contactPhone,
      pickupPoint: payload.pickupPoint,
      dropPoint: payload.dropPoint,
      subtotal,
      taxes,
      totalAmount: subtotal + taxes,
      currency: db.settings.currencyCode || 'INR',
      status: 'pending_payment',
      paymentStatus: 'pending',
      paymentMode: 'sandbox',
      paymentRef: `SBX_${pnr}`,
      createdAt: new Date().toISOString(),
    };
    db.bookings.unshift(booking);
    writeDb(db);
    return {
      booking,
      payment: { mode: 'sandbox', redirectUrl: `/pay/${booking.id}`, externalRef: booking.paymentRef },
    };
  },

  getBooking: async (id) => {
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === id || b.pnr.toLowerCase() === String(id).toLowerCase());
    if (!booking) throw new Error('Booking not found.');
    const bus = db.buses.find((b) => b.id === booking.busId) || null;
    return { booking, bus, settings: db.settings };
  },

  lookupBooking: async (query) => demoApi.getBooking(query),

  completeSandboxPayment: async ({ bookingId, outcome, method }) => {
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found.');
    if (outcome === 'success') {
      booking.status = 'confirmed';
      booking.paymentStatus = 'paid';
      booking.paymentMethod = method || 'UPI (Sandbox)';
      booking.paidAt = new Date().toISOString();
    } else if (outcome === 'cancel') {
      booking.status = 'cancelled';
      booking.paymentStatus = 'cancelled';
    } else {
      booking.status = 'payment_failed';
      booking.paymentStatus = 'failed';
    }
    writeDb(db);
    return { booking };
  },

  adminLogin: async (email, password) => {
    if (String(email).trim().toLowerCase() !== 'admin@safarline.com' || password !== 'Admin@123') {
      throw new Error('Invalid demo credentials. Use admin@safarline.com / Admin@123.');
    }
    const db = readDb();
    db.adminLoggedIn = true;
    writeDb(db);
    return { token: 'demo-token', admin: adminUser };
  },

  adminLogout: async () => {
    const db = readDb();
    db.adminLoggedIn = false;
    writeDb(db);
    return { ok: true };
  },

  adminSession: async () => {
    const db = readDb();
    return { authenticated: Boolean(db.adminLoggedIn), admin: db.adminLoggedIn ? adminUser : null };
  },

  adminMe: async () => ({ admin: adminUser }),

  adminOverview: async () => {
    const db = readDb();
    const activeBuses = db.buses.filter((b) => b.active !== false);
    const confirmed = db.bookings.filter((b) => b.status === 'confirmed');
    const pending = db.bookings.filter((b) => b.status === 'pending_payment');
    const totalRevenue = confirmed.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const totalSeatsSold = confirmed.reduce((s, b) => s + (b.seats?.length || 0), 0);
    const totalCapacity = activeBuses.reduce((s, b) => s + (Number(b.seatCapacity) || 0), 0);
    return {
      stats: {
        totalBuses: db.buses.length,
        activeBuses: activeBuses.length,
        confirmedBookings: confirmed.length,
        pendingBookings: pending.length,
        totalSeatsSold,
        totalCapacity,
        occupancyRate: totalCapacity > 0 ? Math.round((totalSeatsSold / totalCapacity) * 100) : 0,
        totalRevenue,
      },
      recentBookings: db.bookings.slice(0, 8).map((b) => ({
        ...b,
        bus: db.buses.find((x) => x.id === b.busId) || null,
      })),
      buses: db.buses.map((b) => enrichBus(db, b)),
    };
  },

  adminCreateBus: async (payload) => {
    const db = readDb();
    const bus = {
      ...payload,
      id: `bus-${Date.now().toString(36)}`,
      code: payload.code?.trim().toUpperCase() || `SL-${Math.floor(100 + Math.random() * 899)}`,
      rating: 4.8,
      blockedSeats: [],
      active: payload.active !== false,
      image: normalizeImageForSave(payload.image),
    };
    db.buses.unshift(bus);
    writeDb(db);
    return { bus: enrichBus(db, bus) };
  },

  adminUpdateBus: async (id, payload) => {
    const db = readDb();
    const bus = db.buses.find((b) => b.id === id);
    if (!bus) throw new Error('Bus not found.');
    Object.assign(bus, { ...payload, image: normalizeImageForSave(payload.image || bus.image) });
    writeDb(db);
    return { bus: enrichBus(db, bus) };
  },

  adminDeleteBus: async (id) => {
    const db = readDb();
    db.buses = db.buses.filter((b) => b.id !== id);
    writeDb(db);
    return { deleted: id };
  },

  adminBusManifest: async (id) => {
    const db = readDb();
    const bus = db.buses.find((b) => b.id === id);
    if (!bus) throw new Error('Bus not found.');
    return {
      bus: enrichBus(db, bus),
      layout: generateBusLayout(bus),
      seatStatus: getSeatStatus(db, bus),
    };
  },

  adminToggleBlockSeat: async (id, seatId) => {
    const db = readDb();
    const bus = db.buses.find((b) => b.id === id);
    if (!bus) throw new Error('Bus not found.');
    const set = new Set(bus.blockedSeats || []);
    if (set.has(seatId)) set.delete(seatId);
    else set.add(seatId);
    bus.blockedSeats = Array.from(set);
    writeDb(db);
    return { blockedSeats: bus.blockedSeats };
  },

  adminBookings: async (params = {}) => {
    const db = readDb();
    let list = db.bookings.slice();
    if (params.status && params.status !== 'all') list = list.filter((b) => b.status === params.status);
    if (params.q?.trim()) {
      const q = params.q.toLowerCase();
      list = list.filter(
        (b) =>
          b.pnr.toLowerCase().includes(q) ||
          b.contactName.toLowerCase().includes(q) ||
          b.contactEmail.toLowerCase().includes(q) ||
          (b.seats || []).some((s) => s.toLowerCase().includes(q))
      );
    }
    return {
      bookings: list.map((b) => ({
        ...b,
        bus: db.buses.find((x) => x.id === b.busId) || null,
      })),
    };
  },

  adminUpdateBookingStatus: async (id, status) => {
    const db = readDb();
    const b = db.bookings.find((x) => x.id === id);
    if (!b) throw new Error('Booking not found.');
    b.status = status;
    b.paymentStatus = status === 'confirmed' ? 'paid' : status;
    writeDb(db);
    return { booking: b };
  },

  adminGetPaymentConfig: async () => {
    const db = readDb();
    const origin = window.location.origin;
    return {
      config: db.paymentConfig,
      endpoints: {
        webhookUrl: `${origin}/api/payments/webhook (active when deployed on Render/Railway)`,
        returnUrlPattern: `${origin}/#/booking/:bookingId/status?result=return`,
        cancelUrlPattern: `${origin}/#/booking/:bookingId/status?result=cancel`,
      },
      webhookLogs: db.webhookLogs || [],
    };
  },

  adminSavePaymentConfig: async (payload) => {
    const db = readDb();
    db.paymentConfig = {
      ...db.paymentConfig,
      ...payload,
      hasApiKey: Boolean(payload.apiKey || db.paymentConfig.hasApiKey),
      apiKeyMasked: payload.apiKey ? '•••saved•••' : db.paymentConfig.apiKeyMasked,
      hasWebhookSecret: Boolean(payload.webhookSecret || db.paymentConfig.hasWebhookSecret),
      webhookSecretMasked: payload.webhookSecret ? '•••saved•••' : db.paymentConfig.webhookSecretMasked,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
    return { ok: true, updatedAt: db.paymentConfig.updatedAt };
  },

  adminTestWebhook: async (bookingId, status = 'paid') => {
    const db = readDb();
    const target = db.bookings.find((b) => b.id === bookingId || b.pnr === bookingId);
    if (!target) throw new Error('Booking PNR not found.');
    if (status === 'paid') {
      target.status = 'confirmed';
      target.paymentStatus = 'paid';
      target.paymentRef = `WH_DEMO_${Date.now()}`;
    }
    db.webhookLogs.unshift({
      id: `wh-${Date.now()}`,
      receivedAt: new Date().toISOString(),
      signatureVerified: true,
      payload: { booking_id: target.id, pnr: target.pnr, status },
    });
    writeDb(db);
    return { ok: true, bookingId: target.id, status: target.status };
  },

  adminSaveSettings: async (payload) => {
    const db = readDb();
    db.settings = { ...db.settings, ...payload };
    writeDb(db);
    return { settings: db.settings };
  },
};
