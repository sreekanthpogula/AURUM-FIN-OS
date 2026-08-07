import { auth } from "@/auth";
import { DocumentsService } from "@/server/application/documents";
import { DrizzleDocumentRepository } from "@/server/infrastructure/db/document-repository";
import { AddDocumentDialog } from "./add-document-dialog";
import { DocumentList } from "./document-list";
import { SearchBox } from "./search-box";

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  const userId = session!.user.id;
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const service = new DocumentsService(new DrizzleDocumentRepository());
  const [documents, results] = await Promise.all([
    service.listDocuments(userId),
    query ? service.search(userId, query) : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title">Documents</h1>
          <p className="text-muted-foreground">
            Statements and notes the AI advisor can search when you ask it
            to explain something specific.
          </p>
        </div>
        <AddDocumentDialog />
      </div>

      <SearchBox query={query} results={results} />

      <div className="space-y-4">
        <h2 className="text-section-heading">Your Documents</h2>
        <DocumentList documents={documents} />
      </div>
    </div>
  );
}
