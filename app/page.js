"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NavBar from "../components/NavBar";
import ClubHeader from "../components/ClubHeader";
import Leaderboard from "../components/Leaderboard";
import MatchReports from "../components/MatchReports";
import FormTracker from "../components/FormTracker";
import MvpCard from "../components/MvpCard";
import SquadAwards from "../components/SquadAwards";
import HeadToHead from "../components/HeadToHead";
import CarryMeter from "../components/CarryMeter";
import TrophyRoom from "../components/TrophyRoom";
import HarareTimes from "../components/HarareTimes";
import SocialFeed from "../components/SocialFeed";
import SeasonStats from "../components/SeasonStats";
import DiscordShare from "../components/DiscordShare";
import { StatusBanner } from "../components/ui";
import { useTheme } from "../lib/useTheme";
import {
  searchClubs,
  getClubInfo,
  getClubOverallStats,
  getStoredMatches,
  getMemberSeasonStats,
  toArray,
} from "../lib/eaApi";
import {
  computeMvpRanking,
  computeSquadAwards,
  normalizeClubOverview,
  normalizeOverallStats,
  normalizeMember,
} from "../lib/stats";

const DEFAULT_CLUB_NAME = "Harare";

export default function DashboardPage() {
  const { theme, toggleTheme } = useTheme();

  const [query, setQuery] = useState(DEFAULT_CLUB_NAME);
  const [club, setClub] = useState(null); // { clubId, name }
  const [overview, setOverview] = useState(null);
  const [overallStats, setOverallStats] = useState(null);
  const [rawMatches, setRawMatches] = useState([]);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bannerNote, setBannerNote] = useState(null);

  const runSearch = useCallback(async (name) => {
    setLoading(true);
    setError(null);
    setBannerNote(null);
    setOverallStats(null);
    setQuery(name);

    try {
      const results = toArray(await searchClubs(name));
      if (results.length === 0) {
        setClub(null);
        setOverview(null);
        setRawMatches([]);
        setMembers([]);
        setError("not-found");
        return;
      }

      const exact = results.find((c) => String(c.name).toLowerCase() === name.toLowerCase());
      const found = exact || results[0];
      const clubId = found.clubId ?? found.clubID ?? found.id;
      setClub({ clubId, name: found.name || name });

      const [infoRes, storedMatchesRes, membersRes, overallRes] = await Promise.allSettled([
        getClubInfo(clubId),
        getStoredMatches(clubId),   // fetches from DB (also syncs latest EA data)
        getMemberSeasonStats(clubId),
        getClubOverallStats(clubId),
      ]);

      // storedMatchesRes returns already-normalized match objects
      const storedMatches = storedMatchesRes.status === "fulfilled" ? storedMatchesRes.value : [];

      // Derive club record from full history
      const record = storedMatches.reduce(
        (acc, m) => {
          if (m.result === "W") acc.wins += 1;
          else if (m.result === "D") acc.draws += 1;
          else acc.losses += 1;
          acc.goalsFor += m.goalsFor;
          acc.goalsAgainst += m.goalsAgainst;
          return acc;
        },
        { wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 }
      );

      const baseOverview =
        infoRes.status === "fulfilled"
          ? normalizeClubOverview(infoRes.value, null)
          : { name: found.name || name, crestId: null, division: null, skillRating: null };

      setOverview({
        ...baseOverview,
        ...record,
        played: record.wins + record.draws + record.losses,
      });

      // Store pre-normalized matches directly — no need to re-run buildMatchHistory
      setRawMatches(storedMatches);
      setMembers(membersRes.status === "fulfilled" ? toArray(membersRes.value) : []);

      if (overallRes.status === "fulfilled") {
        setOverallStats(normalizeOverallStats(overallRes.value, infoRes.value ?? null));
      }

      const anyFailed = [infoRes, storedMatchesRes, membersRes, overallRes].some((r) => r.status === "rejected");
      if (anyFailed) {
        setBannerNote(
          "Some EA endpoints didn't respond — showing what we could load (cached data is used where available)."
        );
      }
    } catch (err) {
      setError(err.status === 404 || /not.?found/i.test(err.message || "") ? "not-found" : err.message);
      setClub(null);
      setOverview(null);
      setRawMatches([]);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial data fetch on mount — runSearch is stable (empty dep array)
    // and intentionally only runs once for the default club.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    runSearch(DEFAULT_CLUB_NAME);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Background sync — polls every 10 minutes while the page is open.
  // EA only returns the latest 5 matches per call, so polling at this interval
  // means we capture a new match within ~10 min of it appearing in EA's API.
  useEffect(() => {
    const POLL_MS = 10 * 60 * 1000; // 10 minutes

    const poll = async () => {
      const id = club?.clubId;
      if (!id) return;
      try {
        const fresh = await getStoredMatches(id);
        // Only update state if we actually got new matches
        setRawMatches((prev) => {
          if (fresh.length === prev.length) return prev;
          // Check if the newest match timestamp changed
          if (fresh[0]?.timestamp === prev[0]?.timestamp) return prev;
          return fresh;
        });
      } catch {
        // background poll — fail silently
      }
    };

    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, [club?.clubId]);

  const clubName = club?.name || query;
  const clubId = club?.clubId;

  // rawMatches is already normalized and sorted newest-first from /api/matches
  // Display history (last 10) — match reports, form chart
  const matchHistory = useMemo(() => rawMatches.slice(0, 10), [rawMatches]);

  // Full history — weekly MVP / hot / cold (all stored matches)
  const allMatchHistory = useMemo(() => rawMatches, [rawMatches]);

  const normalizedMembers = useMemo(() => members.map(normalizeMember), [members]);

  const mvpRanking = useMemo(() => computeMvpRanking(allMatchHistory), [allMatchHistory]);

  const squadAwards = useMemo(() => computeSquadAwards(normalizedMembers), [normalizedMembers]);

  const lastMatch = matchHistory[0];

  const discordReport = useMemo(() => {
    if (!overview) return "";
    const lines = [
      `**${clubName} — Club Report**`,
      `Recent form (last ${overview.played}): ${overview.wins}W ${overview.draws}D ${overview.losses}L | GF ${overview.goalsFor} – GA ${overview.goalsAgainst}`,
    ];
    if (overview.division) lines.push(`Division: ${overview.division}`);
    if (overview.skillRating !== null && overview.skillRating !== undefined) {
      lines.push(`Skill rating: ${overview.skillRating}`);
    }
    if (lastMatch) {
      lines.push(
        `Last result: vs ${lastMatch.opponentName} ${lastMatch.goalsFor}-${lastMatch.goalsAgainst} (${lastMatch.result})`
      );
    }
    if (mvpRanking[0]) {
      lines.push(`👑 MVP: ${mvpRanking[0].name} (score ${mvpRanking[0].mvpScore.toFixed(1)})`);
    }
    return lines.join("\n");
  }, [overview, clubName, lastMatch, mvpRanking]);

  return (
    <>
      <NavBar theme={theme} onToggleTheme={toggleTheme} />

      <main className="flex-1 bg-club-surface-light dark:bg-club-black">
        <ClubHeader
          query={query}
          onSearch={runSearch}
          loading={loading}
          error={error}
          overview={overview}
          form={matchHistory.map((m) => m.result)}
          clubName={clubName}
          clubId={clubId}
        />

        {bannerNote && (
          <div className="mx-auto max-w-6xl px-4 pt-6">
            <StatusBanner tone="warn">{bannerNote}</StatusBanner>
          </div>
        )}

        {!error && (
          <>
            <SeasonStats stats={overallStats} loading={loading} currentDivision={overview?.division} />
            <div id="community" className="grid grid-cols-1 lg:grid-cols-[2fr_1fr]">
              <HarareTimes />
              <SocialFeed clubId={clubId} clubName={clubName} />
            </div>
            <Leaderboard members={normalizedMembers} loading={loading} clubName={clubName} />
            <MatchReports matches={matchHistory} loading={loading} clubName={clubName} clubId={clubId} />
            <FormTracker matches={matchHistory} allMatches={allMatchHistory} loading={loading} />
            <MvpCard ranking={mvpRanking} loading={loading} clubName={clubName} clubId={clubId} />
            <SquadAwards awards={squadAwards} loading={loading} clubName={clubName} />
            <TrophyRoom clubName={clubName} />
            <HeadToHead members={normalizedMembers} />
            <CarryMeter members={normalizedMembers} loading={loading} />

            <section className="py-12">
              <div className="mx-auto max-w-6xl px-4">
                <DiscordShare reportText={discordReport} />
              </div>
            </section>
          </>
        )}

        <footer className="border-t border-club-black/10 dark:border-club-white/10 py-8 text-center text-xs text-club-black/40 dark:text-club-white/40">
          Built for the Harare Pro Clubs community · Data from EA Sports FC Pro Clubs API · Not affiliated with EA
        </footer>
      </main>
    </>
  );
}
