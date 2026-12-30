import {onRequest as activity} from '../activity.js';
import {renderCalendar} from '../../../activity/profile.mjs';

const metrics = new Map([
  ['lines.svg', 'lines'],
  ['contributions.svg', 'contributions'],
  ['push-and-pull.svg', 'fitness'],
]);

export async function onRequest({request, env, params}) {
  const metric = metrics.get(params.chart);
  if (!metric) return new Response(null, {status: 404});
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  }
  // Read only what the public website can already see. Never persist an image.
  const source = await activity({request: new Request(request.url), env});
  const data = source.ok && await source.json();
  if (!data?.asOf || !data.changes || !data.totals ||
      (metric === 'fitness' && (!data.workouts || data.workoutSample))) {
    return new Response(null, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
  return new Response(request.method === 'HEAD' ? null : renderCalendar(data, metric), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': metric === 'fitness' ? 'no-store' : 'public, max-age=300, must-revalidate',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
