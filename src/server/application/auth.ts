import { compare, hash } from "bcrypt-ts";
import type { User, UserRepository } from "@/server/domain/user";

const HASH_ROUNDS = 12;

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async verifyCredentials(
    email: string,
    password: string,
  ): Promise<User | null> {
    const user = await this.users.findByEmail(email);
    if (!user?.passwordHash) return null;
    const valid = await compare(password, user.passwordHash);
    return valid ? user : null;
  }

  async register(email: string, password: string, name?: string): Promise<User> {
    const existing = await this.users.findByEmail(email);
    if (existing) throw new Error("An account with this email already exists");
    const passwordHash = await hash(password, HASH_ROUNDS);
    return this.users.create({ email, name, passwordHash });
  }
}
