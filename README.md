# bio-link

Pietro Lungarini's link-in-bio site, live at https://bio.pietro.lungarini.it.

It is server-rendered with Astro 7 (`@astrojs/node`) and hosted on Firebase App Hosting.

- `/`: links, social profiles and the GitHub profile preview.
- `/evenhub-apps/`: apps for Even Realities G2 smart glasses, with likes, installs and weekly users.
- `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`: generated on request.

The app list comes from the Even Hub stats API, so a new app appears without any edit. Code rules are in
[ARCHITECTURE.md](ARCHITECTURE.md).

## Edit links without deploying

1. Open the Firebase console, project `plungarini-landing`, then **Remote Config**.
2. Switch the template type from "Client" to **Server**.
3. Edit `home_links`, `social_links` or `app_overrides`. Each value is a JSON array.
4. **Publish changes**. They are visible on the site within about 10 minutes.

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
| `about` | no | Longer description, used by `llms-full.txt` |
| `url` | no | Replaces the Even Hub listing link |
| `hidden` | no | `true` removes the app |

```json
[{ "packageId": "com.plungarini.birdie", "color": "sage", "about": "Real-time bird identification." }]
```

## Environment variables

| Name | Value |
| --- | --- |
| `CONTENT_SOURCE` | `remote` reads Remote Config, `default` uses the committed files |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API rate limit |

Reading Remote Config from your machine needs Google application default credentials
(`gcloud auth application-default login`). Never commit a token.

## Run locally

Needs Node 24.

```bash
npm ci
CONTENT_SOURCE=default npm run dev
```

In PowerShell: `$env:CONTENT_SOURCE = 'default'; npm run dev`.

To run the production build: `npm run build`, then `npm start`.

## Test

```bash
npm run typecheck
npm test
npm run build
```

GitHub Actions runs the same three on pull requests and on pushes to `develop` and `master`. Work happens on
`feature/*` branches into `develop`; `release/*` branches go to `master`.

## Deploy

After the cutover, App Hosting deploys every push to `master` through its GitHub integration.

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
