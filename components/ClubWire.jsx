"use client";

import { useState } from "react";
import { Newspaper, Loader2, MessageCircle } from "lucide-react";
import { Card, SectionTitle, CopyButton, StatusBanner } from "./ui";
import { generateClubWire } from "../lib/aiClient";

export default function ClubWire({ clubName, overview, lastMatch, mvp, awards, ready }) {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const result = await generateClubWire({ clubName, overview, lastMatch, mvp, awards });
      setArticle(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const shareText = article
    ? [`📰 *${article.headline}*`, `_${article.byline}_`, "", ...article.body].join("\n")
    : "";
  const whatsappHref = article ? `https://wa.me/?text=${encodeURIComponent(shareText)}` : null;

  return (
    <section id="wire" className="scroll-mt-20 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle
          eyebrow="AI sports desk"
          title="The Harare Wire"
          action={
            <button
              type="button"
              onClick={generate}
              disabled={loading || !ready}
              className="inline-flex items-center gap-1.5 rounded-badge bg-club-red px-3 py-1.5 text-xs font-bold text-white transition hover:bg-club-red/90 disabled:opacity-50"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Newspaper size={13} />}
              {article ? "File a new story" : "Generate story"}
            </button>
          }
        />

        {error && (
          <div className="mb-4">
            <StatusBanner tone="warn">{error}</StatusBanner>
          </div>
        )}

        {!article ? (
          <Card className="p-6 text-sm text-club-black/50 dark:text-club-white/50">
            Hit “Generate story” for an AI-written tabloid splash on {clubName}&apos;s recent form,
            standout performers and squad superlatives — written like real back-page sports news.
          </Card>
        ) : (
          <Card className="overflow-hidden p-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-club-red">
              Back page exclusive
            </p>
            <h3 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">
              {article.headline}
            </h3>
            <p className="mt-1 mb-5 text-xs italic text-club-black/50 dark:text-club-white/50">
              {article.byline}
            </p>
            <div className="space-y-3 text-sm leading-relaxed text-club-black/80 dark:text-club-white/80">
              {article.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-club-black/10 dark:border-club-white/10 pt-4">
              <CopyButton getText={() => shareText} label="Copy story" />
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-badge border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-500 transition hover:bg-emerald-500 hover:text-white"
                >
                  <MessageCircle size={13} /> Share to WhatsApp
                </a>
              )}
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}
