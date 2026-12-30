import {execFileSync} from 'node:child_process';
import {refreshMirror} from './mirror.mjs';

const DAY = 86400000;
function git(cwd, args, input) {
  // Ignore inherited Git overrides. A partial clone must never lazy-fetch.
  return execFileSync('git', ['--no-replace-objects', '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', ...args], {
    cwd, input, encoding:'utf8', stdio:[input?'pipe':'ignore','pipe','ignore'], maxBuffer:64*1024*1024,
    env:{PATH:process.env.PATH, HOME:process.env.HOME, LC_ALL:'C',
      GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0', GIT_OPTIONAL_LOCKS:'0'},
  });
}

export function collect(repos, emails, now=Date.now(), {fullHistory=false,mirrorDir}={}) {
  if (!repos?.length || !emails?.length || emails.some(e => !/^[^\s<>@]+@[^\s<>@]+$/.test(e))) {
    throw Error('Configure local repositories and exact author emails');
  }
  const start = fullHistory ? 0 : Math.floor(now/DAY)*DAY - 365*DAY;
  const seen = new Set(), days = new Map(), mirrors = new Set();
  for (const [i,repo] of repos.entries()) {
    let remote;
    try {
      const info = git(repo, ['rev-parse','--is-inside-work-tree','--is-shallow-repository','--show-cdup']);
      if (info !== 'true\nfalse\n\n') throw Error();
      remote = git(repo,['remote','get-url','origin']).trim();
      if (!/^(?:https:\/\/(?:[^/]+@)?bitbucket\.org\/|(?:ssh:\/\/)?git@(?:ssh\.)?bitbucket\.org[:/])/.test(remote)) throw Error();
      scan(repo);
    } catch {
      throw Error('Check repository '+(i+1)+' is a full Bitbucket clone with local or remote branches');
    }
    if (mirrorDir && !mirrors.has(remote)) {
      try {
        scan(refreshMirror(mirrorDir,remote));
        mirrors.add(remote);
      } catch {
        throw Error('Mirror refresh failed for repository '+(i+1)+'. Check Bitbucket SSH access and mirror directory.');
      }
    }
  }
  return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));

  function scan(repo) {
    const refs = git(repo,['for-each-ref','--count=1','--format=%(refname)','refs/heads/','refs/remotes/']);
    if (!refs.trim()) throw Error();
    // Git's --author filter can hide the original address under .mailmap.
    // Match either identity, then compute diffs only for the selected commits.
    const authors = git(repo, ['log','--branches','--remotes','--no-merges','--no-show-signature',
      '--no-patch','-z','--format=%H%x00%at%x00%ae%x00%aE']).split('\0');
    const hashes = [];
    for (let k=0; k<authors.length-1; k+=4) {
      const [hash,seconds,raw,mapped] = authors.slice(k,k+4);
      const ms = Number(seconds)*1000;
      if (seen.has(hash) || ms < start || ms > now) continue;
      if (!emails.includes(raw) && !emails.includes(mapped)) continue;
      seen.add(hash);
      hashes.push(hash);
    }
    if (!hashes.length) return;
    const log = git(repo, ['log','--no-walk=unsorted','--stdin','--numstat','-z','--find-renames',
      '--no-ext-diff','--no-textconv','--no-color','--no-show-signature','--root',
      '--format=%x01%at'], hashes.join('\n')+'\n');
    const tokens = log.split('\0');
    let current;
    for (let j=0; j<tokens.length; j++) {
      const part = tokens[j].replace(/^\n+/, '');
      if (!part) continue;
      const header = /^\x01(-?\d+)$/.exec(part);
      if (header) {
        const ms = Number(header[1])*1000;
        const date = new Date(ms).toISOString().slice(0,10);
        current = days.get(date) ?? {date,commits:0,added:0,removed:0};
        current.commits++;
        days.set(date,current);
        continue;
      }
      const stats = /^(\d+|-)\t(\d+|-)\t/.exec(part);
      if (!stats) throw Error();
      // Renames have two NUL-delimited paths following an empty path.
      if (part === stats[0]) j+=2;
      if (current && stats[1] !== '-') {
        current.added+=Number(stats[1]);
        current.removed+=Number(stats[2]);
      }
    }
  }
}
