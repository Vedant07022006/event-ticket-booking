import { z } from "zod";

/** Rules for the data a new user must send. Unknown fields such as role are dropped. */
export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().toLowerCase().email("A valid email is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type RegisterBody = z.infer<typeof registerSchema>;
