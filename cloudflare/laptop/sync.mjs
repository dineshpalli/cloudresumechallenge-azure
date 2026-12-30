import {readFileSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {collect} from './collect.mjs';
import {snapshotSql} from '../activity/bitbucket.mjs';

const dir = join(homedir(), '.config', 'portfolio-activity');
const mode = process.argv[2] ?? '--preview';
if (!['--preview','--publish'].includes(mode)) throw Error('Expected --preview or --publish');
// Keep a single diagnostic on the Mac. Never log subprocess output or source details.
function status(stage) {
  if (mode === '--publish') writeFileSync(join(dir,'last-run.txt'),
    new Date().toISOString()+' '+stage+'\n',{mode:0o600});
}
status('Checking local configuration');
const {repos,emails,mirrorRemoteBranches=false} = JSON.parse(readFileSync(join(dir,'sources.json'),'utf8'));
if (typeof mirrorRemoteBranches!=='boolean') throw Error('Expected a boolean mirrorRemoteBranches');
const time=Date.now();
status(mirrorRemoteBranches?'Reading Git history and refreshing private mirrors':'Reading Git history');
const days=collect(repos,emails,time,{mirrorDir:mirrorRemoteBranches ? join(dir,'mirrors') : undefined});
status('Validating daily totals');
const sql=snapshotSql(days,time);
const sum = key => days.reduce((total,row) => total + row[key],0);
console.log(days.length,'active days,',sum('commits'),'commits,',sum('added')+sum('removed'),'lines changed');
if (mode === '--publish') {
  status('Writing to D1 via Wrangler');
  // Use Wrangler's existing local login. No public write route or Bitbucket credentials.
  try {
    const output=execFileSync('wrangler',['d1','execute','DB','--remote','--command',sql,'--json'],{
      cwd:new URL('../',import.meta.url),encoding:'utf8',stdio:['ignore','pipe','pipe'],
      env:{...process.env, WRANGLER_SEND_METRICS:'false'},timeout:90000
    });
    const [result]=JSON.parse(output);
    if (!result.success || !result.meta.changes) throw Error();
  } catch {
    throw Error('Could not confirm D1 write. Check Wrangler login, connectivity and the activity table.');
  }
  status('Daily totals saved in D1');
  console.log('Daily totals saved in D1');
}
