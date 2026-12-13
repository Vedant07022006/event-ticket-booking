import { ApiErrorPayload } from "../types/api";

/** Typed HTTP error returned by the backend API. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type UnauthorizedHandler = () => void;

let tokenGetter: () => string | null = () => null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Registers how the client reads the current Bearer token and handles 401s. */
export function configureApiAuth(
  getToken: () => string | null,
  onUnauthorized?: UnauthorizedHandler,
): void {
  tokenGetter = getToken;
  unauthorizedHandler = onUnauthorized ?? null;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  skipUnauthorizedHandler?: boolean;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

/** Executes a JSON request against the backend API and returns parsed data. */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    auth = true,
    skipUnauthorizedHandler = false,
  } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = tokenGetter();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    if (response.status === 401 && auth && !skipUnauthorizedHandler) {
      unauthorizedHandler?.();
    }
    const message =
      (payload as ApiErrorPayload | null)?.error ??
      `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
