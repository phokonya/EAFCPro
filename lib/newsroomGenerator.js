// Server-only. Shared generation logic for The Harare Times and The Stands.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

export function buildNewsroomPrompt(clubName, briefs) {
  const briefBlock = briefs
    .map(
      (b, i) =>
        `${i + 1}. id="${b.id}" | category="${b.category}" | angle: ${b.angle}\n   facts: ${JSON.stringify(b.facts)}`
    )
    .join("\n");

  return `You are the AI sports desk for "The Harare Times" — a professional football news outlet covering the EA FC Pro Clubs side ${clubName}, written in the energetic, vivid style of ESPN, Sky Sports and BBC Sport match coverage.

Below is today's list of story briefs. Each brief gives you an angle and the FACTS behind it — these facts are the only real data you have; never contradict them, never invent extra results, scorelines, players or stats. You MAY invent colour: press-conference quotes, atmosphere, reactions, nicknames — anything that makes the prose feel alive, as long as it doesn't contradict the facts.

STORY BRIEFS:
${briefBlock}

Write exactly one full article per brief. Respond with ONLY a raw JSON array (no markdown, no commentary, no code fences) where each element has this exact shape:
{"id": "<brief id, copied exactly>", "headline": "punchy news headline, max ~14 words", "summary": "a one-to-two sentence teaser/dek for an article card, max 220 characters", "body": ["paragraph 1", "paragraph 2", "paragraph 3"], "quotes": [{"speaker": "a believable fictional name", "role": "e.g. Manager, or the player's own name as 'Player', or Club captain", "quote": "a short, punchy, in-character quote, 1-2 sentences"}], "imagePrompt": "vivid Stable Diffusion prompt for a hero image that matches this article's mood and content"}

Rules:
- "body" should be 2-4 short paragraphs of vivid sports-news prose — no bullet points, no markdown, no headers.
- Include 1-2 "quotes" per article wherever it'd feel natural for real sports journalism (post-match reaction pieces should always carry at least one).
- Vary your headline styles and your fictional quote-givers across the edition so it doesn't read repetitively.
- The "BREAKING NEWS" category brief is this edition's lead story — give it the most dramatic, splash-style headline and write it with extra urgency.
- For "TRANSFER NEWS" articles, write in the style of Fabrizio Romano: open the first body paragraph with "Here we go! ✅" for signings or "It's done. 🔴" for departures. Use short punchy sentences. For signings: mention personal terms agreed, contract done, player excited to join. For departures/releases: be respectful but direct — "end of an era", "squad needs moving on". The headline must feel like a Romano tweet — under 12 words, factual, electric.`;
}

export function parseEdition(text, briefs) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

  let parsed = null;
  try {
    const candidate = JSON.parse(cleaned);
    if (Array.isArray(candidate)) parsed = candidate;
  } catch {
    // fall through to per-brief fallback
  }

  return briefs.map((brief, i) => {
    const raw = (parsed && (parsed.find((a) => a?.id === brief.id) || parsed[i])) || {};
    return normalizeArticle(raw, brief);
  });
}

function normalizeArticle(raw, brief) {
  const body =
    Array.isArray(raw.body) && raw.body.length && raw.body.every((p) => typeof p === "string")
      ? raw.body
      : [brief.angle];

  const quotes = Array.isArray(raw.quotes)
    ? raw.quotes
        .filter((q) => q && typeof q.quote === "string" && q.quote.trim())
        .map((q) => ({
          speaker: typeof q.speaker === "string" && q.speaker.trim() ? q.speaker.trim() : "Club insider",
          role: typeof q.role === "string" ? q.role.trim() : "",
          quote: q.quote.trim(),
        }))
    : [];

  return {
    id: brief.id,
    category: brief.category,
    featured: !!brief.featured,
    headline: typeof raw.headline === "string" && raw.headline.trim() ? raw.headline.trim() : brief.angle,
    summary: typeof raw.summary === "string" && raw.summary.trim() ? raw.summary.trim() : brief.angle,
    body,
    quotes,
    imagePrompt: typeof raw.imagePrompt === "string" && raw.imagePrompt.trim() ? raw.imagePrompt.trim() : null,
  };
}

export async function generateEdition(clubName, briefs) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Anthropic API key not configured.");

  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 2000,
    messages: [{ role: "user", content: buildNewsroomPrompt(clubName, briefs) }],
  });

  const text = message.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();

  return parseEdition(text, briefs);
}

// ---------------------------------------------------------------------------
// Fan reactions — AI-generated social-media-style banter for "The Stands"
// ---------------------------------------------------------------------------

function buildFanReactionsPrompt(clubName, matchHistory, members) {
  const recent = matchHistory.slice(0, 5);

  // Per-match breakdown with full squad data so AI only references real participants
  const matchBlocks = recent.map((m, i) => {
    const label = i === 0 ? "⭐ MOST RECENT MATCH" : `Match ${i + 1} ago`;
    const outcome = m.result === "W" ? "WIN" : m.result === "L" ? "LOSS" : "DRAW";

    const sortedPlayers = [...m.players].sort((a, b) => b.rating - a.rating);
    const playerLines = sortedPlayers.map((p) => {
      const goals   = p.goals   > 0 ? ` ${p.goals}G`   : "";
      const assists = p.assists > 0 ? ` ${p.assists}A`  : "";
      const rc      = p.redCards > 0 ? " [RED CARD]"    : "";
      const motm    = p.motm ? " ★MOTM" : "";
      return `    ${p.rating.toFixed(1)} ${p.name} (${p.position})${goals}${assists}${rc}${motm}`;
    });

    return [
      `${label}: ${clubName} ${m.goalsFor}–${m.goalsAgainst} vs ${m.opponentName} — ${outcome}`,
      `  Players who appeared (rating, goals, assists):`,
      ...playerLines,
    ].join("\n");
  });

  const form = recent.map((m) => m.result).join("");

  // Season-wide context from member stats (only players with actual games)
  const active = members.filter((m) => m.matches > 0);
  const topScorer = [...active].sort((a, b) => b.goals - a.goals)[0];
  const topRated  = [...active].sort((a, b) => b.rating - a.rating)[0];
  const lowRated  = active.filter((m) => m.matches >= 3).sort((a, b) => a.rating - b.rating)[0];

  const seasonLines = [
    form                && `Season form: ${form}`,
    topScorer?.goals > 0 && `Top scorer this season: ${topScorer.name} — ${topScorer.goals} goals in ${topScorer.matches} games`,
    topRated             && `Best avg rating: ${topRated.name} — ${Number(topRated.rating).toFixed(1)} over ${topRated.matches} games`,
    lowRated && lowRated.name !== topRated?.name
                         && `Struggling: ${lowRated.name} — ${Number(lowRated.rating).toFixed(1)} avg (${lowRated.matches} games)`,
  ].filter(Boolean);

  return `You are generating fictional social-media fan reactions for the EA FC Pro Clubs side "${clubName}". Think post-match WhatsApp group chat + Reddit match thread — supporters celebrating wins, grieving losses, roasting underperformers, hyping standouts, debating tactics.

CRITICAL RULE: You may ONLY reference players who appear in the lineup lists below for each specific match. Do NOT invent players, do NOT mention a player in the context of a match they did not appear in.

RECENT MATCH DATA (exact facts — do not invent anything):
${matchBlocks.join("\n\n")}

SEASON CONTEXT:
${seasonLines.map((l) => `  ${l}`).join("\n")}

Generate exactly 14 fan posts. Distribution:
- At least 6 posts react to the MOST RECENT match (reference the scoreline, specific player ratings, goals, or performances from that lineup)
- Remaining posts spread across the other 4 matches
- Mix tones: raw result reaction, player roast (banter — e.g. "that 5.8 was criminal"), player hype, tactical opinion, funny one-liner
- At least 2 posts call out the lowest-rated player in the most recent match
- At least 2 posts hype the MOTM or top-rated player

Respond with ONLY a raw JSON array (no markdown, no code fences):
[{"name":"FanName","message":"post text, casual social media style, max 200 chars, emoji fine","hoursAgo":1}]

Rules:
- No profanity, slurs, or genuine cruelty — friendly football banter only
- Use realistic Zimbabwean/African first-and-last names — NO gaming handles, underscores, or numbers. Examples: "Tatenda Moyo", "Chiedza Ncube", "Farai Dube", "Simba Murwira", "Nyasha Banda", "Takudzwa Mhondoro", "Rutendo Zimuto", "Kudzai Makoni", "Tafadzwa Madzimure", "Munashe Chikomo", "Rudo Sithole", "Tinotenda Musekiwa"
- Most recent match reactions: hoursAgo 0.1–6; older match reactions: 6–48
- Short punchy messages — social media style, not essays
- Reference actual ratings when roasting/praising: "dropped a 5.8 and had the nerve to celebrate", "7.9 and two assists, carry harder bro 💪"`;
}

// Variant that derives context from already-generated articles (no EA re-fetch needed).
export async function generateFanReactionsFromArticles(clubName, articles) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return [];

  const digest = articles
    .slice(0, 6)
    .map((a) => `- [${a.category}] ${a.headline}: ${a.summary}`)
    .join("\n");

  const prompt = `You are generating fictional social-media fan reactions for the EA FC Pro Clubs side "${clubName}".

TODAY'S HEADLINES:
${digest}

Generate exactly 14 fan posts for a club fan message board / WhatsApp group. Mix tones: reacting to match result, roasting underperformers (banter only), hyping star players, tactical hot takes, funny one-liners. At least 2 posts should be banter/roasts and at least 2 should be hype.

Respond with ONLY a raw JSON array (no markdown, no code fences):
[{"name":"FanName","message":"post text, casual social media style, max 200 chars, emoji fine","hoursAgo":1}]

Rules:
- No profanity or cruelty — friendly football banter only
- Use realistic Zimbabwean/African first-and-last names only — NO gaming handles, underscores, or numbers. Examples: "Tatenda Moyo", "Chiedza Ncube", "Farai Dube", "Simba Murwira", "Nyasha Banda"
- Vary hoursAgo from 0.1 to 20 so the feed looks organic
- Short punchy messages — social media style`;

  try {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });
    const text = message.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((r, i) => ({
        id: `fan-${i}`,
        name: typeof r.name === "string" && r.name.trim() ? r.name.trim() : "Anonymous Fan",
        message: typeof r.message === "string" ? r.message.trim() : "",
        timestamp: Date.now() - Math.max(0.1, Number(r.hoursAgo) || 1) * 3_600_000,
      }))
      .filter((r) => r.message);
  } catch {
    return [];
  }
}

export async function generateFanReactions(clubName, matchHistory, members) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return [];

  try {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: buildFanReactionsPrompt(clubName, matchHistory, members) }],
    });

    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((r, i) => ({
        id: `fan-${i}`,
        name: typeof r.name === "string" && r.name.trim() ? r.name.trim() : "Anonymous Fan",
        message: typeof r.message === "string" ? r.message.trim() : "",
        timestamp: Date.now() - Math.max(0.1, Number(r.hoursAgo) || 1) * 3_600_000,
      }))
      .filter((r) => r.message);
  } catch {
    return [];
  }
}
