import { z } from "zod";
import { ValidationError } from "../errors/app-error";

/** Checks data against a schema and returns it typed, or throws a 400 ValidationError. */
export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) =>
        issue.path.length
          ? `${issue.path.join(".")}: ${issue.message}`
          : issue.message,
      )
      .join("; ");
    throw new ValidationError(message);
  }
  return result.data;
}
