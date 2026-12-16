export type Locale = "en" | "hi";

export type ThemeMode = "light" | "dark" | "high-contrast";

export type FontScale = "sm" | "base" | "lg";

export type UserRole = "student" | "staff" | "admin";

export type IssueStatus =
  | "submitted"
  | "under_review"
  | "assigned"
  | "in_progress"
  | "awaiting_verification"
  | "resolved"
  | "reopened"
  | "rejected";

export type IssuePriority = "low" | "medium" | "high" | "critical";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  institution_id: string | null;
  department_id: string | null;
  preferred_language: Locale;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  institution_id: string;
  name: string;
  description: string | null;
}

export interface Category {
  id: string;
  name_en: string;
  name_hi: string;
  department_id: string | null;
  icon: string;
  slug?: string;
}

export interface CampusLocation {
  id: string;
  institution_id: string;
  building_name: string;
  building_code: string | null;
  latitude: number;
  longitude: number;
}

export interface IssueImage {
  id: string;
  issue_id: string;
  storage_path: string;
  image_type: "report" | "resolution";
  uploaded_by: string;
  created_at: string;
  signed_url?: string | null;
}

export interface IssueHistoryEntry {
  id: string;
  issue_id: string;
  previous_status: IssueStatus | null;
  new_status: IssueStatus;
  changed_by: string | null;
  changed_by_name?: string | null;
  changed_by_role?: UserRole | null;
  note: string | null;
  created_at: string;
}

export interface IssueComment {
  id: string;
  issue_id: string;
  user_id: string;
  author_name: string;
  author_role: UserRole;
  content: string;
  is_moderated?: boolean;
  created_at: string;
  updated_at: string;
}

export interface IssueSummary {
  id: string;
  reference_number: string;
  reporter_id: string;
  reporter_display_name: string;
  title: string;
  description: string;
  category_id: string;
  category_name_en: string;
  category_name_hi: string;
  category_icon: string;
  department_id: string | null;
  department_name: string | null;
  location_id: string | null;
  building_name: string;
  floor: string | null;
  room_number: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  priority: IssuePriority;
  status: IssueStatus;
  hide_reporter_identity: boolean;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  vote_count: number;
  comment_count: number;
  has_voted?: boolean;
  thumbnail_url?: string | null;
  assigned_staff_id?: string | null;
  assigned_staff_name?: string | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  issue_id: string | null;
  message_key: string;
  message_parameters: Record<string, string | number>;
  is_read: boolean;
  created_at: string;
}

export interface CampusHealthScore {
  score: number | null;
  status: "ready" | "insufficient_data";
  totalIssues: number;
  resolvedCount: number;
  onTimeRate: number | null;
  resolutionRate: number | null;
  satisfactionRate: number | null;
  firstTimeResolutionRate: number | null;
}
