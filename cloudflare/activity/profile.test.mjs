import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/heatmap/[chart].js';
import {renderCalendar} from './profile.mjs';

const day = '2024-02-29';
const payload = {
  asOf: day, totals: {[day]: 4}, changes: {[day]: {added: 10, removed: 3}},
  bitbucket: [{date: day, commits: 3, added: 11, removed: 1}],
};
const url = 'https://example.test/api/heatmap/';
function read(chart, env, method='GET') {
  return onRequest({request: new Request(url + chart, {method}), env, params: {chart}});
}

test('rolling calendar and coding levels match both sources on a leap day', () => {
  const lines = renderCalendar(payload, 'lines');
  assert.match(lines, /25 · 1 active day · 1 Mar 2023 – 29 Feb 2024/);
  assert.equal(lines.match(/fill="#168d9f"/g).length,2); // one day plus legend
  assert.equal(lines.match(/fill="#1b354d"/g).length,366);
  const contributions = renderCalendar(payload, 'contributions');
  assert.match(contributions, /7 · 1 active day/);
  assert.equal(contributions.match(/rx="2" fill="#79efda"/g).length,2);
});

test('only visible, known workout types appear and multiple types share a square', () => {
  const chart = renderCalendar({...payload, workouts:{
    '2023-02-28':['Running'], '2023-03-01':['Swimming','Yoga'],
    [day]:['CrossFit','Walking','RowErg','Walking','<script>'],
  }},'fitness');
  assert.match(chart, /2 workout days/);
  assert.match(chart, /CrossFit/);
  assert.doesNotMatch(chart,/Running|script|Bitbucket/);
  assert.equal(chart.match(/<path /g).length,5);
  assert.equal(chart.match(/>Walking</g).length,1);
});

test('a later request renders a new snapshot without changing the README', async () => {
  let latest = payload;
  const env = {DB: {prepare: sql => ({first: () => sql.includes('github_activity')
    ? {payload: JSON.stringify(latest)} : null})}};
  const first = await read('lines.svg',env);
  assert.match(first.headers.get('content-type'),/^image\/svg\+xml/);
  assert.match(await first.text(),/25 · 1 active day/);
  latest = {...payload,asOf:'2024-03-01',changes:{'2024-03-01':{added:100}}};
  assert.match(await (await read('lines.svg',env)).text(),/112 · 2 active days · 2 Mar 2023 – 1 Mar 2024/);
  assert.equal((await read('lines.svg',env,'HEAD')).body,null);
  assert.equal((await read('push-and-pull.svg',env)).status,503);
  env.FITNESS_DB = {prepare:()=>({all:()=>({results:[{day,sport:'CrossFit'}]})})};
  const fitness = await read('push-and-pull.svg',env);
  assert.equal(fitness.headers.get('cache-control'),'no-store');
  assert.match(await fitness.text(),/1 workout day/);
});

test('chart route rejects unrecognised paths and writes before accessing data', async()=>{
  assert.equal((await read('unknown.svg',{})).status,404);
  assert.equal((await read('lines.svg',{},'POST')).status,405);
});
