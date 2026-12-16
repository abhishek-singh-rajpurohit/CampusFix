"use client";

import React from "react";
import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex max-w-[1280px] items-center justify-center px-4 py-20 sm:px-6">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--primary)]">
          <MapPinOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="font-mono text-sm font-bold text-[var(--primary-text)]">404</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--text)]">
          {t("common.notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t("common.notFoundDesc")}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/">
            <Button variant="primary">{t("common.goHome")}</Button>
          </Link>
          <Link href="/explore">
            <Button variant="outline">{t("nav.explore")}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
