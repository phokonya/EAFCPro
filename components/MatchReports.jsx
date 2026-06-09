"use client";

import { useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import { Card, SectionTitle, ResultBadge, Skeleton, CopyButton } from "./ui";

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
  FWD: "bg-club-red/15 text-club-red",
  ST:  "bg-club-red/15 text-club-red",
  CF:  "bg-club-red/15 text-club-red",
  RW:  "bg-club-red/15 text-club-red",
  LW:  "bg-club-red/15 text-club-red",
};

function ratingColor(r) {
  if (r >= 8.0) return "text-emerald-500 font-black";
  if (r >= 7.0) return "text-emerald-600 dark:text-emerald-400 font-bold";
  if (r >= 6.0) return "text-orange-500 dark:text-orange-400 font-semibold";
  return "text-red-500 font-semibold";
}

export default function MatchReports({ matches, loading, clubName }) {
  const [openId, setOpenId] = useState(null);

  return (
    <section id="matches" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle eyebrow="Last 10 league fixtures" title="Match Reports" />

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : matches.length === 0 ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            No recent league matches found for this club.
          </Card>
        ) : (
          <div className="space-y-3">
            {matches.map((m) => {
              const isOpen = openId === m.matchId;
              const motm = m.players.find((p) => p.motm);
              return (
                <Card key={m.matchId} className="overflow-hidden">
                  {/* ── Match row ── */}
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : m.matchId)}
                    className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left transition hover:bg-club-red/[0.03] sm:gap-5"
                  >
                    <ResultBadge result={m.result} size="lg" />

                    {/* Teams + score */}
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="truncate font-bold">{clubName}</span>
                      <span className="shrink-0 text-2xl font-black tabular-nums">
                        {m.goalsFor}–{m.goalsAgainst}
                      </span>
                      <span className="truncate text-club-black/60 dark:text-club-white/60">
                        {m.opponentName}
                      </span>
                    </div>

                    {/* Date */}
                    <span className="hidden text-xs text-club-black/40 dark:text-club-white/40 sm:block shrink-0">
                      {formatDate(m.timestamp)}
                    </span>

                    {/* MOTM chip */}
                    {motm && (
                      <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 sm:flex">
                        <Star size={11} fill="currentColor" />
                        {motm.name}
                        <span className="opacity-70">·</span>
                        {motm.rating.toFixed(1)}
                      </div>
                    )}

                    <ChevronDown
                      size={16}
                      className={`ml-auto shrink-0 text-club-black/30 dark:text-club-white/30 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* ── Player table ── */}
                  {isOpen && (
                    <div className="border-t border-club-black/8 dark:border-club-white/8">
                      {/* Sub-header */}
                      <div className="flex items-center justify-between gap-2 px-5 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-club-black/40 dark:text-club-white/40">
                          Player performances · {formatDate(m.timestamp)}
                        </p>
                        <CopyButton getText={() => formatMatchForDiscord(m, clubName)} label="Copy for Discord" />
                      </div>

                      <div className="overflow-x-auto pb-4">
                        <table className="w-full min-w-[480px] border-collapse text-sm">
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
                            {[...m.players]
                              .sort((a, b) => b.rating - a.rating)
                              .map((p, i) => (
                                <tr
                                  key={p.name}
                                  className={`border-b border-club-black/5 dark:border-club-white/5 last:border-0 transition-colors ${
                                    p.motm
                                      ? "bg-amber-400/8 dark:bg-amber-400/5"
                                      : i % 2 === 0
                                      ? "bg-club-black/[0.015] dark:bg-club-white/[0.015]"
                                      : ""
                                  }`}
                                >
                                  {/* Name + MOTM star + red card */}
                                  <td className="px-5 py-2.5">
                                    <div className="flex items-center gap-2">
                                      {p.motm && (
                                        <Star
                                          size={11}
                                          className="shrink-0 text-amber-400"
                                          fill="currentColor"
                                        />
                                      )}
                                      <span className={`font-semibold ${p.motm ? "text-amber-600 dark:text-amber-300" : ""}`}>
                                        {p.name}
                                      </span>
                                      {p.redCards > 0 && (
                                        <span className="ml-1 inline-block h-3.5 w-2.5 rounded-[2px] bg-red-500 shrink-0" title="Red card" />
                                      )}
                                    </div>
                                  </td>

                                  {/* Position badge */}
                                  <td className="px-3 py-2.5 text-center">
                                    <span
                                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                        POS_COLORS[p.position] ?? "bg-club-black/10 dark:bg-club-white/10 text-club-black/60 dark:text-club-white/60"
                                      }`}
                                    >
                                      {p.position || "—"}
                                    </span>
                                  </td>

                                  {/* Goals */}
                                  <td className="px-3 py-2.5 text-right tabular-nums">
                                    {p.goals > 0 ? (
                                      <span className="font-bold text-club-red">{p.goals}</span>
                                    ) : (
                                      <span className="text-club-black/25 dark:text-club-white/25">—</span>
                                    )}
                                  </td>

                                  {/* Assists */}
                                  <td className="px-3 py-2.5 text-right tabular-nums">
                                    {p.assists > 0 ? (
                                      <span className="font-semibold">{p.assists}</span>
                                    ) : (
                                      <span className="text-club-black/25 dark:text-club-white/25">—</span>
                                    )}
                                  </td>

                                  {/* Passes + accuracy */}
                                  <td className="px-3 py-2.5 text-right tabular-nums">
                                    {p.passesMade > 0 ? (
                                      <span className="text-club-black/70 dark:text-club-white/70">
                                        {p.passesMade}
                                        {p.passAccuracy > 0 && (
                                          <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">
                                            ({p.passAccuracy.toFixed(0)}%)
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-club-black/25 dark:text-club-white/25">—</span>
                                    )}
                                  </td>

                                  {/* Shots + accuracy */}
                                  <td className="px-3 py-2.5 text-right tabular-nums">
                                    {p.shots > 0 ? (
                                      <span className="text-club-black/70 dark:text-club-white/70">
                                        {p.shots}
                                        {p.shotAccuracy > 0 && (
                                          <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">
                                            ({p.shotAccuracy.toFixed(0)}%)
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-club-black/25 dark:text-club-white/25">—</span>
                                    )}
                                  </td>

                                  {/* Rating */}
                                  <td className={`px-5 py-2.5 text-right tabular-nums ${ratingColor(p.rating)}`}>
                                    {p.rating.toFixed(1)}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function formatDate(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMatchForDiscord(match, clubName) {
  const sorted = [...match.players].sort((a, b) => b.rating - a.rating);
  const motm = sorted.find((p) => p.motm) || sorted[0];
  const scorers = sorted.filter((p) => p.goals > 0);
  const lines = [
    `**${clubName} ${match.goalsFor}–${match.goalsAgainst} ${match.opponentName}**`,
    `📅 ${formatDate(match.timestamp)}`,
    "",
    "**Player Ratings**",
    ...sorted.map((p) => {
      const goals  = p.goals   > 0 ? ` ⚽×${p.goals}`  : "";
      const assist = p.assists > 0 ? ` 🅰️×${p.assists}` : "";
      const rc     = p.redCards > 0 ? " 🟥" : "";
      const star   = p.motm ? " ⭐" : "";
      return `${p.rating.toFixed(1)}  ${p.name} (${p.position})${goals}${assist}${rc}${star}`;
    }),
  ];
  if (motm) lines.push("", `⭐ MOTM: **${motm.name}** — ${motm.rating.toFixed(1)}`);
  return lines.join("\n");
}
