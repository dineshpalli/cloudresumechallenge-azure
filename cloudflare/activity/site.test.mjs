import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {refreshSite} from './site.mjs';

test('baseline and incremental website stats use identical UTC days across midnight',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'portfolio-dates-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const options={cwd:dir,env:{PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',ACTIVITY_REPO:dir}};
  const git=(...args)=>execFileSync('git',args,options);
  git('init','-b','main');
  git('config','user.name','Dinesh Palli');
  git('config','user.email','test@example.org');
  const stamps=['2026-01-02T00:30:00+02:00','2026-01-02T23:30:00-03:00'];
  for(const [i,date] of stamps.entries()){
    writeFileSync(join(dir,i+'.js'),'test\n');
    git('add',i+'.js');
    git('commit','--date='+date,'-m','test');
  }
  git('update-ref','refs/remotes/origin/main','HEAD');
  for(const file of ['site.mjs','baseline.mjs']) copyFileSync(new URL(file,import.meta.url),join(dir,file));
  execFileSync(process.execPath,['baseline.mjs'],options);
  const seed=JSON.parse(readFileSync(join(dir,'baseline.json')));
  const commits=stamps.map((_,i)=>({sha:String(i),parents:[]}));
  const get=path=>path.startsWith('/compare/') ? {status:'ahead',total_commits:2,commits} : {
    commit:{author:{date:stamps[path.split('/')[2][0]],name:'Dinesh Palli'}},
    stats:{additions:1,deletions:0},files:[{filename:'app.js',additions:1,deletions:0}],
  };
  const updated=await refreshSite(get,{head:'seed',days:{},mine:[]},'latest','2025-01-01');
  assert.deepEqual(Object.keys(seed.days).sort(),['2026-01-01','2026-01-03']);
  assert.deepEqual(updated.days,seed.days);
  assert.deepEqual(updated.mine.map(c=>c.date),Object.keys(seed.days).sort());
});
