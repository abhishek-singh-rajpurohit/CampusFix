"use client";

import React from "react";
import Link from "next/link";
import { Clock, LogOut, ShieldAlert } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function PendingVerificationPage() {
  const { locale } = useTranslation();
  const { user, signOut } = useAuth();
  const isHi = locale === "hi";

  return (
    <div className="mx-auto flex max-w-[1280px] items-center justify-center px-4 py-16 sm:px-6">
      <Card className="max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--warning-bg)] text-[var(--warning)]">
          <Clock className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          {isHi ? "संस्थान सदस्यता सत्यापन प्रतीक्षित" : "Institution Membership Pending Verification"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isHi
            ? `आपका खाता (${user?.email || ""}) पंजीकृत हो गया है, लेकिन निजी कैंपस शिकायतों और मानचित्र तक पहुंचने से पहले संस्थान प्रशासक द्वारा सत्यापन आवश्यक है।`
            : `Your account (${user?.email || "registered email"}) is signed in, but its email domain is not pre-approved for automatic campus access. An institution administrator must verify your membership before you can view private campus reports or submit complaints.`}
        </p>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-left text-xs text-[var(--text-secondary)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary-text)]" aria-hidden="true" />
          <span>
            {isHi
              ? "गोपनीयता सुरक्षा: बाहरी ईमेल पते अपने आप निजी कैंपस डेटा नहीं देख सकते।"
              : "Privacy protection: external email addresses cannot access private campus locations, photos, or student reports until verified."}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/">
            <Button variant="outline">{isHi ? "होम पर लौटें" : "Return Home"}</Button>
          </Link>
          <Button variant="primary" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isHi ? "लॉग आउट" : "Log Out"}</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
