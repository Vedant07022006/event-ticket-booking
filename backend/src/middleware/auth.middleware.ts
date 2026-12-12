import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { ForbiddenError, UnauthorizedError } from "../errors/app-error";
import { USER_ROLES, UserRole } from "../models/user.model";

/** The logged-in user, taken from a verified token. */
export interface AuthUser {
  id: string;
  role: UserRole;
}

/** A request that may carry the logged-in user once authenticate has run. */
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const INVALID_TOKEN = "Invalid or expired token";

function isUserRole(value: unknown): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}

/** Requires a valid Bearer token and attaches the user to the request. */
export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Authentication required");
  }

  let payload: jwt.JwtPayload | string;
  try {
    payload = jwt.verify(
      header.slice("Bearer ".length).trim(),
      env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      },
    );
  } catch {
    throw new UnauthorizedError(INVALID_TOKEN);
  }

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    !isUserRole(payload.role)
  ) {
    throw new UnauthorizedError(INVALID_TOKEN);
  }

  req.user = { id: payload.sub, role: payload.role };
  next();
}

/** Allows only admins. Must run after authenticate. */
export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  if (req.user?.role !== "admin") {
    throw new ForbiddenError("Admin access required");
  }
  next();
}
