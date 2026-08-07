"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { DocumentsService } from "@/server/application/documents";
import { DrizzleDocumentRepository } from "@/server/infrastructure/db/document-repository";

function createDocumentsService() {
  return new DocumentsService(new DrizzleDocumentRepository());
}

const addDocumentSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
});

export async function addDocumentAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addDocumentSchema.parse({
    title: formData.get("title"),
    content: formData.get("content"),
  });

  await createDocumentsService().addDocument({
    userId: session.user.id,
    title: parsed.title,
    content: parsed.content,
  });

  revalidatePath("/documents");
}

export async function deleteDocumentAction(documentId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await createDocumentsService().deleteDocument(documentId, session.user.id);

  revalidatePath("/documents");
}
