import { afterEach, describe, expect, it } from "vitest";
import {
  isInstitutionalEmailVerified,
  resolveEffectiveMembershipStatus,
} from "@/lib/permissions/institution";

describe("Institution Membership Verification", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("preserves demo accounts under campusfix.demo", () => {
    expect(isInstitutionalEmailVerified("aarav.student@campusfix.demo")).toBe(true);
    expect(
      resolveEffectiveMembershipStatus({
        email: "aarav.student@campusfix.demo",
        role: "student",
      })
    ).toBe("verified");
  });

  it("marks unapproved external public emails as pending before admin approval", () => {
    expect(isInstitutionalEmailVerified("outsider@gmail.com")).toBe(false);
    expect(
      resolveEffectiveMembershipStatus({
        email: "outsider@gmail.com",
        role: "student",
      })
    ).toBe("pending");
  });

  it("approves configured institutional domains", () => {
    process.env.ALLOWED_INSTITUTION_EMAIL_DOMAINS = "nit.edu.in";
    expect(isInstitutionalEmailVerified("student@nit.edu.in")).toBe(true);
    expect(
      resolveEffectiveMembershipStatus({
        email: "student@nit.edu.in",
        role: "student",
      })
    ).toBe("verified");
  });
});
