import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/app-error";

/** Turns errors into JSON responses. Unknown errors never leak details to clients. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // Express only treats a function as an error handler if it has four parameters.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
