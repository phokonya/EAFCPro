"use client";

import { Card, SectionTitle } from "./ui";
import { TROPHIES, groupTrophiesByCategory } from "../lib/trophies";

export default function TrophyRoom({ clubName }) {
  const groups = groupTrophiesByCategory(TROPHIES);
  const totalCount = TROPHIES.length;

  return (
    <section id="trophy-room" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle
          eyebrow="Club history & legacy"
          title="Trophy Room"
          action={
            <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
              {totalCount} {totalCount === 1 ? "honour" : "honours"} · all-time
            </p>
          }
        />

        {totalCount === 0 && (
          <div className="mb-6">
            <Card className="p-6 text-sm text-club-black/60 dark:text-club-white/60">
              The cabinet is empty — for now. {clubName}&apos;s silverware will be added here as it&apos;s
              won, building a permanent record of every league title, division championship,
              playoff run and season award the club earns.
            </Card>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.id} className="overflow-hidden">
              <div className="flex items-center gap-3 border-b border-club-black/10 dark:border-club-white/10 bg-club-black/[0.03] px-5 py-4 dark:bg-club-white/[0.03]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-club-red/15 text-xl ring-1 ring-club-red/30">
                  {group.icon}
                </span>
                <div>
                  <h3 className="font-extrabold tracking-tight">{group.label}</h3>
                  <p className="text-xs text-club-black/50 dark:text-club-white/50">
                    {group.trophies.length} won
                  </p>
                </div>
              </div>

              {group.trophies.length === 0 ? (
                <p className="px-5 py-6 text-sm text-club-black/40 dark:text-club-white/40">
                  None yet — watch this space.
                </p>
              ) : (
                <ul className="divide-y divide-club-black/5 dark:divide-club-white/5">
                  {group.trophies.map((trophy) => (
                    <li key={trophy.id} className="flex items-start gap-3 px-5 py-4">
                      <span className="mt-0.5 text-2xl leading-none">{group.icon}</span>
                      <div className="min-w-0">
                        <p className="font-bold leading-snug">{trophy.title}</p>
                        <p className="text-xs font-semibold uppercase tracking-wide text-club-red">
                          {trophy.season}
                        </p>
                        {trophy.note && (
                          <p className="mt-1 text-sm text-club-black/60 dark:text-club-white/60">
                            {trophy.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
