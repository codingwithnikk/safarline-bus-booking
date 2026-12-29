import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function addDaysISO(daysAhead, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateOnly(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function buildSeedData() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@safarline.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

  const buses = [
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
      image: '/images/hero-coach.jpg',
      createdAt: addDaysISO(-10, 9),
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
        { time: '20:00', location: 'Karnal Bypass Highway Point' },
      ],
      dropPoints: [
        { time: '07:40', location: 'Kullu Bhuntar Bridge' },
        { time: '08:10', location: 'Patlikuhal Market' },
        { time: '08:30', location: 'Manali Private Volvo Stand' },
      ],
      blockedSeats: [],
      active: true,
      featured: true,
      image: '/images/mountain-route.jpg',
      createdAt: addDaysISO(-9, 11),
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
      image: '/images/heritage-route.jpg',
      createdAt: addDaysISO(-8, 14),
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
        { time: '22:30', location: 'Mysuru Road Satellite Stand' },
      ],
      dropPoints: [
        { time: '05:45', location: 'Coonoor Bus Stand' },
        { time: '06:15', location: 'Ooty Charing Cross' },
      ],
      blockedSeats: [],
      active: true,
      featured: false,
      image: '/images/coach-interior.jpg',
      createdAt: addDaysISO(-6, 10),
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
      image: '/images/mountain-route.jpg',
      createdAt: addDaysISO(-5, 16),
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
      image: '/images/hero-coach.jpg',
      createdAt: addDaysISO(-4, 12),
    },
  ];

  const bookings = [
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
      createdAt: addDaysISO(-1, 14),
      paidAt: addDaysISO(-1, 14, 2),
      expiresAt: null,
    },
    {
      id: 'bkg-seed-2',
      pnr: 'SF84220',
      busId: 'bus-goa-01',
      seats: ['5B', '5C', '6A'],
      passengers: [
        { seat: '5B', name: 'Rohan Joshi', age: 34, gender: 'Male' },
        { seat: '5C', name: 'Sneha Joshi', age: 31, gender: 'Female' },
        { seat: '6A', name: 'Vikram Rao', age: 38, gender: 'Male' },
      ],
      contactName: 'Rohan Joshi',
      contactEmail: 'rohan.j@example.com',
      contactPhone: '+91 98190 33112',
      pickupPoint: 'Vashi Plaza Bus Bay',
      dropPoint: 'Calangute Circle',
      subtotal: 4650,
      taxes: 233,
      totalAmount: 4883,
      currency: 'INR',
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMode: 'sandbox',
      paymentRef: 'TXN_SL_881209',
      createdAt: addDaysISO(-1, 16),
      paidAt: addDaysISO(-1, 16, 4),
      expiresAt: null,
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
      createdAt: addDaysISO(-2, 11),
      paidAt: addDaysISO(-2, 11, 3),
      expiresAt: null,
    },
    {
      id: 'bkg-seed-4',
      pnr: 'SF72011',
      busId: 'bus-udaipur-03',
      seats: ['1C', '1D', '2A', '2B', '3D', '4A', '4B'],
      passengers: [
        { seat: '1C', name: 'Priya Rathore', age: 30, gender: 'Female' },
        { seat: '1D', name: 'Karan Rathore', age: 32, gender: 'Male' },
        { seat: '2A', name: 'Ishita Jain', age: 24, gender: 'Female' },
        { seat: '2B', name: 'Tushar Jain', age: 26, gender: 'Male' },
        { seat: '3D', name: 'Maya Sharma', age: 41, gender: 'Female' },
        { seat: '4A', name: 'Rajeev Sharma', age: 44, gender: 'Male' },
        { seat: '4B', name: 'Kriti Sharma', age: 18, gender: 'Female' },
      ],
      contactName: 'Priya Rathore',
      contactEmail: 'priya.r@example.com',
      contactPhone: '+91 94140 22198',
      pickupPoint: 'Sindhi Camp Metro Gate 2',
      dropPoint: 'Fateh Sagar Lake Promenade',
      subtotal: 6550,
      taxes: 328,
      totalAmount: 6878,
      currency: 'INR',
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMode: 'sandbox',
      paymentRef: 'TXN_SL_701988',
      createdAt: addDaysISO(-1, 9),
      paidAt: addDaysISO(-1, 9, 1),
      expiresAt: null,
    },
    {
      id: 'bkg-seed-5',
      pnr: 'SF66210',
      busId: 'bus-ooty-04',
      seats: ['2A', '2D', '3A', '3B'],
      passengers: [
        { seat: '2A', name: 'Arjun Menon', age: 33, gender: 'Male' },
        { seat: '2D', name: 'Kavya Iyer', age: 29, gender: 'Female' },
        { seat: '3A', name: 'Nikhil Rao', age: 35, gender: 'Male' },
        { seat: '3B', name: 'Pooja Rao', age: 32, gender: 'Female' },
      ],
      contactName: 'Arjun Menon',
      contactEmail: 'arjun.m@example.com',
      contactPhone: '+91 98450 55671',
      pickupPoint: 'Majestic Anand Rao Circle',
      dropPoint: 'Ooty Charing Cross',
      subtotal: 4780,
      taxes: 239,
      totalAmount: 5019,
      currency: 'INR',
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMode: 'sandbox',
      paymentRef: 'TXN_SL_665412',
      createdAt: addDaysISO(-3, 18),
      paidAt: addDaysISO(-3, 18, 2),
      expiresAt: null,
    },
    {
      id: 'bkg-seed-6',
      pnr: 'SF51092',
      busId: 'bus-maha-05',
      seats: ['1A', '2B', '2C'],
      passengers: [
        { seat: '1A', name: 'Tanvi Kulkarni', age: 25, gender: 'Female' },
        { seat: '2B', name: 'Omkar Deshmukh', age: 28, gender: 'Male' },
        { seat: '2C', name: 'Sana Shaikh', age: 27, gender: 'Female' },
      ],
      contactName: 'Tanvi Kulkarni',
      contactEmail: 'tanvi.k@example.com',
      contactPhone: '+91 97650 88219',
      pickupPoint: 'Swargate ST Stand Gate 1',
      dropPoint: 'Mahabaleshwar Main Market',
      subtotal: 2050,
      taxes: 103,
      totalAmount: 2153,
      currency: 'INR',
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMode: 'sandbox',
      paymentRef: 'TXN_SL_509112',
      createdAt: addDaysISO(-1, 20),
      paidAt: addDaysISO(-1, 20, 1),
      expiresAt: null,
    },
  ];

  return {
    meta: {
      version: 1,
      sessionSecret,
    },
    admins: [
      {
        id: 'admin-1',
        name: 'Fleet Administrator',
        email: adminEmail.toLowerCase(),
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
      },
    ],
    settings: {
      brandName: 'SafarLine',
      tagline: 'Curated Tour & Coach Reservations',
      currencyCode: 'INR',
      currencySymbol: '₹',
      taxPercent: 5,
      holdMinutes: 10,
      supportEmail: 'support@safarline.com',
      supportPhone: '+91 1800 102 7232',
    },
    paymentConfig: {
      mode: 'sandbox', // 'sandbox' | 'custom_api'
      providerName: 'Custom Payment Page API',
      apiUrl: '',
      httpMethod: 'POST',
      authHeaderName: 'Authorization',
      authScheme: 'Bearer',
      apiKey: '',
      webhookSecret: '',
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
      updatedAt: new Date().toISOString(),
    },
    buses,
    bookings,
    webhookLogs: [],
  };
}

let cachedDb = null;
let writeQueue = Promise.resolve();

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb() {
  ensureDir();
  if (cachedDb) return cachedDb;
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw);
      return cachedDb;
    } catch (err) {
      console.error('Failed to read db.json, recreating seed:', err.message);
    }
  }
  cachedDb = buildSeedData();
  saveDbSync(cachedDb);
  return cachedDb;
}

function saveDbSync(db) {
  ensureDir();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function persistDb() {
  const snapshot = JSON.stringify(cachedDb, null, 2);
  writeQueue = writeQueue.then(async () => {
    ensureDir();
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmpFile, snapshot, 'utf8');
    await fs.promises.rename(tmpFile, DB_FILE);
  });
  return writeQueue;
}

/**
 * Releases expired pending_payment holds so abandoned checkouts free their seats.
 */
export function expireStaleHolds() {
  const db = loadDb();
  const now = Date.now();
  let changed = false;
  for (const booking of db.bookings) {
    if (booking.status === 'pending_payment' && booking.expiresAt) {
      if (new Date(booking.expiresAt).getTime() < now) {
        booking.status = 'expired';
        booking.paymentStatus = 'expired';
        changed = true;
      }
    }
  }
  if (changed) {
    persistDb().catch((err) => console.error('Failed to persist expired holds:', err));
  }
  return changed;
}

export function getBusSeatStatus(bus) {
  expireStaleHolds();
  const db = loadDb();
  const booked = new Set();
  const held = new Set();
  const passengersBySeat = {};

  for (const b of db.bookings) {
    if (b.busId !== bus.id) continue;
    if (b.status === 'confirmed') {
      for (const seat of b.seats) {
        booked.add(seat);
        const p = (b.passengers || []).find((x) => x.seat === seat);
        passengersBySeat[seat] = {
          pnr: b.pnr,
          bookingId: b.id,
          name: p?.name || b.contactName,
          gender: p?.gender || 'Unspecified',
          age: p?.age || '',
          phone: b.contactPhone,
          status: 'confirmed',
        };
      }
    } else if (b.status === 'pending_payment') {
      for (const seat of b.seats) {
        held.add(seat);
        passengersBySeat[seat] = {
          pnr: b.pnr,
          bookingId: b.id,
          name: b.contactName,
          status: 'pending_payment',
          expiresAt: b.expiresAt,
        };
      }
    }
  }

  return {
    bookedSeats: Array.from(booked),
    heldSeats: Array.from(held),
    blockedSeats: Array.isArray(bus.blockedSeats) ? bus.blockedSeats : [],
    passengersBySeat,
  };
}
