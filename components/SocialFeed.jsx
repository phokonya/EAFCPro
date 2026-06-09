"use client";

import { useEffect, useState, memo } from "react";
import { Users, AlertTriangle, Share2 } from "lucide-react";
import { Card, SectionTitle, Skeleton } from "./ui";
import ClubCrest from "./ClubCrest";

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

const AVATAR_COLORS = [
  "bg-club-red", "bg-violet-600", "bg-emerald-600",
  "bg-amber-600", "bg-sky-600",   "bg-fuchsia-600",
  "bg-rose-600",  "bg-teal-600",
];
function avatarColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function avatarUrl(name) {
  return `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}

function FanPost({ reaction, clubName }) {
  const [imgFailed, setImgFailed] = useState(false);

  function shareOnWhatsApp() {
    const text = `${reaction.name} on ${clubName}:\n"${reaction.message}"\n\nvia Harare FC Dashboard`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className="group flex gap-3 py-3 border-b border-club-black/8 dark:border-club-white/8 last:border-0">
      {imgFailed ? (
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarColor(reaction.name)}`}>
          {initials(reaction.name)}
        </div>
      ) : (
        <img
          src={avatarUrl(reaction.name)}
          alt={reaction.name}
          onError={() => setImgFailed(true)}
          className="h-9 w-9 shrink-0 rounded-full object-cover bg-club-black/5 dark:bg-club-white/5"
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-xs font-bold text-club-black dark:text-club-white">{reaction.name}</span>
          <span className="text-[10px] text-club-black/35 dark:text-club-white/35">{timeAgo(reaction.timestamp)}</span>
        </div>
        <p className="mt-0.5 text-sm leading-snug text-club-black/75 dark:text-club-white/75 break-words">
          {reaction.message}
        </p>
      </div>
      <button
        onClick={shareOnWhatsApp}
        title="Share on WhatsApp"
        className="shrink-0 self-center opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-emerald-500/10 text-club-black/30 hover:text-emerald-500 dark:text-club-white/30 dark:hover:text-emerald-400"
      >
        <Share2 size={13} />
      </button>
    </div>
  );
}

export default function SocialFeed({ clubId, clubName }) {
  const [reactions, setReactions] = useState([]);
  const [status,    setStatus]    = useState("loading"); // "loading" | "empty" | "ok" | "error"
  const [error,     setError]     = useState(null);
  // Tick every 30 s so relative timestamps stay fresh
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let reloadTimer = null;

    function load() {
      fetch("/api/newsroom/latest")
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (cancelled) return;
          const list = data?.edition?.fanReactions ?? [];
          setReactions(list);
          setError(null);
          setStatus(list.length > 0 ? "ok" : "empty");
          // If stale, reload reactions after ~40 s (time for HarareTimes to refresh)
          if (data?.stale && list.length > 0) {
            reloadTimer = setTimeout(load, 40000);
          }
        })
        .catch((err) => {
          if (cancelled) return;
          setError(err.message);
          setStatus("error");
        });
    }

    load();
    return () => {
      cancelled = true;
      clearTimeout(reloadTimer);
    };
  }, []);

  return (
    <section
      id="socials"
      className="scroll-mt-20 py-10 px-4 sm:px-6 border-t lg:border-t-0 lg:border-l border-club-black/10 dark:border-club-white/10 flex flex-col"
    >
      <SectionTitle
        eyebrow="Fan community"
        title="The Stands"
        action={
          status === "ok" ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-club-black/40 dark:text-club-white/40">
              {clubId && <ClubCrest clubId={clubId} clubName={clubName} size={18} />}
              <Users size={12} /> {reactions.length} fans
            </span>
          ) : null
        }
      />

      <div className="flex-1 overflow-y-auto max-h-[520px] lg:max-h-[680px] pr-1">
        {status === "loading" && (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3 py-2">
                <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <Card className="p-4 flex items-start gap-2 border border-red-500/30">
            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-red-500" />
            <p className="text-xs font-mono text-red-400 break-all">{error}</p>
          </Card>
        )}

        {status === "empty" && (
          <Card className="p-5 text-sm text-center text-club-black/40 dark:text-club-white/40">
            No posts yet — check back after the first match.
          </Card>
        )}

        {status === "ok" && (
          <div>
            {reactions.map((r) => (
              <FanPost key={r.id} reaction={r} clubName={clubName} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
