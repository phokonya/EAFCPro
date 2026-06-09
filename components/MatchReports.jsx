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

                    {m.topPerformer && (
                      <div className="hidden items-center gap-2 rounded-badge bg-club-red/10 px-3 py-1.5 text-xs font-semibold text-club-red sm:flex">
                        <Star size={13} />
                        {m.topPerformer.name} · {m.topPerformer.rating.toFixed(1)}★
                      </div>
                    )}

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
                        <table className="w-full min-w-[560px] border-collapse text-sm">
                          <thead>
                            <tr className="text-left text-xs uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                              <th className="px-3 py-2 font-semibold">Player</th>
                              <th className="px-3 py-2 font-semibold">Pos</th>
                              <th className="px-3 py-2 text-right font-semibold">Goals</th>
                              <th className="px-3 py-2 text-right font-semibold">Assists</th>
                              <th className="px-3 py-2 text-right font-semibold">Rating</th>
                              <th className="px-3 py-2 text-right font-semibold">Pass %</th>
                              <th className="px-3 py-2 text-right font-semibold">Tackles</th>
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
                                    {p.name}
                                    {p.motm && (
                                      <Star
                                        size={12}
                                        className="ml-1 inline -translate-y-px text-amber-400"
                                        fill="currentColor"
                                      />
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-club-black/60 dark:text-club-white/60">
                                    {p.position}
                                  </td>
                                  <td className="px-3 py-2 text-right">{p.goals}</td>
                                  <td className="px-3 py-2 text-right">{p.assists}</td>
                                  <td className="px-3 py-2 text-right font-semibold">
                                    {p.rating.toFixed(1)}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {p.passAccuracy.toFixed(0)}%
                                  </td>
                                  <td className="px-3 py-2 text-right">{p.tacklesMade}</td>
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
