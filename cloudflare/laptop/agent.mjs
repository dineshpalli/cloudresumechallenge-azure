// Print a launchd plist for inspection. Running this file never installs a job.
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
const script=fileURLToPath(new URL('./sync.mjs',import.meta.url));
const git=dirname(execFileSync('/usr/bin/which',['git'],{encoding:'utf8'}).trim());
const wrangler=dirname(execFileSync('/usr/bin/which',['wrangler'],{encoding:'utf8'}).trim());
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
console.log(`<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>Label</key><string>com.dineshpalli.activity</string>
  <key>ProgramArguments</key><array>
    <string>${escape(process.execPath)}</string>
    <string>${escape(script)}</string>
    <string>--publish</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    ${process.env.XDG_CONFIG_HOME ? '<key>XDG_CONFIG_HOME</key><string>'+escape(process.env.XDG_CONFIG_HOME)+'</string>' : ''}
    <key>PATH</key><string>${escape([dirname(process.execPath),wrangler,git].join(':'))}:/usr/bin:/bin</string>
  </dict>
  <key>StartCalendarInterval</key><dict>
    <key>Hour</key><integer>18</integer>
    <key>Minute</key><integer>0</integer>
  </dict>
  <key>RunAtLoad</key><true/>
</dict></plist>`);
