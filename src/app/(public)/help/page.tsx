"use client";

import React from "react";
import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function HelpPage() {
  const { locale } = useTranslation();
  const isHi = locale === "hi";

  const faqs = isHi
    ? [
        {
          q: "मैं कैंपस की समस्या कैसे रिपोर्ट करूं?",
          a: "साइन इन करने के बाद 'समस्या रिपोर्ट करें' पर जाएं, 5-चरणीय फ़ॉर्म में विवरण, भवन स्थान और फ़ोटो जोड़ें और सबमिट करें। आपको CF-YYYY-NNNN संदर्भ संख्या मिलेगी।",
        },
        {
          q: "क्या मैं किसी मौजूदा शिकायत का समर्थन कर सकता हूं?",
          a: "हां। 'समस्याएं देखें' या मानचित्र पृष्ठ पर जाकर आप किसी भी समस्या पर 'मैं भी प्रभावित हूं' बटन दबा सकते हैं (प्रति उपयोगकर्ता एक वोट)।",
        },
        {
          q: "मेरी पहचान कौन देख सकता है?",
          a: "यदि आप 'अन्य छात्रों से नाम छिपाएं' चुनते हैं, तो अन्य छात्रों को केवल 'सत्यापित छात्र' दिखाई देगा। केवल अधिकृत प्रशासक ही सत्यापन के लिए खाता पहचान देख सकते हैं।",
        },
        {
          q: "लो-डेटा मोड क्या करता है?",
          a: "लो-डेटा मोड एनिमेशन बंद करता है, मानचित्र के बजाय हल्की सूची दिखाता है और फ़ोटो केवल आपके क्लिक करने पर लोड करता है।",
        },
      ]
    : [
        {
          q: "How do I report a campus infrastructure issue?",
          a: "Sign in as a student, open Report Issue, complete the 5 guided steps (description, building/map location, photo evidence, duplicate check, and review), and submit to receive a unique reference ID like CF-2026-0001.",
        },
        {
          q: "Can I support an issue another student already reported?",
          a: "Yes. Open Explore Issues or the Campus Map and click 'I'm affected too'. The database enforces one vote per authenticated user per issue.",
        },
        {
          q: "Who can see my identity if I hide my name?",
          a: "Other students and public visitors see 'Verified Student (Identity hidden)'. Only authorized campus administrators can view verified account details for accountability.",
        },
        {
          q: "What happens after maintenance marks my issue as fixed?",
          a: "You receive a notification to review the completion photo and choose either 'Yes, the issue is resolved' or 'No, the problem still exists' to reopen the ticket with an explanation.",
        },
      ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold text-[var(--text)]">
          {isHi ? "सहायता व सामान्य प्रश्न (FAQ)" : "Help & Frequently Asked Questions"}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {isHi
            ? "CampusFix के उपयोग, गोपनीयता, सुलभता और शिकायत प्रक्रिया से जुड़े उत्तर।"
            : "Answers on reporting issues, duplicate checks, verification, privacy, and accessibility."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map((item) => (
          <Card key={item.q} className="p-6">
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[var(--text)]">{item.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.a}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-base font-bold text-[var(--text)]">
            {isHi ? "अभी भी सहायता चाहिए?" : "Still need assistance?"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isHi
              ? "हमारी कैंपस टीम को संदेश भेजें।"
              : "Send a message directly to the CampusFix support desk."}
          </p>
        </div>
        <Link href="/contact">
          <Button variant="primary">{isHi ? "संपर्क करें" : "Contact Us"}</Button>
        </Link>
      </Card>
    </div>
  );
}
