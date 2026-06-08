import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

function buildPrompt({ clubName, overview, lastMatch, mvp, awards }) {
  const lines = [`Club: ${clubName}`];

  if (overview) {
    lines.push(
      `Recent form (last ${overview.played} league games): ${overview.wins}W ${overview.draws}D ${overview.losses}L, scored ${overview.goalsFor} conceded ${overview.goalsAgainst}.`
    );
  }
  if (lastMatch) {
    lines.push(
      `Most recent result: ${clubName} ${lastMatch.goalsFor}-${lastMatch.goalsAgainst} ${lastMatch.opponentName} (${lastMatch.result === "W" ? "win" : lastMatch.result === "L" ? "loss" : "draw"}).`
    );
  }
  if (mvp) {
    lines.push(`Form player over the last few games: ${mvp.name} (${mvp.position}), MVP score ${mvp.mvpScore.toFixed(1)}, ${mvp.goals} goals, ${mvp.assists} assists, avg rating ${mvp.avgRating.toFixed(2)}.`);
  }
  if (awards?.length) {
    lines.push("Squad superlatives this season:");
    for (const a of awards) lines.push(`- ${a.title}: ${a.name} (${a.blurb})`);
  }

  return `You are a tabloid back-page sports journalist covering amateur EA FC Pro Clubs football for a satirical fan publication called "The Harare Wire". Write a short, punchy news-style report about ${clubName}'s recent form using ONLY the facts below — be savage but affectionate, dramatic and quotable like a back-page headline writer, never cruel about anything outside the stats, and don't invent results or players that aren't listed.

${lines.join("\n")}

Respond with ONLY raw JSON in this exact shape (no markdown, no commentary, no code fences):
{"headline": "punchy tabloid headline, max ~12 words", "byline": "a short fictional 'by [AI persona name], The Harare Wire' credit line", "body": ["paragraph 1", "paragraph 2", "paragraph 3"]}
Each body paragraph should be 1-3 sentences, written like real sports-news prose (not bullet points).`;
}

export async function POST(request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "The Wire is unavailable — the club hasn't configured an Anthropic API key yet." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  if (!body?.clubName) {
    return Response.json({ error: "No club data supplied." }, { status: 400 });
  }

  const client = new Anthropic({ apiKey });

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: buildPrompt(body) }],
    });

    const text = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();

    const article = parseArticle(text, body.clubName);
    return Response.json({ article });
  } catch {
    return Response.json(
      { error: "The Wire's AI correspondent is off sick today — try again in a bit." },
      { status: 502 }
    );
  }
}

function parseArticle(text, clubName) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (
      parsed &&
      typeof parsed.headline === "string" &&
      typeof parsed.byline === "string" &&
      Array.isArray(parsed.body) &&
      parsed.body.every((p) => typeof p === "string")
    ) {
      return parsed;
    }
  } catch {
    // fall through to plain-text fallback below
  }

  const paragraphs = cleaned.split(/\n+/).filter(Boolean);
  return {
    headline: paragraphs[0] || `${clubName} make headlines again`,
    byline: "By the AI Sports Desk, The Harare Wire",
    body: paragraphs.slice(1).length ? paragraphs.slice(1) : [cleaned],
  };
}
