import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext";
import { EventsPage } from "../src/pages/EventsPage";
import { EventItem } from "../src/types/api";

const SAMPLE_EVENTS: EventItem[] = [
  {
    id: "evt1",
    code: "EVT-001",
    name: "Rock Night",
    venue: "City Arena",
    category: "concert",
    startsAt: "2027-01-15T18:00:00.000Z",
    price: 500,
    totalSeats: 100,
    seatsAvailable: 10,
  },
  {
    id: "evt2",
    code: "EVT-002",
    name: "Design Conf",
    venue: "Expo Hall",
    category: "conference",
    startsAt: "2027-02-01T09:00:00.000Z",
    price: 0,
    totalSeats: 50,
    seatsAvailable: 0,
  },
];

function renderEventsPage() {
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
        <EventsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("EventsPage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads upcoming events and disables booking for sold-out events", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ events: SAMPLE_EVENTS }), { status: 200 }),
    );

    renderEventsPage();

    expect(await screen.findByText("Rock Night")).toBeInTheDocument();
    expect(screen.getByText("10 left")).toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Book pass" })).toBeEnabled();
  });

  it("searches events with filters and clears back to all upcoming events", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: SAMPLE_EVENTS }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [SAMPLE_EVENTS[0]] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: SAMPLE_EVENTS }), { status: 200 }),
      );

    const user = userEvent.setup();
    renderEventsPage();

    await screen.findByText("Rock Night");

    await user.type(screen.getByLabelText("Event"), "Rock");
    await user.selectOptions(screen.getByLabelText("Category"), "concert");
    await user.type(screen.getByLabelText("From date"), "2027-01-01");
    await user.click(screen.getByRole("button", { name: "Filter" }));

    await waitFor(() => {
      expect(screen.queryByText("Design Conf")).not.toBeInTheDocument();
    });
    const calledUrl = fetchMock.mock.calls[1][0] as string;
    expect(calledUrl).toContain("/api/events/search?");
    expect(calledUrl).toContain("name=Rock");
    expect(calledUrl).toContain("category=concert");
    expect(calledUrl).toContain("from=");

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(await screen.findByText("Design Conf")).toBeInTheDocument();
  });

  it("reserves tickets via BookingModal and updates remaining seats", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: SAMPLE_EVENTS }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking: {
              id: "b1",
              userId: "u1",
              eventId: "evt1",
              tickets: 2,
              totalPrice: 1000,
              bookedAt: "2026-12-13T03:00:00.000Z",
              status: "confirmed",
            },
          }),
          { status: 201 },
        ),
      );

    const user = userEvent.setup();
    renderEventsPage();

    await screen.findByText("Rock Night");
    await user.click(screen.getByRole("button", { name: "Book pass" }));

    const ticketInput = screen.getByLabelText(/Number of tickets/);
    await user.clear(ticketInput);
    await user.type(ticketInput, "2");
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Pass confirmed for 2 tickets",
    );
    expect(screen.getByText("8 left")).toBeInTheDocument();
  });

  it("shows API conflict error when reservation fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: SAMPLE_EVENTS }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Not enough seats available" }), {
          status: 409,
        }),
      );

    const user = userEvent.setup();
    renderEventsPage();

    await screen.findByText("Rock Night");
    await user.click(screen.getByRole("button", { name: "Book pass" }));
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not enough seats available",
    );
  });
});
