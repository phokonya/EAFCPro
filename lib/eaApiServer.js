// Server-only EA fetching. Tries Jina relay first (bypasses Akamai IP block),
// then falls back to the /api/ea proxy.

const EA_BASE    = "https://proclubs.ea.com/api/fc/";
const RELAY_BASE = "https://r.jina.ai/";
const KNOWN_CLUBS = { harare: 6493883 };

export function getKnownClubId(clubName) {
  return KNOWN_CLUBS[clubName.trim().toLowerCase()] ?? null;
}

function parseJinaBody(text) {
  if (!text) throw new Error("Jina returned empty body");
  let t = text.trim();
  if (t.startsWith("<")) throw new Error("Jina returned HTML (access denied or rate limited)");
  // Strip markdown code fences that Jina sometimes wraps JSON in
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  // If the text doesn't start with [ or {, try to extract embedded JSON
  if (!t.startsWith("[") && !t.startsWith("{")) {
    const m = t.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if (!m) throw new Error(`Jina returned non-JSON text: ${t.slice(0, 120)}`);
    t = m[1];
  }
  return JSON.parse(t);
}

async function fetchViaJina(path, search) {
  const upstreamUrl = `${EA_BASE}${path}?${search}`;
  const res = await fetch(`${RELAY_BASE}${upstreamUrl}`, {
    headers: { "X-Return-Format": "text", Accept: "application/json, text/plain, */*" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  return parseJinaBody(text);
}

async function fetchViaProxy(path, search) {
  const base = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";
  const url = `${base}/api/ea/${path}?${search}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Proxy ${res.status}`);
  const data = await res.json();
  if (data?.error) throw new Error(`Proxy error: ${data.error}`);
  return data;
}

async function fetchEA(path, params) {
  const search = new URLSearchParams({ platform: "common-gen5", ...params }).toString();
  try {
    return await fetchViaJina(path, search);
  } catch (jinaErr) {
    try {
      return await fetchViaProxy(path, search);
    } catch (proxyErr) {
      throw new Error(`Jina: ${jinaErr.message} | Proxy: ${proxyErr.message}`);
    }
  }
}

export async function getLeagueMatchesServer(clubId) {
  return fetchEA("clubs/matches", { matchType: "leagueMatch", clubIds: clubId });
}

export async function getMemberSeasonStatsServer(clubId) {
  const data = await fetchEA("members/stats", { clubId });
  return data?.members ?? data;
}
