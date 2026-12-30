import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';

// Only this private bare repository can be a fetch destination. Never create
// an origin, a push URL, or an object-store link to the user's working copy.
export function refreshMirror(root, origin) {
  const match = /^(?:git@(?:ssh\.)?bitbucket\.org:|ssh:\/\/git@(?:ssh\.)?bitbucket\.org(?::(?:22|443))?\/)([\w.-]+)\/([\w.-]+)$/.exec(origin);
  if (!match || match.slice(1).some(part => part==='.' || part==='..')) {
    throw Error('Expected a Bitbucket Cloud SSH origin');
  }
  const id = createHash('sha256').update(origin).digest('hex');
  const dir = join(root, id+'.git');
  let created;
  for (const path of [root,dir]) {
    created = mkdirSync(path, {recursive:true, mode:0o700});
    const stat=lstatSync(path);
    if (!stat.isDirectory() || stat.uid!==process.getuid() || (stat.mode & 0o077)) {
      throw Error('Expected a private mirror directory');
    }
  }
  const run = (...args) => execFileSync('git', [
    '--git-dir=.', '-c','core.hooksPath=/dev/null', ...args
  ], {
    cwd:dir, encoding:'utf8', stdio:['ignore','pipe','pipe'], timeout:300000,
    env:{PATH:process.env.PATH,HOME:process.env.HOME,SSH_AUTH_SOCK:process.env.SSH_AUTH_SOCK,
      GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_ALLOW_PROTOCOL:'ssh',
      GIT_TERMINAL_PROMPT:'0',GIT_SSH_VARIANT:'ssh',
      GIT_SSH_COMMAND:'ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o UpdateHostKeys=no -o ConnectTimeout=15'}
  }).trim();
  if (created) run('init','--bare','--template=');
  if (run('rev-parse','--is-bare-repository','--is-shallow-repository')!=='true\nfalse' || run('remote')) {
    throw Error('Unexpected mirror configuration');
  }
  run('fetch','--atomic','--prune','--no-tags','--no-recurse-submodules',
      '--no-write-fetch-head','--no-auto-maintenance',origin,'+refs/heads/*:refs/heads/*');
  return dir;
}
