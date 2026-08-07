import type {
  Document,
  DocumentRepository,
  DocumentSearchResult,
  NewDocumentInput,
} from "@/server/domain/document";

const MAX_CONTENT_LENGTH = 200_000;

export class DocumentsService {
  constructor(private readonly repo: DocumentRepository) {}

  listDocuments(userId: string): Promise<Document[]> {
    return this.repo.findByUser(userId);
  }

  addDocument(input: NewDocumentInput): Promise<Document> {
    if (input.content.length > MAX_CONTENT_LENGTH) {
      throw new Error(`Document is too long (max ${MAX_CONTENT_LENGTH.toLocaleString()} characters)`);
    }
    return this.repo.create(input);
  }

  deleteDocument(id: string, userId: string): Promise<void> {
    return this.repo.delete(id, userId);
  }

  search(userId: string, query: string): Promise<DocumentSearchResult[]> {
    return this.repo.search(userId, query);
  }
}
