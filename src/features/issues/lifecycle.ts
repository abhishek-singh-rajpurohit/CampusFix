import type { IssuePriority, IssueStatus, UserRole } from "@/types/campusfix";

export const ALLOWED_STATUS_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  submitted: ["under_review", "assigned", "rejected"],
  under_review: ["assigned", "rejected"],
  assigned: ["in_progress", "under_review", "rejected"],
  in_progress: ["awaiting_verification", "assigned", "rejected"],
  awaiting_verification: ["resolved", "reopened"],
  resolved: ["reopened"],
  reopened: ["under_review", "assigned", "in_progress"],
  rejected: [],
};

export function isValidStatusTransition(
  fromStatus: IssueStatus,
  toStatus: IssueStatus
): boolean {
  if (fromStatus === toStatus) return true;
  return ALLOWED_STATUS_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function canRoleTransitionStatus(
  role: UserRole,
  toStatus: IssueStatus,
  isReporter: boolean
): boolean {
  if (role === "admin") return true;
  if (role === "staff") {
    return ["in_progress", "awaiting_verification"].includes(toStatus);
  }
  if (isReporter) {
    return ["resolved", "reopened"].includes(toStatus);
  }
  return false;
}

export interface ClassificationSuggestion {
  categoryNameEn: string;
  departmentName: string;
  priority: IssuePriority;
  confidence: "high" | "medium";
  source: "rule-based";
  matchedKeywords: string[];
}

const RULES: Array<{
  categoryNameEn: string;
  departmentName: string;
  priority: IssuePriority;
  keywords: string[];
}> = [
  {
    categoryNameEn: "Accessibility",
    departmentName: "Civil & Furniture Works",
    priority: "critical",
    keywords: ["wheelchair", "ramp", "elevator", "lift", "braille", "handrail", "accessible"],
  },
  {
    categoryNameEn: "Internet & IT",
    departmentName: "IT & Network Support",
    priority: "high",
    keywords: ["wifi", "wi-fi", "internet", "projector", "smart board", "computer", "lab pc", "lan", "network", "router"],
  },
  {
    categoryNameEn: "Electrical",
    departmentName: "Electrical Maintenance",
    priority: "high",
    keywords: ["light", "fan", "switch", "socket", "wire", "spark", "power", "outage", "ac ", "air conditioner", "electric"],
  },
  {
    categoryNameEn: "Plumbing",
    departmentName: "Plumbing & Water Works",
    priority: "high",
    keywords: ["leak", "pipe", "tap", "flush", "drain", "sink", "clog", "plumbing", "seepage"],
  },
  {
    categoryNameEn: "Water Supply",
    departmentName: "Plumbing & Water Works",
    priority: "high",
    keywords: ["drinking water", "water cooler", "dispenser", "ro ", "filter", "water supply", "no water"],
  },
  {
    categoryNameEn: "Cleaning & Sanitation",
    departmentName: "Sanitation & Housekeeping",
    priority: "medium",
    keywords: ["washroom", "toilet", "garbage", "trash", "dustbin", "dirty", "smell", "clean", "hygiene", "sanitation"],
  },
  {
    categoryNameEn: "Hostel",
    departmentName: "Hostel & Campus Welfare",
    priority: "medium",
    keywords: ["hostel", "dorm", "mess", "warden", "bed", "cupboard", "balcony"],
  },
  {
    categoryNameEn: "Library",
    departmentName: "Hostel & Campus Welfare",
    priority: "medium",
    keywords: ["library", "reading room", "study hall", "bookshelf"],
  },
  {
    categoryNameEn: "Roads & Pathways",
    departmentName: "Civil & Furniture Works",
    priority: "high",
    keywords: ["road", "pothole", "pathway", "footpath", "street light", "parking", "gate"],
  },
  {
    categoryNameEn: "Classroom Infrastructure",
    departmentName: "Civil & Furniture Works",
    priority: "medium",
    keywords: ["chair", "desk", "bench", "board", "door", "window", "lock", "podium", "classroom", "seminar"],
  },
];

export function suggestIssueClassification(
  title: string,
  description: string
): ClassificationSuggestion | null {
  const combined = `${title} ${description}`.toLowerCase();
  if (combined.trim().length < 5) return null;

  let best: {
    rule: (typeof RULES)[number];
    hits: string[];
  } | null = null;

  for (const rule of RULES) {
    const hits = rule.keywords.filter((kw) => combined.includes(kw));
    if (hits.length > 0 && (!best || hits.length > best.hits.length)) {
      best = { rule, hits };
    }
  }

  if (!best) return null;

  const urgentWords = ["fire", "spark", "short circuit", "shock", "stuck", "flood", "urgent", "emergency"];
  const isUrgent = urgentWords.some((w) => combined.includes(w));

  return {
    categoryNameEn: best.rule.categoryNameEn,
    departmentName: best.rule.departmentName,
    priority: isUrgent ? "critical" : best.rule.priority,
    confidence: best.hits.length >= 2 ? "high" : "medium",
    source: "rule-based",
    matchedKeywords: best.hits,
  };
}
