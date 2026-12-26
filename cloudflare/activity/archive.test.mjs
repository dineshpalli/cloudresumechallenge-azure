import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {saveSql} from './sync.mjs';
import {snapshotSql} from './bitbucket.mjs';
import {archiveInserts} from './history.mjs';
import {onRequest} from '../functions/api/activity.js';

const schema=readFileSync(new URL('../schema.sql',import.meta.url),'utf8');
const archive=readFileSync(new URL('./archive.sql',import.meta.url),'utf8');
const start=Date.parse('2024-02-29T12:00:00Z');
const iso=t=>new Date(t).toISOString().slice(0,10);

for(const existing of [true,false]){
  test('archive keeps both platforms after rollover, existing database = '+existing, async t=>{
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    db.exec(schema);
    if(!existing) db.exec(archive);
    function refresh(time,count){
      const date=iso(time);
      const data={asOf:date,totals:{[date]:count},changes:{[date]:{added:12,removed:2}}};
      db.prepare(saveSql).run(new Date(time).toISOString(),JSON.stringify(data),'{}');
      db.exec(snapshotSql([{date,commits:count+1,added:5,removed:1}],time));
    }
    refresh(start,3);
    if(existing) db.exec(archive);
    const get=day=>db.prepare('SELECT * FROM activity_daily WHERE day=? ORDER BY platform').all(day).map(r=>({...r}));
    assert.deepEqual(get(iso(start)),[
      {platform:'bitbucket',day:iso(start),contributions:4,added:5,removed:1},
      {platform:'github',day:iso(start),contributions:3,added:12,removed:2},
    ]);
    refresh(start+1000,7);
    refresh(start,99);
    for(let i=1;i<=400;i++) refresh(start+i*86400000,1);
    db.exec(archive);
    assert.deepEqual(get(iso(start)).map(r=>r.contributions),[8,7]);
    assert.equal(db.prepare('SELECT count(*) n FROM activity_daily').get().n,802);
    const env={DB:{prepare:sql=>({first:()=>db.prepare(sql).get()})}};
    const response=await onRequest({request:new Request('https://example.test/api/activity'),env});
    const body=await response.json();
    assert.equal(body.bitbucket.length,1);
    assert.equal(body.bitbucket[0].date,body.asOf);
    assert(!JSON.stringify(body).includes(iso(start)));
    assert.equal(db.prepare('SELECT total FROM visits').get().total,1082);
  });
}

test('backfill is repeatable and retains line-only and contribution-only dates',t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(schema+archive);
  const payload={totals:{'2025-01-02':3},changes:{'2025-01-01':{added:5,removed:2}}};
  db.prepare(saveSql).run('2025-01-03',JSON.stringify(payload),'{}');
  const past={date:'2020-03-01',contributions:4,added:6,removed:2};
  const rows=[past,{...past,date:'2025-01-02'}];
  for(let i=0;i<2;i++) db.exec(archiveInserts('github',rows).join('\n'));
  assert.deepEqual(db.prepare('SELECT * FROM activity_daily ORDER BY day').all().map(row=>Object.values(row)),[
    ['github','2020-03-01',4,6,2],['github','2025-01-01',0,5,2],['github','2025-01-02',3,0,0],
  ]);
  assert.throws(()=>archiveInserts('github',[{...past,added:'private'}]));
  assert.throws(()=>archiveInserts('github',[{...past,date:'wrong'}]));
});
