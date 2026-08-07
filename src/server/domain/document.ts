export interface Document {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: Date;
}

export interface NewDocumentInput {
  userId: string;
  title: string;
  content: string;
}

export interface DocumentSearchResult {
  id: string;
  title: string;
  /**
   * A short excerpt around the match, as plain-text segments — never raw
   * HTML. Document content is arbitrary user-pasted text; rendering it via
   * dangerouslySetInnerHTML would be a stored-XSS footgun even in a
   * single-user app, so highlighting is structured data, not markup.
   */
  snippetParts: { text: string; highlighted: boolean }[];
}

export interface DocumentRepository {
  findByUser(userId: string): Promise<Document[]>;
  create(input: NewDocumentInput): Promise<Document>;
  delete(id: string, userId: string): Promise<void>;
  /** Full-text search (see docs/ARCHITECTURE.md §4 / schema.ts comment on why not vector search yet). */
  search(userId: string, query: string, limit?: number): Promise<DocumentSearchResult[]>;
}
