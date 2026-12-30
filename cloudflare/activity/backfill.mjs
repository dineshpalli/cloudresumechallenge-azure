// Run from cloudflare/ after applying activity/archive.sql.
import {readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {api} from './github-cli.mjs';
import {archiveInserts,githubHistory} from './history.mjs';
import {collect} from '../laptop/collect.mjs';

const mode=process.argv[2]??'--preview';
if (!['--preview','--publish'].includes(mode)) throw Error('Expected --preview or --publish');
const dir=join(homedir(),'.config/portfolio-activity');
const {repos,emails,mirrorRemoteBranches=false}=JSON.parse(readFileSync(join(dir,'sources.json'),'utf8'));
if (typeof mirrorRemoteBranches!=='boolean') throw Error('Expected a boolean mirrorRemoteBranches');
const baseline=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url)));
const now=Date.now();
const bitbucket=collect(repos,emails,now,{
  fullHistory:true, mirrorDir:mirrorRemoteBranches ? join(dir,'mirrors') : undefined
}).map(({date,commits,added,removed})=>
  ({date,contributions:commits,added,removed}));
const github=await githubHistory(api,baseline,now);
const commands=[];
for (const [platform,rows] of Object.entries({github,bitbucket})) {
  commands.push(...archiveInserts(platform,rows));
  const sum=key=>rows.reduce((n,r)=>n+r[key],0);
  console.log(platform,rows[0].date,rows.at(-1).date,rows.length,'dates',
    sum('contributions'),'contributions',sum('added'),'added',sum('removed'),'removed');
}
if (mode==='--publish') {
  for(const sql of commands) {
    const output=execFileSync('wrangler',['d1','execute','DB','--remote','--command',sql,'--json'],{
      cwd:new URL('../',import.meta.url),encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:90000
    });
    const [result]=JSON.parse(output);
    if(!result.success) throw Error('Archive insert failed');
    console.log(result.meta.changes,'new dates inserted');
  }
}
