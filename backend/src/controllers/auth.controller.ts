import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { registerSchema } from "../validators/auth.schemas";
import { validate } from "../validators/validate";

/** Handles HTTP requests for authentication. Business rules live in AuthService. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = validate(registerSchema, req.body);
    const result = await this.authService.register(input);
    res.status(201).json(result);
  };
}
