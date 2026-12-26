// Only numeric daily totals and UTC dates may leave the laptop.
export function validDays(days, now) {
  const end = Math.floor(now / 86400000) * 86400000;
  let previous = end - 366 * 86400000;
  return Array.isArray(days) && days.length > 0 && days.length <= 366 && days.every(row => {
    if (!row || Object.keys(row).sort().join() !== 'added,commits,date,removed') return false;
    const {date, commits, added, removed} = row;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const time = Date.parse(date);
    if (!(time > previous && time <= end) || new Date(time).toISOString().slice(0,10) !== date) return false;
    previous = time;
    return commits > 0 && [commits,added,removed].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9);
  });
}

export function snapshotSql(days, now) {
  if (!Number.isSafeInteger(now) || !validDays(days,now)) throw Error('Empty or invalid history');
  const json=JSON.stringify(days.map(({date,commits,added,removed})=>({date,commits,added,removed})));
  return `INSERT INTO bitbucket_activity(id, collected_at, days) VALUES(1,${now},'${json.replaceAll("'","''")}')
    ON CONFLICT(id) DO UPDATE SET collected_at=excluded.collected_at, days=excluded.days
    WHERE excluded.collected_at > bitbucket_activity.collected_at;`;
}
