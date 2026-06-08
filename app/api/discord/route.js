function isDiscordWebhookUrl(value) {
  try {
    const url = new URL(value);
    return (
      (url.hostname === "discord.com" || url.hostname === "discordapp.com") &&
      url.pathname.startsWith("/api/webhooks/")
    );
  } catch {
    return false;
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const { webhookUrl, content } = body || {};

  if (typeof webhookUrl !== "string" || !isDiscordWebhookUrl(webhookUrl)) {
    return Response.json(
      { error: "That doesn't look like a Discord webhook URL (discord.com/api/webhooks/…)." },
      { status: 400 }
    );
  }
  if (typeof content !== "string" || !content.trim()) {
    return Response.json({ error: "Nothing to send." }, { status: 400 });
  }

  let upstream;
  try {
    upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: content.slice(0, 2000) }),
    });
  } catch {
    return Response.json({ error: "Could not reach Discord — check the webhook URL." }, { status: 502 });
  }

  if (!upstream.ok) {
    return Response.json(
      { error: `Discord rejected the message (status ${upstream.status}).` },
      { status: 502 }
    );
  }

  return Response.json({ ok: true });
}
