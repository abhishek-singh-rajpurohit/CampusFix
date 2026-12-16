import { NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { getIssuesList } from "@/lib/supabase/queries";

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const { issues } = await getIssuesList({ limit: 500, sort: "newest" });
  const header = [
    "Reference",
    "Title",
    "Category",
    "Building",
    "Department",
    "Priority",
    "Status",
    "Supporters",
    "Created At",
    "Resolved At",
  ].join(",");

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? "");
    return `"${str.replaceAll('"', '""')}"`;
  };

  const rows = issues.map((i) =>
    [
      escapeCsv(i.reference_number),
      escapeCsv(i.title),
      escapeCsv(i.category_name_en),
      escapeCsv(i.building_name),
      escapeCsv(i.department_name || "Unassigned"),
      escapeCsv(i.priority),
      escapeCsv(i.status),
      escapeCsv(i.vote_count),
      escapeCsv(i.created_at),
      escapeCsv(i.resolved_at),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="campusfix-issues-report.csv"',
    },
  });
}
