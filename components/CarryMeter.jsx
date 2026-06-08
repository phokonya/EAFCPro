"use client";

import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from "recharts";
import { Anchor, Rocket } from "lucide-react";
import { Card, SectionTitle, Skeleton } from "./ui";
import { computeCarryScores } from "../lib/stats";

export default function CarryMeter({ members, loading }) {
  const ranked = useMemo(() => computeCarryScores(members), [members]);
  const carrier = ranked[0];
  const carried = ranked[ranked.length - 1];

  const chartData = ranked.map((p) => ({
    name: p.name,
    carryScore: Number(p.carryScore.toFixed(2)),
  }));

  return (
    <section id="carry-meter" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle
          eyebrow="(goals + assists) ÷ matches × avg rating"
          title="Carry Meter"
        />

        {loading ? (
          <Skeleton className="h-80" />
        ) : ranked.length === 0 ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            No qualifying players (need at least one match played) to rank.
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card className="p-5">
              <div className="h-[22rem]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, bottom: 4, left: 4 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 12, fill: "currentColor" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [value, "Carry score"]}
                      contentStyle={{
                        background: "#1A1A1A",
                        border: "1px solid #D32F2F55",
                        borderRadius: 8,
                        fontSize: 12,
                        color: "#fff",
                      }}
                      cursor={{ fill: "#D32F2F11" }}
                    />
                    <Bar dataKey="carryScore" radius={[0, 6, 6, 0]} maxBarSize={22}>
                      {chartData.map((entry, i) => (
                        <Cell key={entry.name} fill={i === 0 ? "#D32F2F" : "#D32F2F99"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <div className="space-y-4">
              {carrier && (
                <SpotlightCard
                  icon={<Rocket size={18} />}
                  tone="text-emerald-500 bg-emerald-500/10 ring-emerald-500/30"
                  label="Carrying the team"
                  player={carrier}
                  metricLabel="Carry score"
                  metricValue={carrier.carryScore.toFixed(2)}
                />
              )}
              {carried && carried !== carrier && (
                <SpotlightCard
                  icon={<Anchor size={18} />}
                  tone="text-club-red bg-club-red/10 ring-club-red/30"
                  label="Being carried"
                  player={carried}
                  metricLabel="Dead weight index"
                  metricValue={
                    carried.deadWeightIndex === null
                      ? "∞ (literally never scores)"
                      : `${carried.deadWeightIndex.toFixed(2)}× — somebody send a tow truck`
                  }
                />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function SpotlightCard({ icon, tone, label, player, metricLabel, metricValue }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 ${tone}`}>
          {icon}
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
            {label}
          </p>
          <p className="text-lg font-extrabold">{player.name}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-card bg-club-black/5 dark:bg-club-white/5 px-3 py-2.5">
        <span className="text-xs font-semibold text-club-black/50 dark:text-club-white/50">
          {metricLabel}
        </span>
        <span className="text-sm font-bold">{metricValue}</span>
      </div>
    </Card>
  );
}
