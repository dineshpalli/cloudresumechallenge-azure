# Portfolio setup on Cloudflare

[How the calendar works](../README.md#how-the-calendar-works) · [Local preview](#local-preview) · [GitHub](#github-and-cloudflare) · [Bitbucket](#bitbucket-from-local-clones) · [Verification](#deploy-and-verify) · [History](#retained-history)

Pages serves the static site. Two Pages Functions handle `/api/activity` and `/api/visits`. A scheduled Worker and an optional laptop job independently write to the same D1 database. Both can run without redeploying Pages.

**Publication boundary.** Anyone can download daily counts for each platform from `GET /api/activity`. That includes totals from private repositories and unpushed Bitbucket branches. The API also returns `siteDays`, the public portfolio's full `main` history aggregated by date, with line counts limited to [source files](activity/site.mjs). Only use a public portfolio for this baseline. The API omits the internal portfolio commit cache and the `activity_daily` archive.

### Push and Pull

The production Pages configuration includes a separate `FITNESS_DB` binding. Anyone can read the last 366 days of workout dates and activity names through `GET /api/activity`. Remove that binding to keep workouts private. The calendar hides the tab when there are no named activities. The default local and preview configuration omits the binding.

The iPhone reads workouts and sends only calendar dates and distinct activity names to the [sync Worker](fitness/worker.mjs). Pages never receives the upload key. The Worker accepts authenticated uploads, ignores duplicates and removes expired rows daily at midnight UTC, even when the phone misses a sync. Deleting a workout on the phone does not remove a previously synced entry before it expires.

For your own deployment, create a separate D1 database using [fitness/schema.sql](fitness/schema.sql). Replace the database identifiers in both [fitness/wrangler.jsonc](fitness/wrangler.jsonc) and the Pages production configuration. Use your own Worker name. Keep a random 20-byte key encoded as 40 lowercase hex characters in the shortcut and store the SHA-256 digest of that text as the Worker secret `FITNESS_WRITE_SHA256`. Never commit the key, shortcut export or workout data. Only add the production binding if you intend to publish those dates and activity names.

## Prepare a copy

Use Node.js 24, Git, the GitHub CLI (`gh`) and Wrangler 4 (`wrangler` on your `PATH`). Start with a full clone of **your own** GitHub portfolio with an up-to-date `origin/main`. Use a separate test account or synthetic repositories if you cannot share real activity. The examples use placeholder names throughout.

From the repository root, enter the deployment directory. Run the remaining commands there unless indicated.

```sh
cd cloudflare
git fetch origin main
gh auth status
wrangler --version
```

Run `gh auth login` if needed. The local GitHub preview and historical import use the active CLI account. The scheduled Worker uses a separate token.

### Values to change before using a fork

These are source settings. Exporting environment variables alone will not change them.

| Files relative to `cloudflare/` | Set in your copy |
| --- | --- |
| [activity/sync.mjs](activity/sync.mjs) | GraphQL portfolio owner and repository name, and the expected `viewer.login` for the account being counted. |
| [activity/github-cli.mjs](activity/github-cli.mjs) and [activity/worker.mjs](activity/worker.mjs) | Both REST paths must point to the same `repos/OWNER/REPOSITORY`. |
| [activity/baseline.mjs](activity/baseline.mjs) and [activity/site.mjs](activity/site.mjs) | GitHub login and fallback author name for historical portfolio commits. Use a public alias or remove the fallback if unnecessary. Match the fixtures in [sync.test.mjs](activity/sync.test.mjs). |
| [wrangler.jsonc](wrangler.jsonc) and [activity/wrangler.jsonc](activity/wrangler.jsonc) | Your Pages and Worker names respectively. Keep the `DB` binding in each. Insert your own database name and ID in both before any remote operation. |
| [functions/api/visits.js](functions/api/visits.js) and [schema.sql](schema.sql) | Allow your exact production hostname and choose a starting visit count before creating the tables. If changing the seed, update the assertions in `activity/sync.test.mjs` and `activity/archive.test.mjs`. |
| [laptop/agent.mjs](laptop/agent.mjs) | For the optional Mac schedule, set the plist `Label` to `com.example.activity` or use your own unique label consistently below. |
| [Portfolio source](../frontend/redesign/editorial/), [images](../frontend/images/) and [build.mjs](build.mjs) | Replace biography, links, photos, icons, metadata and generated 404 text. Review the generated `dist/` before publishing. |

Review legacy Azure workflows in `../.github/workflows/` before enabling Actions in a fork. Keep tokens, local clone lists, logs, generated baselines and Wrangler state out of Git and `dist/`.

**Account check.** The current GitHub collector requires at least one visible private repository. A public-only setup needs a deliberate change to that check in `lineTotals` and its tests. Avoid granting access to unrelated repositories to satisfy it.

## Local preview

The baseline is generated from `origin/main`. The tests use fixtures. The last two commands below read GitHub through `gh` and build the site locally. All database writes in this section target local Wrangler state.

```sh
node activity/baseline.mjs
node --test activity/*.test.mjs laptop/*.test.mjs
wrangler d1 execute DB --local --file=schema.sql
wrangler d1 execute DB --local --file=activity/archive.sql
node activity/local.mjs
node build.mjs
```

Start Pages in the same directory.

```sh
wrangler pages dev dist --ip 127.0.0.1 --port 8895 --binding VISIT_RATE_KEY=local-test-only
```

In a second terminal in `cloudflare/`, run `node test-local.mjs` before opening the site. Use a fresh minute with no other test traffic. This adds ten **local** visits and checks the security headers and rate limit. Open [the local calendar](http://127.0.0.1:8895/#activity). Repeat `node activity/local.mjs` to refresh GitHub. The Bitbucket preview below prints totals only and does not populate this local graph.

## GitHub and Cloudflare

### Create your resources

The following steps create remote resources in your Cloudflare account. Replace the example names throughout. Check the active account before continuing. See [D1 commands](https://developers.cloudflare.com/d1/cli-commands/) and [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

```sh
wrangler login
wrangler whoami
wrangler d1 create your-activity-db
wrangler pages project create your-pages-project --production-branch main
```

Copy the returned `database_id` and `database_name` into both Wrangler files. Confirm that `DB` points to **your** database in each. Apply the base schema first, then the archive triggers. Generate a separate secret for the visitor counter once per new Pages project.

```sh
wrangler d1 execute DB --remote --file=schema.sql
wrangler d1 execute DB --remote --command="$(sed '/^--/d' activity/archive.sql)"
openssl rand -hex 32 | wrangler pages secret put VISIT_RATE_KEY --project-name your-pages-project
```

### Schedule GitHub

Create a dedicated fine-grained GitHub token. Select the portfolio and the repositories you have permission to include. Use read-only **Contents** and **Metadata** access. Check organization approval requirements and set a renewal reminder before expiry. [GitHub token guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

Deploy the Worker from its own directory. Enter the token at Wrangler's interactive prompt. Keep it out of commands, source files, Pages and browser code. [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

```sh
(
  cd activity &&
  wrangler deploy &&
  wrangler secret put GITHUB_TOKEN
)
```

The Worker build regenerates the portfolio baseline. The [cron schedule](activity/wrangler.jsonc) runs at **00:15 UTC**. The first successful scheduled run creates the GitHub snapshot. The Worker has no public HTTP trigger. To rotate the token, repeat the secret command from `activity/`.

GitHub provides the profile calendar. Separately, the Worker counts authored changes across accessible branches, including unmerged branches pushed to GitHub. It skips merges and repeated commit IDs. Local-only GitHub commits are invisible. Token access may differ from your CLI login, so check the first production result.

A failed run keeps the prior snapshot. If it goes stale, check the Worker logs, token expiry, account match and repository access. The collector stops on incomplete repository or branch lists (100 entries per list) or if a run would exceed its 46 GitHub requests.

## Bitbucket from local clones

This optional collector reads existing local Git history. Each path must be the root of a full clone with a Bitbucket Cloud `origin`. The collector never updates your checkout, index, local branches or remote-tracking refs. It never pushes.

- It matches exact author emails across all local and remote-tracking branches, using either the original address or its `.mailmap` alias. Include any extra addresses you use to author commits. Unpushed commits count.
- With `mirrorRemoteBranches` enabled, it fetches all branch heads over SSH into separate private bare repositories under `~/.config/portfolio-activity/mirrors/`. These contain private Git history and file contents. Keep the directory private and outside any projects or synced folders. No push destination is configured. The job requires existing noninteractive SSH access and a trusted host key. It uses no Bitbucket API token.
- Omit the option or set it to `false` for local-only collection. In that mode new remote commits appear after you fetch them yourself.
- It counts each commit hash once across all configured clones and mirrors. Pushing a local commit adds no second contribution. Rebases and squashes can give equivalent changes different hashes.
- It skips merges, uncommitted changes, stashes and tag-only history. Binary changes count towards commits but add no lines.

The `bitbucket_activity` table holds one rolling snapshot covering today
and the preceding 365 UTC dates by author date. Each row inside the JSON
contains only a date, commit count, added lines and removed lines. A newer
complete snapshot replaces the previous one. Deleting the last branch
containing a commit can remove it from the next count. If the Mac is
offline or the refresh fails, the last saved snapshot remains in D1.
The public Pages API filters these dates to the GitHub calendar window.

### Preview and publish

Create a private file outside the repository. These commands preserve its contents if it already exists.

```sh
config="$HOME/.config/portfolio-activity"
mkdir -p "$config"
chmod 700 "$config"
(umask 077 && touch "$config/sources.json")
chmod 600 "$config/sources.json"
```

Edit `~/.config/portfolio-activity/sources.json` locally. Use absolute paths and replace the example values. Keep this file and the generated plist off GitHub.

```json
{
  "repos": ["/absolute/path/to/clone"],
  "emails": ["author@example.org", "second-author-address@example.org"],
  "mirrorRemoteBranches": true
}
```

```sh
node laptop/sync.mjs --preview
```

Check the number of active days, commits and lines changed. An empty result fails validation. Check the email spelling, clone root, available refs and dates. The preview refreshes enabled mirrors but makes no upload. If any mirror fails to refresh, the entire run stops before writing to D1.

**Only after reviewing the totals**, run the following to write to **remote D1** using your Wrangler login. This publishes daily counts through the activity API once GitHub has a snapshot. There is no public upload endpoint.

```sh
wrangler whoami
node laptop/sync.mjs --publish
```

### Automate on macOS

Install a reviewed copy outside the checkout so switching branches cannot change the scheduled code. Confirm the copied `wrangler.jsonc` uses your database. Run these steps from `cloudflare/` with Node, Git and Wrangler on your `PATH`.

The job refreshes activity data only. To update the scripts, repeat the copy steps below. If you already have a schedule, keep its existing label and plist filename and unload the old job before loading a replacement. This prevents duplicate uploads.

```sh
config="$HOME/.config/portfolio-activity"
plist="$HOME/Library/LaunchAgents/com.example.activity.plist"
mkdir -p "$config/laptop" "$config/activity" "$HOME/Library/LaunchAgents"
cp laptop/agent.mjs laptop/collect.mjs laptop/mirror.mjs laptop/sync.mjs "$config/laptop/"
cp activity/bitbucket.mjs "$config/activity/"
cp wrangler.jsonc "$config/"
(umask 077 && node "$config/laptop/agent.mjs" > "$plist")
plutil -lint "$plist"
```

Inspect the generated job. Loading it **runs a remote publish immediately**, at subsequent logins and at the start of every hour in local time.

```sh
launchctl bootstrap "gui/$(id -u)" "$plist"
launchctl print "gui/$(id -u)/com.example.activity"
cat "$config/last-run.txt"
```

A locked screen is fine while the Mac is awake and the user is logged in. A sleeping Mac can run the missed job on wake. An offline write can fail. The next successful run rescans the rolling window, so skipped days can be recovered while commits remain reachable. Check `last-run.txt` for `Daily totals saved in D1`, or retry manually after checking connectivity and Wrangler login.

To disable the job, unload it and move the plist out of LaunchAgents. Do this when permission to publish ends, since a local clone remains readable offline. Stopping future uploads leaves existing D1 data in place.

```sh
launchctl bootout "gui/$(id -u)/com.example.activity"
mv "$HOME/Library/LaunchAgents/com.example.activity.plist" "$HOME/.config/portfolio-activity/"
```

To update, stop the job, review and copy the new files, then regenerate and load the plist. Regenerate it when Node, Git, Wrangler or the Wrangler config location changes.

## Deploy and verify

This is a Direct Upload project. Pushing to GitHub alone does not publish Pages. Build from the intended release checkout, inspect `dist/` and deploy only that directory and the Pages Functions. Normal Pages releases reuse the existing schema and secrets.

```sh
node build.mjs
wrangler pages deploy dist --project-name your-pages-project --branch main
```

Use these read-only checks from `cloudflare/`. Substitute your canonical hostname if the Pages address redirects.

```sh
wrangler d1 execute DB --remote --command "SELECT refreshed_at FROM github_activity WHERE id = 1"
wrangler d1 execute DB --remote --command "SELECT datetime(collected_at / 1000, 'unixepoch') AS collected_utc FROM bitbucket_activity WHERE id = 1"
curl -fsS https://your-pages-project.pages.dev/api/activity
curl -fsS https://your-pages-project.pages.dev/api/visits
```

| Check | Expected result |
| --- | --- |
| First GitHub run | A recent `refreshed_at` in UTC. Until then, the activity API returns 503 and the graph stays hidden. |
| Bitbucket upload | A recent `collected_utc`. The API includes `bitbucket` only when a valid snapshot overlaps the GitHub window. GitHub alone can render the graph. |
| Website | After up to five minutes of caching, reload `/#activity`. Switch the metric and inspect a known day. Compare its platform breakdown with the API's `totals`, `changes` and `bitbucket` fields. |
| Visitor counter | `GET /api/visits` reads the total without adding a visit. |

The public calendar shows the last successful sync time for each source in UTC. The API returns `refreshedAt` for GitHub and `bitbucketRefreshedAt` to the minute for a valid Bitbucket snapshot. The calendar marks snapshots older than 36 hours as delayed. A partial day may still gain activity on a later sync.

For a custom domain, use the same hostname in the visit allowlist. If you also use redirect-only projects, publish the portfolio only to the canonical project. A 301 redirect that includes versioned deployments also redirects previews. Use local Wrangler for those previews.

## Retained history

The graph uses rolling snapshots covering 366 UTC dates. Separately, D1
keeps `activity_daily` with no expiry. Its primary key is (platform, day).
It contains only the platform, date, contribution count (commits for
Bitbucket), added lines and removed lines. A date with line changes but no
GitHub calendar credit is included. Inactive dates take no space.

The migration seeds the archive from both current snapshots. D1 triggers
then record each successful snapshot write in the same transaction. Each
date reported again gets its updated counts. Missing dates, including those
that age out of the window, retain their last recorded values. The archive
keeps one set of totals per platform and day. The Pages function reads only the snapshots.

### Optional backfill

The archive migration in [the initial setup](#create-your-resources) already handles current snapshots. To import older dates or cover a gap longer than 366 days, use both an authenticated GitHub CLI and the local Bitbucket configuration. Refresh `origin/main` and inspect the preview before running the remote write.

```sh
node activity/baseline.mjs
node activity/backfill.mjs --preview
```

```sh
node activity/backfill.mjs --publish
```

The import reads all accessible GitHub calendar windows back to account
creation and the available branch histories. It fills missing archive dates only.
You can rerun it after an interruption. It cannot initialize the public graph
or recover inaccessible commits.
To check the earliest retained dates and totals, run this query in D1.

```sql
SELECT platform, min(day), max(day), count(*) AS dates,
       sum(contributions), sum(added + removed) AS lines_changed
FROM activity_daily GROUP BY platform;
```

## Visitor counter

The seed in `schema.sql` uses `INSERT OR IGNORE` so rerunning it preserves the total. A same-origin POST increments the total atomically. If the API fails, the pill still launches confetti.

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
