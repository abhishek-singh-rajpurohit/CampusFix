"use client";

import React from "react";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function PrivacyPage() {
  const { locale } = useTranslation();
  const isHi = locale === "hi";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary)]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-extrabold text-[var(--text)]">
          {isHi ? "गोपनीयता और डेटा सुरक्षा नीति" : "Privacy & Data Protection"}
        </h1>
      </div>

      <Card className="space-y-4 p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section>
          <h2 className="text-base font-bold text-[var(--text)]">
            {isHi ? "1. केवल आवश्यक डेटा संग्रह" : "1. Minimal Data Collection"}
          </h2>
          <p className="mt-1">
            {isHi
              ? "CampusFix केवल खाता प्रमाणन और कैंपस बुनियादी ढांचे की मरम्मत के लिए आवश्यक जानकारी (नाम, संस्थान ईमेल, शिकायत विवरण और भवन स्थान) एकत्र करता है।"
              : "CampusFix collects only the information needed to authenticate campus users and resolve infrastructure complaints: name, institutional email, report details, building coordinates, and uploaded evidence."}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-[var(--text)]">
            {isHi ? "2. स्थान और फ़ोटो गोपनीयता" : "2. Location & Photograph Privacy"}
          </h2>
          <p className="mt-1">
            {isHi
              ? "मानचित्र केवल कैंपस भवनों के निर्देशांक दिखाता है—छात्रों का निजी लाइव स्थान कभी संग्रहीत या प्रदर्शित नहीं किया जाता। अपलोड से पहले फ़ोटो मेटाडेटा हटा दिया जाता है।"
              : "Interactive maps anchor issues to campus buildings and landmarks rather than live personal student coordinates. Uploaded photographs are compressed client-side (stripping EXIF metadata) and stored in access-controlled Supabase Storage."}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-[var(--text)]">
            {isHi ? "3. पहचान गोपनीय रखने का विकल्प" : "3. Reporter Identity Masking"}
          </h2>
          <p className="mt-1">
            {isHi
              ? "छात्र किसी भी रिपोर्ट पर अन्य छात्रों से अपना नाम छिपा सकते हैं। ईमेल पते कभी भी सार्वजनिक रूप से प्रदर्शित नहीं होते।"
              : "Students may choose to hide their name from fellow students when submitting a report. Reporter email addresses are never exposed on public pages."}
          </p>
        </section>
      </Card>
    </div>
  );
}
