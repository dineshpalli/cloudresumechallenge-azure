import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {sync} from './sync.mjs';
import {githubHistory} from './history.mjs';
import {onRequest} from '../functions/api/activity.js';

const iso=time=>new Date(time).toISOString().slice(0,10);
const today=Date.parse('2024-02-29T00:15:00Z');
const baseline={head:'seed',days:{},mine:[]};
function database(){
  const raw=new DatabaseSync(':memory:');
  raw.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
  return {prepare(sql){
    const stmt=raw.prepare(sql);
    return {first:()=>stmt.get(), bind:(...values)=>({run:()=>stmt.run(...values)})};
  }};
}
function mock(){
  const repo={id:'private-name',isPrivate:true,refs:{pageInfo:{},nodes:[
    {target:{oid:'secret-tip',committedDate:'2024-02-29T00:01:00Z'}}]}};
  const period=(start,end)=>{
    const contributionDays=[];
    let totalContributions=0;
    for(let d=Date.parse(start);d<=Date.parse(end);d+=86400000){
      const contributionCount=iso(d)==='2024-02-29'?3:0;
      totalContributions+=contributionCount;
      contributionDays.push({date:iso(d),contributionCount});
    }
    return {contributionCalendar:{totalContributions,weeks:[{contributionDays}]},commitContributionsByRepository:[]};
  };
  return {
    graphql(q,v){
      if(!v.author) return {repository:{ref:{target:{oid:'new-tip'}}},viewer:{
        id:'me',login:'dineshpalli',repositories:{pageInfo:{},nodes:[repo]},
        earlier:period(v.start,v.middle),later:period(v.next,v.end),
      }};
      const item={oid:'private-sha',authoredDate:'2024-02-29T00:01:00Z',additions:7,deletions:3,parents:{totalCount:1}};
      const next=!q.includes('next-page');
      return {r0:{object:{history:{pageInfo:{hasNextPage:next,endCursor:'next-page'},
        nodes:next?[item,{...item,oid:'merge',parents:{totalCount:2}}]:[item,{...item,oid:'site-sha'}]}}}};
    },
    get(path) {
      if(path.startsWith('/compare/'))return {status:'ahead',total_commits:1,commits:[{sha:'site-sha',parents:[{}]}]};
      return {commit:{author:{date:'2024-02-29T00:02:00Z',name:'Dinesh Palli'}},
        stats:{additions:9,deletions:4},files:[{filename:'app.js',additions:3,deletions:1},
          {filename:'vendor/test.js',additions:6,deletions:3}]};
    },
  };
}

test('rolling window, pagination, duplicate commits, cached website and read-only public response',async()=>{
  const db=database();
  const read=(method='GET')=>onRequest({env:{DB:db},request:new Request('https://example.test/api/activity',{method})});
  assert.equal((await read()).status,503);
  const api=mock();
  const data=await sync(db,api,baseline,today);
  assert.deepEqual(data.totals,{'2024-02-29':3});
  assert.deepEqual(data.changes,{'2024-02-29':{added:16,removed:7}});
  assert.deepEqual(data.siteDays,[{date:'2024-02-29',commits:1,added:3,removed:1}]);
  api.get=()=>assert.fail('Unchanged site should use cache');
  await sync(db,api,baseline,today);
  assert.equal((await read('POST')).status,405);
  const res=await read();
  assert.equal(res.status,200);
  assert.deepEqual(await res.json(),data);
  assert.doesNotMatch(JSON.stringify(data),/private|sha|tip/);
  const tomorrow=await sync(db,api,baseline,today+86400000);
  assert.equal(tomorrow.asOf,'2024-03-01');
  await sync(db,api,baseline,today);
  assert.deepEqual(await (await read()).json(),tomorrow);
  assert.equal(db.prepare('SELECT total FROM visits').first().total,1082);
});

test('historical import crosses leap day without skipping or repeating calendar dates',async()=>{
  const api=mock(), original=api.graphql;
  const windows=[];
  api.graphql=(q,v)=>{
    const data=original(q,v);
    if(data.viewer){
      windows.push([v.start,v.end]);
      data.viewer.createdAt='2023-02-28T00:00:00Z';
      const calendar=data.viewer.earlier.contributionCalendar;
      calendar.weeks[0].contributionDays[0].contributionCount++;
      calendar.totalContributions++;
    }
    return data;
  };
  const rows=await githubHistory(api,{...baseline,head:'new-tip'},today);
  assert.equal(windows.length,2);
  assert.equal(Date.parse(windows[1][1])+1,Date.parse(windows[0][0]));
  assert.equal(rows.reduce((n,r)=>n+r.contributions,0),5);
  assert.deepEqual(rows.at(-1),{date:'2024-02-29',contributions:3,added:14,removed:6});
});

test('failures and partial results leave last successful data untouched',async()=>{
  const db=database();
  const run=api=>sync(db,api,baseline,today+86400000);
  const prior=await sync(db,mock(),baseline,today);
  for(const damage of [
    d=>{d.viewer.login='other';},
    d=>{d.viewer.repositories.nodes=[];},
    d=>{d.viewer.earlier.contributionCalendar.weeks[0].contributionDays.pop();},
    d=>{d.viewer.later.contributionCalendar.totalContributions++;},
    d=>{d.viewer.repositories.pageInfo.hasNextPage=true;},
    ()=>{throw Error('Network unavailable');},
  ]){
    const api=mock(), original=api.graphql;
    api.graphql=(q,v)=>{const d=original(q,v);damage(d);return d;};
    await assert.rejects(run(api));
    assert.deepEqual(JSON.parse(db.prepare('SELECT payload FROM github_activity').first().payload),prior);
  }
});

test('daily scheduled handler writes data, has no public trigger and requires a secret', async t=>{
  const config=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url)));
  assert.deepEqual(config.triggers.crons,['15 0 * * *']);
  assert.equal(config.workers_dev,false);
  const worker=(await import('./worker.mjs')).default;
  const seed=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url)));
  const DB=database();
  const event={scheduledTime:today};
  assert.equal(worker.fetch,undefined);
  await assert.rejects(worker.scheduled(event,{DB}),/Missing GitHub/);
  const api=mock();
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.github.com/graphql');
    assert.equal(options.redirect,'manual');
    assert.equal(options.headers.Authorization,'Bearer mock-only');
    const {query,variables}=JSON.parse(options.body);
    const data=api.graphql(query,variables);
    if(data.repository) data.repository.ref.target.oid=seed.head;
    return Response.json({data});
  });
  await worker.scheduled(event,{DB,GITHUB_TOKEN:'mock-only'});
  const stored=DB.prepare('SELECT payload FROM github_activity').first().payload;
  assert.equal(JSON.parse(stored).asOf,'2024-02-29');
  assert(!stored.includes('mock-only'));
});

test('a rebuilt baseline supersedes a stale or pre-UTC D1 checkpoint',async()=>{
  for(const baselineHead of [undefined,'old-base']){
    const db=database();
    const stale={head:'abandoned',baselineHead,days:{bad:{date:'2024-02-28'}},mine:[]};
    db.prepare('INSERT INTO github_activity VALUES(1,?,?,?)').bind('2024-02-28','{}',JSON.stringify(stale)).run();
    const api=mock(), original=api.get;
    api.get=path=>{
      if(path.startsWith('/compare/')) assert.equal(path,'/compare/seed...new-tip');
      return original(path);
    };
    const data=await sync(db,api,baseline,today);
    assert.deepEqual(data.siteDays,[{date:'2024-02-29',commits:1,added:3,removed:1}]);
    assert.equal(JSON.parse(db.prepare('SELECT site_cache FROM github_activity').first().site_cache).baselineHead,'seed');
  }
});

test('divergent or missing cached heads retry once from the bundled seed, without partial writes',async()=>{
  const db=database();
  await sync(db,mock(),baseline,today);
  const api=mock(), original=api.graphql, get=api.get;
  api.graphql=(q,v)=>{
    const data=original(q,v);
    if(data.repository) data.repository.ref.target.oid='rewritten';
    return data;
  };
  const saved=()=>db.prepare('SELECT payload,site_cache FROM github_activity').first();
  const prior=saved();
  const calls=[];
  api.get=path=>{calls.push(path);return {status:'diverged',commits:[],total_commits:0};};
  await assert.rejects(sync(db,api,baseline,today+1000),/Rebuild/);
  assert.deepEqual(calls,['/compare/new-tip...rewritten','/compare/seed...rewritten']);
  assert.deepEqual(saved(),prior);
  api.get=path=>{
    if(path.startsWith('/compare/new-tip')) throw Object.assign(Error('Gone'),{status:404});
    return get(path);
  };
  const recovered=await sync(db,api,baseline,today+2000);
  assert.deepEqual(recovered.siteDays,JSON.parse(prior.payload).siteDays);
  assert.equal(JSON.parse(saved().site_cache).head,'rewritten');
});
