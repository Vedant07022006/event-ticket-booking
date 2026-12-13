import { EventItem } from "../types/api";
import { formatEventDate, formatPrice } from "../utils/format";

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;

  return (
    <article className="ticket-card">
      <div className="ticket-body">
        <div className="ticket-meta">
          <span className="ticket-code">
            {event.category} · {event.code}
          </span>
          <span
            className={`badge ${soldOut ? "badge-soldout" : "badge-available"}`}
          >
            {soldOut ? "Sold out" : `${event.seatsAvailable} left`}
          </span>
        </div>

        <h2 className="ticket-title">{event.name}</h2>
        <p className="ticket-detail">{event.venue}</p>
        <p className="ticket-detail">{formatEventDate(event.startsAt)}</p>
      </div>

      <div className="ticket-stub">
        <span className="ticket-price">{formatPrice(event.price)}</span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={soldOut}
          onClick={() => onBook(event)}
        >
          {soldOut ? "Unavailable" : "Book pass"}
        </button>
      </div>
    </article>
  );
}
