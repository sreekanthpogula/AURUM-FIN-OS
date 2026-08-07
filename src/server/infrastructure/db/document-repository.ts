import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "./client";
import { documents } from "./schema";
import type {
  Document,
  DocumentRepository,
  DocumentSearchResult,
  NewDocumentInput,
} from "@/server/domain/document";

// ts_headline's StartSel/StopSel markers — ASCII control codes, never valid
// in normal pasted text, so splitting on them is unambiguous.
const HIGHLIGHT_START = String.fromCharCode(1);
const HIGHLIGHT_END = String.fromCharCode(2);

/**
 * Turns ts_headline's marked-up string into plain-text segments — never
 * HTML. See server/domain/document.ts for why (dangerouslySetInnerHTML on
 * arbitrary user-pasted content would be a stored-XSS footgun).
 */
function parseHighlightedSnippet(marked: string): { text: string; highlighted: boolean }[] {
  const parts: { text: string; highlighted: boolean }[] = [];
  let remaining = marked;
  while (remaining.length > 0) {
    const startIdx = remaining.indexOf(HIGHLIGHT_START);
    if (startIdx === -1) {
      parts.push({ text: remaining, highlighted: false });
      break;
    }
    if (startIdx > 0) parts.push({ text: remaining.slice(0, startIdx), highlighted: false });
    const endIdx = remaining.indexOf(HIGHLIGHT_END, startIdx);
    if (endIdx === -1) {
      parts.push({ text: remaining.slice(startIdx + 1), highlighted: false });
      break;
    }
    parts.push({ text: remaining.slice(startIdx + 1, endIdx), highlighted: true });
    remaining = remaining.slice(endIdx + 1);
  }
  return parts;
}

function toDomain(row: typeof documents.$inferSelect): Document {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    content: row.content,
    createdAt: row.createdAt,
  };
}

export class DrizzleDocumentRepository implements DocumentRepository {
  async findByUser(userId: string): Promise<Document[]> {
    const rows = await db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt));
    return rows.map(toDomain);
  }

  async create(input: NewDocumentInput): Promise<Document> {
    const [row] = await db
      .insert(documents)
      .values({ userId: input.userId, title: input.title, content: input.content })
      .returning();
    return toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await db.delete(documents).where(and(eq(documents.id, id), eq(documents.userId, userId)));
  }

  async search(userId: string, query: string, limit = 5): Promise<DocumentSearchResult[]> {
    const tsQuery = sql`plainto_tsquery('english', ${query})`;
    const headlineOptions = `MaxFragments=1, MaxWords=40, MinWords=15, StartSel=${HIGHLIGHT_START}, StopSel=${HIGHLIGHT_END}`;
    const rows = await db
      .select({
        id: documents.id,
        title: documents.title,
        snippet: sql<string>`ts_headline('english', ${documents.content}, ${tsQuery}, ${headlineOptions})`,
      })
      .from(documents)
      .where(
        and(
          eq(documents.userId, userId),
          sql`to_tsvector('english', ${documents.content}) @@ ${tsQuery}`,
        ),
      )
      .orderBy(
        desc(sql`ts_rank(to_tsvector('english', ${documents.content}), ${tsQuery})`),
      )
      .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      snippetParts: parseHighlightedSnippet(row.snippet),
    }));
  }
}
