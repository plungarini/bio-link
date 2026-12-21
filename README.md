# bio-link

Pietro Lungarini's link-in-bio site: https://bio.pietro.lungarini.it

Server-rendered with Astro on Firebase App Hosting. The home page (`/`) has my links and profiles. `/evenhub-apps/`
lists my Even Realities G2 apps, with one page per app. The app list comes from a stats API, so new apps appear on their own.

## Run

```bash
npm ci
npm run dev        # local server
npm test           # tests
npm run typecheck  # type check
npm run build && npm start
```

Requires Node 24.

## More

- [Architecture](ARCHITECTURE.md): code rules.
