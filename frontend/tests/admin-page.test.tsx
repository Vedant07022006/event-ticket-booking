import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext";
import { AdminPage } from "../src/pages/AdminPage";
import { EventItem } from "../src/types/api";

const SAMPLE_EVENT: EventItem = {
  id: "evt1",
  code: "EVT-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "concert",
  startsAt: "2027-01-15T18:00:00.000Z",
  price: 500,
  totalSeats: 100,
  seatsAvailable: 40,
};

function renderAdminPage() {
  localStorage.setItem(
    "stub_seat_auth",
    JSON.stringify({
      token: "tok-admin",
      user: {
        id: "a1",
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
      },
    }),
  );

  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AdminPage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a new event through the modal", async () => {
    const created: EventItem = {
      id: "evt2",
      code: "CONF-01",
      name: "Systems Conf",
      venue: "Tech Hub",
      category: "conference",
      startsAt: "2027-03-10T10:00:00.000Z",
      price: 1200,
      totalSeats: 200,
      seatsAvailable: 200,
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ event: created }), { status: 201 }),
      );

    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText(/No upcoming events yet/i);
    await user.click(screen.getByRole("button", { name: "+ New event" }));

    await user.type(screen.getByLabelText("Code"), "conf-01");
    await user.selectOptions(screen.getByLabelText("Category"), "conference");
    await user.type(screen.getByLabelText("Event name"), "Systems Conf");
    await user.type(screen.getByLabelText("Venue"), "Tech Hub");
    await user.type(screen.getByLabelText("Starts at"), "2027-03-10T15:30");
    await user.clear(screen.getByLabelText("Price (₹)"));
    await user.type(screen.getByLabelText("Price (₹)"), "1200");
    await user.clear(screen.getByLabelText("Total seats"));
    await user.type(screen.getByLabelText("Total seats"), "200");
    await user.click(screen.getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Systems Conf")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      'Created "Systems Conf" (CONF-01).',
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/events",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("edits an event and omits totalSeats from the PUT payload", async () => {
    const updated: EventItem = {
      ...SAMPLE_EVENT,
      name: "Rock Night Deluxe",
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [SAMPLE_EVENT] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ event: updated }), { status: 200 }),
      );

    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText("Rock Night");
    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.queryByLabelText("Total seats")).not.toBeInTheDocument();

    const nameInput = screen.getByLabelText("Event name");
    await user.clear(nameInput);
    await user.type(nameInput, "Rock Night Deluxe");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Rock Night Deluxe")).toBeInTheDocument();
    const putBody = JSON.parse(
      (fetchMock.mock.calls[1][1] as RequestInit).body as string,
    );
    expect(putBody).not.toHaveProperty("totalSeats");
    expect(putBody.name).toBe("Rock Night Deluxe");
  });

  it("adds seats to an event inline", async () => {
    const withMoreSeats: EventItem = {
      ...SAMPLE_EVENT,
      totalSeats: 125,
      seatsAvailable: 65,
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [SAMPLE_EVENT] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ event: withMoreSeats }), { status: 200 }),
      );

    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText("40 / 100 seats");
    await user.click(screen.getByRole("button", { name: "+ Seats" }));

    const seatsField = screen.getByLabelText("Seats to add to Rock Night");
    await user.clear(seatsField);
    await user.type(seatsField, "25");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("65 / 125 seats")).toBeInTheDocument();
  });

  it("deletes unbooked event and shows 409 error when event has bookings", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [SAMPLE_EVENT] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Cannot delete an event that has confirmed bookings",
          }),
          { status: 409 },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText("Rock Night");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Confirm delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot delete an event that has confirmed bookings",
    );
    expect(screen.getByText("Rock Night")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Confirm delete" }));

    await waitFor(() => {
      expect(screen.queryByText("Rock Night")).not.toBeInTheDocument();
    });
  });
});
