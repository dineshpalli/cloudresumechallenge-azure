// Use a fresh local Wrangler database and a dedicated port, never the public site.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

const origin = "http://127.0.0.1:8895";
const api = origin + "/api/visits";
const page = await fetch(origin, { redirect: "error" });
assert.equal(page.status, 200);
const startup = (await page.text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const hash = createHash("sha256").update(startup).digest("base64");
assert.ok(page.headers.get("content-security-policy").includes("'sha256-" + hash + "'"));
assert.equal(page.headers.get("x-frame-options"), "DENY");
const request = (method, headers = {}) => fetch(api, {
  method, headers: { Origin: origin, ...headers }, redirect: "error",
});
const count = async () => (await (await request("GET")).json()).count;
const initial = await count();
assert.ok(Number.isSafeInteger(initial));
assert.equal((await request("PUT")).status, 405);
assert.equal((await request("POST", { Origin: "https://example.invalid" })).status, 403);
assert.equal((await request("POST", { "Sec-Fetch-Site": "cross-site" })).status, 403);
assert.equal(await count(), initial);

// Keep all parallel requests within the same minute.
const remaining = 60000 - Date.now() % 60000;
if (remaining < 5000) await sleep(remaining + 50);
const responses = await Promise.all(Array.from({ length: 14 }, () => request("POST")));
const accepted = responses.filter(r => r.ok);
const limited = responses.filter(r => r.status === 429);
assert.equal(accepted.length, 10);
assert.equal(limited.length, 4);
const totals = await Promise.all(accepted.map(async r => (await r.json()).count));
assert.equal(new Set(totals).size, 10);
for (const response of limited) {
  assert.ok(Number(response.headers.get("Retry-After")) > 0);
  assert.equal((await response.json()).count, initial + 10);
}
assert.equal(await count(), initial + 10);
console.log("Passed security headers, read-only GET, origin, method and concurrent rate limit checks.");
