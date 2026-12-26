import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {collect} from './collect.mjs';
import {snapshotSql,validDays} from "../activity/bitbucket.mjs";
import {onRequest as read} from '../functions/api/activity.js';

test('local and remote branches, exact aliases, UTC, merges, renames, duplicate clones and binary files',t=>{
  const dir=mkdtempSync(join(tmpdir(),'git-count-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const emails=['primary@example.org','alias@example.org'];
  const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'ignore',env:{
    PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',
    GIT_AUTHOR_DATE:'2026-01-03T00:01:00+02:00',GIT_COMMITTER_DATE:'2026-01-03T00:01:00+02:00'}});
  git('init','-b','main');
  git('config','user.name','Test');
  git('config','user.email',emails[0]);
  git('remote','add','origin','git@bitbucket.org:test/example.git');
  const commit=(file,body,...options)=>{
    writeFileSync(join(dir,file),body);
    git('add','-A');
    git('commit','-m','private',...options);
  };
  commit('a','old\n','--date=2023-01-01T00:00:00Z');
  commit('a','one\ntwo\n');
  git('switch','-c','topic');
  git('mv','a','new\nname');
  commit('binary',Buffer.from([0,5]),'--author=Me <alias@example.org>');
  git('update-ref','refs/remotes/origin/topic','HEAD');
  git('switch','main');
  commit('theirs','other\n','--author=Other <other@example.org>');
  git('merge','--no-ff','topic','-m','merge');
  git('update-ref','refs/remotes/origin/main','HEAD');
  commit('local','private local changes');
  const now=Date.parse('2026-01-04');
  assert.deepEqual(collect([dir,dir],emails,now),[{date:'2026-01-02',commits:3,added:3,removed:1}]);
  // Neither change below is reachable from the checked-out branch.
  git('switch','-c','unpublished');
  commit('draft','one\ntwo\n');
  git('branch','same-commit');
  git('switch','-c','remote-only','main');
  commit('remote','three\n');
  git('update-ref','refs/remotes/origin/other','HEAD');
  git('switch','main');
  git('branch','-D','remote-only');
  writeFileSync(join(dir,'local'),'uncommitted\n');
  assert.deepEqual(collect([dir],emails,now),[{date:'2026-01-02',commits:5,added:6,removed:1}]);
  assert.deepEqual(collect([dir],emails,now,{fullHistory:true}),[
    {date:'2023-01-01',commits:1,added:1,removed:0},
    {date:'2026-01-02',commits:5,added:6,removed:1},
  ]);
  writeFileSync(join(dir,'.mailmap'),'Me <new@example.org> <primary@example.org>\n');
  for(const addresses of [[emails[0]],['new@example.org'],[emails[0],'new@example.org']]) {
    assert.deepEqual(collect([dir,dir],addresses,now),[{date:'2026-01-02',commits:4,added:6,removed:1}]);
  }
  assert.deepEqual(collect([dir],['other-alias@example.org'],now),[]);
  git('remote','set-url','origin','https://github.com/test/example.git');
  assert.throws(()=>collect([dir],emails,now),/Bitbucket clone/);
});

test('D1 stores only numeric totals and preserves the latest complete snapshot',async()=>{
  const raw=new DatabaseSync(':memory:');
  raw.exec('CREATE TABLE bitbucket_activity(id INTEGER PRIMARY KEY,collected_at INTEGER,days TEXT)');
  const now=Date.now(),date=new Date(now).toISOString().slice(0,10);
  const days=[{date,commits:3,added:24,removed:4}];
  const env={DB:{prepare(sql){
    if (sql.includes('FROM github_activity')) return {first:()=>({payload:JSON.stringify({asOf:date})})};
    return {first:()=>raw.prepare(sql).get()};
  }}};
  const get=async()=> (await read({env,request:new Request('https://example.org/api/activity')})).json();
  assert.deepEqual(await get(),{asOf:date});
  raw.exec(snapshotSql(days,now));
  raw.exec(snapshotSql([{...days[0],commits:99}],now-1));
  for(const rows of [[],[...days,...days],[{...days[0],commits:-1}],[{...days[0],repo:'private'}]]) {
    assert.throws(()=>snapshotSql(rows,now+1));
  }
  assert.equal(validDays([{...days[0],date:'2000-01-01'}],now),false);
  const bitbucketRefreshedAt=date+'T'+new Date(now).toISOString().slice(11,16)+':00.000Z';
  assert.deepEqual(await get(),{asOf:date,bitbucket:days,bitbucketRefreshedAt});
  raw.prepare('UPDATE bitbucket_activity SET days=?').run(JSON.stringify([{...days[0],repo:'private'}]));
  assert.deepEqual(await get(),{asOf:date});
  raw.close();
});
