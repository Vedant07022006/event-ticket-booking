import { UserModel, UserRole } from "../models/user.model";

/** A user as the rest of the app sees it, free of Mongoose details. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

/** The data needed to create a user. The role is never supplied by callers. */
export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
}

/** What the rest of the app may ask of user storage. */
export interface UserRepository {
  create(data: NewUser): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
}

/** MongoDB implementation of UserRepository. */
export class MongoUserRepository implements UserRepository {
  async create(data: NewUser): Promise<UserRecord> {
    const doc = await UserModel.create(data);
    return this.toRecord(doc);
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase().trim() });
    return doc ? this.toRecord(doc) : null;
  }

  private toRecord(doc: InstanceType<typeof UserModel>): UserRecord {
    return {
      id: doc.id,
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      role: doc.role as UserRole,
    };
  }
}
