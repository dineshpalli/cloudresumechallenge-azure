// Both the interactive calendar and the profile SVG use UTC, Sunday-first weeks.
export function calendarDays(asOf) {
  const end = Date.parse(asOf + 'T00:00:00Z');
  const start = end - 365 * 86400000;
  const offset = new Date(start).getUTCDay();
  return Array.from({length: 366}, (_, i) => {
    const d = new Date(start + i * 86400000);
    return {date: d.toISOString().slice(0, 10), week: Math.floor((i + offset) / 7), weekday: d.getUTCDay()};
  });
}

export function codingDay(data, date, bb, lines) {
  const git = data.changes[date];
  const added = (git?.added || 0) + (bb?.added || 0);
  const removed = (git?.removed || 0) + (bb?.removed || 0);
  const contributions = data.totals[date] || 0;
  const commits = bb?.commits || 0;
  const count = lines ? added + removed : contributions + commits;
  const levels = lines ? [1,25,150,1000] : [1,2,4,7];
  return {added, removed, contributions, commits, count, level: levels.filter(n => n <= count).length};
}
