import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  AUTH_SECRET: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  /** base64, 32 bytes — generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" */
  ENCRYPTION_KEY: z.string().min(1).optional(),
});

function loadEnv() {
  // Blank env vars (e.g. an unfilled .env.example placeholder copied as-is)
  // should read as "unset," not "set to an invalid empty string."
  const withoutBlanks = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== ""),
  );
  const parsed = envSchema.safeParse(withoutBlanks);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Invalid environment configuration. Check .env against .env.example:\n${issues}`,
    );
  }
  return parsed.data;
}

export const env = loadEnv();
