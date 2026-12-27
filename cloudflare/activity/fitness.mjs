import {workoutColors} from '../../frontend/redesign/editorial/workout-types.js';

// Accept the English Shortcuts labels or the equivalent HealthKit enum spelling.
// Never infer a different sport from a partial match or a free-form title.
const key = name => name.toLowerCase().replace(/[ -]/g,'');
const sports = new Map(Object.keys(workoutColors).map(name=>[key(name),name]));
function workoutName(input) {
  if(typeof input!=='string' || input.length>80) return;
  return sports.get(key(input.replace(/^HKWorkoutActivityType\.?/,'')));
}

// Use the server's UTC calendar rather than the phone clock or last coding sync.
const windowSql = "BETWEEN date('now','-365 days') AND date('now')";
export const pruneFitness = db =>
  db.prepare('DELETE FROM fitness_daily WHERE day NOT '+windowSql).run();

export async function readFitness(db) {
  const {results}=await db.prepare(
    'SELECT day,sport FROM fitness_daily WHERE day '+windowSql+' ORDER BY day,sport'
  ).all();
  const days={};
  for(const {day,sport} of results) {
    if(Object.hasOwn(workoutColors,sport)) (days[day] ??= []).push(sport);
  }
  return days;
}

// Accept only a date -> category list, never a HealthKit workout object.
// One atomic batch, with no per-session metadata or duplicate entries.
export async function saveFitness(db,days,now=Date.now()) {
  const today=new Date(now).toISOString().slice(0,10);
  const first=new Date(now-365*86400000).toISOString().slice(0,10);
  if(!days || typeof days!=='object' || Array.isArray(days)) return false;
  const rows=[];
  for(const [day,types] of Object.entries(days)) {
    const time=Date.parse(day);
    if(day<first || day>today || !Number.isFinite(time) || new Date(time).toISOString().slice(0,10)!==day
      || !Array.isArray(types)) return false;
    const names=new Set(types.map(workoutName));
    if(names.has(undefined)) return false;
    for(const sport of names) rows.push([day,sport]);
  }
  if(!rows.length) return false;
  await db.batch([
    db.prepare('DELETE FROM fitness_daily WHERE day NOT '+windowSql),
    db.prepare(`INSERT INTO fitness_daily(day,sport)
      SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)
      WHERE json_extract(value,'$[0]') ${windowSql}
      ON CONFLICT(day,sport) DO NOTHING`).bind(JSON.stringify(rows.sort())),
  ]);
  return true;
}
