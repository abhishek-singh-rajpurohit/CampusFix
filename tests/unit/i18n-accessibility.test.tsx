import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessibilityControls } from "@/components/accessibility/AccessibilityControls";
import { LanguageSwitcher } from "@/components/accessibility/LanguageSwitcher";
import { AccessibilityProvider } from "@/features/accessibility/AccessibilityProvider";
import { I18nProvider, useTranslation } from "@/features/i18n/I18nProvider";
import enMessages from "@/messages/en.json";
import hiMessages from "@/messages/hi.json";

function SampleTranslatedHeading() {
  const { t } = useTranslation();
  return <h1>{t("landing.heroTitleHighlight")}</h1>;
}

describe("Multilingual i18n parity & switching", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("switches UI text cleanly between English and Hindi", () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
        <SampleTranslatedHeading />
      </I18nProvider>
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Real change.");

    fireEvent.click(screen.getByRole("button", { name: /switch to hindi/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("वास्तविक बदलाव.");

    // Button aria-label is now translated into Hindi while text remains EN
    fireEvent.click(screen.getByText("EN"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Real change.");
  });

  it("maintains matching top-level and nested translation keys in en.json and hi.json", () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ""): string[] =>
      Object.entries(obj).flatMap(([k, v]) =>
        v && typeof v === "object"
          ? collectKeys(v as Record<string, unknown>, `${prefix}${k}.`)
          : [`${prefix}${k}`]
      );

    const enKeys = collectKeys(enMessages).sort();
    const hiKeys = collectKeys(hiMessages).sort();
    expect(hiKeys).toEqual(enKeys);
  });
});

describe("Accessibility controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("updates font scale, theme mode, and low-data mode on root document", () => {
    render(
      <I18nProvider>
        <AccessibilityProvider>
          <AccessibilityControls inline />
        </AccessibilityProvider>
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /increase text size/i }));
    expect(document.documentElement.getAttribute("data-font-scale")).toBe("lg");

    fireEvent.click(screen.getByRole("button", { name: /high contrast/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("high-contrast");

    fireEvent.click(screen.getByRole("button", { name: /low-data mode/i }));
    expect(document.documentElement.getAttribute("data-low-data")).toBe("true");
  });
});
