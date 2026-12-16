"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Globe2, Shield, Sparkles } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function AboutPage() {
  const { locale } = useTranslation();
  const isHi = locale === "hi";

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-12 sm:px-6">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary-text)]">
          {isHi ? "परिचय — CampusFix" : "ABOUT CAMPUSFIX"}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
          {isHi
            ? "हर छात्र की आवाज़ को पारदर्शी कैंपस समाधान से जोड़ना"
            : "Connecting every student voice to transparent campus resolution"}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
          {isHi
            ? "CampusFix शैक्षणिक संस्थानों के लिए एक केंद्रीकृत बुनियादी ढांचा और रखरखाव मंच है। बिखरे हुए व्हाट्सएप संदेशों या कागजी शिकायतों के बजाय, छात्र फ़ोटो, स्थान और श्रेणी के साथ समस्या रिपोर्ट कर सकते हैं, प्रगति ट्रैक कर सकते हैं और समाधान की पुष्टि कर सकते हैं।"
            : "CampusFix is a centralized campus infrastructure and maintenance resolution platform built for educational institutions. Instead of scattered chat messages or untraceable paper complaints, students report issues with photos and building locations, support shared concerns, and verify completed repairs."}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Card className="p-6">
          <CheckCircle2 className="h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-[var(--text)]">
            {isHi ? "पूर्ण जीवनचक्र जवाबदेही" : "Full-Lifecycle Accountability"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isHi
              ? "सबमिशन से लेकर विभाग आवंटन, मरम्मत और छात्र-सत्यापित समापन तक हर चरण रिकॉर्ड होता है।"
              : "Every change from submission to department assignment, staff repair evidence, and reporter verification is recorded chronologically."}
          </p>
        </Card>
        <Card className="p-6">
          <Globe2 className="h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-[var(--text)]">
            {isHi ? "भारतीय कैंपस के लिए सुलभ" : "Accessible for Indian Campuses"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isHi
              ? "अंग्रेज़ी और हिंदी इंटरफ़ेस, समायोज्य फ़ॉन्ट आकार, उच्च कंट्रास्ट और लो-डेटा मोड शामिल हैं।"
              : "Designed with English & Hindi switching, adjustable text scaling, high-contrast mode, and a Low-Data experience for spotty hostel Wi-Fi."}
          </p>
        </Card>
        <Card className="p-6">
          <Shield className="h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-[var(--text)]">
            {isHi ? "गोपनीयता और भूमिका सुरक्षा" : "Privacy & Role Security"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isHi
              ? "छात्र अन्य साथियों से अपनी पहचान छिपा सकते हैं जबकि डेटाबेस स्तर पर भूमिका-आधारित सुरक्षा लागू रहती है।"
              : "Students can mask their identity from peers while strict database Row Level Security protects personal data and privileged admin actions."}
          </p>
        </Card>
      </div>

      <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">
              {isHi ? "कैंपस सुधारने के लिए तैयार हैं?" : "Ready to improve your campus?"}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {isHi
                ? "सक्रिय समस्याएं देखें या नई रिपोर्ट दर्ज करें।"
                : "Browse active campus reports or submit a new infrastructure issue."}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href="/explore">
            <Button variant="outline">{isHi ? "समस्याएं देखें" : "Explore Issues"}</Button>
          </Link>
          <Link href="/report">
            <Button variant="primary">{isHi ? "रिपोर्ट करें" : "Report an Issue"}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
