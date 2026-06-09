"use client";

import { useRef, useState } from "react";
import { Crown, Download, Medal } from "lucide-react";
import { Card, SectionTitle, Skeleton, CopyButton, Pill } from "./ui";
import ClubCrest from "./ClubCrest";

export default function MvpCard({ ranking, loading, clubName, clubId }) {
  const cardRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const [mvp, second, third] = ranking;

  async function handleSaveImage() {
    if (!cardRef.current) return;
    setExporting(true);
    setExportError(null);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#111111",
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${clubName.replace(/\s+/g, "-").toLowerCase()}-mvp.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setExportError("Download failed — try the copy button instead.");
      console.error("html2canvas error:", err);
    } finally {
      setExporting(false);
    }
  }

  const discordText = mvp
    ? [
        `**${clubName} — MVP of the Week**`,
        `👑 ${mvp.name} (${mvp.position}) — score ${mvp.mvpScore.toFixed(1)}`,
        `⚽ ${mvp.goals} goals · 🅰️ ${mvp.assists} assists · ⭐ ${mvp.avgRating.toFixed(2)} avg rating · 🏅 ${mvp.motm} MOTM`,
        second ? `🥈 Runner-up: ${second.name} (${second.mvpScore.toFixed(1)})` : null,
        third ? `🥉 Third: ${third.name} (${third.mvpScore.toFixed(1)})` : null,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return (
    <section id="mvp" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle
          eyebrow="Last 10 games"
          title="MVP"
          action={
            mvp && (
              <div className="flex flex-col items-end gap-1">
                <div className="flex gap-2">
                  <CopyButton getText={() => discordText} />
                  <button
                    type="button"
                    onClick={handleSaveImage}
                    disabled={exporting}
                    className="inline-flex items-center gap-1.5 rounded-badge border border-club-black/15 dark:border-club-white/15 px-3 py-1.5 text-xs font-semibold transition hover:border-club-red hover:text-club-red disabled:opacity-50"
                  >
                    <Download size={13} />
                    {exporting ? "Saving…" : "Save image"}
                  </button>
                </div>
                {exportError && (
                  <p className="text-[11px] text-red-500">{exportError}</p>
                )}
              </div>
            )
          }
        />

        {loading ? (
          <Skeleton className="h-64" />
        ) : !mvp ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            No match data yet — get some games in!
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div
              ref={cardRef}
              className="relative overflow-hidden rounded-card border border-club-red/40 bg-gradient-to-br from-club-black via-club-surface-dark to-club-black p-8 text-white"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-club-red/20 blur-3xl" />
              <div className="relative flex items-center gap-3">
                <ClubCrest clubId={clubId} clubName={clubName} size={48} />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-club-red">
                    {clubName} MVP
                  </p>
                  <h3 className="text-3xl font-black tracking-tight sm:text-4xl">{mvp.name}</h3>
                </div>
              </div>

              <div className="relative mt-5 flex flex-wrap items-center gap-2">
                <Pill tone="red">{mvp.position}</Pill>
                <Pill tone="gold">MVP score {mvp.mvpScore.toFixed(1)}</Pill>
              </div>

              <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MiniStat label="Goals" value={mvp.goals} />
                <MiniStat label="Assists" value={mvp.assists} />
                <MiniStat label="Avg rating" value={mvp.avgRating.toFixed(2)} />
                <MiniStat label="MOTM" value={mvp.motm} />
              </div>

            </div>

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
                Podium
              </p>
              <ul className="mt-3 space-y-3">
                {[mvp, second, third].filter(Boolean).map((p, i) => (
                  <li
                    key={p.name}
                    className="flex items-center gap-3 rounded-card border border-club-black/10 dark:border-club-white/10 px-3 py-2.5"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                        i === 0
                          ? "bg-amber-400/20 text-amber-400"
                          : i === 1
                          ? "bg-slate-400/20 text-slate-400"
                          : "bg-orange-700/20 text-orange-600"
                      }`}
                    >
                      {i === 0 ? <Crown size={15} /> : i === 1 ? <Medal size={15} /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="text-xs text-club-black/50 dark:text-club-white/50">
                        {p.goals}⚽ · {p.assists}🅰️ · {p.avgRating.toFixed(2)}★
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-club-red">
                      {p.mvpScore.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </div>
    </section>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-card bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">{label}</p>
      <p className="text-xl font-extrabold">{value}</p>
    </div>
  );
}
