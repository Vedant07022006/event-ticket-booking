import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest, configureApiAuth } from "../src/api/client";
import { searchEvents } from "../src/api/events.api";

describe("apiRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    configureApiAuth(() => null);
  });

  it("attaches Bearer token and parses JSON response", async () => {
    configureApiAuth(() => "jwt-123");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await apiRequest<{ ok: boolean }>("/api/test");

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/test",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer jwt-123" },
      }),
    );
  });

  it("returns undefined on 204 No Content", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const result = await apiRequest<void>("/api/events/123", {
      method: "DELETE",
    });

    expect(result).toBeUndefined();
  });

  it("throws ApiError with backend message and calls onUnauthorized on 401", async () => {
    const onUnauthorized = vi.fn();
    configureApiAuth(() => "expired-token", onUnauthorized);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Invalid or expired token" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(apiRequest("/api/bookings/me")).rejects.toEqual(
      new ApiError(401, "Invalid or expired token"),
    );
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("skips onUnauthorized when skipUnauthorizedHandler is true", async () => {
    const onUnauthorized = vi.fn();
    configureApiAuth(() => "token", onUnauthorized);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Invalid email or password" }), {
        status: 401,
      }),
    );

    await expect(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "a@b.com", password: "wrong" },
        auth: false,
        skipUnauthorizedHandler: true,
      }),
    ).rejects.toThrow("Invalid email or password");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("serializes only non-empty search parameters", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ events: [] }), { status: 200 }),
      );

    await searchEvents({ name: "Jazz", venue: "", category: "concert" });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/events/search?name=Jazz&category=concert",
      expect.any(Object),
    );
  });
});
