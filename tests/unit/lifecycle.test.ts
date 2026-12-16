import { describe, expect, it } from "vitest";
import {
  canRoleTransitionStatus,
  isValidStatusTransition,
  suggestIssueClassification,
} from "@/features/issues/lifecycle";
import { getPasswordStrength } from "@/lib/utils/format";

describe("Issue lifecycle & RBAC rules", () => {
  it("allows valid lifecycle transitions and blocks invalid ones", () => {
    expect(isValidStatusTransition("submitted", "under_review")).toBe(true);
    expect(isValidStatusTransition("awaiting_verification", "resolved")).toBe(true);
    expect(isValidStatusTransition("awaiting_verification", "reopened")).toBe(true);
    expect(isValidStatusTransition("rejected", "resolved")).toBe(false);
    expect(isValidStatusTransition("submitted", "resolved")).toBe(false);
  });

  it("enforces role permissions for status transitions", () => {
    expect(canRoleTransitionStatus("student", "assigned", true)).toBe(false);
    expect(canRoleTransitionStatus("student", "resolved", true)).toBe(true);
    expect(canRoleTransitionStatus("student", "resolved", false)).toBe(false);
    expect(canRoleTransitionStatus("staff", "in_progress", false)).toBe(true);
    expect(canRoleTransitionStatus("staff", "rejected", false)).toBe(false);
    expect(canRoleTransitionStatus("admin", "rejected", false)).toBe(true);
  });
});

describe("Rule-based smart issue classification", () => {
  it("suggests IT & Network Support for projector/Wi-Fi descriptions", () => {
    const res = suggestIssueClassification(
      "Projector flickering in Room 204",
      "The classroom projector and campus Wi-Fi router keep disconnecting."
    );
    expect(res).not.toBeNull();
    expect(res?.categoryNameEn).toBe("Internet & IT");
    expect(res?.departmentName).toBe("IT & Network Support");
    expect(res?.source).toBe("rule-based");
  });

  it("prioritizes critical urgency for accessibility/safety issues", () => {
    const res = suggestIssueClassification(
      "Elevator stuck in Academic Block A",
      "Wheelchair lift and ramp are blocked."
    );
    expect(res?.categoryNameEn).toBe("Accessibility");
    expect(res?.priority).toBe("critical");
  });
});

describe("Password strength helper", () => {
  it("distinguishes weak and strong passwords", () => {
    expect(getPasswordStrength("abc").labelKey).toBe("weak");
    expect(getPasswordStrength("CampusFix@2026").labelKey).toBe("strong");
  });
});
