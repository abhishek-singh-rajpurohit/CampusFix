"use client";

import React, { useEffect, useState } from "react";
import { AccessibilityControls } from "@/components/accessibility/AccessibilityControls";
import { LanguageSwitcher } from "@/components/accessibility/LanguageSwitcher";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const { locale, t } = useTranslation();
  const { user, profile, role, refreshAuth } = useAuth();
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    }
  }, [profile]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          preferred_language: locale,
        })
        .eq("id", user.id);

      if (error) {
        pushToast(error.message, "error");
        return;
      }
      await refreshAuth();
      pushToast("Profile settings saved.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell>
      <div className="max-w-2xl space-y-6">
        <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
          {t("nav.settings")}
        </h1>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-[var(--text)]">Profile</h2>
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {t("auth.fullName")}
              </label>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("auth.email")}
                </p>
                <p className="mt-1 text-sm text-[var(--text)]">{user?.email || "-"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)]">Role</p>
                <p className="mt-1 text-sm font-semibold capitalize text-[var(--primary)]">
                  {role}
                </p>
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? t("common.loading") : t("common.save")}
            </Button>
          </form>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-bold text-[var(--text)]">
            {t("accessibility.controlsLabel")} &amp; {t("accessibility.languageLabel")}
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <LanguageSwitcher />
            <AccessibilityControls inline />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {t("accessibility.lowDataDesc")}
          </p>
        </Card>
      </div>
    </DashboardShell>
  );
}
