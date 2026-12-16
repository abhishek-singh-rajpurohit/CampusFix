import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  CampusHealthScore,
  CampusLocation,
  Category,
  Department,
  IssueComment,
  IssueHistoryEntry,
  IssueImage,
  IssueSummary,
} from "@/types/campusfix";

export interface LandingMetrics {
  configured: boolean;
  reportedCount: number;
  resolvedCount: number;
  avgResolutionHours: number | null;
  contributorCount: number;
}

export async function getLandingMetrics(): Promise<LandingMetrics> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      reportedCount: 0,
      resolvedCount: 0,
      avgResolutionHours: null,
      contributorCount: 0,
    };
  }

  const [
    { count: reportedCount },
    { count: resolvedCount },
    { data: resolvedRows },
    { data: contributorRows },
  ] = await Promise.all([
    supabase.from("issues").select("id", { count: "exact", head: true }),
    supabase
      .from("issues")
      .select("id", { count: "exact", head: true })
      .eq("status", "resolved"),
    supabase
      .from("issues")
      .select("created_at, resolved_at")
      .eq("status", "resolved")
      .not("resolved_at", "is", null)
      .limit(200),
    supabase.from("issues").select("reporter_id").limit(500),
  ]);

  let avgResolutionHours: number | null = null;
  if (resolvedRows && resolvedRows.length > 0) {
    const durations = resolvedRows
      .map((r) => {
        const start = new Date(r.created_at).getTime();
        const end = new Date(r.resolved_at as string).getTime();
        return end > start ? (end - start) / 3600000 : null;
      })
      .filter((v): v is number => v !== null);

    if (durations.length > 0) {
      avgResolutionHours =
        Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10;
    }
  }

  const distinctContributors = new Set(
    (contributorRows ?? []).map((row) => row.reporter_id).filter(Boolean)
  ).size;

  return {
    configured: true,
    reportedCount: reportedCount ?? 0,
    resolvedCount: resolvedCount ?? 0,
    avgResolutionHours,
    contributorCount: distinctContributors,
  };
}

export async function getPublicReferenceData(): Promise<{
  categories: Category[];
  locations: CampusLocation[];
  departments: Department[];
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { categories: [], locations: [], departments: [] };
  }

  const [{ data: categories }, { data: locations }, { data: departments }] =
    await Promise.all([
      supabase.from("categories").select("*").order("name_en"),
      supabase.from("locations").select("*").order("building_name"),
      supabase.from("departments").select("*").order("name"),
    ]);

  return {
    categories: (categories as Category[]) ?? [],
    locations: (locations as CampusLocation[]) ?? [],
    departments: (departments as Department[]) ?? [],
  };
}

interface RawIssueRow {
  id: string;
  reference_number: string;
  reporter_id: string;
  title: string;
  description: string;
  category_id: string;
  department_id: string | null;
  location_id: string | null;
  floor: string | null;
  room_number: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  priority: IssueSummary["priority"];
  status: IssueSummary["status"];
  hide_reporter_identity: boolean;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  categories?: { name_en: string; name_hi: string; icon: string } | null;
  departments?: { name: string } | null;
  locations?: { building_name: string } | null;
  profiles?: { full_name: string } | null;
  issue_votes?: Array<{ user_id: string }>;
  comments?: Array<{ id: string }>;
  issue_images?: Array<{ storage_path: string; image_type: string }>;
}

export function mapIssueRow(
  row: RawIssueRow,
  currentUserId?: string | null,
  supabaseUrl?: string
): IssueSummary {
  const votes = row.issue_votes ?? [];
  const reportImg = (row.issue_images ?? []).find((img) => img.image_type === "report");
  const thumbnailUrl =
    reportImg && supabaseUrl
      ? `${supabaseUrl}/storage/v1/object/public/issue-evidence/${reportImg.storage_path}`
      : null;

  return {
    id: row.id,
    reference_number: row.reference_number,
    reporter_id: row.reporter_id,
    reporter_display_name: row.hide_reporter_identity
      ? "Verified Student"
      : row.profiles?.full_name || "Campus Student",
    title: row.title,
    description: row.description,
    category_id: row.category_id,
    category_name_en: row.categories?.name_en || "General",
    category_name_hi: row.categories?.name_hi || "सामान्य",
    category_icon: row.categories?.icon || "Wrench",
    department_id: row.department_id,
    department_name: row.departments?.name ?? null,
    location_id: row.location_id,
    building_name: row.locations?.building_name || "Campus Grounds",
    floor: row.floor,
    room_number: row.room_number,
    landmark: row.landmark,
    latitude: row.latitude,
    longitude: row.longitude,
    priority: row.priority,
    status: row.status,
    hide_reporter_identity: row.hide_reporter_identity,
    due_date: row.due_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
    resolved_at: row.resolved_at,
    vote_count: votes.length,
    comment_count: (row.comments ?? []).length,
    has_voted: currentUserId
      ? votes.some((v) => v.user_id === currentUserId)
      : false,
    thumbnail_url: thumbnailUrl,
  };
}

export async function getIssuesList(options?: {
  limit?: number;
  page?: number;
  search?: string;
  categoryId?: string;
  locationId?: string;
  status?: string;
  priority?: string;
  sort?: "newest" | "supported" | "updated";
  reporterId?: string;
  currentUserId?: string | null;
}): Promise<{ issues: IssueSummary[]; total: number; configured: boolean }> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { issues: [], total: 0, configured: false };
  }

  const limit = options?.limit ?? 12;
  const page = Math.max(1, options?.page ?? 1);

  let query = supabase
    .from("issues")
    .select(
      `
      *,
      categories(name_en, name_hi, icon),
      departments(name),
      locations(building_name),
      profiles!issues_reporter_id_fkey(full_name),
      issue_votes(user_id),
      comments(id),
      issue_images(storage_path, image_type)
    `,
      { count: "exact" }
    );

  if (options?.categoryId) query = query.eq("category_id", options.categoryId);
  if (options?.locationId) query = query.eq("location_id", options.locationId);
  if (options?.status) query = query.eq("status", options.status);
  if (options?.priority) query = query.eq("priority", options.priority);
  if (options?.reporterId) query = query.eq("reporter_id", options.reporterId);
  if (options?.search && options.search.trim().length > 0) {
    const q = options.search.trim().replaceAll(",", " ");
    query = query.or(
      `title.ilike.%${q}%,description.ilike.%${q}%,reference_number.ilike.%${q}%`
    );
  }

  if (options?.sort === "updated") {
    query = query.order("updated_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error || !data) {
    return { issues: [], total: 0, configured: true };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let mapped = (data as unknown as RawIssueRow[]).map((row) =>
    mapIssueRow(row, options?.currentUserId, supabaseUrl)
  );

  if (options?.sort === "supported") {
    mapped = [...mapped].sort((a, b) => b.vote_count - a.vote_count);
  }

  return {
    issues: mapped,
    total: count ?? mapped.length,
    configured: true,
  };
}

export async function getIssueByIdOrRef(
  idOrRef: string,
  currentUserId?: string | null
): Promise<{
  issue: IssueSummary | null;
  images: IssueImage[];
  history: IssueHistoryEntry[];
  comments: IssueComment[];
  related: IssueSummary[];
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { issue: null, images: [], history: [], comments: [], related: [] };
  }

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrRef);

  const { data: issueRow } = await supabase
    .from("issues")
    .select(
      `
      *,
      categories(name_en, name_hi, icon),
      departments(name),
      locations(building_name),
      profiles!issues_reporter_id_fkey(full_name),
      issue_votes(user_id),
      comments(id),
      issue_images(storage_path, image_type)
    `
    )
    .eq(isUuid ? "id" : "reference_number", idOrRef)
    .maybeSingle();

  if (!issueRow) {
    return { issue: null, images: [], history: [], comments: [], related: [] };
  }

  const raw = issueRow as unknown as RawIssueRow;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const mappedIssue = mapIssueRow(raw, currentUserId, supabaseUrl);

  const [{ data: imagesRows }, { data: historyRows }, { data: commentRows }, { data: relatedRows }] =
    await Promise.all([
      supabase
        .from("issue_images")
        .select("*")
        .eq("issue_id", raw.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("issue_history")
        .select("*, profiles!issue_history_changed_by_fkey(full_name)")
        .eq("issue_id", raw.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("comments")
        .select("*, profiles!comments_user_id_fkey(full_name)")
        .eq("issue_id", raw.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("issues")
        .select(
          `
          *,
          categories(name_en, name_hi, icon),
          departments(name),
          locations(building_name),
          profiles!issues_reporter_id_fkey(full_name),
          issue_votes(user_id),
          comments(id),
          issue_images(storage_path, image_type)
        `
        )
        .eq("location_id", raw.location_id)
        .neq("id", raw.id)
        .limit(3),
    ]);

  const images: IssueImage[] = await Promise.all(
    ((imagesRows as IssueImage[]) ?? []).map(async (img) => {
      const { data: signed } = await supabase.storage
        .from("issue-evidence")
        .createSignedUrl(img.storage_path, 3600);
      return {
        ...img,
        signed_url: signed?.signedUrl ?? null,
      };
    })
  );

  const history: IssueHistoryEntry[] = (
    (historyRows as Array<IssueHistoryEntry & { profiles?: { full_name: string } | null }>) ??
    []
  ).map((h) => ({
    ...h,
    changed_by_name: h.profiles?.full_name ?? "System",
  }));

  const comments: IssueComment[] = (
    (commentRows as Array<
      IssueComment & { profiles?: { full_name: string } | null }
    >) ?? []
  ).map((c) => ({
    ...c,
    author_name: c.profiles?.full_name ?? "Campus User",
    author_role: c.author_role ?? "student",
  }));

  const related = ((relatedRows as unknown as RawIssueRow[]) ?? []).map((r) =>
    mapIssueRow(r, currentUserId, supabaseUrl)
  );

  return { issue: mappedIssue, images, history, comments, related };
}

export async function getCampusHealthScore(): Promise<CampusHealthScore> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      score: null,
      status: "insufficient_data",
      totalIssues: 0,
      resolvedCount: 0,
      onTimeRate: null,
      resolutionRate: null,
      satisfactionRate: null,
      firstTimeResolutionRate: null,
    };
  }

  const [{ data: issues }, { data: feedbackRows }] = await Promise.all([
    supabase
      .from("issues")
      .select("id, status, due_date, resolved_at, created_at"),
    supabase.from("feedback").select("rating"),
  ]);

  const rows = issues ?? [];
  const totalIssues = rows.length;
  if (totalIssues < 3) {
    return {
      score: null,
      status: "insufficient_data",
      totalIssues,
      resolvedCount: rows.filter((r) => r.status === "resolved").length,
      onTimeRate: null,
      resolutionRate: null,
      satisfactionRate: null,
      firstTimeResolutionRate: null,
    };
  }

  const resolvedRows = rows.filter((r) => r.status === "resolved");
  const resolvedCount = resolvedRows.length;
  const resolutionRate = Math.round((resolvedCount / totalIssues) * 100);

  const withDue = resolvedRows.filter((r) => r.due_date && r.resolved_at);
  const onTimeRate =
    withDue.length > 0
      ? Math.round(
          (withDue.filter(
            (r) => new Date(r.resolved_at as string) <= new Date(r.due_date as string)
          ).length /
            withDue.length) *
            100
        )
      : resolutionRate;

  const reopenedCount = rows.filter((r) => r.status === "reopened").length;
  const firstTimeResolutionRate =
    resolvedCount + reopenedCount > 0
      ? Math.round((resolvedCount / (resolvedCount + reopenedCount)) * 100)
      : 100;

  const ratings = (feedbackRows ?? []).map((f) => f.rating).filter((n) => typeof n === "number");
  const satisfactionRate =
    ratings.length > 0
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length / 5) * 100)
      : 80;

  const score = Math.round(
    resolutionRate * 0.4 +
      onTimeRate * 0.3 +
      satisfactionRate * 0.2 +
      firstTimeResolutionRate * 0.1
  );

  return {
    score,
    status: "ready",
    totalIssues,
    resolvedCount,
    onTimeRate,
    resolutionRate,
    satisfactionRate,
    firstTimeResolutionRate,
  };
}
