import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext";
import { BookingsPage } from "../src/pages/BookingsPage";
import { BookingWithEvent } from "../src/types/api";

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_BOOKINGS: BookingWithEvent[] = [
  {
    id: "b1",
    userId: "u1",
    eventId: "e1",
    tickets: 2,
    totalPrice: 1000,
    bookedAt: "2026-12-10T10:00:00.000Z",
    status: "confirmed",
    event: {
      name: "Rock Night",
      venue: "City Arena",
      startsAt: FUTURE_DATE,
    },
  },
  {
    id: "b2",
    userId: "u1",
    eventId: "e2",
    tickets: 1,
    totalPrice: 300,
    bookedAt: "2026-12-09T10:00:00.000Z",
    status: "cancelled",
    event: {
      name: "Jazz Evening",
      venue: "Blue Note",
      startsAt: FUTURE_DATE,
    },
  },
  {
    id: "b3",
    userId: "u1",
    eventId: "e3",
    tickets: 1,
    totalPrice: 200,
    bookedAt: "2026-12-01T10:00:00.000Z",
    status: "confirmed",
    event: {
      name: "Past Meetup",
      venue: "Old Hall",
      startsAt: PAST_DATE,
    },
  },
];

function renderBookingsPage() {
  localStorage.setItem(
    "stub_seat_auth",
    JSON.stringify({
      token: "tok-user",
      user: { id: "u1", name: "Ada", email: "ada@example.com", role: "user" },
    }),
  );

  return render(
    <MemoryRouter>
      <AuthProvider>
        <BookingsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("BookingsPage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows empty state with link to events when user has no bookings", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ bookings: [] }), { status: 200 }),
    );

    renderBookingsPage();

    expect(
      await screen.findByText(/haven't booked any passes yet/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse events" }),
    ).toHaveAttribute("href", "/events");
  });

  it("cancels a confirmed upcoming booking after inline confirmation", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ bookings: SAMPLE_BOOKINGS }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking: { ...SAMPLE_BOOKINGS[0], status: "cancelled" },
          }),
          { status: 200 },
        ),
      );

    const user = userEvent.setup();
    renderBookingsPage();

    expect(await screen.findByText("Rock Night")).toBeInTheDocument();
    expect(screen.getByText("Event started")).toBeInTheDocument();

    // Only the future confirmed booking has a Cancel pass button
    const cancelButtons = screen.getAllByRole("button", {
      name: "Cancel pass",
    });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    await user.click(screen.getByRole("button", { name: "Confirm cancel" }));

    await waitFor(() => {
      expect(screen.getAllByText("cancelled")).toHaveLength(2);
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Booking cancelled and seats returned.",
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/bookings/b1/cancel",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("displays backend error message if cancellation fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ bookings: [SAMPLE_BOOKINGS[0]] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Event has already started" }), {
          status: 409,
        }),
      );

    const user = userEvent.setup();
    renderBookingsPage();

    await screen.findByText("Rock Night");
    await user.click(screen.getByRole("button", { name: "Cancel pass" }));
    await user.click(screen.getByRole("button", { name: "Confirm cancel" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Event has already started",
    );
  });
});
