"use client";

import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from "recharts";
import { Flame, Snowflake } from "lucide-react";
import { Card, SectionTitle, ResultBadge, Skeleton } from "./ui";
import { computeStreak, computeHotAndCold } from "../lib/stats";

export default function FormTracker({ matches, allMatches, loading }) {
  const recentFirst = matches.slice(0, 5);
  const lastFive = [...recentFirst].reverse(); // oldest -> newest, left to right
  const streak = computeStreak(matches.map((m) => m.result));
  const { hot, cold, hotIsThreshold, coldIsThreshold } = computeHotAndCold(allMatches ?? matches);

  const sparklineData = [...matches]
    .slice(0, 10)
    .reverse()
    .map((m, i) => ({
      game: i + 1,
      avgRating:
        m.players.length > 0
          ? Number((m.players.reduce((sum, p) => sum + p.rating, 0) / m.players.length).toFixed(2))
          : null,
      opponent: m.opponentName,
    }));

  return (
    <section id="form" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle eyebrow="Momentum check" title="Form Tracker" />

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : matches.length === 0 ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            Not enough match data to read the team&apos;s form yet.
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                Last 5 results
              </p>
              <div className="mt-3 flex items-center gap-2">
                {lastFive.map((m, i) => (
                  <ResultBadge key={m.matchId ?? i} result={m.result} />
                ))}
                {lastFive.length === 0 && (
                  <span className="text-sm text-club-black/40">No matches yet</span>
                )}
              </div>
              <p className="mt-4 inline-flex items-center gap-2 rounded-badge bg-club-red/10 px-3 py-1.5 text-sm font-bold text-club-red">
                {streak}
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                Avg team rating — last {sparklineData.length} games
              </p>
              <div className="mt-2 h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sparklineData} margin={{ top: 8, right: 8, bottom: 0, left: -28 }}>
                    <YAxis domain={[5, 9]} hide />
                    <Tooltip
                      formatter={(value) => [value, "Avg rating"]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.opponent ?? ""}
                      contentStyle={{
                        background: "#1A1A1A",
                        border: "1px solid #D32F2F55",
                        borderRadius: 8,
                        fontSize: 12,
                        color: "#fff",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgRating"
                      stroke="#D32F2F"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#D32F2F" }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-500">
                <Flame size={14} />
                {hotIsThreshold ? "Hot right now (avg > 7.5, last 10)" : "Top performers (last 10 games)"}
              </p>
              <PlayerPillList players={hot} empty="Not enough match data yet." tone="hot" />
            </Card>

            <Card className="p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-500">
                <Snowflake size={14} />
                {coldIsThreshold ? "Ice cold (avg < 6.5, last 10)" : "Needs improvement (last 10 games)"}
              </p>
              <PlayerPillList players={cold} empty="Not enough match data yet." tone="cold" />
            </Card>
          </div>
        )}
      </div>
    </section>
  );
}

function PlayerPillList({ players, empty, tone }) {
  if (players.length === 0) {
    return <p className="mt-3 text-sm text-club-black/50 dark:text-club-white/50">{empty}</p>;
  }
  const toneClasses =
    tone === "hot"
      ? "bg-orange-500/10 text-orange-500 border-orange-500/30"
      : "bg-sky-500/10 text-sky-500 border-sky-500/30";
  return (
    <ul className="mt-3 space-y-2">
      {players.map((p) => (
        <li
          key={p.name}
          className={`flex items-center justify-between rounded-badge border px-3 py-2 text-sm font-semibold ${toneClasses}`}
        >
          <span>{p.name}</span>
          <span className="tabular-nums">{p.avgRating.toFixed(2)}★</span>
        </li>
      ))}
    </ul>
  );
}
