"use client";

import { Moon, Sun, History } from "lucide-react";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "times", label: "The Times" },
  { id: "socials", label: "The Stands" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "matches", label: "Matches" },
  { id: "form", label: "Form" },
  { id: "mvp", label: "MVP" },
  { id: "awards", label: "Awards" },
  { id: "trophy-room", label: "Trophy Room" },
  { id: "wire", label: "The Wire" },
  { id: "h2h", label: "H2H" },
  { id: "carry-meter", label: "Carry Meter" },
];

export default function NavBar({ theme, onToggleTheme }) {
  return (
    <header className="sticky top-0 z-40 border-b border-club-red/30 bg-club-black/95 backdrop-blur supports-[backdrop-filter]:bg-club-black/80">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <a href="#overview" className="flex items-center gap-2 shrink-0">
          <span className="crest-pulse flex h-8 w-8 items-center justify-center rounded-full bg-club-red text-sm font-black text-white">
            H
          </span>
          <span className="text-sm font-extrabold tracking-wide text-white sm:text-base">
            HARARE <span className="text-club-red">{"// "}PRO CLUBS</span>
          </span>
        </a>

        <nav className="hide-scrollbar flex flex-1 gap-1 overflow-x-auto text-sm">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="shrink-0 rounded-badge px-3 py-1.5 font-medium text-white/70 transition hover:bg-club-red/20 hover:text-white"
            >
              {s.label}
            </a>
          ))}
        </nav>

        <a
          href="/history"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-badge border border-club-red/40 px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-club-red/20 hover:text-white"
        >
          <History size={13} />
          History
        </a>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle light / dark mode"
          className="shrink-0 rounded-full border border-club-red/40 p-2 text-white transition hover:bg-club-red/20"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
