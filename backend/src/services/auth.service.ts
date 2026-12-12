import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { ConflictError } from "../errors/app-error";
import { UserRole } from "../models/user.model";
import { UserRecord, UserRepository } from "../repositories/user.repository";

/** A user as returned to clients. Never contains the password hash. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  /** Creates a user with a hashed password and returns it with a login token. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError("Email already registered");
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
    return { user: this.toPublicUser(user), token: this.signToken(user) };
  }

  private signToken(user: UserRecord): string {
    return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });
  }

  private toPublicUser(user: UserRecord): PublicUser {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }
}
