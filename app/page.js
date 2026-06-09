"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NavBar from "../components/NavBar";
import ClubHeader from "../components/ClubHeader";
import Leaderboard from "../components/Leaderboard";
import MatchReports from "../components/MatchReports";
import FormTracker from "../components/FormTracker";
import MvpCard from "../components/MvpCard";
import SquadAwards from "../components/SquadAwards";
import ClubWire from "../components/ClubWire";
import HeadToHead from "../components/HeadToHead";
import CarryMeter from "../components/CarryMeter";
import TrophyRoom from "../components/TrophyRoom";
import HarareTimes from "../components/HarareTimes";
import SocialFeed from "../components/SocialFeed";
import DiscordShare from "../components/DiscordShare";
import { StatusBanner } from "../components/ui";
import { useTheme } from "../lib/useTheme";
import {
  searchClubs,
  getClubInfo,
  getLeagueMatches,
  getMemberSeasonStats,
  toArray,
} from "../lib/eaApi";
import {
  buildMatchHistory,
  computeMvpRanking,
  computeSquadAwards,
  normalizeClubOverview,
  normalizeMember,
} from "../lib/stats";

const DEFAULT_CLUB_NAME = "Harare";

export default function DashboardPage() {
  const { theme, toggleTheme } = useTheme();

  const [query, setQuery] = useState(DEFAULT_CLUB_NAME);
  const [club, setClub] = useState(null); // { clubId, name }
  const [overview, setOverview] = useState(null);
  const [rawMatches, setRawMatches] = useState([]);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bannerNote, setBannerNote] = useState(null);

  const runSearch = useCallback(async (name) => {
    setLoading(true);
    setError(null);
    setBannerNote(null);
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

      const [infoRes, matchesRes, membersRes] = await Promise.allSettled([
        getClubInfo(clubId),
        getLeagueMatches(clubId),
        getMemberSeasonStats(clubId),
      ]);

      const matches = matchesRes.status === "fulfilled" ? toArray(matchesRes.value) : [];

      // EA retired the seasonal-stats endpoint that used to supply the club's
      // record, so we derive wins/draws/losses/goals directly from its recent
      // league matches instead — a "current form" record rather than a
      // full-season one, but it's real data and arguably more relevant here.
      const recentMatches = clubId ? buildMatchHistory(matches, clubId, matches.length) : [];
      const record = recentMatches.reduce(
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

      setRawMatches(matches);
      setMembers(membersRes.status === "fulfilled" ? toArray(membersRes.value) : []);

      const anyFailed = [infoRes, matchesRes, membersRes].some((r) => r.status === "rejected");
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

  const clubName = club?.name || query;
  const clubId = club?.clubId;

  const matchHistory = useMemo(
    () => (clubId ? buildMatchHistory(rawMatches, clubId, 10) : []),
    [rawMatches, clubId]
  );

  const normalizedMembers = useMemo(() => members.map(normalizeMember), [members]);

  const mvpRanking = useMemo(() => computeMvpRanking(matchHistory), [matchHistory]);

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
            <div id="community" className="grid grid-cols-1 lg:grid-cols-[2fr_1fr]">
              <HarareTimes />
              <SocialFeed clubId={clubId} clubName={clubName} />
            </div>
            <Leaderboard members={normalizedMembers} loading={loading} clubName={clubName} />
            <MatchReports matches={matchHistory} loading={loading} clubName={clubName} clubId={clubId} />
            <FormTracker matches={matchHistory} loading={loading} />
            <MvpCard ranking={mvpRanking} loading={loading} clubName={clubName} clubId={clubId} />
            <SquadAwards awards={squadAwards} loading={loading} clubName={clubName} />
            <TrophyRoom clubName={clubName} />
            <ClubWire
              clubName={clubName}
              overview={overview}
              lastMatch={lastMatch}
              mvp={mvpRanking[0]}
              awards={squadAwards}
              ready={!loading && !!overview}
            />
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
