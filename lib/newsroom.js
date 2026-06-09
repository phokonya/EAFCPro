// Builds "story briefs" — factual angles drawn straight from the club's live
// stats — which the AI sports desk then turns into full Harare Times articles.
// Keeping the facts deterministic (and separate from the AI call) means every
// headline is traceable to a real number, and milestones are framed as
// standing records ("has scored N for the club") rather than claims about
// *when* a landmark fell — EA's API gives us no match-by-match history to
// know that, so we never pretend otherwise.

export const NEWS_CATEGORIES = {
  MATCH_REPORT: "MATCH REPORT",
  TRANSFER_NEWS: "TRANSFER NEWS",
  TOP_SCORER: "TOP SCORER UPDATE",
  PLAYER_OF_THE_WEEK: "PLAYER OF THE WEEK",
  FORM_REPORT: "FORM REPORT",
  MILESTONE: "MILESTONE",
  BREAKING_NEWS: "BREAKING NEWS",
};

const GOAL_LANDMARKS = [100, 50, 25, 10];
const ASSIST_LANDMARKS = [50, 25, 10];
const APPEARANCE_LANDMARKS = [100, 50];

function landmarkFor(value, landmarks) {
  return landmarks.find((l) => value >= l) || null;
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function buildNewsroomBriefs({ clubName, matchHistory, members, mvpRanking, hotAndCold, transfers }) {
  const briefs = [];
  const lastMatch = matchHistory?.[0];

  // --- Match report ---------------------------------------------------------
  if (lastMatch) {
    const scorers = lastMatch.players.filter((p) => p.goals > 0).map((p) => `${p.name} (${p.goals})`);
    const assisters = lastMatch.players.filter((p) => p.assists > 0).map((p) => `${p.name} (${p.assists})`);
    briefs.push({
      id: "match-report",
      category: NEWS_CATEGORIES.MATCH_REPORT,
      angle: `${clubName} ${lastMatch.result === "W" ? "beat" : lastMatch.result === "L" ? "lose to" : "draw with"} ${lastMatch.opponentName} ${lastMatch.goalsFor}-${lastMatch.goalsAgainst}`,
      facts: {
        clubName,
        opponent: lastMatch.opponentName,
        scoreFor: lastMatch.goalsFor,
        scoreAgainst: lastMatch.goalsAgainst,
        result: lastMatch.result === "W" ? "win" : lastMatch.result === "L" ? "loss" : "draw",
        scorers,
        assisters,
        topPerformer: lastMatch.topPerformer
          ? { name: lastMatch.topPerformer.name, rating: lastMatch.topPerformer.rating, motm: !!lastMatch.topPerformer.motm }
          : null,
        recentResultsSequence: matchHistory.slice(0, 5).map((m) => m.result).join(""),
      },
    });
  }

  // --- Top scorer race -------------------------------------------------------
  const byGoals = [...(members || [])].filter((m) => m.goals > 0).sort((a, b) => b.goals - a.goals);
  if (byGoals.length > 0) {
    const [leader, second] = byGoals;
    briefs.push({
      id: "top-scorer",
      category: NEWS_CATEGORIES.TOP_SCORER,
      angle:
        second && second.goals === leader.goals
          ? `${leader.name} and ${second.name} are level at the top of the goalscoring charts`
          : `${leader.name} leads the race for the club's golden boot`,
      facts: {
        clubName,
        leader: { name: leader.name, position: leader.position, goals: leader.goals, matches: leader.matches },
        second: second ? { name: second.name, goals: second.goals } : null,
        gapToSecond: second ? leader.goals - second.goals : null,
      },
    });
  }

  // --- Playmaker spotlight (assists) -----------------------------------------
  const byAssists = [...(members || [])].filter((m) => m.assists > 0).sort((a, b) => b.assists - a.assists);
  if (byAssists.length > 0) {
    const [leader, second] = byAssists;
    briefs.push({
      id: "playmaker",
      category: NEWS_CATEGORIES.FORM_REPORT,
      angle: `${leader.name} continues to run the midfield as the club's chief creator`,
      facts: {
        clubName,
        leader: { name: leader.name, position: leader.position, assists: leader.assists, matches: leader.matches },
        second: second ? { name: second.name, assists: second.assists } : null,
      },
    });
  }

  // --- Player of the week (recent-form MVP) ----------------------------------
  const mvp = mvpRanking?.[0];
  if (mvp) {
    briefs.push({
      id: "potw",
      category: NEWS_CATEGORIES.PLAYER_OF_THE_WEEK,
      angle: `${mvp.name} named Harare Times Player of the Week on current form`,
      facts: {
        clubName,
        name: mvp.name,
        position: mvp.position,
        appearancesConsidered: mvp.appearances,
        goals: mvp.goals,
        assists: mvp.assists,
        motmAwards: mvp.motm,
        avgRating: Number(mvp.avgRating.toFixed(2)),
      },
    });
  }

  // --- Form report (a hot performer not already the headline MVP) ------------
  const hotPick = (hotAndCold?.hot || []).find((p) => p.name !== mvp?.name);
  if (hotPick) {
    briefs.push({
      id: "form-report",
      category: NEWS_CATEGORIES.FORM_REPORT,
      angle: `${hotPick.name} is the form player nobody saw coming`,
      facts: {
        clubName,
        name: hotPick.name,
        position: hotPick.position,
        appearancesConsidered: hotPick.appearances,
        avgRating: Number(hotPick.avgRating.toFixed(2)),
        goals: hotPick.goals,
        assists: hotPick.assists,
      },
    });
  }

  // --- Milestone (the squad's most senior standing landmark) -----------------
  const landmarkHits = [];
  for (const m of members || []) {
    const goalLandmark = landmarkFor(m.goals, GOAL_LANDMARKS);
    const assistLandmark = landmarkFor(m.assists, ASSIST_LANDMARKS);
    const appearanceLandmark = landmarkFor(m.matches, APPEARANCE_LANDMARKS);
    if (goalLandmark) landmarkHits.push({ name: m.name, position: m.position, type: "career goals", value: m.goals, landmark: goalLandmark });
    else if (assistLandmark) landmarkHits.push({ name: m.name, position: m.position, type: "career assists", value: m.assists, landmark: assistLandmark });
    else if (appearanceLandmark) landmarkHits.push({ name: m.name, position: m.position, type: "club appearances", value: m.matches, landmark: appearanceLandmark });
  }
  landmarkHits.sort((a, b) => b.landmark - a.landmark || b.value - a.value);
  if (landmarkHits[0]) {
    const ms = landmarkHits[0];
    briefs.push({
      id: "milestone",
      category: NEWS_CATEGORIES.MILESTONE,
      angle: `${ms.name} stands on ${ms.value} ${ms.type} for the club — past the ${ms.landmark} mark`,
      facts: { clubName, name: ms.name, position: ms.position, statType: ms.type, currentTotal: ms.value, landmarkPassed: ms.landmark },
    });
  }

  // --- Transfer news (manually curated — EA exposes zero transfer data) ------
  for (const t of transfers || []) {
    briefs.push({
      id: `transfer-${t.id}`,
      category: NEWS_CATEGORIES.TRANSFER_NEWS,
      angle:
        t.type === "out"
          ? `${clubName} confirm the departure of ${t.name}`
          : `${clubName} complete the signing of ${t.name}`,
      facts: {
        clubName,
        name: t.name,
        position: t.position,
        moveType: t.type === "out" ? "departure" : "signing",
        previousClub: t.fromClub || null,
        note: t.note || null,
      },
    });
  }

  // --- Pick the single lead/"breaking" story for this edition's hero ---------
  const bigMargin = (b) => b.id === "match-report" && Math.abs(num(b.facts.scoreFor) - num(b.facts.scoreAgainst)) >= 3;
  const featured =
    briefs.find((b) => b.category === NEWS_CATEGORIES.TRANSFER_NEWS) || // transfers always lead
    briefs.find((b) => b.id === "milestone") ||
    briefs.find(bigMargin) ||
    briefs.find((b) => b.id === "match-report") ||
    briefs.find((b) => b.id === "top-scorer") ||
    briefs[0];

  return briefs.map((b) =>
    b === featured ? { ...b, category: NEWS_CATEGORIES.BREAKING_NEWS, featured: true } : b
  );
}
