"use client";

import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
}

export function Button({ children, onClick, type = "button", variant = "primary", disabled, className = "", ariaLabel }: {
  children: ReactNode; onClick?: () => void; type?: "button" | "submit"; variant?: "primary" | "ghost" | "accent" | "danger"; disabled?: boolean; className?: string; ariaLabel?: string;
}) {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
  const styles = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    accent: "bg-accent-500 text-white hover:bg-accent-600",
    ghost: "bg-slate-100 text-slate-800 hover:bg-slate-200",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return <button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} className={`${base} ${styles} ${className}`}>{children}</button>;
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "blue" | "red" | "purple" }) {
  const styles = { slate: "bg-slate-100 text-slate-700", green: "bg-green-100 text-green-800", amber: "bg-amber-100 text-amber-800", blue: "bg-blue-100 text-blue-800", red: "bg-red-100 text-red-800", purple: "bg-purple-100 text-purple-800" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles}`}>{children}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {label && <div className="mb-1 flex justify-between text-xs text-slate-500"><span>{label}</span><span>{v}%</span></div>}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return <Card className="text-center"><p className="font-semibold">{title}</p>{body && <p className="mt-1 text-sm text-slate-500">{body}</p>}{action && <div className="mt-3">{action}</div>}</Card>;
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-10 text-slate-500" role="status"><span className="animate-spin">⏳</span>{label}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <Card className="border-red-200 text-center"><p className="font-semibold text-red-700">Something went wrong</p><p className="mt-1 text-sm text-slate-500">{message}</p>{onRetry && <div className="mt-3"><Button variant="ghost" onClick={onRetry}>Try again</Button></div>}</Card>;
}
