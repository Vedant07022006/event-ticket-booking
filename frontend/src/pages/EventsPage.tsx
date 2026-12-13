import { FormEvent, useCallback, useEffect, useState } from "react";
import { listUpcomingEvents, searchEvents } from "../api/events.api";
import { BookingModal } from "../components/BookingModal";
import { EventCard } from "../components/EventCard";
import {
  BookingItem,
  EVENT_CATEGORIES,
  EventCategory,
  EventItem,
  EventSearchParams,
} from "../types/api";
import { extractErrorMessage } from "../utils/validation";

interface FilterState {
  name: string;
  venue: string;
  category: EventCategory | "";
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY_FILTERS: FilterState = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

function hasActiveFilters(filters: FilterState): boolean {
  return Boolean(
    filters.name.trim() ||
      filters.venue.trim() ||
      filters.category ||
      filters.from ||
      filters.to ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim(),
  );
}

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadAll = useCallback(async () => {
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
    void loadAll();
  }, [loadAll]);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!hasActiveFilters(filters)) {
      await loadAll();
      return;
    }

    const params: EventSearchParams = {
      name: filters.name.trim() || undefined,
      venue: filters.venue.trim() || undefined,
      category: filters.category || undefined,
      from: filters.from
        ? new Date(`${filters.from}T00:00:00`).toISOString()
        : undefined,
      to: filters.to
        ? new Date(`${filters.to}T23:59:59.999`).toISOString()
        : undefined,
      minPrice: filters.minPrice.trim() || undefined,
      maxPrice: filters.maxPrice.trim() || undefined,
    };

    setLoading(true);
    try {
      const list = await searchEvents(params);
      setEvents(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    setFilters(EMPTY_FILTERS);
    await loadAll();
  }

  function handleBooked(eventId: string, booking: BookingItem) {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === eventId
          ? {
              ...item,
              seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets),
            }
          : item,
      ),
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="display-title">Upcoming Events</h1>
          <p className="muted-copy">
            Browse live shows, conferences, and matches. Seats reserve atomically.
          </p>
        </div>
        <span className="mono-pill">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      <form className="filter-bar" onSubmit={handleSearch} aria-label="Search events">
        <div className="field">
          <label htmlFor="filter-name" className="field-label">
            Event
          </label>
          <input
            id="filter-name"
            className="field-input"
            placeholder="Search by name"
            value={filters.name}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, name: e.target.value }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-venue" className="field-label">
            Venue
          </label>
          <input
            id="filter-venue"
            className="field-input"
            placeholder="City or arena"
            value={filters.venue}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, venue: e.target.value }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-category" className="field-label">
            Category
          </label>
          <select
            id="filter-category"
            className="field-input"
            value={filters.category}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                category: e.target.value as EventCategory | "",
              }))
            }
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-from" className="field-label">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            className="field-input"
            value={filters.from}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, from: e.target.value }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-to" className="field-label">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            className="field-input"
            value={filters.to}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, to: e.target.value }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-min-price" className="field-label">
            Min price
          </label>
          <input
            id="filter-min-price"
            type="number"
            min={0}
            className="field-input"
            placeholder="0"
            value={filters.minPrice}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-max-price" className="field-label">
            Max price
          </label>
          <input
            id="filter-max-price"
            type="number"
            min={0}
            className="field-input"
            placeholder="Any"
            value={filters.maxPrice}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
            }
          />
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary">
            Filter
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void handleClear()}
          >
            Clear
          </button>
        </div>
      </form>

      {error && (
        <div className="alert-error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="surface-card empty-state">
          <p className="muted-copy">Loading upcoming events...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="surface-card empty-state">
          <p className="muted-copy">No upcoming events match your search.</p>
        </div>
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(picked) => setSelectedEvent(picked)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </section>
  );
}
