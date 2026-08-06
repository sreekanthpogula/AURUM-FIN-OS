import { and, eq } from "drizzle-orm";
import { db } from "./client";
import { insurancePolicies } from "./schema";
import type {
  InsurancePolicy,
  InsurancePolicyRepository,
  NewInsurancePolicyInput,
} from "@/server/domain/insurance";
import { decryptField, encryptField, isEncryptionConfigured } from "../security/encryption";

function toDomain(row: typeof insurancePolicies.$inferSelect): InsurancePolicy {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type,
    provider: row.provider,
    coverAmount: row.coverAmount,
    premiumAmount: row.premiumAmount,
    premiumFrequency: row.premiumFrequency,
    policyNumber: row.policyNumberEncrypted ? decryptField(row.policyNumberEncrypted) : null,
    expiryDate: row.expiryDate,
    isArchived: row.isArchived,
  };
}

export class DrizzleInsurancePolicyRepository implements InsurancePolicyRepository {
  async findByUser(userId: string): Promise<InsurancePolicy[]> {
    const rows = await db
      .select()
      .from(insurancePolicies)
      .where(eq(insurancePolicies.userId, userId));
    return rows.map(toDomain);
  }

  async create(input: NewInsurancePolicyInput): Promise<InsurancePolicy> {
    if (input.policyNumber && !isEncryptionConfigured()) {
      throw new Error(
        "ENCRYPTION_KEY is not configured, so a policy number can't be stored safely. " +
          "Leave it blank, or set ENCRYPTION_KEY (see .env.example).",
      );
    }

    const [row] = await db
      .insert(insurancePolicies)
      .values({
        userId: input.userId,
        type: input.type,
        provider: input.provider,
        coverAmount: input.coverAmount,
        premiumAmount: input.premiumAmount,
        premiumFrequency: input.premiumFrequency,
        policyNumberEncrypted: input.policyNumber ? encryptField(input.policyNumber) : null,
        expiryDate: input.expiryDate,
      })
      .returning();
    return toDomain(row);
  }

  async archive(id: string, userId: string): Promise<void> {
    await db
      .update(insurancePolicies)
      .set({ isArchived: true })
      .where(and(eq(insurancePolicies.id, id), eq(insurancePolicies.userId, userId)));
  }
}
