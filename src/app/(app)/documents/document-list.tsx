"use client";

import { useState } from "react";
import { Trash2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Document } from "@/server/domain/document";
import { deleteDocumentAction } from "./actions";

export function DocumentList({ documents }: { documents: Document[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setPendingId(id);
    await deleteDocumentAction(id);
    setPendingId(null);
  }

  if (documents.length === 0) {
    return <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => (
        <Card key={doc.id}>
          <CardContent className="flex items-start justify-between gap-2 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-medium">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{doc.title}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {doc.content.slice(0, 140)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {doc.createdAt.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(doc.id)}
              disabled={pendingId === doc.id}
              aria-label={`Delete ${doc.title}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
