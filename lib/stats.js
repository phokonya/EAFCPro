// Derived-stat helpers shared across the dashboard. EA's API is famously
// inconsistent about field naming/casing/types between endpoints (numbers
// often arrive as strings, "man of the match" has at least three spellings),
// so everything here normalises defensively.

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function firstDefined(...values) {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

export function normalizeMember(raw) {
  const passesMade = num(firstDefined(raw.passesmade, raw.passesMade, raw.passMade));
  const passAttempts = num(firstDefined(raw.passattempts, raw.passAttempts, raw.passesAttempted));
  const tacklesMade = num(firstDefined(raw.tacklesmade, raw.tacklesMade));
  const tackleAttempts = num(firstDefined(raw.tackleattempts, raw.tackleAttempts));
  const matches = num(firstDefined(raw.gamesPlayed, raw.gamesplayed, raw.matchesPlayed));
  const wins = num(raw.wins);

  // The season-stats payload ships ready-made accuracy percentages but not
  // the underlying attempt counts (those only exist on per-match payloads),
  // so prefer EA's own rate fields and fall back to the computed ratio —
  // otherwise these always read 0 here.
  const passAccuracy = firstDefined(raw.passSuccessRate, raw.passSuccessrate) !== undefined
    ? num(raw.passSuccessRate ?? raw.passSuccessrate)
    : passAttempts > 0 ? (passesMade / passAttempts) * 100 : 0;
  const tackleSuccess = firstDefined(raw.tackleSuccessRate, raw.tackleSuccessrate) !== undefined
    ? num(raw.tackleSuccessRate ?? raw.tackleSuccessrate)
    : tackleAttempts > 0 ? (tacklesMade / tackleAttempts) * 100 : 0;

  return {
    id: firstDefined(raw.playerId, raw.proId, raw.personaId, raw.playername, raw.name),
    name: firstDefined(raw.playername, raw.name, "Unknown"),
    position: formatPosition(firstDefined(raw.pos, raw.position, raw.favoritePosition, "—")),
    overall: num(firstDefined(raw.proOverall, raw.proOverallStr), null),
    goals: num(raw.goals),
    assists: num(raw.assists),
    shotAccuracy: num(firstDefined(raw.shotSuccessRate, raw.shotSuccessrate)),
    cleanSheets: num(raw.cleanSheetsDef) + num(raw.cleanSheetsGK),
    passesMade,
    passAttempts,
    passAccuracy,
    tacklesMade,
    tackleAttempts,
    tackleSuccess,
    rating: num(firstDefined(raw.rating, raw.ratingAve)),
    matches,
    wins,
    losses: num(raw.losses),
    winRate: matches > 0 ? (wins / matches) * 100 : 0,
    motm: num(firstDefined(raw.manOfTheMatch, raw.man_of_the_match, raw.mom)),
    redCards: num(firstDefined(raw.redcards, raw.redCards)),
  };
}

const POSITION_LABELS = {
  goalkeeper: "GK",
  gk: "GK",
  defender: "DEF",
  def: "DEF",
  cb: "CB",
  rb: "RB",
  lb: "LB",
  midfielder: "MID",
  mid: "MID",
  cm: "CM",
  cdm: "CDM",
  cam: "CAM",
  forward: "FWD",
  fwd: "FWD",
  st: "ST",
  cf: "CF",
  rw: "RW",
  lw: "LW",
};

export function formatPosition(pos) {
  if (!pos) return "—";
  const key = String(pos).toLowerCase();
  return POSITION_LABELS[key] || String(pos).toUpperCase().slice(0, 4);
}

// --- Match helpers -----------------------------------------------------------

export function normalizeMatch(rawMatch, clubId) {
  const id = String(clubId);
  const clubsById = rawMatch.clubs || {};
  const opponentId = Object.keys(clubsById).find((k) => k !== id);
  const us = clubsById[id] || {};
  const them = (opponentId && clubsById[opponentId]) || {};

  const goalsFor = num(us.goals ?? us.score);
  const goalsAgainst = num(them.goals ?? them.score);

  let result = "D";
  if (goalsFor > goalsAgainst) result = "W";
  else if (goalsFor < goalsAgainst) result = "L";

  const players = toArray((rawMatch.players || {})[id]).map(normalizeMatchPlayer);
  const topPerformer = players.reduce(
    (best, p) => (!best || p.rating > best.rating ? p : best),
    null
  );

  return {
    matchId: rawMatch.matchId,
    timestamp: num(rawMatch.timestamp) * 1000,
    opponentName: them.details?.name || them.name || "Unknown FC",
    opponentId: opponentId ?? null,
    goalsFor,
    goalsAgainst,
    result,
    players,
    topPerformer,
  };
}

function normalizeMatchPlayer(raw) {
  const passesMade = num(firstDefined(raw.passesmade, raw.passesMade));
  const passAttempts = num(firstDefined(raw.passattempts, raw.passAttempts));
  const tacklesMade = num(firstDefined(raw.tacklesmade, raw.tacklesMade));
  const tackleAttempts = num(firstDefined(raw.tackleattempts, raw.tackleAttempts));

  return {
    name: firstDefined(raw.playername, raw.name, "Unknown"),
    position: formatPosition(firstDefined(raw.pos, raw.position)),
    goals: num(raw.goals),
    assists: num(raw.assists),
    rating: num(raw.rating),
    passesMade,
    passAttempts,
    passAccuracy: passAttempts > 0 ? (passesMade / passAttempts) * 100 : 0,
    tacklesMade,
    tackleAttempts,
    motm: firstDefined(raw.mom, raw.manOfTheMatch, raw.man_of_the_match) === "1" ||
      num(firstDefined(raw.mom, raw.manOfTheMatch, raw.man_of_the_match)) === 1,
    redCards: num(firstDefined(raw.redcards, raw.redCards)),
  };
}

export function toArray(maybeObjectOrArray) {
  if (!maybeObjectOrArray) return [];
  if (Array.isArray(maybeObjectOrArray)) return maybeObjectOrArray;
  if (typeof maybeObjectOrArray === "object") return Object.values(maybeObjectOrArray);
  return [];
}

// Most-recent-first list of normalised matches.
export function buildMatchHistory(rawMatches, clubId, limit = 10) {
  return toArray(rawMatches)
    .map((m) => normalizeMatch(m, clubId))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);
}

export function computeStreak(recentFirstResults) {
  if (recentFirstResults.length === 0) return "No recent matches";
  const current = recentFirstResults[0];
  let count = 0;
  for (const r of recentFirstResults) {
    if (r !== current) break;
    count += 1;
  }
  const label = current === "W" ? "win streak" : current === "L" ? "loss run" : "draw run";
  return `${count}${current} ${label}`;
}

// --- Recent-form aggregation (used by MVP + hot/cold) ------------------------

export function aggregateRecentPlayerStats(matchHistory, count) {
  const recent = matchHistory.slice(0, count);
  const byName = new Map();

  for (const match of recent) {
    for (const p of match.players) {
      if (!byName.has(p.name)) {
        byName.set(p.name, {
          name: p.name,
          position: p.position,
          appearances: 0,
          goals: 0,
          assists: 0,
          motm: 0,
          ratingSum: 0,
        });
      }
      const agg = byName.get(p.name);
      agg.appearances += 1;
      agg.goals += p.goals;
      agg.assists += p.assists;
      agg.motm += p.motm ? 1 : 0;
      agg.ratingSum += p.rating;
    }
  }

  return Array.from(byName.values()).map((agg) => ({
    ...agg,
    avgRating: agg.appearances > 0 ? agg.ratingSum / agg.appearances : 0,
  }));
}

export function computeMvpRanking(matchHistory) {
  const recent = aggregateRecentPlayerStats(matchHistory, 3);
  return recent
    .map((p) => ({
      ...p,
      mvpScore: p.goals * 3 + p.assists * 2 + p.avgRating * 1 + p.motm * 5,
    }))
    .sort((a, b) => b.mvpScore - a.mvpScore);
}

export function computeHotAndCold(matchHistory) {
  const recent = aggregateRecentPlayerStats(matchHistory, 3).filter((p) => p.appearances > 0);
  const hot = recent.filter((p) => p.avgRating > 7.5).sort((a, b) => b.avgRating - a.avgRating);
  const cold = recent.filter((p) => p.avgRating < 6.5).sort((a, b) => a.avgRating - b.avgRating);
  return { hot, cold };
}

// --- Carry meter --------------------------------------------------------------

export function computeCarryScores(members) {
  const withScores = members
    .filter((m) => m.matches > 0)
    .map((m) => ({
      ...m,
      carryScore: ((m.goals + m.assists) / m.matches) * m.rating,
    }));

  return withScores
    .map((m) => ({
      ...m,
      deadWeightIndex: m.carryScore > 0 ? 1 / m.carryScore : null,
    }))
    .sort((a, b) => b.carryScore - a.carryScore);
}

// --- Squad awards --------------------------------------------------------------
// Superlative-style "best of the season (so far)" cards — each award picks a
// single standout from a different stat category so the squad gets recognised
// for more than just goals. Categories with no qualifying winner (e.g. nobody
// has been sent off) are simply omitted rather than shown empty.

const AWARD_DEFINITIONS = [
  { id: "scorer", title: "Top Scorer", icon: "⚽", sortKey: "goals", blurb: (m) => `${m.goals} goal${m.goals === 1 ? "" : "s"} in ${m.matches} games`, filter: (m) => m.goals > 0 },
  { id: "playmaker", title: "Playmaker", icon: "🅰️", sortKey: "assists", blurb: (m) => `${m.assists} assist${m.assists === 1 ? "" : "s"}`, filter: (m) => m.assists > 0 },
  { id: "wall", title: "The Wall", icon: "🧱", sortKey: "cleanSheets", blurb: (m) => `${m.cleanSheets} clean sheet${m.cleanSheets === 1 ? "" : "s"}`, filter: (m) => m.cleanSheets > 0 },
  { id: "metronome", title: "Metronome", icon: "🎯", sortKey: "passAccuracy", blurb: (m) => `${m.passAccuracy.toFixed(0)}% pass accuracy`, filter: (m) => m.matches >= 3 },
  { id: "talisman", title: "Talisman", icon: "👑", sortKey: "motm", blurb: (m) => `${m.motm} Man of the Match award${m.motm === 1 ? "" : "s"}`, filter: (m) => m.motm > 0 },
  { id: "engine", title: "The Engine", icon: "🔋", sortKey: "matches", blurb: (m) => `${m.matches} appearances` },
  { id: "menace", title: "Disciplinary Case", icon: "🟥", sortKey: "redCards", blurb: (m) => `${m.redCards} red card${m.redCards === 1 ? "" : "s"}`, filter: (m) => m.redCards > 0 },
];

export function computeSquadAwards(members) {
  const eligible = members.filter((m) => m.matches > 0);

  return AWARD_DEFINITIONS.map((award) => {
    const pool = eligible.filter((m) => (award.filter ? award.filter(m) : true));
    const winner = [...pool].sort((a, b) => b[award.sortKey] - a[award.sortKey])[0];
    if (!winner) return null;
    return {
      id: award.id,
      title: award.title,
      icon: award.icon,
      name: winner.name,
      position: winner.position,
      blurb: award.blurb(winner),
    };
  }).filter(Boolean);
}

// --- Club header --------------------------------------------------------------
// EA changes field names between API revisions (and between `info` and
// `seasonalStats`), so we scan both payloads for any of the known aliases.

export function normalizeClubOverview(infoRaw, seasonalRaw) {
  const info = firstClubRecord(infoRaw) || {};
  const seasonal = firstClubRecord(seasonalRaw) || {};
  const merged = { ...info, ...seasonal };

  const wins = num(firstDefined(merged.wins, merged.gamesPlayedWon));
  const losses = num(firstDefined(merged.losses, merged.gamesPlayedLost));
  const draws = num(firstDefined(merged.ties, merged.draws, merged.gamesPlayedTied));

  return {
    name: firstDefined(merged.name, merged.clubName, "—"),
    crestId: firstDefined(merged.customKitId, merged.teamId),
    division: firstDefined(
      merged.currentDivision,
      merged.bestDivision,
      merged.division,
      null
    ),
    skillRating: firstDefined(
      merged.skillRating,
      merged.currentSkillRating,
      merged.leagueSkillRating,
      merged.rank,
      null
    ),
    wins,
    draws,
    losses,
    played: wins + draws + losses,
    goalsFor: num(firstDefined(merged.goals, merged.goalsScored)),
    goalsAgainst: num(firstDefined(merged.goalsAgainst, merged.goalsConceded)),
  };
}

function firstClubRecord(raw) {
  const arr = toArray(raw);
  return arr.length > 0 ? arr[0] : null;
}

export { num, firstDefined };
