// The public site can only read the latest complete aggregate. GitHub credentials
// belong to the separate scheduled Worker, never to the Pages project.
export async function onRequest({request, env}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  };
  if (request.method !== "GET") {
    return new Response(null, {status: 405, headers: {...headers, Allow: "GET"}});
  }
  try {
    const row = await env.DB.prepare("SELECT payload FROM github_activity WHERE id = 1").first();
    if (row) {
      headers["Cache-Control"] = "public, max-age=300";
      return new Response(row.payload, {headers});
    }
  } catch {
    console.error("Activity database unavailable");
  }
  return Response.json({error: "Activity unavailable"}, {status: 503, headers});
}
