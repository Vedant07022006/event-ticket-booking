import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelBooking, listMyBookings } from "../api/bookings.api";
import { BookingWithEvent } from "../types/api";
import { formatEventDate, formatPrice } from "../utils/format";
import { extractErrorMessage } from "../utils/validation";

export function BookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listMyBookings();
      setBookings(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  async function handleCancel(bookingId: string) {
    setError(null);
    setStatusMessage(null);
    setCancellingId(bookingId);
    try {
      const updated = await cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: updated.status } : item,
        ),
      );
      setConfirmingId(null);
      setStatusMessage("Booking cancelled and seats returned.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="display-title">My Bookings</h1>
          <p className="muted-copy">
            Your active and past passes. Confirmed bookings can be cancelled before the event starts.
          </p>
        </div>
        <span className="mono-pill">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
        </span>
      </div>

      {error && (
        <div className="alert-error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="alert-success" role="status" style={{ marginBottom: 16 }}>
          {statusMessage}
        </div>
      )}

      {loading ? (
        <div className="surface-card empty-state">
          <p className="muted-copy">Loading your bookings...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="surface-card empty-state">
          <p className="muted-copy" style={{ marginBottom: 16 }}>
            You haven&apos;t booked any passes yet.
          </p>
          <Link to="/events" className="btn btn-primary">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => {
            const isCancelled = booking.status === "cancelled";
            const eventStarted = Boolean(
              booking.event &&
                new Date(booking.event.startsAt).getTime() <= Date.now(),
            );
            const isConfirming = confirmingId === booking.id;
            const isBusy = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className={`booking-card ${
                  isCancelled ? "booking-card-cancelled" : ""
                }`}
              >
                <div className="booking-main">
                  <div className="booking-meta-row">
                    <span
                      className={`badge ${
                        isCancelled ? "badge-soldout" : "badge-available"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="ticket-code">
                      Booked {formatEventDate(booking.bookedAt)}
                    </span>
                  </div>

                  <h2 className="ticket-title">
                    {booking.event?.name ?? "Event unavailable"}
                  </h2>

                  {booking.event && (
                    <p className="ticket-detail">
                      {booking.event.venue} ·{" "}
                      {formatEventDate(booking.event.startsAt)}
                    </p>
                  )}

                  <div className="booking-stats">
                    <span>
                      {booking.tickets}{" "}
                      {booking.tickets === 1 ? "ticket" : "tickets"}
                    </span>
                    <span>·</span>
                    <span>{formatPrice(booking.totalPrice)}</span>
                  </div>
                </div>

                <div className="booking-actions">
                  {!isCancelled && eventStarted && (
                    <span className="mono-pill">Event started</span>
                  )}

                  {!isCancelled && !eventStarted && (
                    <>
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={isBusy}
                            onClick={() => setConfirmingId(null)}
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={isBusy}
                            onClick={() => void handleCancel(booking.id)}
                          >
                            {isBusy ? "Cancelling..." : "Confirm cancel"}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-outline"
                          onClick={() => setConfirmingId(booking.id)}
                        >
                          Cancel pass
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
