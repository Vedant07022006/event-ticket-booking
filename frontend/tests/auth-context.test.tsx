import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Navbar } from "../src/components/Navbar";
import { AuthProvider } from "../src/context/AuthContext";
import { useAuth } from "../src/context/auth-context";

function AuthHarness() {
  const { user, isAuthenticated, isAdmin, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">
        {isAuthenticated ? `${user?.email}:${isAdmin ? "admin" : "user"}` : "anon"}
      </span>
      <button
        type="button"
        onClick={() =>
          void login({ email: "ada@example.com", password: "password123" })
        }
      >
        Trigger Login
      </button>
      <button type="button" onClick={logout}>
        Trigger Logout
      </button>
    </div>
  );
}

describe("AuthProvider & Navbar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists login session in localStorage and clears it on logout", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: "u1",
            name: "Ada Lovelace",
            email: "ada@example.com",
            role: "admin",
          },
          token: "tok-abc",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("auth-state")).toHaveTextContent("anon");
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trigger Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent(
        "ada@example.com:admin",
      );
    });
    expect(screen.getByRole("link", { name: "Admin" })).toBeInTheDocument();
    expect(localStorage.getItem("stub_seat_auth")).toContain("tok-abc");

    await user.click(screen.getByRole("button", { name: "Trigger Logout" }));
    expect(screen.getByTestId("auth-state")).toHaveTextContent("anon");
    expect(localStorage.getItem("stub_seat_auth")).toBeNull();
  });
});
