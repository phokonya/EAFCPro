// All EA Pro Clubs API access goes through our /api/ea proxy (avoids CORS and
// lets us add a Referer header). Responses are cached client-side in
// localStorage for 5 minutes so repeat visits / section switches are instant.

const PROXY_BASE = "/api/ea/";
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_PREFIX = "harare-fc:ea:";

function readCache(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { timestamp, data } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {
    // localStorage full or unavailable — fail silently, cache is best-effort
  }
}

function readStaleCache(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw).data;
  } catch {
    return null;
  }
}

async function fetchWithCache(path, params) {
  const search = new URLSearchParams({ platform: "common-gen5", ...params });
  const cacheKey = `${path}?${search.toString()}`;

  const cached = readCache(cacheKey);
  if (cached !== null) return cached;

  const res = await fetch(`${PROXY_BASE}${path}?${search.toString()}`);

  if (!res.ok) {
    const stale = readStaleCache(cacheKey);
    if (stale !== null) return stale;
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }

  const data = await res.json();
  writeCache(cacheKey, data);
  return data;
}

// EA retired the public clubs/search-by-name endpoint — the gateway now
// 404s on every variant of it we tried (path, casing, param names). Lookup
// by numeric club ID via clubs/info is the only search-adjacent path left,
// so we resolve names through a small directory of known clubs.
const KNOWN_CLUBS = {
  harare: 6493883,
};

export async function searchClubs(clubName) {
  const clubId = KNOWN_CLUBS[clubName.trim().toLowerCase()];
  if (!clubId) return [];

  const info = await getClubInfo(clubId);
  const record = pickClubInfo(info, clubId);
  return record ? [{ ...record, clubId, name: record.name || clubName }] : [];
}

export function getClubInfo(clubId) {
  return fetchWithCache("clubs/info", { clubIds: clubId });
}

export function getClubOverallStats(clubId) {
  return fetchWithCache("clubs/overallStats", { clubIds: clubId });
}

export function getLeagueMatches(clubId) {
  return fetchWithCache("clubs/matches", { matchType: "leagueMatch", clubIds: clubId });
}

// Fetch the full stored match history from our DB (also syncs latest EA data)
export async function getStoredMatches(clubId) {
  const res = await fetch(`/api/matches?clubId=${clubId}`);
  if (!res.ok) throw new Error(`matches API ${res.status}`);
  const body = await res.json();

  // Surface sync diagnostics so problems are visible in the browser console
  if (body._sync) {
    const s = body._sync;
    if (s.eaError)  console.warn("[matches] EA sync error:", s.eaError);
    if (s.dbError)  console.error("[matches] DB error:", s.dbError);
    if (s._tableSetup) console.error("[matches] Table missing. SQL to run:\n", s._tableSetup);
    console.info(`[matches] EA fetched: ${s.eaFetched}, upserted: ${s.upserted}, DB total: ${s.dbTotal}`);
  }

  return body.matches || [];
}

export function getPlayoffMatches(clubId) {
  return fetchWithCache("clubs/matches", { matchType: "playoffMatch", clubIds: clubId });
}

// Returns the last 5 results for a given club as a string like "WWDLL" (their perspective).
export async function getClubForm(clubId) {
  if (!clubId) return null;
  const id  = String(clubId);
  const raw = await fetchWithCache("clubs/matches", { matchType: "leagueMatch", clubIds: id });
  const matches = toArray(raw).slice(0, 5);
  if (matches.length === 0) return null;
  return matches.map((m) => {
    const clubs = m.clubs || {};
    const us    = clubs[id] || {};
    const them  = Object.entries(clubs).find(([k]) => k !== id)?.[1] || {};
    const gf = num(us.goals   ?? us.score,  null);
    const ga = num(them.goals ?? them.score, null);
    if (gf === null || ga === null) return null;
    if (gf > ga)  return "W";
    if (gf < ga)  return "L";
    return "D";
  }).filter(Boolean).join("");
}

// Both members endpoints answer with `{ members: [...], positionCount: {...} }`
// rather than a bare array or id-keyed object, so we unwrap `.members` here —
// otherwise the generic toArray() helper mistakes the wrapper object for an
// id-keyed map and returns [members[], positionCount] as two bogus "players".
export async function getMemberCareerStats(clubId) {
  const data = await fetchWithCache("members/career/stats", { clubId });
  return data?.members ?? data;
}

export async function getMemberSeasonStats(clubId) {
  const data = await fetchWithCache("members/stats", { clubId });
  return data?.members ?? data;
}

// --- Normalisation helpers --------------------------------------------------
// EA's API is notorious for returning either arrays or id-keyed objects
// depending on the endpoint and how many ids you pass. These helpers coerce
// either shape into a flat array so components don't need to care.

export function toArray(maybeObjectOrArray) {
  if (!maybeObjectOrArray) return [];
  if (Array.isArray(maybeObjectOrArray)) return maybeObjectOrArray;
  if (typeof maybeObjectOrArray === "object") return Object.values(maybeObjectOrArray);
  return [];
}

export function pickClubInfo(infoResponse, clubId) {
  if (!infoResponse) return null;
  if (infoResponse[clubId]) return infoResponse[clubId];
  const values = toArray(infoResponse);
  return values[0] || null;
}

export function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

// ── Club crest / kit images ───────────────────────────────────────────────
const EA_CDN  = "https://eafc24.content.easports.com/fifa/fltOnlineAssets";
const EA_GUID = "24B23FDE-7835-41C2-87A2-F453DFDB2E82";

export function getCrestUrl(clubId, size = 256) {
  const px = size <= 64 ? 64 : size <= 128 ? 128 : 256;
  return `${EA_CDN}/${EA_GUID}/2024/fcweb/crests/${px}x${px}/l${clubId}.png`;
}

export function getKitUrl(clubId, kitType = "home") {
  return `${EA_CDN}/${EA_GUID}/2024/fcweb/kits/${kitType}/l${clubId}_${kitType}.png`;
}
