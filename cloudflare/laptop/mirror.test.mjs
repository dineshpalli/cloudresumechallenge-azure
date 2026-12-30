import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collect} from './collect.mjs';
import {refreshMirror} from './mirror.mjs';

test('private mirror combines a remote topic, aliases and unpushed work without modifying either source', t=>{
  const root=mkdtempSync(join(tmpdir(),'activity-mirror-'));
  const [upstream,source,work,mirrorDir]=['upstream.git','source','work','mirrors'].map(name=>join(root,name));
  const oldPath=process.env.PATH;
  t.after(()=>{process.env.PATH=oldPath;rmSync(root,{recursive:true,force:true});});
  const now=Date.parse('2026-01-03T00:00:00Z');
  const emails=['primary@example.org','secondary@example.org'];
  const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],
    env:{HOME:root,PATH:oldPath,GIT_CONFIG_NOSYSTEM:'1',GIT_AUTHOR_DATE:'2026-01-02T12:00:00Z',
      GIT_COMMITTER_DATE:'2026-01-02T12:00:00Z',GIT_COMMITTER_EMAIL:emails[0],GIT_COMMITTER_NAME:'Test'}});
  function commit(cwd,file,email,lines) {
    writeFileSync(join(cwd,file),'line\n'.repeat(lines));
    git(cwd,'add',file);
    git(cwd,'commit','-m','test','--author=Test <'+email+'>');
  }
  git(root,'init','--initial-branch=main',source);
  commit(source,'shared',emails[0],3);
  git(root,'clone','--bare',source,upstream);
  git(root,'clone',upstream,work);
  git(work,'remote','set-url','origin','git@ssh.bitbucket.org:example/test.git');
  commit(work,'local',emails[0],1);
  writeFileSync(join(work,'local'),'uncommitted');
  git(source,'switch','-c','topic');
  commit(source,'remote',emails[1],2);
  commit(source,'excluded','someone@example.org',8);
  git(upstream,'fetch',source,'topic:topic','topic:duplicate');

  // Accept only Git's read-side transport, and only inside the private mirror.
  writeFileSync(join(root,'ssh'),`#!/bin/sh
case "$PWD" in */mirrors/*.git) ;; *) exit 2;; esac
case "$*" in *git@ssh.bitbucket.org*git-upload-pack*) exec git upload-pack ../../upstream.git;; *) exit 3;; esac
`,{mode:0o700});
  process.env.PATH=root+':'+oldPath;
  const snapshot=()=>[git(work,'for-each-ref'),git(upstream,'for-each-ref'),
    readFileSync(join(work,'.git','index')),readFileSync(join(work,'.git','config')),
    readFileSync(join(work,'local'),'utf8'),existsSync(join(work,'.git','FETCH_HEAD'))];
  const before=snapshot();
  const scan=()=>collect([work,work],emails,now,{mirrorDir});
  const row={date:'2026-01-02',commits:3,added:6,removed:0};
  assert.deepEqual(scan(),[row]);
  assert.deepEqual(scan(),[row]);
  assert.deepEqual(snapshot(),before);
  const mirror=join(mirrorDir,readdirSync(mirrorDir)[0]);
  assert.equal(git(mirror,'remote'),'');
  assert.equal(git(mirror,'rev-parse','--is-bare-repository').trim(),'true');
  commit(source,'new',emails[0],4);
  git(upstream,'fetch',source,'topic:topic');
  assert.deepEqual(scan(),[{...row,commits:4,added:10}]);
  git(upstream,'branch','-D','topic','duplicate');
  assert.deepEqual(scan(),[{...row,commits:2,added:4}]);
  const after=snapshot();
  writeFileSync(join(root,'ssh'),'#!/bin/sh\nexit 1\n');
  assert.throws(scan,/Mirror refresh failed/);
  assert.deepEqual(snapshot(),after);
});

test('rejects non-Bitbucket and credential-bearing mirror URLs before creating a mirror',()=>{
  for (const url of ['file:///tmp/repo','git@bitbucket.org.fake:test/repo','https://user:token@bitbucket.org/test/repo','git@bitbucket.org:../repo']) {
    assert.throws(()=>refreshMirror(null,url),/Bitbucket Cloud SSH/);
  }
});
