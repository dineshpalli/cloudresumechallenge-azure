import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {pruneFitness,readFitness,saveFitness} from './fitness.mjs';
import {onRequest as view} from '../functions/api/activity.js';

function setup(t,schema='../fitness/schema.sql') {
  const raw=new DatabaseSync(':memory:');
  t.after(()=>raw.close());
  raw.exec(readFileSync(new URL(schema,import.meta.url),'utf8'));
  const db={
    prepare(sql){
      const stmt=raw.prepare(sql);
      return {
        all:()=>({results:stmt.all()}), first:()=>stmt.get(), run:()=>stmt.run(),
        bind:v=>({run:()=>stmt.run(v)})
      };
    },
    batch:statements=>statements.map(s=>s.run())
  };
  return {raw,db};
}
const day=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);

test('rolling calendar keeps 366 dates and expires even without uploads',async t=>{
  const {raw,db}=setup(t);
  const seed=raw.prepare('INSERT INTO fitness_daily VALUES (?,?)');
  for(let i=-401;i<=1;i++) seed.run(day(i),'Running');
  const current=await readFitness(db);
  assert.equal(Object.keys(current).length,366);
  assert.deepEqual(current[day(-365)],['Running']);
  assert.deepEqual(current[day(0)],['Running']);
  assert.equal(current[day(-366)],undefined);
  await pruneFitness(db);
  assert.equal(raw.prepare('SELECT count(*) n FROM fitness_daily').get().n,366);
  assert.equal(await saveFitness(db,{[day(-366)]:['Running']}),false);
  assert.equal(await saveFitness(db,{[day(1)]:['Running']}),false);
});

test('Pages only reads explicitly bound fitness data and ignores embedded samples',async t=>{
  const {raw,db}=setup(t);
  const today=day(0);
  for(const payload of [{[today]:[{sport:'Running',minutes:50}]},{[today]:['Running','note']},
      {[today]:['Running'],time:'12:00'},{[today+'T10:15:00Z']:['Cycling']},[]]){
    assert.equal(await saveFitness(db,payload),false);
  }
  assert.deepEqual(await readFitness(db),{});
  assert.equal(await saveFitness(db,{[today]:['Walking','Running','Running']}),true);
  assert.deepEqual(raw.prepare('PRAGMA table_info(fitness_daily)').all().map(row=>row.name),['day','sport']);
  const coding=setup(t,'../schema.sql');
  const snapshot={asOf:today,totals:{},changes:{},workouts:{[today]:['Hiking']},workoutSample:true};
  coding.raw.prepare('INSERT INTO github_activity VALUES (1,?,?,?)').run(today,'{}',JSON.stringify(snapshot));
  const env={DB:coding.db};
  const get=(method='GET')=>view({env,request:new Request('https://example.test/api/activity',{method})});
  const preview=await (await get()).json();
  assert.equal(preview.workouts,undefined);
  assert.equal(preview.workoutSample,undefined);
  env.FITNESS_DB=db;
  assert.equal((await get('POST')).status,405);
  const res=await get();
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual((await res.json()).workouts,{[today]:['Running','Walking']});
});

test('only production Pages uses the fitness database provisioned for the sync Worker',()=>{
  const config=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
  const pages=config('../wrangler.jsonc');
  const worker=config('../fitness/wrangler.jsonc');
  const bindings=pages.env.production.d1_databases;
  assert.deepEqual(bindings.find(b=>b.binding==='DB'),pages.d1_databases[0]);
  assert.ok(!pages.d1_databases.some(b=>b.binding==='FITNESS_DB'));
  assert.equal(bindings.find(b=>b.binding==='FITNESS_DB').database_id,worker.d1_databases[0].database_id);
  assert.notEqual(worker.d1_databases[0].database_id,pages.d1_databases[0].database_id);
});

test('all named HealthKit sports round trip without collapsing distinct types',async t=>{
  const {db,raw}=setup(t);
  const {workoutColors}=await import('../../frontend/redesign/editorial/workout-types.js');
  const labels=Object.keys(workoutColors);
  assert.equal(labels.length,83+3);
  assert.equal(new Set(Object.values(workoutColors)).size,labels.length);
  const today=day(0);
  assert.equal(await saveFitness(db,{[today]:labels}),true);
  assert.deepEqual((await readFitness(db))[today].sort(),labels.sort());
  for(const name of ['Other','Cardio','Strength','Running at 9','Rowing 500m']){
    assert.equal(await saveFitness(db,{[today]:[name]}),false);
    assert.throws(()=>raw.prepare('INSERT INTO fitness_daily VALUES (?,?)').run(today,name),/CHECK/);
  }
  const input=['rowing','RowErg','HKWorkoutActivityType.crossTraining','CrossFit',
    'SkiErg','Cross-Country Skiing','HKWorkoutActivityTypeRowing'];
  assert.equal(await saveFitness(db,{[day(-1)]:input}),true);
  assert.deepEqual((await readFitness(db))[day(-1)],
    ['Cross Country Skiing','Cross Training','CrossFit','RowErg','Rowing','SkiErg']);
});
