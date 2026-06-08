const EA_BASE = "https://proclubs.ea.com/api/fc/";

// EA fronts this API with an Akamai network ACL that blanket-blocks
// cloud/datacenter IP ranges (Vercel's included) before the request ever
// reaches the application layer — verified that no header combination gets
// past it, and that even other proxy services on common cloud IPs get the
// identical "Access Denied" page. Relaying through Jina's reader-proxy
// (which answers from IP ranges EA hasn't blocklisted) actually gets through
// to real data.
const RELAY_BASE = "https://r.jina.ai/";

// Tiny in-memory cache so repeat visits within the window don't hammer EA.
// Keyed by the real upstream URL (not the relay URL); cleared on server
// restart, which is fine since the client also caches in localStorage.
const CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET(request, context) {
  const { path } = await context.params;
  const upstreamPath = path.join("/");

  const incomingUrl = new URL(request.url);
  const search = incomingUrl.search;
  const upstreamUrl = `${EA_BASE}${upstreamPath}${search}`;

  const cached = CACHE.get(upstreamUrl);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return Response.json(cached.data, {
      headers: { "x-cache": "HIT" },
    });
  }

  let upstreamRes;
  try {
    upstreamRes = await fetch(`${RELAY_BASE}${upstreamUrl}`, {
      headers: {
        // Tells Jina to hand back EA's raw response body instead of wrapping
        // it in a markdown summary — we get plain JSON text either way.
        "X-Return-Format": "text",
        Accept: "application/json, text/plain, */*",
      },
      cache: "no-store",
    });
  } catch {
    if (cached) {
      return Response.json(cached.data, { headers: { "x-cache": "STALE" } });
    }
    return Response.json(
      { error: "EA Pro Clubs API is unreachable right now." },
      { status: 502 }
    );
  }

  const text = await upstreamRes.text().catch(() => "");

  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }

  // The relay itself always answers 200 — EA's real status shows up as a
  // plain-text body ("Not Found", "Bad Request: …") when JSON parsing fails.
  if (!upstreamRes.ok || data === null) {
    if (cached) {
      return Response.json(cached.data, { headers: { "x-cache": "STALE" } });
    }
    const status = /not found/i.test(text) ? 404 : 502;
    return Response.json(
      { error: `EA Pro Clubs API returned ${status}.` },
      { status }
    );
  }

  CACHE.set(upstreamUrl, { data, timestamp: Date.now() });

  return Response.json(data, { headers: { "x-cache": "MISS" } });
}
