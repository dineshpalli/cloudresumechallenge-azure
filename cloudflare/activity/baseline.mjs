// Bundle a starting point for the public website history. Never include the file in dist.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {isSource,addSiteCommit} from './site.mjs';

const git=(...args)=>execFileSync('git',args,{
  cwd:process.env.ACTIVITY_REPO || new URL('../../',import.meta.url),
  encoding:'utf8', maxBuffer:16e6
}).trimEnd();
if(git('rev-parse','--is-shallow-repository')!=='false') throw Error('Full portfolio history required');
const head=git('rev-parse','--verify','refs/remotes/origin/main');
const site={head,baselineHead:head,days:{},mine:[]};
const log=git('log','--no-merges','--numstat','--find-renames','--format=@%H %aI %an',head);
for(const entry of log.split(/^@/m).slice(1)) {
  const [header,...files]=entry.split('\n');
  const [oid,stamp,...author]=header.split(' ');
  const commit={oid, date:new Date(stamp).toISOString().slice(0,10),
    mine:author.join(' ')==='Dinesh Palli',additions:0,deletions:0,sourceAdded:0,sourceRemoved:0};
  for(const line of files) {
    if(!line) continue;
    const [a,d,path]=line.split('\t');
    if(a==='-') continue;
    commit.additions+=Number(a);
    commit.deletions+=Number(d);
    if(isSource(path)){
      commit.sourceAdded+=Number(a);
      commit.sourceRemoved+=Number(d);
    }
  }
  addSiteCommit(site,commit);
}
writeFileSync(new URL('./baseline.json',import.meta.url),JSON.stringify(site));
