/**
 * Shared deterministic bus seat layout generator used by both the Express API
 * (for authoritative seat validation & pricing) and the React UI (for the
 * airplane-style interactive bus cabin map and live admin preview).
 */

export const LAYOUT_TEMPLATES = [
  {
    id: '2+2',
    label: '2+2 Executive Seater',
    shortLabel: '2+2 Seater',
    description: 'Two reclining seats on each side of a central aisle',
    leftCols: 2,
    rightCols: 2,
    decks: ['lower'],
    defaultCapacity: 40,
    minCapacity: 12,
    maxCapacity: 60,
    seatType: 'seater',
  },
  {
    id: '2+1',
    label: '2+1 Luxury Pushback',
    shortLabel: '2+1 Luxury',
    description: 'Wide solo window seats on the left and paired seats on the right',
    leftCols: 1,
    rightCols: 2,
    decks: ['lower'],
    defaultCapacity: 30,
    minCapacity: 9,
    maxCapacity: 48,
    seatType: 'seater',
  },
  {
    id: 'sleeper',
    label: 'Dual-Deck AC Sleeper',
    shortLabel: 'Sleeper (L+U)',
    description: 'Lower and Upper decks with 1+2 horizontal sleeper berths',
    leftCols: 1,
    rightCols: 2,
    decks: ['lower', 'upper'],
    defaultCapacity: 30,
    minCapacity: 12,
    maxCapacity: 48,
    seatType: 'sleeper',
  },
  {
    id: 'mini',
    label: '1+2 Mini Coach / Traveller',
    shortLabel: 'Mini Coach',
    description: 'Intimate touring van layout ideal for hill stations & private groups',
    leftCols: 1,
    rightCols: 2,
    decks: ['lower'],
    defaultCapacity: 18,
    minCapacity: 8,
    maxCapacity: 27,
    seatType: 'seater',
  },
];

export function getLayoutTemplate(layoutType) {
  return LAYOUT_TEMPLATES.find((t) => t.id === layoutType) || LAYOUT_TEMPLATES[0];
}

function seatPositionLabel(colIndex, leftCols, rightCols, isBackRow) {
  if (isBackRow) {
    if (colIndex === 0 || colIndex === leftCols + rightCols) return 'Back Window';
    return 'Back Center';
  }
  const totalCols = leftCols + rightCols;
  if (leftCols === 1 && colIndex === 0) return 'Solo Window';
  if (colIndex === 0 || colIndex === totalCols - 1) return 'Window';
  return 'Aisle';
}

function buildSingleDeck({
  deck,
  capacity,
  leftCols,
  rightCols,
  seatType,
  basePrice,
  windowSurcharge,
  upperDeckDiscount,
  codePrefix,
  allowRearBench,
}) {
  const perRow = leftCols + rightCols;
  const seats = [];
  const rows = [];

  if (capacity <= 0) return { seats, rows };

  let remaining = capacity;
  let rearBenchCount = 0;

  // Give standard 2+2 coaches a realistic 5-seat rear lounge bench when cleanly fitting
  if (allowRearBench && remaining >= perRow + 5 && remaining % perRow === 1) {
    rearBenchCount = 5;
    remaining -= 5;
  }

  const fullRows = Math.floor(remaining / perRow);
  const partialCount = remaining % perRow;
  const colLetters = ['A', 'B', 'C', 'D', 'E'];

  const calcPrice = (position) => {
    let price = Number(basePrice) || 0;
    if (deck === 'upper') {
      price = Math.max(50, price - (Number(upperDeckDiscount) || 0));
    }
    if (
      (position === 'Window' || position === 'Solo Window' || position === 'Back Window') &&
      Number(windowSurcharge) > 0
    ) {
      price += Number(windowSurcharge);
    }
    return Math.round(price);
  };

  for (let r = 1; r <= fullRows; r++) {
    const left = [];
    const right = [];
    for (let c = 0; c < perRow; c++) {
      const code = `${codePrefix}${r}${colLetters[c]}`;
      const position = seatPositionLabel(c, leftCols, rightCols, false);
      const seat = {
        id: code,
        code,
        deck,
        row: r,
        col: c,
        side: c < leftCols ? 'left' : 'right',
        seatType,
        position,
        isWindow: position === 'Window' || position === 'Solo Window',
        isSolo: position === 'Solo Window',
        price: calcPrice(position),
      };
      seats.push(seat);
      if (c < leftCols) left.push(seat);
      else right.push(seat);
    }
    rows.push({ rowNumber: r, isBackBench: false, left, right, bench: [] });
  }

  if (partialCount > 0) {
    const r = fullRows + 1;
    const bench = [];
    for (let c = 0; c < partialCount; c++) {
      const code = `${codePrefix}${r}${colLetters[c]}`;
      const isEdge = c === 0 || c === partialCount - 1;
      const position = partialCount === 1 ? 'Solo Window' : isEdge ? 'Window' : 'Aisle';
      const seat = {
        id: code,
        code,
        deck,
        row: r,
        col: c,
        side: c < leftCols ? 'left' : 'right',
        seatType,
        position,
        isWindow: isEdge,
        isSolo: partialCount === 1,
        price: calcPrice(position),
      };
      seats.push(seat);
      bench.push(seat);
    }
    // Render partial row centered or left+right cleanly
    if (partialCount <= perRow && rearBenchCount === 0) {
      const left = bench.slice(0, Math.min(leftCols, bench.length));
      const right = bench.slice(left.length);
      rows.push({ rowNumber: r, isBackBench: false, left, right, bench: [] });
    } else {
      rows.push({ rowNumber: r, isBackBench: true, left: [], right: [], bench });
    }
  }

  if (rearBenchCount > 0) {
    const r = fullRows + (partialCount > 0 ? 2 : 1);
    const bench = [];
    for (let c = 0; c < rearBenchCount; c++) {
      const code = `${codePrefix}${r}${colLetters[c]}`;
      const isEdge = c === 0 || c === rearBenchCount - 1;
      const position = isEdge ? 'Back Window' : 'Back Center';
      const seat = {
        id: code,
        code,
        deck,
        row: r,
        col: c,
        side: 'bench',
        seatType,
        position,
        isWindow: isEdge,
        isSolo: false,
        price: calcPrice(position),
      };
      seats.push(seat);
      bench.push(seat);
    }
    rows.push({ rowNumber: r, isBackBench: true, left: [], right: [], bench });
  }

  return { seats, rows };
}

/**
 * Generates the full seating layout for a bus configuration.
 */
export function generateBusLayout(bus) {
  const template = getLayoutTemplate(bus?.layoutType);
  const rawCap = Number(bus?.seatCapacity) || template.defaultCapacity;
  const capacity = Math.max(4, Math.min(64, Math.floor(rawCap)));
  const basePrice = Number(bus?.basePrice) || 999;
  const windowSurcharge = Number(bus?.windowSurcharge) || 0;
  const upperDeckDiscount = Number(bus?.upperDeckDiscount) || 0;

  if (template.decks.length === 2) {
    const lowerCap = Math.ceil(capacity / 2);
    const upperCap = capacity - lowerCap;
    const lower = buildSingleDeck({
      deck: 'lower',
      capacity: lowerCap,
      leftCols: template.leftCols,
      rightCols: template.rightCols,
      seatType: template.seatType,
      basePrice,
      windowSurcharge,
      upperDeckDiscount: 0,
      codePrefix: 'L',
      allowRearBench: false,
    });
    const upper = buildSingleDeck({
      deck: 'upper',
      capacity: upperCap,
      leftCols: template.leftCols,
      rightCols: template.rightCols,
      seatType: template.seatType,
      basePrice,
      windowSurcharge,
      upperDeckDiscount,
      codePrefix: 'U',
      allowRearBench: false,
    });
    return {
      template,
      capacity,
      isDualDeck: true,
      decks: [
        { id: 'lower', label: 'Lower Deck', rows: lower.rows, seats: lower.seats },
        { id: 'upper', label: 'Upper Deck', rows: upper.rows, seats: upper.seats },
      ],
      allSeats: [...lower.seats, ...upper.seats],
      seatMap: Object.fromEntries([...lower.seats, ...upper.seats].map((s) => [s.id, s])),
    };
  }

  const single = buildSingleDeck({
    deck: 'lower',
    capacity,
    leftCols: template.leftCols,
    rightCols: template.rightCols,
    seatType: template.seatType,
    basePrice,
    windowSurcharge,
    upperDeckDiscount: 0,
    codePrefix: '',
    allowRearBench: template.id === '2+2',
  });

  return {
    template,
    capacity,
    isDualDeck: false,
    decks: [{ id: 'lower', label: 'Main Cabin', rows: single.rows, seats: single.seats }],
    allSeats: single.seats,
    seatMap: Object.fromEntries(single.seats.map((s) => [s.id, s])),
  };
}

export function formatCurrency(amount, currencySymbol = '₹', currencyCode = 'INR') {
  const num = Number(amount) || 0;
  const formatted = currencyCode === 'INR'
    ? num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
    : num.toLocaleString('en-US', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  return `${currencySymbol}${formatted}`;
}
