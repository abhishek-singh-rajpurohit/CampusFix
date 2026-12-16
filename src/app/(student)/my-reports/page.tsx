import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { IssueCard } from "@/components/issues/IssueCard";
import { Button, EmptyState } from "@/components/ui/primitives";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getIssuesList } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function MyReportsPage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && !auth) {
    redirect("/login?next=/my-reports");
  }
  if (configured && auth && auth.membershipStatus !== "verified") {
    redirect("/pending-verification");
  }

  const res = auth
    ? await getIssuesList({ reporterId: auth.userId, limit: 50, currentUserId: auth.userId })
    : { issues: [], total: 0, configured };

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
              My Reports
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Track progress and verify completed repairs for all issues you submitted.
            </p>
          </div>
          <Link href="/report">
            <Button variant="primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Report Issue</span>
            </Button>
          </Link>
        </div>

        {res.issues.length === 0 ? (
          <EmptyState
            title="No reports yet"
            description="No issues reported yet. Be the first to help improve your campus."
            action={
              <Link href="/report">
                <Button variant="primary">Report an Issue</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {res.issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
