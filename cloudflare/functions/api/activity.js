import {validDays} from '../../activity/bitbucket.mjs';
import {readFitness} from '../../activity/fitness.mjs';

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
      const data = JSON.parse(row.payload);
      // Only a separate, explicitly enabled source can publish workout types.
      delete data.workouts;
      delete data.workoutSample;
      if(env.FITNESS_DB) {
        headers["Cache-Control"]="no-store";
        try {
          data.workouts=await readFitness(env.FITNESS_DB);
        } catch {
          console.error("Fitness calendar unavailable");
        }
      }
      try {
        const work = await env.DB.prepare("SELECT collected_at, days FROM bitbucket_activity WHERE id = 1").first();
        if (work) {
          const rows = JSON.parse(work.days);
          if (!Number.isSafeInteger(work.collected_at) || !validDays(rows,work.collected_at)) {
            throw Error("Unexpected activity fields");
          }
          const end = Date.parse(data.asOf);
          const days = rows.filter(({date}) =>
            Date.parse(date) >= end - 365 * 86400000 && Date.parse(date) <= end);
          // Expose only the minute shown on the calendar.
          data.bitbucketRefreshedAt = new Date(Math.floor(work.collected_at/60000)*60000).toISOString();
          if (days.length) data.bitbucket = days;
        }
      } catch {
        // A missing migration or unavailable second source must not hide GitHub.
        console.error("Bitbucket totals unavailable");
      }
      return Response.json(data, {headers});
    }
  } catch {
    console.error("Activity database unavailable");
  }
  return Response.json({error: "Activity unavailable"}, {status: 503, headers});
}
