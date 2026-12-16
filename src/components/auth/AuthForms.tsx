"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils/cn";
import { getPasswordStrength } from "@/lib/utils/format";

function SupabaseNotConfiguredBanner() {
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-[var(--warning-bg)] p-3.5 text-xs text-[var(--text)]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
      <div>
        <p className="font-semibold">Supabase environment variables required</p>
        <p className="mt-0.5 text-[var(--text-secondary)]">
          Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to enable live
          authentication.
        </p>
      </div>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export function LoginForm() {
  const { t } = useTranslation();
  const { refreshAuth } = useAuth();
  const { pushToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setServerError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    await refreshAuth();
    pushToast(t("auth.loginTitle"), "success");
    const nextUrl = searchParams.get("next") || "/dashboard";
    router.push(nextUrl.startsWith("/") ? nextUrl : "/dashboard");
    router.refresh();
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      {!configured && <SupabaseNotConfiguredBanner />}
      <h1 className="text-2xl font-bold text-[var(--text)]">{t("auth.loginTitle")}</h1>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t("auth.loginSubtitle")}</p>

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-3.5 py-2.5 text-sm text-[var(--error)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            {t("auth.email")}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="student@institution.edu"
              className="pl-10"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-medium text-[var(--text)]">
              {t("auth.password")}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--primary-text)] hover:underline"
            >
              {t("auth.forgotLink")}
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pl-10 pr-11"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              className="absolute right-2 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.password.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("common.loading") : t("auth.signInBtn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        {t("auth.noAccount")}{" "}
        <Link href="/register" className="font-semibold text-[var(--primary-text)] hover:underline">
          {t("auth.createOne")}
        </Link>
      </p>
    </Card>
  );
}

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name"),
    email: z.string().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export function RegisterForm() {
  const { t } = useTranslation();
  const { pushToast } = useToast();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const passwordVal = watch("password") || "";
  const strength = getPasswordStrength(passwordVal);

  async function onSubmit(values: z.infer<typeof registerSchema>) {
    setServerError(null);
    setSuccessMsg(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    // Security: public registration ONLY submits full_name.
    // The database trigger creates the profile and assigns 'student' role only.
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: {
          full_name: values.fullName.trim(),
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    if (data.session) {
      pushToast(t("auth.registerBtn"), "success");
      router.push("/dashboard");
      router.refresh();
    } else {
      setSuccessMsg(
        "Account created! Check your email inbox to verify your address before signing in."
      );
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      {!configured && <SupabaseNotConfiguredBanner />}
      <h1 className="text-2xl font-bold text-[var(--text)]">{t("auth.registerTitle")}</h1>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t("auth.registerSubtitle")}</p>

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-3.5 py-2.5 text-sm text-[var(--error)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[var(--success-bg)] px-3.5 py-2.5 text-sm text-[var(--text)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            {t("auth.fullName")}
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              className="pl-10"
              aria-invalid={Boolean(errors.fullName)}
              {...register("fullName")}
            />
          </div>
          {errors.fullName && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            {t("auth.email")}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="student@institution.edu"
              className="pl-10"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-pass" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            {t("auth.password")}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              id="reg-pass"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              className="pl-10 pr-11"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              className="absolute right-2 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {passwordVal.length > 0 && (
            <div className="mt-2">
              <div className="flex gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      strength.score >= bar ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                    )}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {t("auth.passwordStrength")}:{" "}
                <strong className="text-[var(--text)]">
                  {t(
                    `auth.strength${
                      strength.labelKey.charAt(0).toUpperCase() + strength.labelKey.slice(1)
                    }`
                  )}
                </strong>
              </p>
            </div>
          )}
          {errors.password && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="reg-confirm"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            {t("auth.confirmPassword")}
          </label>
          <Input
            id="reg-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-[var(--error)]">{errors.confirmPassword.message}</p>
          )}
        </div>

        <p className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          {t("auth.studentOnlyNote")}
        </p>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("common.loading") : t("auth.registerBtn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        {t("auth.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-[var(--primary-text)] hover:underline">
          {t("auth.signInHere")}
        </Link>
      </p>
    </Card>
  );
}

const forgotSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  async function onSubmit(values: z.infer<typeof forgotSchema>) {
    setServerError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setServerError(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      {!configured && <SupabaseNotConfiguredBanner />}
      <h1 className="text-2xl font-bold text-[var(--text)]">{t("auth.forgotTitle")}</h1>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t("auth.forgotSubtitle")}</p>

      {serverError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-3.5 py-2.5 text-sm text-[var(--error)]"
        >
          {serverError}
        </div>
      )}

      {sent ? (
        <div
          role="status"
          className="mt-5 rounded-xl border border-emerald-500/40 bg-[var(--success-bg)] p-4 text-sm text-[var(--text)]"
        >
          {t("auth.resetSent")}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="forgot-email"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              {t("auth.email")}
            </label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[var(--error)]">{errors.email.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("common.loading") : t("auth.sendResetBtn")}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        <Link href="/login" className="font-semibold text-[var(--primary-text)] hover:underline">
          {t("auth.signInHere")}
        </Link>
      </p>
    </Card>
  );
}

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export function ResetPasswordForm() {
  const { t } = useTranslation();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  async function onSubmit(values: z.infer<typeof resetSchema>) {
    setServerError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }
    setDone(true);
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      {!configured && <SupabaseNotConfiguredBanner />}
      <h1 className="text-2xl font-bold text-[var(--text)]">{t("auth.resetTitle")}</h1>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t("auth.resetSubtitle")}</p>

      {serverError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-3.5 py-2.5 text-sm text-[var(--error)]"
        >
          {serverError}
        </div>
      )}

      {done ? (
        <div className="mt-5 space-y-4">
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-[var(--success-bg)] p-4 text-sm text-[var(--text)]"
          >
            {t("auth.passwordUpdated")}
          </div>
          <Link href="/login" className="block">
            <Button className="w-full">{t("auth.signInBtn")}</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="reset-password"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              {t("auth.password")}
            </label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-[var(--error)]">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reset-confirm"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              {t("auth.confirmPassword")}
            </label>
            <Input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[var(--error)]">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("common.loading") : t("auth.updatePasswordBtn")}
          </Button>
        </form>
      )}
    </Card>
  );
}
