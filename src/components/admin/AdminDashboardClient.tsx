"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Eye, Plus, Search, ShieldCheck } from "lucide-react";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import {
  Button,
  Card,
  Input,
  PriorityBadge,
  Select,
  StatusBadge,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import { formatDateTime, formatRelativeTime } from "@/lib/utils/format";
import type {
  CampusLocation,
  Category,
  Department,
  IssuePriority,
  IssueStatus,
  IssueSummary,
} from "@/types/campusfix";

interface StaffMember {
  id: string;
  full_name: string;
}

interface InstitutionMember {
  user_id: string;
  full_name: string;
  role: string;
  membership_status: string;
}

export function AdminDashboardClient({
  issues: initialIssues,
  departments,
  staffMembers,
  locations: initialLocations,
  categories: initialCategories,
  initialMembers = [],
}: {
  issues: IssueSummary[];
  departments: Department[];
  staffMembers: StaffMember[];
  locations: CampusLocation[];
  categories: Category[];
  initialMembers?: InstitutionMember[];
}) {
  const { locale, t } = useTranslation();
  const { pushToast } = useToast();
  const router = useRouter();

  const [localEdits, setLocalEdits] = useState<Record<string, Partial<IssueSummary>>>({});
  const issues = useMemo(
    () => initialIssues.map((i) => ({ ...i, ...(localEdits[i.id] ?? {}) })),
    [initialIssues, localEdits]
  );
  const realtimeStatus = useCampusRealtime({
    tables: ["issues", "issue_assignments", "issue_history", "issue_votes"],
    onChange: ({ table, eventType }) => {
      if (table === "issues" && eventType === "INSERT") {
        pushToast("New campus report submitted.", "info");
      }
      setLocalEdits({});
      router.refresh();
    },
  });
  const [locations, setLocations] = useState<CampusLocation[]>(initialLocations);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [members, setMembers] = useState<InstitutionMember[]>(initialMembers);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [editingIssue, setEditingIssue] = useState<IssueSummary | null>(null);
  const [editStatus, setEditStatus] = useState<IssueStatus>("under_review");
  const [editPriority, setEditPriority] = useState<IssuePriority>("medium");
  const [editDeptId, setEditDeptId] = useState("");
  const [editStaffId, setEditStaffId] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Add building form
  const [newBuilding, setNewBuilding] = useState("");
  const [newLat, setNewLat] = useState("23.2156");
  const [newLng, setNewLng] = useState("77.4085");

  // Add category form
  const [newCatEn, setNewCatEn] = useState("");
  const [newCatHi, setNewCatHi] = useState("");

  const [renderTimestamp] = useState<number>(() => Date.now());

  const kpis = useMemo(() => {
    const now = renderTimestamp;
    const total = issues.length;
    const unassigned = issues.filter((i) => !i.department_id).length;
    const active = issues.filter(
      (i) => i.status !== "resolved" && i.status !== "rejected"
    ).length;
    const overdue = issues.filter(
      (i) =>
        i.due_date &&
        new Date(i.due_date).getTime() < now &&
        i.status !== "resolved" &&
        i.status !== "rejected"
    ).length;
    const resolved = issues.filter((i) => i.status === "resolved").length;
    const reopened = issues.filter((i) => i.status === "reopened").length;
    return { total, unassigned, active, overdue, resolved, reopened };
  }, [issues, renderTimestamp]);

  const filtered = useMemo(() => {
    return issues.filter((i) => {
      if (statusFilter && i.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay =
          `${i.reference_number} ${i.title} ${i.building_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  function openEditor(issue: IssueSummary) {
    setEditingIssue(issue);
    setEditStatus(issue.status);
    setEditPriority(issue.priority);
    setEditDeptId(issue.department_id || "");
    setEditStaffId("");
    setEditDueDate(issue.due_date ? issue.due_date.slice(0, 10) : "");
    setEditNote("");
  }

  async function markUnderReview(issue: IssueSummary) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/issues", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issueId: issue.id,
          status: "under_review",
          priority: issue.priority,
          departmentId: issue.department_id || null,
          note: "Report acknowledged and moved to review by Campus Administrator.",
        }),
      });
      const data = (await res.json()) as { status?: IssueStatus; error?: string };
      if (!res.ok) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }
      setLocalEdits((prev) => ({
        ...prev,
        [issue.id]: { status: data.status ?? "under_review" },
      }));
      pushToast(`${issue.reference_number} marked Under Review.`, "success");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function saveAssignment() {
    if (!editingIssue) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/issues", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issueId: editingIssue.id,
          status: editStatus,
          priority: editPriority,
          departmentId: editDeptId || null,
          assignedStaffId: editStaffId || null,
          dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
          note: editNote.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { status?: IssueStatus; error?: string };
      if (!res.ok) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }

      const deptName =
        departments.find((d) => d.id === editDeptId)?.name ?? editingIssue.department_name;

      setLocalEdits((prev) => ({
        ...prev,
        [editingIssue.id]: {
          status: data.status ?? editStatus,
          priority: editPriority,
          department_id: editDeptId || null,
          department_name: deptName,
          due_date: editDueDate ? new Date(editDueDate).toISOString() : null,
        },
      }));

      setEditingIssue(null);
      pushToast(`Updated ${editingIssue.reference_number}`, "success");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function addBuilding(e: React.FormEvent) {
    e.preventDefault();
    if (!newBuilding.trim()) return;
    const res = await fetch("/api/admin/metadata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "location",
        buildingName: newBuilding.trim(),
        latitude: Number(newLat),
        longitude: Number(newLng),
      }),
    });
    const data = (await res.json()) as { location?: CampusLocation; error?: string };
    if (!res.ok || !data.location) {
      pushToast(data.error || t("common.errorGeneric"), "error");
      return;
    }
    setLocations((prev) => [...prev, data.location as CampusLocation]);
    setNewBuilding("");
    pushToast("Campus building added.", "success");
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatEn.trim() || !newCatHi.trim()) return;
    const res = await fetch("/api/admin/metadata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "category",
        nameEn: newCatEn.trim(),
        nameHi: newCatHi.trim(),
      }),
    });
    const data = (await res.json()) as { category?: Category; error?: string };
    if (!res.ok || !data.category) {
      pushToast(data.error || t("common.errorGeneric"), "error");
      return;
    }
    setCategories((prev) => [...prev, data.category as Category]);
    setNewCatEn("");
    setNewCatHi("");
    pushToast("Category added.", "success");
  }

  async function updateMemberStatus(
    userId: string,
    membershipStatus: "verified" | "rejected"
  ) {
    const res = await fetch("/api/admin/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, membershipStatus }),
    });
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      pushToast(d.error || t("common.errorGeneric"), "error");
      return;
    }
    setMembers((prev) =>
      prev.map((m) =>
        m.user_id === userId ? { ...m, membership_status: membershipStatus } : m
      )
    );
    pushToast(`Membership marked ${membershipStatus}.`, "success");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            <ShieldCheck className="h-7 w-7 text-[var(--primary)]" aria-hidden="true" />
            <span>{t("admin.title")}</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("admin.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RealtimeBadge status={realtimeStatus} />
          <a href="/api/admin/export">
            <Button variant="outline">
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t("admin.exportCsv")}</span>
            </Button>
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: t("admin.kpiTotal"), val: kpis.total },
          { label: t("admin.kpiUnassigned"), val: kpis.unassigned },
          { label: t("admin.kpiActive"), val: kpis.active },
          { label: t("admin.kpiOverdue"), val: kpis.overdue },
          { label: t("admin.kpiResolved"), val: kpis.resolved },
          { label: t("admin.kpiReopened"), val: kpis.reopened },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">{k.label}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[var(--text)]">{k.val}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t("explore.searchPlaceholder")}
            className="pl-10"
          />
        </div>
        <Select
          aria-label={t("explore.allStatuses")}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="sm:w-56"
        >
          <option value="">{t("explore.allStatuses")}</option>
          {(
            [
              "submitted",
              "under_review",
              "assigned",
              "in_progress",
              "awaiting_verification",
              "resolved",
              "reopened",
              "rejected",
            ] as const
          ).map((s) => (
            <option key={s} value={s}>
              {t(`statuses.${s}`)}
            </option>
          ))}
        </Select>
      </Card>

      {/* Issues Table */}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Issue</th>
              <th className="px-4 py-3">{t("admin.assignDept")}</th>
              <th className="px-4 py-3">{t("admin.setPriority")}</th>
              <th className="px-4 py-3">{t("admin.updateStatus")}</th>
              <th className="px-4 py-3">Votes</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {paged.map((issue) => (
              <tr key={issue.id} className="hover:bg-[var(--surface-muted)]/50">
                <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--primary-text)]">
                  <Link href={`/issues/${issue.reference_number}`} className="hover:underline">
                    {issue.reference_number}
                  </Link>
                  <p className="mt-0.5 font-sans text-[11px] font-normal text-[var(--text-secondary)]">
                    {formatRelativeTime(issue.created_at, locale)}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-start gap-2.5">
                    {issue.thumbnail_url && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={issue.thumbnail_url}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--text)]">{issue.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {[issue.building_name, issue.room_number].filter(Boolean).join(" · ")} ·{" "}
                        {locale === "hi" ? issue.category_name_hi : issue.category_name_en}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                  {issue.department_name || t("issueDetail.unassigned")}
                </td>
                <td className="px-4 py-3">
                  <PriorityBadge
                    priority={issue.priority}
                    label={t(`priorities.${issue.priority}`)}
                  />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={issue.status} label={t(`statuses.${issue.status}`)} />
                </td>
                <td className="px-4 py-3 text-xs font-semibold">{issue.vote_count}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    {issue.status === "submitted" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={saving}
                        onClick={() => markUnderReview(issue)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Review</span>
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => openEditor(issue)}>
                      Manage
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--text-secondary)]">
            {t("common.page")} {page} {t("common.of")} {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              {t("common.previous")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("common.next")}
            </Button>
          </div>
        </div>
      )}

      {/* Assignment & Status Modal / Panel */}
      {editingIssue && (
        <Card
          role="dialog"
          aria-label={`Manage ${editingIssue.reference_number}`}
          className="border-2 border-[var(--primary)] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">
                {editingIssue.reference_number} — {editingIssue.title}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {[editingIssue.building_name, editingIssue.floor, editingIssue.room_number]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                · {locale === "hi" ? editingIssue.category_name_hi : editingIssue.category_name_en} ·{" "}
                {editingIssue.vote_count} {t("explore.supporters")} ·{" "}
                {formatDateTime(editingIssue.created_at, locale)}
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setEditingIssue(null)}>
              {t("common.close")}
            </Button>
          </div>

          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 sm:flex-row sm:items-center">
            {editingIssue.thumbnail_url && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={editingIssue.thumbnail_url}
                alt={editingIssue.title}
                className="h-20 w-28 shrink-0 rounded-lg border border-[var(--border)] object-cover"
              />
            )}
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {editingIssue.description}
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {t("admin.updateStatus")}
              </label>
              <Select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as IssueStatus)}
              >
                {(
                  [
                    "submitted",
                    "under_review",
                    "assigned",
                    "in_progress",
                    "awaiting_verification",
                    "resolved",
                    "reopened",
                    "rejected",
                  ] as const
                ).map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {t("admin.assignDept")}
              </label>
              <Select
                value={editDeptId}
                onChange={(e) => setEditDeptId(e.target.value)}
              >
                <option value="">{t("issueDetail.unassigned")}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {t("admin.assignStaff")}
              </label>
              <Select
                value={editStaffId}
                onChange={(e) => setEditStaffId(e.target.value)}
              >
                <option value="">Select staff member</option>
                {staffMembers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {t("admin.setPriority")}
              </label>
              <Select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as IssuePriority)}
              >
                {(["low", "medium", "high", "critical"] as const).map((p) => (
                  <option key={p} value={p}>
                    {t(`priorities.${p}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {t("admin.dueDate")}
              </label>
              <Input
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                {editStatus === "rejected" ? t("admin.rejectReason") : "Audit Note"}
              </label>
              <Input
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Reason or assignment instructions..."
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingIssue(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" disabled={saving} onClick={saveAssignment}>
              {saving ? t("common.loading") : t("admin.saveChanges")}
            </Button>
          </div>
        </Card>
      )}

      {/* Pending Institution Membership Verification */}
      {members.some((m) => m.membership_status === "pending") && (
        <Card className="space-y-4 p-5">
          <h2 className="text-base font-bold text-[var(--text)]">
            Pending Institution Membership Verification
          </h2>
          <div className="space-y-2">
            {members
              .filter((m) => m.membership_status === "pending")
              .map((m) => (
                <div
                  key={m.user_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[var(--text)]">{m.full_name}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Role: {m.role} · Status: {m.membership_status}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => updateMemberStatus(m.user_id, "verified")}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateMemberStatus(m.user_id, "rejected")}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Campus Locations & Categories Management */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="text-base font-bold text-[var(--text)]">
            {t("admin.manageLocations")} ({locations.length})
          </h2>
          <form onSubmit={addBuilding} className="grid gap-2 sm:grid-cols-4">
            <Input
              className="sm:col-span-2"
              placeholder="Building name"
              value={newBuilding}
              onChange={(e) => setNewBuilding(e.target.value)}
            />
            <Input
              placeholder="Lat"
              value={newLat}
              onChange={(e) => setNewLat(e.target.value)}
            />
            <Input
              placeholder="Lng"
              value={newLng}
              onChange={(e) => setNewLng(e.target.value)}
            />
            <Button type="submit" size="sm" className="sm:col-span-4">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Campus Building</span>
            </Button>
          </form>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="text-base font-bold text-[var(--text)]">
            {t("admin.manageCategories")} ({categories.length})
          </h2>
          <form onSubmit={addCategory} className="grid gap-2 sm:grid-cols-2">
            <Input
              placeholder="Category (English)"
              value={newCatEn}
              onChange={(e) => setNewCatEn(e.target.value)}
            />
            <Input
              placeholder="श्रेणी (हिंदी)"
              value={newCatHi}
              onChange={(e) => setNewCatHi(e.target.value)}
            />
            <Button type="submit" size="sm" className="sm:col-span-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>
                {locale === "hi" ? "नई श्रेणी जोड़ें" : "Add Category"}
              </span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
