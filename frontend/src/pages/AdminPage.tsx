import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  addEventSeats,
  deleteEvent,
  listUpcomingEvents,
} from "../api/events.api";
import { EventFormModal } from "../components/EventFormModal";
import { EventItem } from "../types/api";
import { formatEventDate, formatPrice } from "../utils/format";
import { extractErrorMessage } from "../utils/validation";

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [formTarget, setFormTarget] = useState<EventItem | "new" | null>(null);
  const [seatEventId, setSeatEventId] = useState<string | null>(null);
  const [seatsInput, setSeatsInput] = useState("10");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listUpcomingEvents();
      setEvents(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function handleSaved(saved: EventItem, mode: "create" | "edit") {
    setFormTarget(null);
    setError(null);
    if (mode === "create") {
      setEvents((prev) =>
        [...prev, saved].sort(
          (a, b) =>
            new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
        ),
      );
      setStatusMessage(`Created "${saved.name}" (${saved.code}).`);
    } else {
      setEvents((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item)),
      );
      setStatusMessage(`Updated "${saved.name}".`);
    }
  }

  async function handleAddSeats(e: FormEvent, eventId: string) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    const seats = Number(seatsInput);
    if (!Number.isInteger(seats) || seats < 1) {
      setError("Seats to add must be a whole number of at least 1");
      return;
    }

    setBusyId(eventId);
    try {
      const updated = await addEventSeats(eventId, seats);
      setEvents((prev) =>
        prev.map((item) => (item.id === eventId ? updated : item)),
      );
      setSeatEventId(null);
      setSeatsInput("10");
      setStatusMessage(`Added ${seats} seats to "${updated.name}".`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(eventItem: EventItem) {
    setError(null);
    setStatusMessage(null);
    setBusyId(eventItem.id);
    try {
      await deleteEvent(eventItem.id);
      setEvents((prev) => prev.filter((item) => item.id !== eventItem.id));
      setDeleteConfirmId(null);
      setStatusMessage(`Deleted "${eventItem.name}".`);
    } catch (err) {
      setError(extractErrorMessage(err));
      setDeleteConfirmId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="display-title">Admin Console</h1>
          <p className="muted-copy">
            Create upcoming events, update details, add seats, or remove unbooked listings.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setFormTarget("new")}
        >
          + New event
        </button>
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
          <p className="muted-copy">Loading events...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="surface-card empty-state">
          <p className="muted-copy">
            No upcoming events yet. Create the first event to open ticket sales.
          </p>
        </div>
      ) : (
        <div className="bookings-list">
          {events.map((eventItem) => {
            const isAddingSeats = seatEventId === eventItem.id;
            const isConfirmingDelete = deleteConfirmId === eventItem.id;
            const isBusy = busyId === eventItem.id;

            return (
              <article key={eventItem.id} className="admin-row">
                <div className="booking-main">
                  <div className="booking-meta-row">
                    <span className="ticket-code">
                      {eventItem.category} · {eventItem.code}
                    </span>
                    <span className="mono-pill">
                      {eventItem.seatsAvailable} / {eventItem.totalSeats} seats
                    </span>
                  </div>

                  <h2 className="ticket-title">{eventItem.name}</h2>
                  <p className="ticket-detail">
                    {eventItem.venue} · {formatEventDate(eventItem.startsAt)} ·{" "}
                    {formatPrice(eventItem.price)}
                  </p>
                </div>

                <div className="admin-actions">
                  {isAddingSeats ? (
                    <form
                      className="inline-seats-form"
                      onSubmit={(e) => void handleAddSeats(e, eventItem.id)}
                    >
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Seats to add to ${eventItem.name}`}
                        className="field-input inline-seats-input"
                        value={seatsInput}
                        onChange={(e) => setSeatsInput(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isBusy}
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setSeatEventId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setFormTarget(eventItem)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setSeatEventId(eventItem.id);
                          setSeatsInput("10");
                        }}
                      >
                        + Seats
                      </button>
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={isBusy}
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={isBusy}
                            onClick={() => void handleDelete(eventItem)}
                          >
                            Confirm delete
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-outline"
                          onClick={() => setDeleteConfirmId(eventItem.id)}
                        >
                          Delete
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

      {formTarget && (
        <EventFormModal
          event={formTarget === "new" ? null : formTarget}
          onClose={() => setFormTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
