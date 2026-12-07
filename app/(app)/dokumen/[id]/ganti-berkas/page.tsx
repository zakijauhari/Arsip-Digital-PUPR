import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { getDocumentDetail } from "@/server/document-service";
import { replaceDocumentFileAction } from "@/features/documents/actions";
import { ReplaceFileForm } from "@/features/documents/replace-file-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Ganti Berkas Dokumen",
};

export default async function ReplaceDocumentFilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.DOCUMENT_REPLACE_FILE);
  const { id } = await params;

  const doc = await getDocumentDetail(id);
  if (!doc) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href={`/dokumen/${doc.id}`}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke detail dokumen
      </Link>

      <Card>
        <CardHeader>
          <p className="micro-label">Berkas</p>
          <CardTitle>Ganti Berkas Dokumen</CardTitle>
          <CardDescription>{doc.title}</CardDescription>
        </CardHeader>
        <CardContent>
          <ReplaceFileForm
            action={replaceDocumentFileAction}
            documentId={doc.id}
            currentFileName={doc.originalFileName}
          />
        </CardContent>
      </Card>
    </div>
  );
}
