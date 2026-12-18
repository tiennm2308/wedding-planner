"use client";
import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, desc, actions }: { eyebrow?: string; title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</div>}
        <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-soft p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="font-display text-xl font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "default", href }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "good" | "warn" | "bad"; href?: string }) {
  const color = { default: "", good: "text-emerald-700", warn: "text-amber-700", bad: "text-red-700" }[tone];
  const body = (
    <div className="card-soft h-full p-4 transition hover:-translate-y-0.5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-1 font-display text-3xl font-semibold ${color}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Ring({ value, size = 88, stroke = 8, label, color = "hsl(var(--primary))" }: { value: number; size?: number; stroke?: number; label?: string; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .8s ease" }} />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" transform={`rotate(90 ${size / 2} ${size / 2})`}
          className="fill-foreground font-display text-lg font-semibold">{Math.round(v)}%</text>
      </svg>
      {label && <div className="text-xs text-muted-foreground">{label}</div>}
    </div>
  );
}

export function Bar({ value, max = 100, tone = "primary", className = "" }: { value: number; max?: number; tone?: "primary" | "gold" | "good" | "warn" | "bad"; className?: string }) {
  const pct = max > 0 ? Math.min(100, (100 * value) / max) : 0;
  const bg = { primary: "bg-primary", gold: "bg-accent", good: "bg-emerald-600", warn: "bg-amber-500", bad: "bg-red-600" }[tone];
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-muted ${className}`}>
      <div className={`h-full rounded-full ${bg} transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "primary" | "gold" | "good" | "warn" | "bad" }) {
  const cls = {
    default: "bg-muted text-muted-foreground", primary: "bg-primary/10 text-primary", gold: "bg-accent/20 text-amber-900",
    good: "bg-emerald-100 text-emerald-800", warn: "bg-amber-100 text-amber-800", bad: "bg-red-100 text-red-800",
  }[tone];
  return <span className={`chip ${cls}`}>{children}</span>;
}

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white/50 px-4 py-10 text-center">
      {icon && <div className="text-primary/70">{icon}</div>}
      <div className="font-display text-lg font-semibold">{title}</div>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Donut({ parts, size = 160, center }: { parts: { label: string; value: number; color: string }[]; size?: number; center?: ReactNode }) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  const r = size / 2 - 14, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth={18} fill="none" />
        {total > 0 && parts.map((p) => {
          const len = (Math.max(0, p.value) / total) * c;
          const el = <circle key={p.label} cx={size / 2} cy={size / 2} r={r} stroke={p.color} strokeWidth={18} fill="none"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc}><title>{p.label}</title></circle>;
          acc += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>
    </div>
  );
}

export const CHART_COLORS = ["#8f3f55", "#c9a86a", "#6e8a72", "#6f86a8", "#d98a6a", "#b46b8a", "#a3a36b", "#5f7f8f", "#c77d7d", "#8a7bb0"];

export function ConfirmButton({ onConfirm, children, message = "Xoá mục này?", className = "text-xs text-muted-foreground hover:text-red-700" }: { onConfirm: () => void; children: ReactNode; message?: string; className?: string }) {
  return <button type="button" className={className} onClick={() => { if (window.confirm(message)) onConfirm(); }}>{children}</button>;
}

export function NumberInput({ value, onChange, className = "input-soft", min = 0, step = 1, placeholder, label }: { value: number; onChange: (n: number) => void; className?: string; min?: number; step?: number; placeholder?: string; label?: string }) {
  return <input type="number" inputMode="numeric" aria-label={label} className={className} value={Number.isFinite(value) && value !== 0 ? value : ""} min={min} step={step}
    placeholder={placeholder ?? "0"} onChange={(e) => onChange(e.target.value === "" ? 0 : Math.round(Number(e.target.value)))} />;
}
