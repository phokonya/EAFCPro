"use client";

import { useEffect, useState } from "react";
import { getClubForm } from "../lib/eaApi";

// Small shared UI primitives reused across dashboard sections — kept in one
// file since each is a few lines and they're always used together.

export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-card border border-club-black/10 dark:border-club-white/10 bg-white dark:bg-club-surface-dark shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, action }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-club-red mb-1">
            {eyebrow}
          </p>
        )}
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function ResultBadge({ result, size = "md" }) {
  const styles = {
    W: "bg-emerald-500/15 text-emerald-500 border-emerald-500/40",
    D: "bg-amber-500/15 text-amber-500 border-amber-500/40",
    L: "bg-club-red/15 text-club-red border-club-red/40",
  };
  const sizes = {
    sm: "h-6 w-6 text-[11px]",
    md: "h-8 w-8 text-sm",
    lg: "h-10 w-10 text-base",
  };
  return (
    <span
      className={`inline-flex items-center justify-center rounded-badge border font-bold ${styles[result] || styles.D} ${sizes[size]}`}
    >
      {result}
    </span>
  );
}

export function Skeleton({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-card bg-club-black/10 dark:bg-club-white/10 ${className}`}
    />
  );
}

export function StatusBanner({ tone = "info", children }) {
  const tones = {
    info: "border-club-black/15 dark:border-club-white/15 bg-club-black/5 dark:bg-club-white/5 text-club-black dark:text-club-white",
    error: "border-club-red/40 bg-club-red/10 text-club-red",
    warn: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };
  return (
    <div className={`rounded-card border px-4 py-3 text-sm font-medium ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Pill({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-club-black/10 dark:bg-club-white/10 text-current",
    red: "bg-club-red/15 text-club-red border border-club-red/30",
    gold: "bg-amber-400/20 text-amber-500 border border-amber-400/40",
    silver: "bg-slate-400/20 text-slate-400 border border-slate-400/40",
    bronze: "bg-orange-700/20 text-orange-600 border border-orange-700/40",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-badge px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function CopyButton({ getText, label = "Copy for Discord" }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(getText());
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-badge border border-club-red/40 bg-club-red/10 px-3 py-1.5 text-xs font-semibold text-club-red transition hover:bg-club-red hover:text-white"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}

const FORM_COLORS = {
  W: "bg-emerald-500 text-white",
  D: "bg-amber-400 text-black",
  L: "bg-red-500 text-white",
};

// Fetches and renders the last 5 results for a given EA club ID.
// Fetching is deferred until the component mounts so it never fires
// for every match at once — it's only triggered when the row is visible/expanded.
export function OpponentForm({ clubId, label = "Opponent form" }) {
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!clubId) return;
    let cancelled = false;
    getClubForm(clubId)
      .then((f) => { if (!cancelled) setForm(f); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [clubId]);

  if (!clubId || form === null || form === "") return null;

  return (
    <span className="flex items-center gap-1 shrink-0">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-club-black/40 dark:text-club-white/40">
        {label}
      </span>
      <span className="flex gap-0.5">
        {form.split("").map((r, i) => (
          <span
            key={i}
            className={`inline-flex h-4 w-4 items-center justify-center rounded-sm text-[9px] font-black ${FORM_COLORS[r] ?? "bg-club-black/20 text-club-black"}`}
          >
            {r}
          </span>
        ))}
      </span>
    </span>
  );
}
