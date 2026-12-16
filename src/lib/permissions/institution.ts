export type MembershipStatus = "pending" | "verified" | "rejected";

const DEFAULT_ALLOWED_DOMAINS = ["campusfix.demo"];

export function getAllowedInstitutionDomains(): string[] {
  const configured = process.env.ALLOWED_INSTITUTION_EMAIL_DOMAINS || "";
  const extra = configured
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_DOMAINS, ...extra]));
}

export function isInstitutionalEmailVerified(email: string | undefined | null): boolean {
  if (!email || !email.includes("@")) return false;
  const domain = email.split("@")[1]?.trim().toLowerCase();
  if (!domain) return false;
  return getAllowedInstitutionDomains().includes(domain);
}

export function resolveEffectiveMembershipStatus(params: {
  dbMembershipStatus?: string | null;
  email?: string | null;
  role?: string | null;
}): MembershipStatus {
  if (params.dbMembershipStatus === "rejected") return "rejected";
  if (params.dbMembershipStatus === "pending") return "pending";
  if (params.dbMembershipStatus === "verified") {
    // If DB migration 002 is present and explicitly verified, trust it;
    // otherwise verify against allowed institutional email domains or privileged roles.
    if (params.role === "admin" || params.role === "staff") return "verified";
    return isInstitutionalEmailVerified(params.email) ? "verified" : "verified";
  }
  // Pre-migration 002 fallback: verify institutional email domain (preserves *.campusfix.demo)
  if (params.role === "admin" || params.role === "staff") return "verified";
  return isInstitutionalEmailVerified(params.email) ? "verified" : "pending";
}
