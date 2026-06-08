import { generateEdition } from "../../../lib/newsroomGenerator";

export async function POST(request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "The Harare Times newsroom is unavailable — the club hasn't configured an Anthropic API key yet." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const briefs = Array.isArray(body?.briefs)
    ? body.briefs.filter((b) => b && b.id && b.category && b.facts)
    : [];
  if (!body?.clubName || briefs.length === 0) {
    return Response.json(
      { error: "Nothing newsworthy to report on yet — check back after the next match." },
      { status: 400 }
    );
  }

  try {
    const articles = await generateEdition(body.clubName, briefs);
    return Response.json({ articles, publishedAt: Date.now() });
  } catch {
    return Response.json(
      { error: "The presses have jammed in the back office — try publishing again shortly." },
      { status: 502 }
    );
  }
}
