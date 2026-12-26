# Portfolio on Cloudflare Pages

The public site is [www.dineshpalli.com](https://www.dineshpalli.com).
Publish the portfolio only to the `dinesh-palli` Pages project, which serves the custom domain.
The Cloudflare Bulk Redirect list `portfolio_pages_aliases` sends the public
`dinesh-palli.pages.dev`, `dineshpalli.pages.dev` and `dineshreddypalli.pages.dev`
addresses to the custom domain with a 301, preserving paths and query strings.
The first two rules include versioned URLs so historical deployments cannot
expose previous versions of the counter. This also redirects new preview URLs
on these projects. Use local Wrangler for previews.
The latter two projects and `pallidineshreddy.pages.dev` have static redirect-only deployments.
Porkbun forwards the apex domain to the same destination.

This is a Wrangler Direct Upload project. Pushing to GitHub does not update Pages.
The old Azure workflows are disabled in GitHub and their Actions secrets were removed.
Changes to `main` require a pull request.

Run these commands from the `cloudflare` directory using Node 24.
The build copies the Tide portfolio from `../frontend/redesign/editorial` and the images it uses.
Only `dist` and the Pages Function are published. The homepage enables motion and the live counter by default.

## Local test

```sh
node build.mjs
npx wrangler@4 d1 execute DB --local --file=schema.sql
npx wrangler@4 pages dev --ip 127.0.0.1 --port 8895 --binding VISIT_RATE_KEY=local-test-only
```

Run `node test-local.mjs` in another terminal before visiting the local site.
The check adds ten local visits. Use a fresh minute with no other test traffic.

Open the local address printed by Wrangler. A new local database starts at 1,082.
Loading the homepage increments the total once per tab session. Refreshing reads
the current total. A new tab can count as a new visit. If session storage is
unavailable, each page load counts. Clicking the pill only triggers confetti.
The total measures visits, so one person can contribute multiple visits.
The API accepts up to ten increments per connecting IP address per UTC minute.
The rate limit applies to everyone sharing the address. Limited requests return
HTTP 429 and the current total, so the counter and confetti remain usable.
The application stores a keyed, minute-specific HMAC in D1 instead of the raw
address. The next valid POST after the minute ends removes expired entries.
The last minute's entries can remain during inactivity. GET only reads the total.

## Publish an update

Use the Cloudflare account that owns the Pages project and D1 database.
If needed, run `npx wrangler@4 login` first.

```sh
node build.mjs
npx wrangler@4 pages deploy dist --project-name dinesh-palli --branch main
curl -fsS https://www.dineshpalli.com/api/visits
```

The final GET reads the live total without adding a visit. Only the activity and visits API routes run
Pages Functions. Static assets are served directly by Pages. A same-origin POST
increments the total atomically. If the API fails, the pill still launches confetti.

Production D1 and the Pages secret are already initialized. Normal releases do
not require rotating the secret or running SQL. For a new Pages project, set
`VISIT_RATE_KEY` with `openssl rand -hex 32 | npx wrangler@4 pages secret put VISIT_RATE_KEY --project-name PROJECT_NAME`
before the first release. For a fresh database, set its binding ID in `wrangler.jsonc` and run
`npx wrangler@4 d1 execute DB --remote --file=schema.sql`. The seed uses
`INSERT OR IGNORE` so repeating it preserves the total.

## Daily GitHub activity

The separate Worker in `activity/` runs at 00:15 UTC. It reads the personal
GitHub account and writes one complete snapshot to D1. Pages reads the
aggregate fields through `GET /api/activity` with a five-minute cache.
An unsuccessful refresh preserves the previous result. Without an initial
snapshot the portfolio displays its original closing section.

The all-repositories calendar covers the most recent 366 UTC dates. GitHub
provides contribution counts. Line totals count additions and deletions
across accessible branches, skipping merges and repeated commit IDs.
The separate website history keeps all of main's history and counts source files only.
The Worker caches the public website history separately from the public
API payload. It does not persist private commit IDs, names or messages.

### Run locally

Use Node 24, Wrangler 4 and a full clone with an up-to-date origin/main.
Install the Wrangler CLI on PATH. From `cloudflare/` run:

```sh
node activity/baseline.mjs
node --test activity/*.test.mjs laptop/*.test.mjs
wrangler d1 execute DB --local --file=schema.sql
wrangler d1 execute DB --local --file=activity/archive.sql
node activity/local.mjs
node build.mjs
wrangler pages dev --ip 127.0.0.1 --port 8897 --binding VISIT_RATE_KEY=local-test-only
```

The one-shot local refresh uses the existing GitHub CLI login. Run it
again to update local data. The scheduled Worker uses its own secret.

### Enable in production

After release approval, apply `schema.sql` once with Wrangler D1 in remote
mode. In `cloudflare/activity/` deploy the separate Worker with Wrangler
and set its `GITHUB_TOKEN` secret using the Wrangler secret prompt. Use
a dedicated credential with read access to the intended repositories,
including private ones. Verify actual coverage since organization policies
can limit access. Keep credentials out of Pages, browser code and Git.
Wrangler generates the ignored public repository baseline on every Worker
build. The cron schedule is defined in `activity/wrangler.jsonc`.

Verify a successful scheduled run and a recent `refreshed_at` on the single
`github_activity` row. Publish Pages through the existing release process
and confirm `/api/activity` returns the expected date and totals. No daily
Pages deployment is needed. If a collection exceeds 100 repositories,
100 branches per repository or the Worker request budget, the job fails
closed. Check the Worker logs and update the collector before retrying.

## Private daily archive

The graph uses rolling snapshots covering 366 UTC dates. Separately, D1
keeps `activity_daily` with no expiry. Its primary key is (platform, day).
It contains only the platform, date, contribution count (commits for
Bitbucket), added lines and removed lines. A date with line changes but no
GitHub calendar credit is included. Inactive dates take no space.

The migration seeds the archive from both current snapshots. D1 triggers
then record each successful snapshot write in the same transaction. Each
date reported again gets its updated counts. Missing dates, including those
that age out of the window, retain their last recorded values. The archive
is a daily aggregate, not a version history of every prior count. The Pages
function does not read the archive.

On a new installation, apply `schema.sql` first. From `cloudflare/` use
the following commands with the correct D1 binding, a current origin/main,
the personal GitHub CLI login and the local clone configuration below.

```sh
wrangler d1 execute DB --remote --command="$(sed '/^--/d' activity/archive.sql)"
node activity/baseline.mjs
node activity/backfill.mjs --preview
node activity/backfill.mjs --publish
```

The import reads all accessible GitHub calendar windows back to account
creation and the available branch histories. It fills missing dates only.
It can be rerun after an interruption or a gap longer than the rolling
window. It cannot recover inaccessible commits or data never collected.
To check the earliest retained dates and totals, run this query in D1.

```sql
SELECT platform, min(day), max(day), count(*) AS dates,
       sum(contributions), sum(added + removed) AS lines_changed
FROM activity_daily GROUP BY platform;
```

## Bitbucket activity from local clones

The Mac counts commits reachable from every local branch and every remote
tracking branch in the configured clones, including branches never pushed
or checked out in the current worktree. It reads existing refs without
fetching. Fetch normally to include new remote work. It matches exact
author emails and counts each commit hash once across all clones. Merge
commits, working tree changes, stashes and tag-only history are excluded.
Rebases and squashes can create distinct hashes for equivalent changes.
Binary changes count towards commits but add no lines.

The `bitbucket_activity` table holds one rolling snapshot covering today
and the preceding 365 UTC dates by author date. Each row inside the JSON
contains only a date, commit count, added lines and removed lines. A newer
complete snapshot replaces the previous one. Deleting the last branch
containing a commit can remove it from the next count. If the Mac is
offline or the refresh fails, the last saved snapshot remains in D1.
The Pages API filters the snapshot to the GitHub calendar window. Deploying
the updated Pages app makes those daily numbers public. The combined view
adds Bitbucket commits to GitHub contributions, counting overlapping
active dates once.

### Mac setup

Use Node 24, Git, Wrangler 4 with an existing Cloudflare login and a full
clone for each source. Apply the table in `schema.sql` before publishing.
Keep `~/.config/portfolio-activity/sources.json` private (mode 600).
For example, use the following structure with absolute clone paths.

```json
{"repos":["/absolute/path/to/clone"],"emails":["me@example.org"]}
```

From `cloudflare/`, run `node laptop/sync.mjs --preview` for totals only.
Run `node laptop/sync.mjs --publish` to write the aggregate directly
through Wrangler. The job needs no Bitbucket token or public upload route.

The installed job runs a private copy of `laptop/{agent,collect,sync}.mjs`,
`activity/bitbucket.mjs` and `wrangler.jsonc` under
`~/.config/portfolio-activity/` with the same directory structure.
Refresh these copies after changes. With the intended Git and Wrangler on
PATH, run `node laptop/agent.mjs` from that copy and save the output to
`~/Library/LaunchAgents/com.dineshpalli.activity.plist`. Recreate the plist
when Node, Git, Wrangler or the Wrangler config directory moves.

Load with `launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/com.dineshpalli.activity.plist`.
The job runs at login and daily at 18:00 local time. Check
`~/.config/portfolio-activity/last-run.txt` for the latest step and
`launchctl print "gui/$(id -u)/com.dineshpalli.activity"` for exit status.
To stop, run `launchctl bootout "gui/$(id -u)/com.dineshpalli.activity"`
and move the plist out of LaunchAgents. Do this when access ends, as an
existing clone remains readable offline.
