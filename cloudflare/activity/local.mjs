// Seed local Wrangler D1 without exporting the GitHub CLI token.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collect,saveSql} from './sync.mjs';

const gh=(path,body)=>{
  const args=['api','--hostname','github.com',path];
  if(body) args.push('--input','-');
  try {
    return JSON.parse(execFileSync('gh',args,{
      stdio:['pipe','pipe','pipe'],input:body && JSON.stringify(body),maxBuffer:12e6,
    }));
  } catch { throw Error('GitHub CLI read failed. Check access to personal GitHub repositories.'); }
};
const api={
  graphql(query,variables){
    const res=gh('graphql',{query,variables});
    if(res.errors?.length || !res.data) throw Error('Incomplete GitHub response');
    return res.data;
  },
  get:path=>gh('repos/dineshpalli/cloudresumechallenge-azure'+path),
};
const site=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url)));
const payload=await collect(api,site,Date.now());
const params=[payload.refreshedAt,JSON.stringify(payload),JSON.stringify(site)];
const sql=saveSql.replace(/\?/g,()=>"'"+params.shift().replaceAll("'","''")+"'");
const tmp=mkdtempSync(join(tmpdir(),'portfolio-sync-'));
try {
  const file=join(tmp,'local.sql');
  writeFileSync(file,sql+';\n',{mode:0o600});
  execFileSync('wrangler',['d1','execute','DB','--local','--file',file],{
    cwd:new URL('../',import.meta.url),stdio:'inherit',
  });
} finally {rmSync(tmp,{recursive:true,force:true});}
console.log(payload.asOf,Object.values(payload.totals).reduce((a,b)=>a+b,0),'contributions',
  Object.values(payload.changes).reduce((a,b)=>a+b.added+b.removed,0),'changed lines',
  payload.siteDays.reduce((a,b)=>a+b.commits,0),'site commits');
