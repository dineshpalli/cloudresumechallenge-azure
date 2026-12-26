import {calendarWindow,lineTotals} from './sync.mjs';

// Only run on demand with the personal CLI login. Query each calendar date once
// and deduplicate branch history across all periods before counting lines.
export async function githubHistory(api,baseline,now) {
  const current=await calendarWindow(api,now);
  const {viewer,repository,periods,totals,asOf,end}=current;
  if (repository.ref.target.oid!==baseline.head) throw Error('Rebuild baseline from current main');
  const created=Date.parse(viewer.createdAt);
  if (!Number.isFinite(created) || created>now) throw Error('Invalid account creation date');
  let since=current.since;
  while (Date.parse(since)>created) {
    const earlier=await calendarWindow(api,Date.parse(since)-1);
    if (earlier.viewer.id!==viewer.id) throw Error('Changed GitHub account');
    Object.assign(totals,earlier.totals);
    periods.push(...earlier.periods);
    since=earlier.since;
  }
  // An authored commit can predate registration.
  const changes=await lineTotals(api.graphql,viewer,periods,baseline,'1970-01-02',asOf,end);
  const dates=new Set([...Object.keys(totals),...Object.keys(changes)]);
  return [...dates].sort().map(date=>({
    date,contributions:totals[date]??0,added:changes[date]?.added??0,removed:changes[date]?.removed??0,
  }));
}

// Only dates and integers can reach Wrangler. Existing dates are owned by the
// live snapshot writers and must never be replaced by a historical import.
export function archiveInserts(platform,rows) {
  if (!['github','bitbucket'].includes(platform) || !rows.length) throw Error('Missing history');
  let previous='';
  const values=rows.map(({date,contributions,added,removed})=>{
    if (typeof date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date<=previous ||
        new Date(date).toISOString().slice(0,10)!==date ||
        ![contributions,added,removed].every(n=>Number.isSafeInteger(n) && n>=0)) {
      throw Error('Invalid daily totals');
    }
    previous=date;
    return "('"+platform+"','"+date+"',"+contributions+","+added+","+removed+")";
  });
  const sql=[];
  for(let i=0;i<values.length;i+=200) {
    sql.push('INSERT INTO activity_daily(platform,day,contributions,added,removed) VALUES '+
      values.slice(i,i+200).join(',')+' ON CONFLICT(platform,day) DO NOTHING;');
  }
  return sql;
}
