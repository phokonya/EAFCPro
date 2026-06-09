"use client";

import { useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import { Card, SectionTitle, ResultBadge, Skeleton, CopyButton } from "./ui";
import ClubCrest from "./ClubCrest";

export default function MatchReports({ matches, loading, clubName, clubId }) {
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
              const discordText = formatMatchForDiscord(m, clubName);
              return (
                <Card key={m.matchId} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : m.matchId)}
                    className="flex w-full flex-wrap items-center gap-4 px-4 py-4 text-left transition hover:bg-club-red/[0.03] sm:gap-6"
                  >
                    <ResultBadge result={m.result} size="lg" />

                    <div className="min-w-[10rem] flex-1">
                      <div className="flex items-center gap-2 font-bold">
                        <ClubCrest clubId={clubId} clubName={clubName} size={22} />
                        <span>{clubName}</span>
                        <span className="text-club-black/40 dark:text-club-white/40">vs</span>
                        <ClubCrest clubId={m.opponentId} clubName={m.opponentName} size={22} />
                        <span>{m.opponentName}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-club-black/50 dark:text-club-white/50">
                        {formatDate(m.timestamp)}
                      </p>
                    </div>

                    <p className="text-2xl font-black tabular-nums">
                      {m.goalsFor}–{m.goalsAgainst}
                    </p>

                    {(() => {
                      const motm = m.players.find((p) => p.motm);
                      return motm ? (
                        <div className="hidden items-center gap-2 rounded-badge bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-500 sm:flex">
                          <Star size={13} fill="currentColor" />
                          {motm.name} · {motm.rating.toFixed(1)}
                        </div>
                      ) : null;
                    })()}

                    <ChevronDown
                      size={18}
                      className={`ml-auto shrink-0 text-club-black/40 dark:text-club-white/40 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-club-black/10 dark:border-club-white/10 px-4 py-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                          Player performances
                        </p>
                        <CopyButton getText={() => discordText} label="Copy report for Discord" />
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[360px] border-collapse text-sm">
                          <thead>
                            <tr className="text-left text-xs uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                              <th className="px-3 py-2 font-semibold">Player</th>
                              <th className="px-3 py-2 font-semibold">Pos</th>
                              <th className="px-3 py-2 text-right font-semibold">Goals</th>
                              <th className="px-3 py-2 text-right font-semibold">Passes</th>
                              <th className="px-3 py-2 text-right font-semibold">Rating</th>
                              <th className="px-3 py-2 text-right font-semibold">Cards</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...m.players]
                              .sort((a, b) => b.rating - a.rating)
                              .map((p) => (
                                <tr
                                  key={p.name}
                                  className="border-t border-club-black/5 dark:border-club-white/5"
                                >
                                  <td className="px-3 py-2 font-semibold">
                                    <span className="flex items-center gap-1.5">
                                      {p.name}
                                      {p.motm && (
                                        <Star
                                          size={12}
                                          className="-translate-y-px text-amber-400"
                                          fill="currentColor"
                                        />
                                      )}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-club-black/60 dark:text-club-white/60">
                                    {p.position}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {p.goals > 0 ? p.goals : "—"}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {p.passesMade > 0 ? p.passesMade : "—"}
                                  </td>
                                  <td className="px-3 py-2 text-right font-semibold">
                                    {p.rating.toFixed(1)}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {p.redCards > 0
                                      ? <span className="inline-block rounded bg-red-500 px-1.5 py-0.5 text-[11px] font-bold text-white">{p.redCards}</span>
                                      : "—"}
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
  if (!ts) return "Unknown date";
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMatchForDiscord(match, clubName) {
  const topScorer = [...match.players].sort((a, b) => b.goals - a.goals)[0];
  const lines = [
    `**${clubName} — Match Report**`,
    `vs ${match.opponentName} | ${match.goalsFor}-${match.goalsAgainst} | ${resultWord(match.result)}`,
  ];
  if (topScorer && topScorer.goals > 0) {
    lines.push(`⚽ Top scorer: ${topScorer.name} (${topScorer.goals} goal${topScorer.goals === 1 ? "" : "s"})`);
  }
  if (match.topPerformer) {
    lines.push(`⭐ MOTM: ${match.topPerformer.name} (${match.topPerformer.rating.toFixed(1)})`);
  }
  return lines.join("\n");
}

function resultWord(result) {
  return result === "W" ? "Win" : result === "L" ? "Loss" : "Draw";
}
