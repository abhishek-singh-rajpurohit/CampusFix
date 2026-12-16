import React from "react";
import { notFound } from "next/navigation";
import { IssueDetailClient } from "@/components/issues/IssueDetailClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { getIssueByIdOrRef } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function IssueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const auth = await getCurrentUserWithRole();
  const data = await getIssueByIdOrRef(decodeURIComponent(id), auth?.userId);

  if (!data.issue) {
    notFound();
  }

  return (
    <IssueDetailClient
      issue={data.issue}
      images={data.images}
      history={data.history}
      initialComments={data.comments}
      related={data.related}
    />
  );
}
