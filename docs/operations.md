# Operations

Runbook for `bio-link`: content, environment, deploy, DNS cutover, the stats worker. The short intro is in the
[README](../README.md); code rules are in [ARCHITECTURE.md](../ARCHITECTURE.md).

Pietro Lungarini's link-in-bio site, live at https://bio.pietro.lungarini.it.

It is server-rendered with Astro 7 (`@astrojs/node`) and hosted on Firebase App Hosting.

- `/`: links, social profiles and the GitHub profile preview.
- `/evenhub-apps/`: apps for Even Realities G2 smart glasses, with likes, installs and weekly users.
- `/evenhub-apps/<name>/`: one page per app. The address comes from the app name, so renaming an app moves
  its page. An unknown name answers 404, or 503 while the app list cannot be loaded.
- `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`: generated on request.

The app list comes from the Even Hub stats API, so a new app appears without any edit. Code rules are in
[ARCHITECTURE.md](../ARCHITECTURE.md).

## When an upstream is down

If the stats API has never answered since the server started, the site shows the app list committed in
`src/config/defaults/apps-snapshot.json`, without counters, and caches those pages for 30 seconds only.
The file is refreshed by hand: when apps are added or change, copy them from the stats API (`statsUrl` in
`src/config/site.ts`), keeping only `package_id`, `name`, `tagline`, `category`, `created_at` and
`assets.icon`.

## Edit links without deploying

1. Open the Firebase console, project `plungarini-landing`, then **Remote Config**.
2. Switch the template type from "Client" to **Server**.
3. Edit `home_links`, `social_links` or `app_overrides`. Each value is a JSON array.
4. **Publish changes**. They are visible on the site within about 10 minutes. A browser or CDN may show
   its previous copy once more while it fetches the new one.

Each parameter is validated on its own. If it is missing, is not a JSON array or has any invalid item, the
whole parameter falls back to the committed default in `src/config/defaults/`. An empty array `[]` is valid
and empties that list. The exact schema is `src/core/content/schema.ts`.

URLs must start with `https://`, `http://`, `mailto:` or a single `/`, and contain no spaces.

`npm run remote-config:template` builds an importable template from the committed defaults into
`remote-config/`. Publishing from a file replaces the server template, so check what is there first.

### `home_links`

The cards on the home page, in array order.

| Field | Required | Value |
| --- | --- | --- |
| `id` | yes | Identifier, also sent to analytics |
| `kind` | yes | `card`, `referral` or `highlight` |
| `title` | yes | Text |
| `description` | no | Text, empty by default |
| `note` | no | Small extra line |
| `url` | yes | URL |
| `enabled` | no | `true` (default) or `false` to hide it |
| `tracking.event` | yes | `link_click` or `project_click` |
| `tracking.category` | no | Analytics category |
| `tracking.destinationType` | no | Analytics destination type |

```json
[
  {
    "id": "github",
    "kind": "card",
    "title": "GitHub",
    "description": "All my public repos",
    "url": "https://github.com/plungarini",
    "enabled": true,
    "tracking": { "event": "link_click", "category": "code" }
  }
]
```

### `social_links`

The social icons, in array order.

| Field | Required | Value |
| --- | --- | --- |
| `id` | yes | Identifier, also sent to analytics |
| `icon` | yes | `x`, `mail`, `instagram`, `github` or `link` |
| `label` | yes | Accessible name |
| `url` | yes | URL |
| `enabled` | no | `true` (default) or `false` to hide it |

```json
[{ "id": "email", "icon": "mail", "label": "Email", "url": "mailto:pietro@lungarini.it", "enabled": true }]
```

### `app_overrides`

Optional adjustments to the apps returned by the stats API. Cards are ordered by likes, then weekly
users, then installs; array order (unlisted apps after, oldest first) only breaks ties and picks the
colour of an app that has none.

| Field | Required | Value |
| --- | --- | --- |
| `packageId` | yes | The app to adjust |
| `color` | no | `peach`, `sage`, `lilac`, `clay`, `sky`, `mint`, `rose` or `butter` |
| `name` | no | Replaces the app name |
| `tagline` | no | Replaces the tagline |
| `about` | no | Replaces the store description from the stats API on the app page, its structured data and `llms-full.txt`. Leave it out to use the API text |
| `url` | no | Replaces the Even Hub listing link |
| `hidden` | no | `true` removes the app and its page |

```json
[{ "packageId": "com.plungarini.birdie", "color": "sage", "about": "Real-time bird identification." }]
```

## Environment variables

| Name | Value |
| --- | --- |
| `CONTENT_SOURCE` | `remote` reads Remote Config, `default` uses the committed files |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API rate limit (see [Manual steps](#manual-steps-for-the-owner)) |
| `HOST`, `PORT` | Address the production server listens on |

Reading Remote Config from your machine needs Google application default credentials
(`gcloud auth application-default login`). Never commit a token.

## Run locally

Needs Node 24.

```bash
npm ci
CONTENT_SOURCE=default npm run dev
```

In PowerShell: `$env:CONTENT_SOURCE = 'default'; npm run dev`.

To run the production build: `npm run build`, then `npm start`. That runs `server.mjs`, which wraps the
Astro handler to add cache and security headers to files, and requests `/` and `/evenhub-apps/` once at
startup to fill the caches. It reads `src/server/node/` and `src/server/security-headers.json` at runtime.

## Test

```bash
npm run typecheck
npm test
npm run build
```

GitHub Actions runs the same three on pull requests and on pushes to `develop` and `master`. Work happens on
`feature/*` branches into `develop`; `release/*` branches go to `master`.

## Deploy

After the cutover, App Hosting deploys every push to `master` through its GitHub integration. Its build
runs the type check and the tests first (`buildCommand` in `apphosting.yaml`), so a failure stops the
rollout.

The sitemap lists the pages that exist when it is requested, so a new app joins it with no release. Every
page has a `lastmod`, also sent as `dateModified` in its structured data. Google uses it only while it is
always accurate, so each date comes from a real change and a date that is not known is left out:

| Page | Latest of |
| --- | --- |
| Home | content version, `content_updated` |
| Apps | those, and each app's `created_at` and `updated_at` |
| An app | those, for that app only |

- **Content version** (`src/config/content-version.json`) is the day the pages last changed. `npm test`
  fails when a file that renders the pages changed without it. Run `npm run content:stamp` and commit the
  result.
- **`content_updated`** is a Remote Config parameter. Set it to the current UTC time (for example
  `2026-12-12T15:30:00Z`) whenever you change `home_links`, `social_links` or `app_overrides` in the console.
- **`updated_at`** is optional in the stats API, per app: the time its name, tagline, description, category
  or images last changed (not its counters). Without it, an app page is dated by the other sources.
- While a source is on its committed stand-in (API or Remote Config down), no date is given: a missing
  date is better than one that goes back in time.

### Telling search engines about a change (IndexNow)

Google reads the sitemap dates and has no ping. Bing, Yandex, Naver and Seznam accept
[IndexNow](https://www.indexnow.org): a list of changed URLs, sent once after a release. The key file
`public/<key>.txt` proves the site is yours (the key is public by design).

```bash
npm run indexnow                        # dry run: what would be sent, for every page
npm run indexnow -- --since 24h         # only pages the sitemap says changed in the last day
npm run indexnow -- --since 24h --send  # really post it
```

Send only once the site is live on `bio.pietro.lungarini.it` with the key file reachable, or the engine
answers 403.

`.github/workflows/indexnow.yml` does it after a release: when a merge to `master` changes
`src/config/content-version.json` (the pages changed), it waits until the live site reports that release in
its `X-Content-Version` header, then sends every page. It sends nothing if the release never goes live. Run
it by hand from the Actions tab if needed.

### Caching

Pages and files send `Cache-Control` (`max-age`, plus `stale-while-revalidate`) for browsers and the
App Hosting CDN, and an `ETag` of the exact body. A visitor or crawler that already has the page gets a
`304` with no body; any change to the page, a counter included, changes the tag and sends the new page.

Before the cutover, deploy from your local source and test on the `*.hosted.app` URL:

```bash
firebase deploy --only apphosting --project plungarini-landing
```

App Hosting requires the Blaze plan. The backend id is `bio-link` (see `firebase.json`), and runtime
settings are in `apphosting.yaml`. The project is shared with the portfolio: do not touch its Hosting site.

`minInstances` is `0`, so the first request after a quiet period has a cold start. Setting `minInstances: 1`
removes it, at the cost of paying for an always-on instance.

### One-time setup

1. In the Firebase console, open App Hosting and connect this GitHub repository to the `bio-link` backend,
   with `master` as the live branch.
2. Check that the App Hosting compute service account can read Remote Config. If the role is missing, grant
   it:

```bash
gcloud projects add-iam-policy-binding plungarini-landing \
  --member=serviceAccount:firebase-app-hosting-compute@plungarini-landing.iam.gserviceaccount.com \
  --role=roles/cloudconfig.viewer
```

### Manual steps for the owner

None of these is done by the code, and each changes something outside the repository.

- **GitHub token (optional).** Anonymous GitHub requests are limited per IP address, which App Hosting
  shares with others. While GitHub refuses them the pages show committed text and are cached for 30 seconds
  only. To avoid that, create a token with read access to public repositories only, store it as a secret:

  ```bash
  firebase apphosting:secrets:set GITHUB_TOKEN --project plungarini-landing
  ```

  Then, once the secret exists and the backend may read it, add it to `env` in `apphosting.yaml`:

  ```yaml
    - variable: GITHUB_TOKEN
      secret: GITHUB_TOKEN
      availability:
        - RUNTIME
  ```

- **Protect `master`.** A push to `master` ships. In the GitHub repository settings, add a branch rule for
  `master` that requires a pull request and a passing `check` job.
- **Remote Config.** A published `social_links`, `home_links` or `app_overrides` value wins over the
  committed default, so a change to those files reaches the site only after the template is updated.
  The live server template (Remote Config console, **Server** tab, not Client) matched the committed
  defaults at version 6 (12 Dec 2026). An `app_overrides` entry with an `about` text would hide the store
  description the stats API sends. Change parameters one by one, and set `content_updated` each time; do
  not import a whole file, which replaces the template.
- **Content Security Policy.** `astro.config.mjs` (`security.csp`) builds the policy. Astro hashes its own
  scripts and styles; the theme script is allowed by the hash of `src/config/theme-script.mjs`, and the
  analytics host is listed by name. A new external script, image host or `fetch` target needs adding there,
  or the browser blocks it. Check the browser console for blocked requests after such a change.

### DNS cutover

Do these in order. Do not merge the rewrite into `master` before step 1, because GitHub Pages serves
`master` until then.

1. Create the branch `legacy-pages` from the current `master` and point GitHub Pages at it. This freezes the
   old site, which visitors with cached DNS keep getting.
2. Add `bio.pietro.lungarini.it` as a custom domain in App Hosting. Add the records it asks for at GoDaddy:
   verification records first, then the traffic records. Remove the DNS CNAME record that points to GitHub
   Pages (keep the `CNAME` file on `legacy-pages`).
3. Wait for the certificate to be issued.
4. Merge into `master`.
5. Once the old DNS records have expired, disable GitHub Pages.

## Stats worker (`server/`)

The Cloudflare Worker `evenhub-stats` that serves the stats API this site reads (`/public`) lives here, so it
is versioned and reviewed with the site. It is TypeScript, has no dependencies, and Wrangler bundles it.
Its D1 database `evenhub-stats` is described in `server/schema.sql` (reference only; a deploy never touches data).

| Route | Auth | What |
| --- | --- | --- |
| `GET /public` | none, CORS open | newest snapshot for the site; `?history=<days>&metrics=a,b` adds series |
| `GET /health` | none | liveness |
| `POST /ingest` | bearer `API_TOKEN` | the collector stores a snapshot |
| `GET /latest`, `/metrics`, `/snapshots` | bearer `API_TOKEN` | read back what was stored |

The secrets `API_TOKEN` and `NTFY_TOPIC` are set on the worker in Cloudflare (never in the repo) and survive a
deploy. `scheduled()` sends an ntfy alert when no good snapshot is under 20 hours old; the cron trigger in
`server/wrangler.jsonc` runs it every 6 hours (UTC).

`.github/workflows/deploy-worker.yml` runs the worker tests and `wrangler deploy` when a merge to `master` changes
`server/`. It needs the repository secrets `CLOUDFLARE_API_TOKEN` (a token with *Workers Scripts: Edit*) and
`CLOUDFLARE_ACCOUNT_ID`. To deploy by hand: `cd server && npx wrangler deploy` after `npx wrangler login`.

The tests run the real routes against a fake D1 (`tests/worker/`). Before the move, the old dashboard code and
this code gave identical answers (status, headers, body and SQL) for every route.
