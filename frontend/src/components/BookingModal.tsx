import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { bookTickets } from "../api/bookings.api";
import { BookingItem, EventItem } from "../types/api";
import { formatEventDate, formatPrice } from "../utils/format";
import { extractErrorMessage } from "../utils/validation";

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (eventId: string, booking: BookingItem) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [tickets, setTickets] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<BookingItem | null>(null);

  const numericTickets = Number(tickets);
  const validCount =
    Number.isInteger(numericTickets) &&
    numericTickets >= 1 &&
    numericTickets <= event.seatsAvailable;
  const totalAmount = validCount ? numericTickets * event.price : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(numericTickets) || numericTickets < 1) {
      setError("Enter at least 1 ticket");
      return;
    }
    if (numericTickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats remaining`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookTickets(event.id, numericTickets);
      setConfirmed(booking);
      onBooked(event.id, booking);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="ticket-code">{event.code}</span>
            <h2 id="booking-modal-title" className="ticket-title">
              {event.name}
            </h2>
            <p className="ticket-detail">
              {event.venue} · {formatEventDate(event.startsAt)}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close booking dialog"
          >
            Close
          </button>
        </div>

        {confirmed ? (
          <div className="form-stack">
            <div className="alert-success" role="status">
              Pass confirmed for <strong>{confirmed.tickets}</strong>{" "}
              {confirmed.tickets === 1 ? "ticket" : "tickets"} (
              {formatPrice(confirmed.totalPrice)}).
            </div>
            <div className="modal-actions">
              <Link to="/bookings" className="btn btn-ghost">
                View My Bookings
              </Link>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="alert-error" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="booking-tickets" className="field-label">
                Number of tickets ({event.seatsAvailable} available)
              </label>
              <input
                id="booking-tickets"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                className="field-input"
                value={tickets}
                onChange={(e) => setTickets(e.target.value)}
              />
            </div>

            <div className="summary-row">
              <span>Total</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Reserving..." : "Confirm booking"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
