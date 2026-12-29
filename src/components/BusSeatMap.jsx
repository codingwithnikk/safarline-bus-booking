import { Ban, Disc3, DoorOpen, Layers, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCurrency } from '../shared/seatLayout.js';

/**
 * Interactive airplane-style top-down bus cabin seat selector.
 * Works in three modes:
 *  - booking: Passengers click available seats to select/deselect
 *  - admin:   Fleet managers inspect passenger details & block/unblock seats
 *  - preview: Live layout preview inside the Add/Edit Bus modal
 */
export default function BusSeatMap({
  layout,
  seatStatus = {},
  selectedSeats = [],
  onToggleSeat,
  currencySymbol = '₹',
  currencyCode = 'INR',
  mode = 'booking',
  compact = false,
}) {
  const [activeDeckId, setActiveDeckId] = useState(layout?.decks?.[0]?.id || 'lower');
  const [hoveredSeat, setHoveredSeat] = useState(null);

  const bookedSet = useMemo(() => new Set(seatStatus.bookedSeats || []), [seatStatus.bookedSeats]);
  const heldSet = useMemo(() => new Set(seatStatus.heldSeats || []), [seatStatus.heldSeats]);
  const blockedSet = useMemo(() => new Set(seatStatus.blockedSeats || []), [seatStatus.blockedSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeats || []), [selectedSeats]);
  const passengersBySeat = seatStatus.passengersBySeat || {};

  const decks = layout?.decks || [];
  const currentDeck = decks.find((d) => d.id === activeDeckId) || decks[0];
  if (!currentDeck) return null;

  const isSleeper = layout.template?.seatType === 'sleeper';

  const getSeatState = (seatId) => {
    if (selectedSet.has(seatId)) return 'selected';
    if (bookedSet.has(seatId)) return 'booked';
    if (heldSet.has(seatId)) return 'held';
    if (blockedSet.has(seatId)) return 'blocked';
    return 'available';
  };

  const countAvailableInDeck = (deck) =>
    deck.seats.filter(
      (s) => !bookedSet.has(s.id) && !heldSet.has(s.id) && !blockedSet.has(s.id)
    ).length;

  const handleClick = (seat) => {
    if (mode === 'preview') return;
    const state = getSeatState(seat.id);
    if (mode === 'booking' && (state === 'booked' || state === 'held' || state === 'blocked')) {
      return;
    }
    onToggleSeat?.(seat, state, passengersBySeat[seat.id]);
  };

  const renderSeatButton = (seat) => {
    const state = getSeatState(seat.id);
    const isDisabled =
      mode === 'preview' ||
      (mode === 'booking' && (state === 'booked' || state === 'held' || state === 'blocked'));
    const cls = [
      'seat-btn',
      seat.seatType,
      state,
      compact ? 'compact-size' : '',
      mode === 'admin' ? 'admin-mode' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const pax = passengersBySeat[seat.id];
    const titleText =
      mode === 'admin' && pax
        ? `${seat.code} — ${pax.name} (${pax.pnr})`
        : `${seat.code} · ${seat.position} · ${formatCurrency(seat.price, currencySymbol, currencyCode)}`;

    return (
      <button
        key={seat.id}
        id={`seat-${seat.id}`}
        type="button"
        className={cls}
        disabled={isDisabled && mode !== 'admin'}
        title={titleText}
        aria-label={`Seat ${seat.code}, ${seat.position}, ${state}, ${formatCurrency(seat.price, currencySymbol, currencyCode)}`}
        aria-pressed={state === 'selected'}
        onClick={() => handleClick(seat)}
        onMouseEnter={() => setHoveredSeat({ ...seat, state, pax })}
        onMouseLeave={() => setHoveredSeat(null)}
        onFocus={() => setHoveredSeat({ ...seat, state, pax })}
      >
        <span className="seat-code">{seat.code}</span>
        {!compact && (
          <span className="seat-price-mini">
            {state === 'blocked' ? (
              <Ban size={10} />
            ) : state === 'booked' && mode === 'admin' ? (
              <User size={10} />
            ) : state === 'booked' ? (
              'Sold'
            ) : (
              `${currencySymbol}${seat.price}`
            )}
          </span>
        )}
      </button>
    );
  };

  const leftCols = layout.template?.leftCols || 2;
  const rightCols = layout.template?.rightCols || 2;
  const rowGridTemplate = `${leftCols}fr 30px ${rightCols}fr`;

  return (
    <div className="seatmap-wrapper">
      {layout.isDualDeck && (
        <div className="deck-switcher" role="tablist" aria-label="Bus decks">
          {decks.map((deck) => (
            <button
              key={deck.id}
              type="button"
              role="tab"
              aria-selected={currentDeck.id === deck.id}
              className={`deck-tab ${currentDeck.id === deck.id ? 'active' : ''}`}
              onClick={() => setActiveDeckId(deck.id)}
            >
              <Layers size={14} />
              {deck.label}
              <span className="deck-count">{countAvailableInDeck(deck)} open</span>
            </button>
          ))}
        </div>
      )}

      {!compact && (
        <div className="seat-legend">
          <span className="legend-item">
            <span className="legend-swatch available" /> Available
          </span>
          {mode === 'booking' && (
            <span className="legend-item">
              <span className="legend-swatch selected" /> Selected
            </span>
          )}
          <span className="legend-item">
            <span className="legend-swatch booked" /> Booked
          </span>
          <span className="legend-item">
            <span className="legend-swatch held" /> On Hold
          </span>
          <span className="legend-item">
            <span className="legend-swatch blocked" /> Blocked
          </span>
        </div>
      )}

      <div
        className={`bus-chassis-outer ${isSleeper ? 'sleeper' : ''} ${compact ? 'compact' : ''}`}
      >
        <div className="bus-mirror left" aria-hidden="true" />
        <div className="bus-mirror right" aria-hidden="true" />

        <div className="bus-chassis">
          <div className="bus-headlights" aria-hidden="true">
            <span className="headlight" />
            <span className="headlight" />
          </div>

          <div className="bus-windshield">
            {layout.isDualDeck ? `Front · ${currentDeck.label}` : 'Front Windshield'}
          </div>

          <div className="bus-cockpit">
            {currentDeck.id === 'upper' ? (
              <>
                <div className="bus-door-badge" style={{ color: 'var(--ink-secondary)', background: 'var(--bg-warm)', borderColor: 'var(--border-strong)' }}>
                  <Layers size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Upper Stairs
                </div>
                <div className="driver-box" style={{ color: 'var(--ink-muted)' }}>
                  <span>Front Bunk Wall</span>
                </div>
              </>
            ) : (
              <>
                <div className="bus-door-badge">
                  <DoorOpen size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Entry Door
                </div>
                <div className="driver-box">
                  <span>Driver</span>
                  <span className="steering-icon" aria-hidden="true">
                    <Disc3 size={20} />
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="cabin-rows">
            {currentDeck.rows.map((row) =>
              row.isBackBench ? (
                <div key={row.rowNumber} className="row-bench">
                  {row.bench.map(renderSeatButton)}
                </div>
              ) : (
                <div
                  key={row.rowNumber}
                  className="cabin-row"
                  style={{ gridTemplateColumns: rowGridTemplate }}
                >
                  <div className="row-side left">{row.left.map(renderSeatButton)}</div>
                  <div className="aisle-marker" aria-hidden="true">
                    <span>R{row.rowNumber}</span>
                  </div>
                  <div className="row-side right">{row.right.map(renderSeatButton)}</div>
                </div>
              )
            )}
          </div>

          <div className="bus-rear">
            <span className="tail-light" aria-hidden="true" />
            <span>Rear Engine</span>
            <span className="tail-light" aria-hidden="true" />
          </div>
        </div>
      </div>

      {!compact && (
        <div className="seat-tooltip-bar">
          {hoveredSeat ? (
            <>
              <div>
                <strong className="mono">{hoveredSeat.code}</strong> · {hoveredSeat.position} ·{' '}
                <span style={{ textTransform: 'capitalize' }}>
                  {hoveredSeat.deck === 'upper' ? 'Upper Deck' : 'Lower Deck'}
                </span>
                {hoveredSeat.pax && mode === 'admin' && (
                  <span style={{ marginLeft: 8, color: 'var(--teal)', fontWeight: 600 }}>
                    Passenger: {hoveredSeat.pax.name} ({hoveredSeat.pax.pnr})
                  </span>
                )}
              </div>
              <div className="mono" style={{ fontWeight: 600, color: 'var(--ink)' }}>
                {hoveredSeat.state === 'booked'
                  ? 'Booked'
                  : hoveredSeat.state === 'blocked'
                    ? 'Blocked'
                    : formatCurrency(hoveredSeat.price, currencySymbol, currencyCode)}
              </div>
            </>
          ) : (
            <span>
              {mode === 'admin'
                ? 'Click any booked seat to view passenger details, or any empty seat to block/unblock it.'
                : 'Hover any seat to see window/aisle details and fare. Click to select.'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
