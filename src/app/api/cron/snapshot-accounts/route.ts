import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { NetWorthService } from "@/server/application/net-worth";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleSnapshotRepository } from "@/server/infrastructure/db/snapshot-repository";

/**
 * Daily snapshot job (docs/ROADMAP.md Phase 1). Runs across every user's
 * accounts, so it authenticates via a shared secret (Vercel Cron's
 * Authorization header), not a user session — see src/proxy.ts, which
 * exempts this path from the session gate and leaves auth to this check.
 */
export async function GET(request: Request) {
  if (!env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 501 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const netWorthService = new NetWorthService(
    new DrizzleAccountRepository(),
    new DrizzleSnapshotRepository(),
  );
  const count = await netWorthService.snapshotAllActiveAccounts();

  return NextResponse.json({ snapshotted: count });
}
