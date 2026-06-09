"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronDown, Search, Star } from "lucide-react";
import { Card, ResultBadge, Skeleton } from "../../components/ui";
import { useTheme } from "../../lib/useTheme";

const CLUB_ID   = 6493883;
const PAGE_SIZE = 20;

// ── Shared helpers ─────────────────────────────────────────────────────────

const POS_COLORS = {
  GK:  "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  DEF: "bg-blue-400/20 text-blue-600 dark:text-blue-400",
  CB:  "bg-blue-400/20 text-blue-600 dark:text-blue-400",
  RB:  "bg-blue-400/20 text-blue-600 dark:text-blue-400",
  LB:  "bg-blue-400/20 text-blue-600 dark:text-blue-400",
  MID: "bg-green-400/20 text-green-600 dark:text-green-400",
  CM:  "bg-green-400/20 text-green-600 dark:text-green-400",
  CDM: "bg-green-400/20 text-green-600 dark:text-green-400",
  CAM: "bg-green-400/20 text-green-600 dark:text-green-400",
  FWD: "bg-red-400/20 text-red-600 dark:text-red-400",
  ST:  "bg-red-400/20 text-red-600 dark:text-red-400",
  CF:  "bg-red-400/20 text-red-600 dark:text-red-400",
  RW:  "bg-red-400/20 text-red-600 dark:text-red-400",
  LW:  "bg-red-400/20 text-red-600 dark:text-red-400",
};

function ratingColor(r) {
  if (r >= 8.0) return "text-emerald-500 font-black";
  if (r >= 7.0) return "text-emerald-600 dark:text-emerald-400 font-bold";
  if (r >= 6.0) return "text-orange-500 dark:text-orange-400 font-semibold";
  return "text-red-500 font-semibold";
}

function formatDate(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ── Summary bar ────────────────────────────────────────────────────────────

function SummaryBar({ matches }) {
  const wins   = matches.filter((m) => m.result === "W").length;
  const draws  = matches.filter((m) => m.result === "D").length;
  const losses = matches.filter((m) => m.result === "L").length;
  const gf     = matches.reduce((s, m) => s + m.goalsFor, 0);
  const ga     = matches.reduce((s, m) => s + m.goalsAgainst, 0);
  const winPct = matches.length > 0 ? ((wins / matches.length) * 100).toFixed(0) : 0;

  const stats = [
    { label: "Played",  value: matches.length },
    { label: "Won",     value: wins,   color: "text-emerald-500" },
    { label: "Drawn",   value: draws,  color: "text-amber-400" },
    { label: "Lost",    value: losses, color: "text-red-500" },
    { label: "GF",      value: gf,     color: "text-emerald-500" },
    { label: "GA",      value: ga,     color: "text-red-500" },
    { label: "GD",      value: gf - ga >= 0 ? `+${gf - ga}` : gf - ga, color: (gf - ga) >= 0 ? "text-emerald-500" : "text-red-500" },
    { label: "Win %",   value: `${winPct}%` },
  ];

  return (
    <div className="grid grid-cols-4 gap-px overflow-hidden rounded-card border border-club-black/10 dark:border-club-white/10 bg-club-black/10 dark:bg-club-white/10 sm:grid-cols-8">
      {stats.map((s) => (
        <div key={s.label} className="bg-white dark:bg-club-surface-dark px-3 py-3 text-center sm:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-club-black/45 dark:text-club-white/45">{s.label}</p>
          <p className={`mt-0.5 text-xl font-extrabold tabular-nums ${s.color ?? ""}`}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}

// ── Aggregate player stats from match history ─────────────────────────────

function aggregatePlayers(matches) {
  const map = new Map();
  for (const m of matches) {
    for (const p of m.players || []) {
      if (!p.name || p.name === "Unknown") continue;
      if (!map.has(p.name)) {
        map.set(p.name, { name: p.name, position: p.position || "—", apps: 0, goals: 0, assists: 0, ratingSum: 0, motm: 0, shots: 0, shotsOnTarget: 0 });
      }
      const s = map.get(p.name);
      s.apps          += 1;
      s.goals         += p.goals         || 0;
      s.assists       += p.assists       || 0;
      s.ratingSum     += p.rating        || 0;
      s.shots         += p.shots         || 0;
      s.shotsOnTarget += p.shotsOnTarget || 0;
      if (p.motm) s.motm += 1;
    }
  }
  return [...map.values()].map((s) => ({
    ...s,
    avgRating:    s.apps > 0   ? s.ratingSum / s.apps      : 0,
    shotAccuracy: s.shots > 0  ? (s.shotsOnTarget / s.shots) * 100 : 0,
  }));
}

function PlayerStatsTable({ matches }) {
  const [sortKey, setSortKey] = useState("avgRating");

  const players = useMemo(() => {
    const agg = aggregatePlayers(matches);
    return [...agg].sort((a, b) => {
      if (b[sortKey] !== a[sortKey]) return b[sortKey] - a[sortKey];
      return b.avgRating - a.avgRating;
    });
  }, [matches, sortKey]);

  const COLS = [
    { key: "avgRating", label: "Avg Rating" },
    { key: "apps",      label: "Apps"       },
    { key: "goals",     label: "Goals"      },
    { key: "assists",   label: "Assists"    },
    { key: "shots",     label: "Shots"      },
    { key: "motm",      label: "MOTM"       },
  ];

  if (players.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">Sort by</span>
        {COLS.map((c) => (
          <button
            key={c.key}
            onClick={() => setSortKey(c.key)}
            className={`rounded-badge px-2.5 py-1 text-xs font-semibold transition ${
              sortKey === c.key
                ? "bg-club-red text-white"
                : "bg-club-black/5 dark:bg-club-white/10 text-club-black/70 dark:text-club-white/70 hover:bg-club-red/15 hover:text-club-red"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-club-black/8 dark:border-club-white/8 text-[11px] font-semibold uppercase tracking-wider text-club-black/40 dark:text-club-white/40">
                <th className="px-5 py-2.5 text-left">#</th>
                <th className="px-5 py-2.5 text-left">Player</th>
                <th className="px-3 py-2.5 text-center">Pos</th>
                <th className="px-3 py-2.5 text-right">Apps</th>
                <th className="px-3 py-2.5 text-right">Goals</th>
                <th className="px-3 py-2.5 text-right">Assists</th>
                <th className="px-3 py-2.5 text-right">Shots / Acc</th>
                <th className="px-3 py-2.5 text-right">MOTM</th>
                <th className="px-5 py-2.5 text-right">Avg Rating</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p, i) => (
                <tr
                  key={p.name}
                  className={`border-b border-club-black/5 dark:border-club-white/5 last:border-0 ${
                    i % 2 === 0 ? "bg-club-black/[0.015] dark:bg-club-white/[0.015]" : ""
                  }`}
                >
                  <td className="px-5 py-2.5 text-xs text-club-black/40 dark:text-club-white/40">{i + 1}</td>
                  <td className="px-5 py-2.5 font-semibold">{p.name}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      POS_COLORS[p.position] ?? "bg-club-black/10 dark:bg-club-white/10 text-club-black/60 dark:text-club-white/60"
                    }`}>{p.position}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-club-black/70 dark:text-club-white/70">{p.apps}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {p.goals > 0
                      ? <span className="font-bold text-club-red">{p.goals}</span>
                      : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {p.assists > 0
                      ? <span className="font-semibold">{p.assists}</span>
                      : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {p.shots > 0 ? (
                      <span className="text-club-black/70 dark:text-club-white/70">
                        {p.shots}
                        {p.shotAccuracy > 0 && (
                          <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">({p.shotAccuracy.toFixed(0)}%)</span>
                        )}
                      </span>
                    ) : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {p.motm > 0
                      ? <span className="font-semibold text-amber-500">{p.motm}</span>
                      : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
                  </td>
                  <td className={`px-5 py-2.5 text-right tabular-nums ${ratingColor(p.avgRating)}`}>
                    {p.avgRating.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ── Player table (expandable) ──────────────────────────────────────────────

function PlayerTable({ players }) {
  const sorted = [...players].sort((a, b) => b.rating - a.rating);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[500px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-club-black/8 dark:border-club-white/8 text-[11px] font-semibold uppercase tracking-wider text-club-black/40 dark:text-club-white/40">
            <th className="px-5 py-2 text-left">Player</th>
            <th className="px-3 py-2 text-center">Pos</th>
            <th className="px-3 py-2 text-right">G</th>
            <th className="px-3 py-2 text-right">A</th>
            <th className="px-3 py-2 text-right">Pass / Acc</th>
            <th className="px-3 py-2 text-right">Shots / Acc</th>
            <th className="px-5 py-2 text-right">Rating</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p, i) => (
            <tr
              key={p.name}
              className={`border-b border-club-black/5 dark:border-club-white/5 last:border-0 ${
                p.motm ? "bg-amber-400/8 dark:bg-amber-400/5"
                : i % 2 === 0 ? "bg-club-black/[0.015] dark:bg-club-white/[0.015]"
                : ""
              }`}
            >
              <td className="px-5 py-2.5">
                <div className="flex items-center gap-2">
                  {p.motm && <Star size={11} className="shrink-0 text-amber-400" fill="currentColor" />}
                  <span className={`font-semibold ${p.motm ? "text-amber-600 dark:text-amber-300" : ""}`}>{p.name}</span>
                  {p.redCards > 0 && <span className="ml-1 inline-block h-3.5 w-2.5 rounded-[2px] bg-red-500 shrink-0" />}
                </div>
              </td>
              <td className="px-3 py-2.5 text-center">
                <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  POS_COLORS[p.position] ?? "bg-club-black/10 dark:bg-club-white/10 text-club-black/60 dark:text-club-white/60"
                }`}>
                  {p.position || "—"}
                </span>
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {p.goals > 0 ? <span className="font-bold text-red-500">{p.goals}</span>
                  : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {p.assists > 0 ? <span className="font-semibold">{p.assists}</span>
                  : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-club-black/70 dark:text-club-white/70">
                {p.passesMade > 0 ? (
                  <>
                    {p.passesMade}
                    {p.passAccuracy > 0 && (
                      <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">({p.passAccuracy.toFixed(0)}%)</span>
                    )}
                  </>
                ) : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-club-black/70 dark:text-club-white/70">
                {p.shots > 0 ? (
                  <>
                    {p.shots}
                    {p.shotAccuracy > 0 && (
                      <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">({p.shotAccuracy.toFixed(0)}%)</span>
                    )}
                  </>
                ) : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
              </td>
              <td className={`px-5 py-2.5 text-right tabular-nums ${ratingColor(p.rating)}`}>
                {p.rating.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Match row ──────────────────────────────────────────────────────────────

function MatchRow({ match }) {
  const [open, setOpen] = useState(false);
  const motm = match.players?.find((p) => p.motm);

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left transition hover:bg-club-red/[0.03] sm:gap-5"
      >
        <ResultBadge result={match.result} size="lg" />

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="truncate font-bold">Harare</span>
          <span className="shrink-0 text-2xl font-black tabular-nums">{match.goalsFor}–{match.goalsAgainst}</span>
          <span className="truncate text-club-black/60 dark:text-club-white/60">{match.opponentName}</span>
        </div>

        <span className="hidden text-xs text-club-black/40 dark:text-club-white/40 sm:block shrink-0">
          {formatDate(match.timestamp)}
        </span>

        {motm && (
          <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 sm:flex">
            <Star size={11} fill="currentColor" />
            {motm.name} · {motm.rating?.toFixed(1)}
          </div>
        )}

        <ChevronDown
          size={16}
          className={`ml-auto shrink-0 text-club-black/30 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && match.players?.length > 0 && (
        <div className="border-t border-club-black/8 dark:border-club-white/8 pb-2">
          <p className="px-5 py-2 text-[11px] font-semibold uppercase tracking-widest text-club-black/40 dark:text-club-white/40">
            Player performances · {formatDate(match.timestamp)}
          </p>
          <PlayerTable players={match.players} />
        </div>
      )}
    </Card>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────

export default function HistoryPage() {
  useTheme(); // apply dark class

  const [matches,  setMatches]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [filter,   setFilter]   = useState("ALL"); // ALL | W | D | L
  const [search,   setSearch]   = useState("");
  const [page,     setPage]     = useState(1);

  async function loadMatches() {
    const r = await fetch(`/api/matches?clubId=${CLUB_ID}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    setMatches(d.matches || []);
    return d._sync;
  }

  useEffect(() => {
    loadMatches()
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-sync every 10 minutes while page is open
  useEffect(() => {
    const id = setInterval(() => {
      loadMatches().catch(() => {});
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    let list = matches;
    if (filter !== "ALL") list = list.filter((m) => m.result === filter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((m) => m.opponentName?.toLowerCase().includes(q));
    }
    return list;
  }, [matches, filter, search]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function setFilterAndReset(f) { setFilter(f); setPage(1); }
  function setSearchAndReset(v) { setSearch(v); setPage(1); }

  return (
    <div className="min-h-screen bg-club-surface-light dark:bg-club-black">
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-40 border-b border-club-red/30 bg-club-black/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <a href="/" className="flex items-center gap-2 shrink-0 text-white/70 hover:text-white transition-colors">
            <ArrowLeft size={16} />
            <span className="text-sm font-semibold">Dashboard</span>
          </a>
          <div className="flex items-center gap-2 ml-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-club-red text-xs font-black text-white">H</span>
            <span className="text-sm font-extrabold tracking-wide text-white">
              HARARE <span className="text-club-red">// MATCH HISTORY</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        {/* ── Page title ── */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-club-red">All-time record</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl text-club-black dark:text-white">
              Match History
            </h1>
            <p className="mt-1 text-sm text-club-black/50 dark:text-club-white/50">
              Every league game stored in our database. EA returns the last 5 per sync.
            </p>
          </div>
        </div>

        {loading && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-px sm:grid-cols-8">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        )}

        {error && (
          <Card className="p-6 text-red-500 text-sm">{error}</Card>
        )}

        {!loading && !error && (
          <>
            {/* Summary stats */}
            <SummaryBar matches={filtered} />

            {/* Filters + search */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-card border border-club-black/15 dark:border-club-white/15 overflow-hidden shrink-0">
                {["ALL", "W", "D", "L"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilterAndReset(f)}
                    className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
                      filter === f
                        ? f === "W" ? "bg-emerald-500 text-white"
                          : f === "D" ? "bg-amber-400 text-white"
                          : f === "L" ? "bg-club-red text-white"
                          : "bg-club-red text-white"
                        : "text-club-black/60 dark:text-club-white/60 hover:bg-club-black/5 dark:hover:bg-club-white/5"
                    }`}
                  >
                    {f === "ALL" ? "All" : f === "W" ? "Wins" : f === "D" ? "Draws" : "Losses"}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[180px]">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-club-black/35 dark:text-club-white/35" />
                <input
                  value={search}
                  onChange={(e) => setSearchAndReset(e.target.value)}
                  placeholder="Search opponent…"
                  className="w-full rounded-card border border-club-black/15 dark:border-club-white/15 bg-white dark:bg-club-surface-dark py-2 pl-8 pr-3 text-sm outline-none ring-club-red/40 focus:ring-2"
                />
              </div>

              <p className="text-xs text-club-black/45 dark:text-club-white/45 shrink-0">
                {filtered.length} match{filtered.length !== 1 ? "es" : ""}
              </p>
            </div>

            {/* Match list */}
            {filtered.length === 0 ? (
              <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50 text-center">
                No matches found.
              </Card>
            ) : (
              <div className="space-y-2">
                {paged.map((m) => (
                  <MatchRow key={m.matchId ?? m.timestamp} match={m} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-card border border-club-black/15 dark:border-club-white/15 px-4 py-2 text-sm font-semibold disabled:opacity-40 hover:border-club-red hover:text-club-red transition"
                >
                  Previous
                </button>
                <span className="text-sm text-club-black/50 dark:text-club-white/50">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-card border border-club-black/15 dark:border-club-white/15 px-4 py-2 text-sm font-semibold disabled:opacity-40 hover:border-club-red hover:text-club-red transition"
                >
                  Next
                </button>
              </div>
            )}

            {/* ── Player stats from all stored matches ── */}
            {matches.length > 0 && (
              <div className="space-y-3 pt-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-club-red">From stored matches</p>
                  <h2 className="mt-1 text-xl font-black tracking-tight text-club-black dark:text-white">Player Stats</h2>
                  <p className="mt-0.5 text-sm text-club-black/50 dark:text-club-white/50">
                    Aggregated across all {matches.length} stored match{matches.length !== 1 ? "es" : ""}. Sortable by any column.
                  </p>
                </div>
                <PlayerStatsTable matches={matches} />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
