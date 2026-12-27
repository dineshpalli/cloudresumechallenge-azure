import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './worker.mjs';

test('phone uploads are authenticated, write-only, deduplicated and expire without a phone', async t=>{
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const schema=readFileSync(new URL('./schema.sql',import.meta.url),'utf8');
  sql.exec(schema);
  const DB={
    prepare(query){
      const stmt=sql.prepare(query);
      return {run:()=>stmt.run(),bind:v=>({run:()=>stmt.run(v)})};
    },
    batch:items=>items.map(q=>q.run())
  };
  const key='ab'.repeat(20);
  const env={DB,FITNESS_WRITE_SHA256:createHash('sha256').update(key).digest('hex')};
  const day=new Date().toISOString().slice(0,10);
  const body=JSON.stringify({[day]:['Running','Walking','Running']});
  async function send(data=body,token=key,bindings=env,path='/sync'){
    const headers={'X-Sync-Key':token,'Content-Length':String(data.length)};
    const req=new Request('https://example.test'+path,{method:'POST',headers,body:data});
    const response=await worker.fetch(req,bindings);
    assert.equal(await response.text(),'');
    return response.status;
  }
  assert.equal(await send(body,key,{DB}),404);
  assert.equal(await send(body,'cd'.repeat(20)),401);
  assert.equal(await send(body,key,env,'/sync?query=1'),404);
  assert.equal(await send('x'.repeat(65537)),413);
  assert.equal(await send('malformed'),400);
  assert.equal(await send(JSON.stringify({[day]:['Running'],duration:50})),400);
  const count=()=>sql.prepare('SELECT count(*) n FROM fitness_daily').get().n;
  assert.equal(count(),0);
  assert.equal(await send(),204);
  assert.equal(await send(),204);
  assert.equal(count(),2);
  assert.equal((await worker.fetch(new Request('https://example.test/sync',{headers:{'X-Sync-Key':key}}),env)).status,405);
  sql.exec("INSERT INTO fitness_daily VALUES(date('now','-366 days'),'Walking')");
  await worker.scheduled({},env);
  assert.equal(count(),2);
});
