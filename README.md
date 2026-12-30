# Cloud Resume Challenge

A portfolio on Cloudflare Pages with a visitor counter and a calendar that combines GitHub and Bitbucket activity. The website reads daily totals from Cloudflare D1. Updating the calendar requires no site rebuild.

## How the calendar works

| Source | When it runs | What it counts |
| --- | --- | --- |
| [GitHub Worker](cloudflare/activity/worker.mjs) | Daily at 00:15 UTC, even when the laptop is off | GitHub profile contributions and lines changed on accessible GitHub branches |
| [Bitbucket collector](cloudflare/laptop/collect.mjs) | On demand, at login and hourly on a configured Mac | Authored, non-merge commits and lines changed on local branches, remote-tracking branches and optional private mirrors of Bitbucket branches |
| [Pages API](cloudflare/functions/api/activity.js) | When the page requests `GET /api/activity` | The latest GitHub snapshot plus matching Bitbucket days |

The [calendar](frontend/redesign/editorial/activity.js) shows **366 UTC dates** ending on the last successful GitHub sync. Hover, focus or tap a day to see each platform's share. Switch between two measures.

- **Lines changed** adds insertions and deletions. Adding 12 lines and deleting 5 counts as 17. A feature branch can contribute lines before it earns GitHub calendar credit.
- **Contributions** adds GitHub's calendar count to Bitbucket commits. A day with activity on both platforms counts as one active day.

Each collector deduplicates commit IDs within its own source for line counts. A repository mirrored on both platforms can count twice. The separate [D1 archive](cloudflare/README.md#retained-history) keeps daily totals beyond the display window.

## Set up your own copy

Start with a full clone of your own portfolio repository. The examples below use placeholders. The application still has site-specific values in its source, so **replace them before deploying or running a remote sync**.

1. [Configure your accounts and project names](cloudflare/README.md#prepare-a-copy). Review the files that identify the GitHub account, website and D1 database.
2. [Preview locally](cloudflare/README.md#local-preview). Test the collectors and inspect the API before publishing.
3. [Create D1 and enable GitHub sync](cloudflare/README.md#github-and-cloudflare). Give the scheduled Worker a dedicated read-only GitHub token.
4. [Add Bitbucket activity](cloudflare/README.md#bitbucket-from-local-clones) if you have permission to publish the counts. Preview totals first, then optionally schedule the Mac job.
5. [Deploy and verify](cloudflare/README.md#deploy-and-verify). Check both sync timestamps and the calendar on your site.

## What becomes public

Anyone can read the daily counts by platform, including activity from private projects and unpushed Bitbucket commits. Even aggregate numbers can reveal **when** you worked and **how much** changed. Only include sources whose activity you are allowed to share.

The Bitbucket collector sends dates, counts and a collection timestamp to D1. Clone paths, author emails, branch names, commit IDs, messages, file names and code stay on the machine. Keep the source list and bare mirrors outside the portfolio checkout and the GitHub token in the Worker's secret store. The [setup guide](cloudflare/README.md) explains the additional public portfolio history and the private archive.

## Project history

The [original Azure write-up](docs/azure-retrospective.md) documents the first version of the challenge. The current deployment uses [Cloudflare Pages](cloudflare/README.md#deploy-and-verify).
