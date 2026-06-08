"use client";

import { Card, SectionTitle, Pill, Skeleton } from "./ui";

export default function SquadAwards({ awards, loading, clubName }) {
  return (
    <section id="awards" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle eyebrow={`${clubName} superlatives`} title="Squad Awards" />

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : awards.length === 0 ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            Not enough match data yet to hand out awards — check back after a few more games.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {awards.map((award) => (
              <Card key={award.id} className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-club-red/10 text-lg">
                    {award.icon}
                  </span>
                  <p className="text-xs font-bold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                    {award.title}
                  </p>
                </div>
                <p className="truncate text-lg font-extrabold">{award.name}</p>
                <div className="flex items-center justify-between gap-2">
                  <Pill tone="red">{award.position}</Pill>
                  <p className="truncate text-xs text-club-black/60 dark:text-club-white/60">{award.blurb}</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
