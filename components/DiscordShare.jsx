"use client";

import { useEffect, useState } from "react";
import { Send, Loader2, MessageCircle } from "lucide-react";
import { Card, SectionTitle, CopyButton, StatusBanner } from "./ui";

const STORAGE_KEY = "harare-fc:discord-webhook";

export default function DiscordShare({ reportText }) {
  const [webhookUrl, setWebhookUrl] = useState("");
  const [status, setStatus] = useState(null); // { tone, message }
  const [sending, setSending] = useState(false);

  useEffect(() => {
    // Reading localStorage must happen post-hydration (it doesn't exist on
    // the server), so this can't be folded into useState's initializer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWebhookUrl(window.localStorage.getItem(STORAGE_KEY) || "");
  }, []);

  function handleWebhookChange(value) {
    setWebhookUrl(value);
    window.localStorage.setItem(STORAGE_KEY, value);
  }

  async function handleSend() {
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch("/api/discord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl, content: reportText }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Failed to send.");
      setStatus({ tone: "info", message: "Sent to Discord ✓" });
    } catch (err) {
      setStatus({ tone: "error", message: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <Card className="p-5">
      <SectionTitle
        eyebrow="Club admin tools"
        title="Share The Report"
        action={
          <div className="flex items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(reportText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-badge border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-500 transition hover:bg-emerald-500 hover:text-white"
            >
              <MessageCircle size={13} /> WhatsApp
            </a>
            <CopyButton getText={() => reportText} label="Copy report" />
          </div>
        }
      />

      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
        Auto-generated club report — tap WhatsApp above to drop it straight into your group chat
      </p>
      <pre className="mb-4 max-h-48 overflow-auto whitespace-pre-wrap rounded-card border border-club-black/10 dark:border-club-white/10 bg-club-black/5 dark:bg-club-white/5 p-3 text-xs leading-relaxed">
        {reportText}
      </pre>

      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-club-black/50 dark:text-club-white/50">
        Discord webhook URL (saved locally — never leaves your browser except to Discord)
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          value={webhookUrl}
          onChange={(e) => handleWebhookChange(e.target.value)}
          placeholder="https://discord.com/api/webhooks/…"
          className="flex-1 rounded-card border border-club-black/15 dark:border-club-white/15 bg-white dark:bg-club-surface-dark px-3 py-2.5 text-sm outline-none ring-club-red/40 transition focus:ring-2"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={sending || !webhookUrl.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-card bg-club-red px-4 py-2.5 text-sm font-bold text-white transition hover:bg-club-red/90 disabled:opacity-50"
        >
          {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          Post to Discord
        </button>
      </div>

      {status && (
        <div className="mt-3">
          <StatusBanner tone={status.tone}>{status.message}</StatusBanner>
        </div>
      )}
    </Card>
  );
}
