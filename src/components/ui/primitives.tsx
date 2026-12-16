import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  RefreshCw,
  UserCheck,
  Wrench,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PRIORITY_STYLE_MAP, STATUS_STYLE_MAP } from "@/lib/utils/format";
import type { IssuePriority, IssueStatus } from "@/types/campusfix";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-[transform,opacity] duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50",
          size === "sm" && "min-h-[38px] px-3 py-1.5 text-sm",
          size === "md" && "min-h-[44px] px-4 py-2.5 text-sm",
          size === "lg" && "min-h-[48px] px-6 py-3 text-base",
          variant === "primary" &&
            "bg-[var(--primary)] text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] shadow-sm",
          variant === "secondary" &&
            "bg-[var(--surface-muted)] text-[var(--text)] hover:opacity-90 border border-[var(--border)]",
          variant === "outline" &&
            "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]",
          variant === "ghost" &&
            "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]",
          variant === "danger" &&
            "bg-[var(--error)] text-white hover:opacity-90",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs",
        className
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)]/70 transition-colors focus:border-[var(--primary)] focus:outline-none",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "min-h-[104px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)]/70 transition-colors focus:border-[var(--primary)] focus:outline-none",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text)] transition-colors focus:border-[var(--primary)] focus:outline-none",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-[var(--surface-muted)]", className)}
    />
  );
}

const STATUS_ICONS: Record<IssueStatus, React.ComponentType<{ className?: string }>> = {
  submitted: Inbox,
  under_review: Eye,
  assigned: UserCheck,
  in_progress: Wrench,
  awaiting_verification: Clock,
  resolved: CheckCircle2,
  reopened: RefreshCw,
  rejected: XCircle,
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: IssueStatus;
  label: string;
  className?: string;
}) {
  const style = STATUS_STYLE_MAP[status];
  const Icon = STATUS_ICONS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        style.bg,
        style.text,
        style.border,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PriorityBadge({
  priority,
  label,
  className,
}: {
  priority: IssuePriority;
  label: string;
  className?: string;
}) {
  const style = PRIORITY_STYLE_MAP[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style.bg,
        style.text,
        style.border,
        className
      )}
    >
      {priority === "critical" && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--primary)]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}
