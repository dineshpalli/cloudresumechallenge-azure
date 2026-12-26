import {execFileSync} from 'node:child_process';

const DAY = 86400000;
function git(cwd, args) {
  // Ignore inherited Git overrides. A partial clone must never lazy-fetch.
  return execFileSync('git', ['--no-replace-objects', '-c', 'core.fsmonitor=false', ...args], {
    cwd, encoding:'utf8', stdio:['ignore','pipe','ignore'], maxBuffer:64*1024*1024,
    env:{PATH:process.env.PATH, HOME:process.env.HOME, LC_ALL:'C',
      GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0', GIT_OPTIONAL_LOCKS:'0'},
  });
}

export function collect(repos, emails, now=Date.now(), {fullHistory=false}={}) {
  if (!repos?.length || !emails?.length || emails.some(e => !/^[^\s<>@]+@[^\s<>@]+$/.test(e))) {
    throw Error('Configure local repositories and exact author emails');
  }
  const start = fullHistory ? 0 : Math.floor(now/DAY)*DAY - 365*DAY;
  const seen = new Set(), days = new Map();
  for (const [i,repo] of repos.entries()) {
    try {
      const info = git(repo, ['rev-parse','--is-inside-work-tree','--is-shallow-repository','--show-cdup']);
      if (info !== 'true\nfalse\n\n') throw Error();
      const remote = git(repo,['remote','get-url','origin']).trim();
      if (!/^(?:https:\/\/(?:[^/]+@)?bitbucket\.org\/|(?:ssh:\/\/)?git@(?:ssh\.)?bitbucket\.org[:/])/.test(remote)) throw Error();
      const refs = git(repo,['for-each-ref','--count=1','--format=%(refname)','refs/heads/','refs/remotes/']);
      if (!refs.trim()) throw Error();
      const log = git(repo, ['log','--branches','--remotes','--no-merges','--numstat','-z','--find-renames',
        '--no-ext-diff','--no-textconv','--no-color','--no-show-signature','--root','--fixed-strings',
        ...emails.map(email=>'--author=<'+email+'>'), '--format=%x01%H %at %ae']);
      const tokens = log.split('\0');
      let current;
      for (let j=0; j<tokens.length; j++) {
        const part = tokens[j].replace(/^\n+/, '');
        if (!part) continue;
        const header = /^\x01([a-f0-9]{40,64}) (-?\d+) (.*)$/.exec(part);
        if (header) {
          current = null;
          const [,hash,seconds,email] = header;
          const ms = Number(seconds)*1000;
          if (!emails.includes(email) || seen.has(hash) || ms < start || ms > now) continue;
          seen.add(hash);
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
    } catch {
      throw Error('Check repository '+(i+1)+' is a full Bitbucket clone with local or remote branches');
    }
  }
  return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
