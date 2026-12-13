import jwt from "jsonwebtoken";
import { UserModel, UserRole } from "../../src/models/user.model";

/** Creates a user directly in the test database and signs a token for them. */
export async function createUserWithToken(role: UserRole) {
  const user = await UserModel.create({
    name: `Test ${role}`,
    email: `${role}@example.com`,
    passwordHash: "not-used-in-these-tests",
    role,
  });
  const token = jwt.sign({ sub: user.id, role }, process.env.JWT_SECRET!);
  return { user, token };
}
