export interface User {
  id: string;
  email: string;
  name: string | null;
  passwordHash: string | null;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(input: { email: string; name?: string; passwordHash: string }): Promise<User>;
}
