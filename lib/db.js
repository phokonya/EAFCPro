// Supabase-backed key-value store. Drop-in replacement for @vercel/kv.
// Requires a `kv` table in your Supabase project — run this SQL once:
//
//   CREATE TABLE IF NOT EXISTS kv (
//     key        TEXT PRIMARY KEY,
//     value      JSONB NOT NULL,
//     expires_at TIMESTAMPTZ,
//     updated_at TIMESTAMPTZ DEFAULT NOW()
//   );
//   ALTER TABLE kv DISABLE ROW LEVEL SECURITY;

import { createClient } from "@supabase/supabase-js";

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  return createClient(url, key, { auth: { persistSession: false } });
}

export const db = {
  async get(key) {
    const { data, error } = await client()
      .from("kv")
      .select("value, expires_at")
      .eq("key", key)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    // Row exists but has expired — treat as missing
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      await client().from("kv").delete().eq("key", key).catch(() => {});
      return null;
    }

    return data.value;
  },

  // options: { ex?: number (TTL seconds), nx?: boolean (only set if absent) }
  async set(key, value, options = {}) {
    const { ex, nx } = options;
    const expires_at = ex ? new Date(Date.now() + ex * 1000).toISOString() : null;

    if (nx) {
      // Delete any expired row first, then try an atomic insert
      await client()
        .from("kv")
        .delete()
        .eq("key", key)
        .lt("expires_at", new Date().toISOString())
        .catch(() => {});

      const { error } = await client()
        .from("kv")
        .insert({ key, value, expires_at, updated_at: new Date().toISOString() });

      if (error) {
        // Unique-violation (23505) means the key already exists → lock not acquired
        if (error.code === "23505") return null;
        throw new Error(error.message);
      }
      return "OK";
    }

    const { error } = await client().from("kv").upsert(
      { key, value, expires_at, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);
    return "OK";
  },

  async del(key) {
    const { error } = await client().from("kv").delete().eq("key", key);
    if (error) throw new Error(error.message);
  },
};
