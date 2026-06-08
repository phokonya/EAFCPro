// Thin client for our /api/news proxy — generates a tabloid-style "Harare
// Wire" news report from the club's current stats snapshot. The API key
// (Anthropic) stays server-side; this just talks to our own route.
export async function generateClubWire({ clubName, overview, lastMatch, mvp, awards }) {
  const res = await fetch("/api/news", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      clubName,
      overview: overview
        ? {
            played: overview.played,
            wins: overview.wins,
            draws: overview.draws,
            losses: overview.losses,
            goalsFor: overview.goalsFor,
            goalsAgainst: overview.goalsAgainst,
          }
        : null,
      lastMatch: lastMatch
        ? {
            opponentName: lastMatch.opponentName,
            goalsFor: lastMatch.goalsFor,
            goalsAgainst: lastMatch.goalsAgainst,
            result: lastMatch.result,
          }
        : null,
      mvp: mvp
        ? {
            name: mvp.name,
            position: mvp.position,
            mvpScore: mvp.mvpScore,
            goals: mvp.goals,
            assists: mvp.assists,
            avgRating: mvp.avgRating,
          }
        : null,
      awards: (awards || []).map((a) => ({ title: a.title, name: a.name, blurb: a.blurb })),
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || "The Wire's AI correspondent is off sick today — try again in a bit.");
  }
  return body.article;
}

// Thin client for our /api/newsroom proxy — generates a full "Harare Times"
// edition (one article per supplied story brief) in a single AI call.
export async function generateNewsroomEdition({ clubName, briefs }) {
  const res = await fetch("/api/newsroom", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clubName, briefs }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || "The presses have jammed in the back office — try publishing again shortly.");
  }
  return { articles: body.articles, publishedAt: body.publishedAt };
}
