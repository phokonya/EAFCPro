"use client";

import { useRef, useState } from "react";
import { Search, Shield, Trophy, Target, ShieldAlert } from "lucide-react";
import { Card, Skeleton, StatusBanner } from "./ui";

export default function ClubHeader({
  query,
  onSearch,
  loading,
  error,
  overview,
  clubName,
}) {
  const [draft, setDraft] = useState(query);
  const debounceRef = useRef(null);

  // 300ms debounce — typing doesn't fire a search on every keystroke, but
  // Enter always searches immediately.
  function handleChange(value) {
    setDraft(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (value.trim()) onSearch(value.trim());
    }, 300);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (draft.trim()) onSearch(draft.trim());
  }

  return (
    <section id="overview" className="scroll-mt-20 pt-10 sm:pt-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-club-red">
              Harare Pro Clubs
            </p>
            <h1 className="mt-1 text-4xl font-black tracking-tight sm:text-5xl">
              Harare <span className="text-club-red">Dashboard</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-club-black/60 dark:text-club-white/60">
              Live stats, banter, and bragging rights — straight from EA&apos;s Pro Clubs servers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex w-full max-w-sm gap-2 sm:w-auto">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-club-black/40 dark:text-club-white/40"
              />
              <input
                value={draft}
                onChange={(e) => handleChange(e.target.value)}
                placeholder="Search a club name…"
                className="w-full rounded-card border border-club-black/15 dark:border-club-white/15 bg-white dark:bg-club-surface-dark py-2.5 pl-9 pr-3 text-sm outline-none ring-club-red/40 transition focus:ring-2"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-card bg-club-red px-4 py-2.5 text-sm font-bold text-white transition hover:bg-club-red/90 active:scale-[0.98]"
            >
              Search
            </button>
          </form>
        </div>

        {error === "not-found" && (
          <div className="mb-6">
            <StatusBanner tone="error">
              No club found for &ldquo;{clubName}&rdquo; — try a different search.
            </StatusBanner>
          </div>
        )}

        {error && error !== "not-found" && (
          <div className="mb-6">
            <StatusBanner tone="warn">
              EA&apos;s Pro Clubs API isn&apos;t responding right now ({error}). Showing cached data where we have it.
            </StatusBanner>
          </div>
        )}

        {loading && !overview && (
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          </Card>
        )}

        {overview && (
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-club-red/15 text-club-red ring-1 ring-club-red/30">
                  <Shield size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{overview.name}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-club-black/60 dark:text-club-white/60">
                    {overview.division && (
                      <span className="inline-flex items-center gap-1 rounded-badge bg-club-black/5 dark:bg-club-white/10 px-2 py-1 font-semibold">
                        <Trophy size={12} className="text-club-red" /> Division {overview.division}
                      </span>
                    )}
                    {overview.skillRating !== null && overview.skillRating !== undefined && (
                      <span className="inline-flex items-center gap-1 rounded-badge bg-club-black/5 dark:bg-club-white/10 px-2 py-1 font-semibold">
                        <ShieldAlert size={12} className="text-club-red" /> Skill rating {overview.skillRating}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <RecordPills overview={overview} />
            </div>

            <div className="grid grid-cols-2 gap-px overflow-hidden border-t border-club-black/10 dark:border-club-white/10 bg-club-black/10 dark:bg-club-white/10 sm:grid-cols-4">
              <Stat
                label="Recent games"
                value={overview.played}
                hint="EA only exposes the latest league matches"
              />
              <Stat
                label="Recent record"
                value={`${overview.wins}-${overview.draws}-${overview.losses}`}
                hint={`W-D-L over last ${overview.played}`}
              />
              <Stat
                label="Goals scored"
                value={overview.goalsFor}
                icon={<Target size={14} className="text-emerald-500" />}
              />
              <Stat
                label="Goals conceded"
                value={overview.goalsAgainst}
                icon={<Target size={14} className="text-club-red" />}
              />
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}

function RecordPills({ overview }) {
  const total = overview.played || 1;
  const winPct = Math.round((overview.wins / total) * 100);
  return (
    <div className="flex items-center gap-3 rounded-card border border-club-black/10 dark:border-club-white/10 bg-club-black/5 dark:bg-club-white/5 px-4 py-3">
      <div className="text-right">
        <p className="text-2xl font-black text-club-red">{winPct}%</p>
        <p className="text-[11px] uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
recent win rate
        </p>
      </div>
      <div className="flex gap-1.5">
        <RecordChip value={overview.wins} label="W" tone="emerald" />
        <RecordChip value={overview.draws} label="D" tone="amber" />
        <RecordChip value={overview.losses} label="L" tone="red" />
      </div>
    </div>
  );
}

function RecordChip({ value, label, tone }) {
  const tones = {
    emerald: "bg-emerald-500/15 text-emerald-500",
    amber: "bg-amber-500/15 text-amber-500",
    red: "bg-club-red/15 text-club-red",
  };
  return (
    <div className={`flex flex-col items-center justify-center rounded-badge px-2.5 py-1.5 ${tones[tone]}`}>
      <span className="text-sm font-extrabold leading-none">{value}</span>
      <span className="text-[10px] font-semibold leading-none mt-1">{label}</span>
    </div>
  );
}

function Stat({ label, value, hint, icon }) {
  return (
    <div className="bg-white dark:bg-club-surface-dark px-5 py-4">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
      {hint && <p className="text-[11px] text-club-black/40 dark:text-club-white/40">{hint}</p>}
    </div>
  );
}
