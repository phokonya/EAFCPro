"use client";

import { useMemo, useState } from "react";
import { Crown, Medal, Award, ArrowUpDown } from "lucide-react";
import { Card, SectionTitle, Skeleton, CopyButton } from "./ui";

const COLUMNS = [
  { key: "goals",        label: "Goals"        },
  { key: "assists",      label: "Assists"       },
  { key: "rating",       label: "Avg rating"   },
  { key: "matches",      label: "Matches"      },
  { key: "shots",        label: "Shots"        },
  { key: "shotAccuracy", label: "Shot %"       },
  { key: "passesMade",   label: "Passes"       },
  { key: "tackleSuccess", label: "Tackle %"   },
  { key: "cleanSheets",  label: "Clean sheets" },
  { key: "motm",         label: "MOTM"         },
  { key: "redCards",     label: "Cards"        },
];

const RANK_BADGES = [
  { tone: "text-amber-400", Icon: Crown },
  { tone: "text-slate-300", Icon: Medal },
  { tone: "text-orange-500", Icon: Award },
];

export default function Leaderboard({ members, loading, clubName }) {
  const [sortKey, setSortKey] = useState("rating");

  const sorted = useMemo(() => {
    return [...members].sort((a, b) => {
      if (b[sortKey] !== a[sortKey]) return b[sortKey] - a[sortKey];
      if (b.goals !== a.goals) return b.goals - a.goals;
      return b.assists - a.assists;
    });
  }, [members, sortKey]);

  const top3Text = sorted
    .slice(0, 3)
    .map((p, i) => `${i + 1}. ${p.name} — ${p.goals}⚽ ${p.assists}🅰️ (${p.rating.toFixed(2)}★)`)
    .join("\n");

  return (
    <section id="leaderboard" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle
          eyebrow="Squad rankings"
          title="Leaderboard"
          action={
            !loading && members.length > 0 && (
              <CopyButton
                getText={() =>
                  `**${clubName} — Top 3 Leaderboard**\n${top3Text}`
                }
              />
            )
          }
        />

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-club-black/10 dark:border-club-white/10 px-4 py-3">
            <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
              <ArrowUpDown size={12} /> Sort by
            </span>
            {COLUMNS.map((col) => (
              <button
                key={col.key}
                onClick={() => setSortKey(col.key)}
                className={`rounded-badge px-2.5 py-1 text-xs font-semibold transition ${
                  sortKey === col.key
                    ? "bg-club-red text-white"
                    : "bg-club-black/5 dark:bg-club-white/10 text-club-black/70 dark:text-club-white/70 hover:bg-club-red/15 hover:text-club-red"
                }`}
              >
                {col.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <p className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
              No member stats available for this club yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Player</th>
                    <th className="px-4 py-3 font-semibold">Pos</th>
                    <th className="px-4 py-3 text-right font-semibold">Goals</th>
                    <th className="px-4 py-3 text-right font-semibold">Assists</th>
                    <th className="px-4 py-3 text-right font-semibold">Shots / Acc</th>
                    <th className="px-4 py-3 text-right font-semibold">Passes</th>
                    <th className="px-4 py-3 text-right font-semibold">Tackle %</th>
                    <th className="px-4 py-3 text-right font-semibold">Clean sheets</th>
                    <th className="px-4 py-3 text-right font-semibold">MOTM</th>
                    <th className="px-4 py-3 text-right font-semibold">Cards</th>
                    <th className="px-4 py-3 text-right font-semibold">Matches</th>
                    <th className="px-4 py-3 text-right font-semibold">Avg rating</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((p, i) => {
                    const badge = RANK_BADGES[i];
                    return (
                      <tr
                        key={p.name + i}
                        className={`border-t border-club-black/5 dark:border-club-white/5 transition hover:bg-club-red/5 ${
                          i < 3 ? "bg-club-red/[0.03]" : ""
                        }`}
                      >
                        <td className="px-4 py-3 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            {badge ? <badge.Icon size={16} className={badge.tone} /> : null}
                            {i + 1}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold">{p.name}</td>
                        <td className="px-4 py-3 text-club-black/60 dark:text-club-white/60">
                          {p.position}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-club-red">{p.goals}</td>
                        <td className="px-4 py-3 text-right">{p.assists}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {p.shots > 0 ? (
                            <span>
                              {p.shots}
                              {p.shotAccuracy > 0 && (
                                <span className="ml-1 text-[11px] text-club-black/45 dark:text-club-white/45">({p.shotAccuracy.toFixed(0)}%)</span>
                              )}
                            </span>
                          ) : <span className="text-club-black/25 dark:text-club-white/25">—</span>}
                        </td>
                        <td className="px-4 py-3 text-right">{p.passesMade}</td>
                        <td className="px-4 py-3 text-right">{p.tackleSuccess.toFixed(0)}%</td>
                        <td className="px-4 py-3 text-right">{p.cleanSheets}</td>
                        <td className="px-4 py-3 text-right">{p.motm}</td>
                        <td className={`px-4 py-3 text-right ${p.redCards > 0 ? "font-semibold text-club-red" : ""}`}>
                          {p.redCards}
                        </td>
                        <td className="px-4 py-3 text-right">{p.matches}</td>
                        <td className="px-4 py-3 text-right font-semibold">{p.rating.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
