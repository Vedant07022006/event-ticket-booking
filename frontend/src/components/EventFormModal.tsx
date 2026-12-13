import { FormEvent, useState } from "react";
import { createEvent, updateEvent } from "../api/events.api";
import { EVENT_CATEGORIES, EventCategory, EventItem } from "../types/api";
import { toDateTimeLocalValue } from "../utils/format";
import { extractErrorMessage } from "../utils/validation";
import { FormField } from "./FormField";

interface EventFormModalProps {
  event?: EventItem | null;
  onClose: () => void;
  onSaved: (saved: EventItem, mode: "create" | "edit") => void;
}

interface FormErrors {
  code?: string;
  name?: string;
  venue?: string;
  startsAt?: string;
  price?: string;
  totalSeats?: string;
}

export function EventFormModal({
  event,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEdit = Boolean(event);

  const [code, setCode] = useState(event?.code ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState<EventCategory>(
    event?.category ?? "concert",
  );
  const [startsAt, setStartsAt] = useState(
    event ? toDateTimeLocalValue(event.startsAt) : "",
  );
  const [price, setPrice] = useState(event ? String(event.price) : "0");
  const [totalSeats, setTotalSeats] = useState(
    event ? String(event.totalSeats) : "50",
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateForm(): FormErrors {
    const next: FormErrors = {};
    if (!code.trim()) next.code = "Event code is required";
    if (!name.trim()) next.name = "Name is required";
    if (!venue.trim()) next.venue = "Venue is required";
    if (!startsAt || Number.isNaN(new Date(startsAt).getTime())) {
      next.startsAt = "Valid start date and time is required";
    }
    const parsedPrice = Number(price);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      next.price = "Price must be a whole number of 0 or more";
    }
    if (!isEdit) {
      const parsedSeats = Number(totalSeats);
      if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
        next.totalSeats = "Seats must be a whole number of at least 1";
      }
    }
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const nextErrors = validateForm();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        startsAt: new Date(startsAt).toISOString(),
        price: Number(price),
      };

      if (event) {
        const updated = await updateEvent(event.id, payload);
        onSaved(updated, "edit");
      } else {
        const created = await createEvent({
          ...payload,
          totalSeats: Number(totalSeats),
        });
        onSaved(created, "create");
      }
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="ticket-code">
              {isEdit ? `Editing ${event?.code}` : "New Listing"}
            </span>
            <h2 id="event-form-title" className="ticket-title">
              {isEdit ? "Edit event" : "Create event"}
            </h2>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-grid-two">
            <FormField
              id="event-code"
              label="Code"
              placeholder="EVT-101"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              error={errors.code}
            />

            <div className="field">
              <label htmlFor="event-category" className="field-label">
                Category
              </label>
              <select
                id="event-category"
                className="field-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <FormField
            id="event-name"
            label="Event name"
            placeholder="Indie Acoustic Night"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />

          <FormField
            id="event-venue"
            label="Venue"
            placeholder="City Hall"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            error={errors.venue}
          />

          <FormField
            id="event-starts-at"
            label="Starts at"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            error={errors.startsAt}
          />

          <div className={isEdit ? undefined : "form-grid-two"}>
            <FormField
              id="event-price"
              label="Price (₹)"
              type="number"
              min={0}
              step={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              error={errors.price}
            />

            {!isEdit && (
              <FormField
                id="event-seats"
                label="Total seats"
                type="number"
                min={1}
                step={1}
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                error={errors.totalSeats}
              />
            )}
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
              {submitting
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Create event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
