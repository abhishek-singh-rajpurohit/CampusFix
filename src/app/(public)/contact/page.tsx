"use client";

import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Mail, MessageSquare } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Card, Input, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().email("Enter a valid email address"),
  message: z.string().trim().min(10, "Enter at least 10 characters"),
});

export default function ContactPage() {
  const { locale } = useTranslation();
  const { pushToast } = useToast();
  const isHi = locale === "hi";
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setServerError(null);
    setSubmitted(false);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setServerError(data.error || "Failed to send message");
      return;
    }

    setSubmitted(true);
    reset();
    pushToast(isHi ? "संदेश सहेजा गया" : "Message sent successfully", "success");
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="text-3xl font-extrabold text-[var(--text)]">
            {isHi ? "संपर्क एवं फ़ीडबैक" : "Contact & Campus Feedback"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isHi
              ? "क्या आपके पास नया कैंपस भवन जोड़ने का अनुरोध, सुलभता सुझाव या सहायता प्रश्न है? हमें संदेश भेजें — यह सीधे डेटाबेस में सुरक्षित होता है।"
              : "Have a request to add a campus building, an accessibility suggestion, or a support inquiry? Send a message directly to the CampusFix administration team."}
          </p>

          <Card className="mt-6 space-y-3 p-5 text-sm">
            <div className="flex items-center gap-2.5 text-[var(--text)]">
              <Mail className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>campusfix-desk@example.edu</span>
            </div>
            <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <MessageSquare className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>
                {isHi
                  ? "रखरखाव कार्यदिवस: सोम–शनि, सुबह 9 से शाम 6"
                  : "Maintenance Helpdesk: Mon–Sat, 9:00 AM – 6:00 PM"}
              </span>
            </div>
          </Card>
        </div>

        <Card className="p-6 sm:p-8 lg:col-span-7">
          {submitted && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[var(--success-bg)] px-4 py-3 text-sm text-[var(--text)]"
            >
              <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>
                {isHi
                  ? "धन्यवाद! आपका संदेश डेटाबेस में दर्ज हो गया है।"
                  : "Thank you! Your message has been stored in the database."}
              </span>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--error)]"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {isHi ? "आपका नाम" : "Your Name"}
              </label>
              <Input id="contact-name" {...register("name")} />
              {errors.name && (
                <p className="mt-1 text-xs text-[var(--error)]">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {isHi ? "ईमेल पता" : "Email Address"}
              </label>
              <Input id="contact-email" type="email" {...register("email")} />
              {errors.email && (
                <p className="mt-1 text-xs text-[var(--error)]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {isHi ? "संदेश या सुझाव" : "Message or Suggestion"}
              </label>
              <Textarea id="contact-message" rows={5} {...register("message")} />
              {errors.message && (
                <p className="mt-1 text-xs text-[var(--error)]">{errors.message.message}</p>
              )}
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? isHi
                  ? "भेज रहा है..."
                  : "Sending..."
                : isHi
                ? "संदेश भेजें"
                : "Send Message"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
