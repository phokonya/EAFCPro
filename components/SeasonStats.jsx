"use client";

import {
  Trophy, TrendingUp, TrendingDown, Target, Flame,
  ShieldCheck, ArrowUpCircle, ArrowDownCircle, Star, Building2,
  Activity, Swords,
} from "lucide-react";
import { Card, SectionTitle, Skeleton } from "./ui";

export default function SeasonStats({ stats, loading, currentDivision }) {
  if (loading && !stats) {
    return (
      <section className="py-8">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
        </div>
      </section>
    );
  }

  if (!stats) return null;

  const gd = stats.goalDiff;
  const gdLabel = gd > 0 ? `+${gd}` : String(gd);
  const gdColor = gd > 0 ? "text-emerald-500" : gd < 0 ? "text-club-red" : "";

  return (
    <section className="py-6">
      <div className="mx-auto max-w-6xl px-4 space-y-3">

        {/* ── Row 1: big career numbers ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard
            icon={<Activity size={16} className="text-club-red" />}
            label="Career games"
            value={stats.gamesPlayed}
            sub={`${stats.leagueAppearances} league`}
          />
          <StatCard
            icon={<TrendingUp size={16} className="text-emerald-500" />}
            label="All-time W-D-L"
            value={`${stats.wins}-${stats.draws}-${stats.losses}`}
            sub={`${stats.winRate.toFixed(0)}% win rate`}
          />
          <StatCard
            icon={<Target size={16} className="text-amber-500" />}
            label="Goals scored"
            value={stats.goals}
            sub={`${stats.goalsAgainst} conceded`}
          />
          <StatCard
            icon={<Swords size={16} className={gdColor || "text-club-black/40 dark:text-club-white/40"} />}
            label="Goal difference"
            value={<span className={gdColor}>{gdLabel}</span>}
          />
          <StatCard
            icon={<ShieldCheck size={16} className="text-sky-500" />}
            label="Skill rating"
            value={stats.skillRating ?? "—"}
          />
          {(currentDivision || stats.bestDivision) && (
            <StatCard
              icon={<Trophy size={16} className="text-amber-400" />}
              label="Division"
              value={`Div ${currentDivision ?? stats.bestDivision}`}
              sub={currentDivision ? "current" : "best reached"}
            />
          )}
        </div>

        {/* ── Row 2: history + streaks ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<ArrowUpCircle size={16} className="text-emerald-500" />}
            label="Promotions"
            value={stats.promotions}
          />
          <StatCard
            icon={<ArrowDownCircle size={16} className="text-club-red" />}
            label="Relegations"
            value={stats.relegations}
          />
          <StatCard
            icon={<Flame size={16} className="text-orange-500" />}
            label="Win streak"
            value={stats.winStreak || "—"}
            sub={stats.unbeatenStreak > 0 ? `${stats.unbeatenStreak} unbeaten` : undefined}
          />
          {stats.gamesPlayedPlayoff > 0 && (
            <StatCard
              icon={<Star size={16} className="text-amber-400" />}
              label="Playoff games"
              value={stats.gamesPlayedPlayoff}
            />
          )}
          {stats.stadName && (
            <StatCard
              icon={<Building2 size={16} className="text-club-black/50 dark:text-club-white/50" />}
              label="Stadium"
              value={stats.stadName}
              valueClass="text-base font-bold"
            />
          )}
        </div>

      </div>
    </section>
  );
}

function StatCard({ icon, label, value, sub, valueClass }) {
  return (
    <Card className="flex flex-col justify-between p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-club-black/45 dark:text-club-white/45">
        {icon}
        {label}
      </div>
      <div className={`mt-2 text-2xl font-extrabold leading-none tabular-nums ${valueClass ?? ""}`}>
        {value}
      </div>
      {sub && (
        <p className="mt-1 text-[11px] text-club-black/40 dark:text-club-white/40">{sub}</p>
      )}
    </Card>
  );
}
