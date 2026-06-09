"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw, AlertTriangle, ImageOff } from "lucide-react";
import { Card, SectionTitle, Pill, Skeleton } from "./ui";
import { NEWS_CATEGORIES } from "../lib/newsroom";

const CATEGORY_META = {
  [NEWS_CATEGORIES.MATCH_REPORT]:       { icon: "⚽", accent: "from-club-red/60 to-club-red/10" },
  [NEWS_CATEGORIES.TOP_SCORER]:         { icon: "🥇", accent: "from-amber-400/60 to-amber-400/10" },
  [NEWS_CATEGORIES.PLAYER_OF_THE_WEEK]: { icon: "👑", accent: "from-violet-500/60 to-violet-500/10" },
  [NEWS_CATEGORIES.FORM_REPORT]:        { icon: "📈", accent: "from-sky-500/60 to-sky-500/10" },
  [NEWS_CATEGORIES.MILESTONE]:          { icon: "🏁", accent: "from-fuchsia-500/60 to-fuchsia-500/10" },
  [NEWS_CATEGORIES.BREAKING_NEWS]:      { icon: "🚨", accent: "from-club-red/70 to-amber-500/20" },
};
const FALLBACK_META = {
  icon: "📰",
  accent: "from-club-black/30 to-club-black/5 dark:from-club-white/30 dark:to-club-white/5",
};
function metaFor(cat) { return CATEGORY_META[cat] || FALLBACK_META; }

function formatDate(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
}

function ArticleImage({ prompt, accent, icon, className = "" }) {
  const [failed, setFailed] = useState(false);
  if (!prompt || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br text-5xl ${accent} ${className}`}>
        {failed ? <ImageOff size={28} className="opacity-30" /> : icon}
      </div>
    );
  }
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}&width=800&height=450&nologo=true`;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img
        src={url}
        alt=""
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </div>
  );
}

function ArticleBody({ article }) {
  return (
    <div className="space-y-3 border-t border-club-black/10 px-4 py-4 text-sm leading-relaxed text-club-black/80 dark:border-club-white/10 dark:text-club-white/80 sm:px-6">
      {(article.body ?? []).map((para, i) => <p key={i}>{para}</p>)}
      {(article.quotes ?? []).map((q, i) => (
        <blockquote key={i} className="border-l-2 border-club-red/50 pl-3 italic text-club-black/70 dark:text-club-white/70">
          &ldquo;{q.quote}&rdquo;
          <footer className="mt-1 text-xs font-semibold not-italic text-club-red">
            — {q.speaker}{q.role ? `, ${q.role}` : ""}
          </footer>
        </blockquote>
      ))}
    </div>
  );
}

// ── Loading ────────────────────────────────────────────────────────────────
function LoadingState({ message }) {
  return (
    <Card className="p-8 flex flex-col items-center gap-4 text-center">
      <RefreshCw size={28} className="animate-spin text-club-red" />
      <div>
        <p className="font-bold text-club-black dark:text-club-white">{message}</p>
        <p className="mt-1 text-sm text-club-black/50 dark:text-club-white/50">
          This takes about 30 seconds — the page updates automatically.
        </p>
      </div>
    </Card>
  );
}

// ── Error ──────────────────────────────────────────────────────────────────
function ErrorState({ error, onRetry, retrying }) {
  return (
    <Card className="p-6 space-y-4 border border-red-500/30">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-500" />
        <div className="space-y-1">
          <p className="font-bold text-red-500 text-sm">Could not load The Harare Times</p>
          <p className="text-xs font-mono text-red-400 break-all leading-relaxed whitespace-pre-wrap">
            {error}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded border border-club-red px-3 py-1.5 text-xs font-bold text-club-red hover:bg-club-red/10 disabled:opacity-50"
        >
          {retrying ? <RefreshCw size={11} className="animate-spin" /> : <RefreshCw size={11} />}
          {retrying ? "Trying…" : "Try again"}
        </button>
        <a
          href="/api/debug"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-club-black/40 dark:text-club-white/40 underline"
        >
          View diagnostics
        </a>
      </div>
    </Card>
  );
}

export default function HarareTimes() {
  const [edition,    setEdition]    = useState(null);
  const [status,     setStatus]     = useState("loading"); // "loading" | "generating" | "error" | "ok"
  const [error,      setError]      = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);
  const [retrying,   setRetrying]   = useState(false);

  async function load(url = "/api/newsroom/latest") {
    try {
      const res = await fetch(url);

      // Surface HTTP errors (502, 504, etc.)
      if (!res.ok) {
        const body = await res.text().catch(() => `HTTP ${res.status}`);
        setError(`HTTP ${res.status}: ${body.slice(0, 300)}`);
        setStatus("error");
        return;
      }

      const data = await res.json();

      if (data.edition) {
        setEdition(data.edition);
        setError(null);
        setStatus("ok");

        // Background refresh check — only if content is stale
        if (data.stale) {
          setRefreshing(true);
          fetch("/api/newsroom/refresh", { method: "POST" })
            .then((r) => r.json())
            .then((rd) => {
              // New edition written — reload silently
              if (rd.ok && !rd.skipped) {
                fetch("/api/newsroom/latest")
                  .then((r) => r.json())
                  .then((d) => { if (d.edition) setEdition(d.edition); })
                  .catch(() => {});
              }
            })
            .catch(() => {})
            .finally(() => setRefreshing(false));
        }
      } else if (data.error) {
        setError(data.error);
        setStatus("error");
      } else {
        // No edition, no error — shouldn't normally happen
        setError("No content available. Check /api/debug for details.");
        setStatus("error");
      }
    } catch (err) {
      setError(`Network error: ${err.message}`);
      setStatus("error");
    }
  }

  useEffect(() => {
    setStatus("loading");
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRetry() {
    setRetrying(true);
    setStatus("loading");
    setError(null);
    await load("/api/newsroom/latest?force=1");
    setRetrying(false);
  }

  function toggleExpand(id) {
    setExpandedId((cur) => (cur === id ? null : id));
  }

  const articles       = edition?.articles ?? [];
  const transfers      = edition?.transfers ?? [];
  const featured       = articles.find((a) => a.featured) ?? articles[0] ?? null;
  const rest           = articles.filter((a) => a !== featured);
  const categories     = ["ALL", ...Array.from(new Set(rest.map((a) => a.category)))];
  const visible        = filter === "ALL" ? rest : rest.filter((a) => a.category === filter);
  const publishedLabel = formatDate(edition?.publishedAt);

  return (
    <section id="times" className="scroll-mt-20 py-10 px-4 sm:px-6">
      <SectionTitle
        eyebrow="Harare's media department"
        title="The Harare Times"
        action={
          refreshing ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-club-black/40 dark:text-club-white/40">
              <RefreshCw size={12} className="animate-spin" /> Checking for updates…
            </span>
          ) : null
        }
      />

      {/* ── Loading skeleton ── */}
      {status === "loading" && (
        <div className="space-y-4">
          <LoadingState message="Loading The Harare Times…" />
          <div className="grid gap-4 sm:grid-cols-2 opacity-40">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-48" />)}
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {status === "error" && (
        <ErrorState error={error} onRetry={handleRetry} retrying={retrying} />
      )}

      {/* ── Transfer highlights ── */}
      {status === "ok" && transfers.length > 0 && (
        <div className="mb-5 space-y-2">
          {transfers.map((t, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 rounded-card border px-4 py-3 text-sm font-semibold ${
                t.type === "in"
                  ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-600 dark:text-emerald-400"
                  : "border-red-500/30 bg-red-500/8 text-red-600 dark:text-red-400"
              }`}
            >
              <span className="text-base">{t.type === "in" ? "✅" : "🔴"}</span>
              <span>
                {t.type === "in" ? "New signing:" : "Departure:"}{" "}
                <span className="font-black">{t.name}</span>
                {t.position && t.position !== "—" && (
                  <span className="ml-1.5 text-[11px] font-normal opacity-70">({t.position})</span>
                )}
              </span>
              <span className="ml-auto text-[10px] font-normal opacity-50 shrink-0">Squad update</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Articles ── */}
      {status === "ok" && edition && (
        <>
          {featured && (
            <Card className="mb-6 overflow-hidden">
              <div className="relative">
                <ArticleImage
                  prompt={featured.imagePrompt}
                  accent={metaFor(featured.category).accent}
                  icon={metaFor(featured.category).icon}
                  className="h-56 sm:h-72 w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 px-6 pb-6 sm:px-10">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Pill tone="red">{featured.category}</Pill>
                    <span className="text-xs font-semibold uppercase tracking-wide text-white/70">
                      {publishedLabel} · The Harare Times
                    </span>
                  </div>
                  <h3 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                    {featured.headline}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base line-clamp-2">
                    {featured.summary}
                  </p>
                  <button
                    type="button"
                    onClick={() => toggleExpand(featured.id)}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-white hover:text-club-red transition-colors"
                  >
                    {expandedId === featured.id
                      ? <>Hide story <ChevronUp size={14} /></>
                      : <>Read full story <ChevronDown size={14} /></>}
                  </button>
                </div>
              </div>
              {expandedId === featured.id && <ArticleBody article={featured} />}
            </Card>
          )}

          {categories.length > 2 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilter(c)}
                  className={`rounded-badge border px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                    filter === c
                      ? "border-club-red bg-club-red text-white"
                      : "border-club-black/15 text-club-black/60 hover:border-club-red/40 hover:text-club-red dark:border-club-white/15 dark:text-club-white/60"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {visible.map((article) => {
              const meta     = metaFor(article.category);
              const expanded = expandedId === article.id;
              return (
                <Card key={article.id} className="flex flex-col overflow-hidden">
                  <ArticleImage
                    prompt={article.imagePrompt}
                    accent={meta.accent}
                    icon={meta.icon}
                    className="h-36 w-full"
                  />
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Pill tone="red">{article.category}</Pill>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-club-black/40 dark:text-club-white/40">
                        {publishedLabel}
                      </span>
                    </div>
                    <h4 className="font-extrabold leading-snug">{article.headline}</h4>
                    <p className="flex-1 text-sm text-club-black/60 dark:text-club-white/60">{article.summary}</p>
                    <button
                      type="button"
                      onClick={() => toggleExpand(article.id)}
                      className="inline-flex w-fit items-center gap-1 text-xs font-bold text-club-red"
                    >
                      {expanded
                        ? <>Show less <ChevronUp size={13} /></>
                        : <>Read more <ChevronDown size={13} /></>}
                    </button>
                  </div>
                  {expanded && <ArticleBody article={article} />}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
