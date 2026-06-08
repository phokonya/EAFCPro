"use client";

import { useMemo, useState } from "react";
import { Swords, Trophy } from "lucide-react";
import { Card, SectionTitle } from "./ui";

const STATS = [
  { key: "goals", label: "Goals", format: (v) => v.toFixed(0) },
  { key: "assists", label: "Assists", format: (v) => v.toFixed(0) },
  { key: "rating", label: "Avg rating", format: (v) => v.toFixed(2) },
  { key: "passAccuracy", label: "Pass accuracy", format: (v) => `${v.toFixed(0)}%` },
  { key: "tacklesMade", label: "Tackles", format: (v) => v.toFixed(0) },
  { key: "matches", label: "Matches played", format: (v) => v.toFixed(0) },
  { key: "winRate", label: "Win rate", format: (v) => `${v.toFixed(0)}%` },
];

export default function HeadToHead({ members }) {
  // Names start empty (members load async); falling back to members[0]/[1]
  // resolves the actual compared players. The <select> below is driven by
  // left.name/right.name rather than this raw state, so it always shows the
  // player actually being compared — no effect needed to "fix up" defaults.
  const [leftName, setLeftName] = useState("");
  const [rightName, setRightName] = useState("");

  const left = members.find((m) => m.name === leftName) || members[0];
  const right = members.find((m) => m.name === rightName) || members[1] || members[0];

  const { winsLeft, winsRight, edge } = useMemo(() => {
    if (!left || !right) return { winsLeft: 0, winsRight: 0, edge: null };
    let l = 0;
    let r = 0;
    for (const stat of STATS) {
      if (left[stat.key] > right[stat.key]) l += 1;
      else if (right[stat.key] > left[stat.key]) r += 1;
    }
    let edgeWinner = null;
    if (l > r) edgeWinner = left;
    else if (r > l) edgeWinner = right;
    return { winsLeft: l, winsRight: r, edge: edgeWinner };
  }, [left, right]);

  if (members.length < 2) {
    return (
      <section id="h2h" className="scroll-mt-20 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <SectionTitle eyebrow="Squad rivalries" title="Head-to-Head" />
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            Need at least two players with stats to run a comparison.
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section id="h2h" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle eyebrow="Squad rivalries" title="Head-to-Head" />

        <Card className="p-5">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <PlayerSelect value={left?.name ?? ""} onChange={setLeftName} members={members} align="right" />
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-club-red/15 text-club-red">
              <Swords size={18} />
            </span>
            <PlayerSelect value={right?.name ?? ""} onChange={setRightName} members={members} align="left" />
          </div>

          <div className="mt-6 overflow-hidden rounded-card border border-club-black/10 dark:border-club-white/10">
            {STATS.map((stat, i) => {
              const lv = left[stat.key];
              const rv = right[stat.key];
              const leftWins = lv > rv;
              const rightWins = rv > lv;
              return (
                <div
                  key={stat.key}
                  className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 text-sm ${
                    i % 2 === 0 ? "bg-club-black/[0.02] dark:bg-club-white/[0.02]" : ""
                  }`}
                >
                  <p
                    className={`text-right font-bold tabular-nums ${
                      leftWins ? "text-club-red underline decoration-2 underline-offset-4" : ""
                    }`}
                  >
                    {stat.format(lv)}
                  </p>
                  <p className="text-center text-[11px] font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                    {stat.label}
                  </p>
                  <p
                    className={`font-bold tabular-nums ${
                      rightWins ? "text-club-red underline decoration-2 underline-offset-4" : ""
                    }`}
                  >
                    {stat.format(rv)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col items-center gap-2 rounded-card bg-club-red/5 px-4 py-4 text-center sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm text-club-black/60 dark:text-club-white/60">
              Categories won — <span className="font-bold text-club-black dark:text-club-white">{left.name}</span>{" "}
              {winsLeft} : {winsRight}{" "}
              <span className="font-bold text-club-black dark:text-club-white">{right.name}</span>
            </p>
            <p className="inline-flex items-center gap-2 text-sm font-bold">
              <Trophy size={16} className="text-amber-400" />
              {edge ? (
                <>
                  Overall edge:{" "}
                  <span className="text-club-red">{edge.name}</span>
                </>
              ) : (
                "Dead even — call it a draw"
              )}
            </p>
          </div>
        </Card>
      </div>
    </section>
  );
}

function PlayerSelect({ value, onChange, members, align }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-card border border-club-black/15 dark:border-club-white/15 bg-white dark:bg-club-surface-dark px-3 py-2.5 text-sm font-semibold outline-none ring-club-red/40 transition focus:ring-2 ${
        align === "right" ? "sm:text-right" : "sm:text-left"
      }`}
    >
      {members.map((m) => (
        <option key={m.name} value={m.name}>
          {m.name} · {m.position}
        </option>
      ))}
    </select>
  );
}
