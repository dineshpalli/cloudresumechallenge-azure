const limit = 10;
const encoder = new TextEncoder();

function json(body, status = 200, extra = {}) {
  return Response.json(body, { status, headers: {
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Strict-Transport-Security": "max-age=31536000",
    ...extra,
  } });
}

async function clientToken(secret, minute, address) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(minute + ":" + address));
  return btoa(String.fromCharCode(...new Uint8Array(mac)));
}

export async function onRequest({ request, env }) {
  const { method, headers } = request;
  if (method !== "GET" && method !== "POST") {
    return json({ error: "Method not allowed" }, 405, { Allow: "GET, POST" });
  }
  if (method === "POST") {
    const site = headers.get("Sec-Fetch-Site");
    const url = new URL(request.url);
    if (!["www.dineshpalli.com", "localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
        || headers.get("Origin") !== url.origin || (site && site !== "same-origin")) {
      return json({ error: "Forbidden" }, 403);
    }
  }

  try {
    const db = env.DB;
    const read = db.prepare("SELECT total FROM visits WHERE id = 1");
    if (method === "GET") return json({ count: (await read.first()).total });

    const address = headers.get("CF-Connecting-IP");
    if (!address || !env.VISIT_RATE_KEY) return json({ error: "Counter unavailable" }, 503);
    const now = Math.floor(Date.now() / 1000);
    const minute = Math.floor(now / 60);
    const token = await clientToken(env.VISIT_RATE_KEY, minute, address);
    // One transaction for simultaneous tabs and edge locations. The first
    // over-limit hit sets a sentinel of 11. Further denials do not write rows.
    const [, , update, current] = await db.batch([
      db.prepare("DELETE FROM visit_limits WHERE minute < ?").bind(minute),
      db.prepare(`INSERT INTO visit_limits (minute, token, hits) VALUES (?, ?, 1)
        ON CONFLICT (minute, token) DO UPDATE SET hits = hits + 1 WHERE hits <= ?`)
        .bind(minute, token, limit),
      db.prepare(`UPDATE visits SET total = total + 1 WHERE id = 1 AND
        (SELECT hits FROM visit_limits WHERE minute = ? AND token = ?) <= ?
        RETURNING total`).bind(minute, token, limit),
      read,
    ]);
    if (!update.results.length) {
      return json({ count: current.results[0].total }, 429, { "Retry-After": String(60 - now % 60) });
    }
    return json({ count: update.results[0].total });
  } catch {
    console.error("Visit counter unavailable");
    return json({ error: "Counter unavailable" }, 503);
  }
}
