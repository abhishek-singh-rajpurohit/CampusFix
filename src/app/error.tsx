"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex max-w-[1280px] items-center justify-center px-4 py-20 sm:px-6">
      <Card className="max-w-md p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-[var(--error)]" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-[var(--text)]">
          {t("common.errorGeneric")}
        </h1>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="primary" onClick={reset}>
            {t("common.retry")}
          </Button>
          <Link href="/">
            <Button variant="outline">{t("common.goHome")}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
