import React, { Suspense } from "react";
import { LoginForm } from "@/components/auth/AuthForms";
import { Skeleton } from "@/components/ui/primitives";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-md" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
