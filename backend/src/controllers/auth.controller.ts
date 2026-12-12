import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";

/** Handles HTTP requests for authentication. Business rules live in AuthService. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body;
    const result = await this.authService.register({ name, email, password });
    res.status(201).json(result);
  };
}
