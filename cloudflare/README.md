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

The final GET reads the live total without adding a visit. Only the API route runs
the Function. Static assets are served directly by Pages. A same-origin POST
increments the total atomically. If the API fails, the pill still launches confetti.

Production D1 and the Pages secret are already initialized. Normal releases do
not require rotating the secret or running SQL. For a new Pages project, set
`VISIT_RATE_KEY` with `openssl rand -hex 32 | npx wrangler@4 pages secret put VISIT_RATE_KEY --project-name PROJECT_NAME`
before the first release. For a fresh database, set its binding ID in `wrangler.jsonc` and run
`npx wrangler@4 d1 execute DB --remote --file=schema.sql`. The seed uses
`INSERT OR IGNORE` so repeating it preserves the total.
