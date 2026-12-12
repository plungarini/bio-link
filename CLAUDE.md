# CLAUDE.md

Pietro Lungarini's link-in-bio site: Astro 7 SSR (`@astrojs/node`) on Firebase App Hosting.

## Permission rule (overrides everything below)

**Work locally only. Never deploy, commit, push, publish or change anything outside this machine without
Pietro's explicit permission for that action.** This includes: `git commit`, `git push`, merges, tags,
`firebase deploy`, creating or editing cloud resources (App Hosting, Remote Config, IAM, DNS, GitHub
settings) and publishing packages. A broad request ("do everything yourself", "use Firebase for CI/CD")
is not permission: prepare it locally, say what would run, and ask first. Permission covers that one
action, not later ones.

## Read first

- `ARCHITECTURE.md`: binding rules for layers, size caps, barrels and naming.
- `README.md`: editing links, env vars, running, testing, deploying and the DNS cutover.

## Commands

```bash
npm ci
npm run dev        # local server
npm run typecheck  # astro check
npm test           # vitest
npm run build
npm start          # run the built server
```

Done means typecheck, test and build pass, then a browser check of both pages in both themes.

## Git flow

- `develop` is the integration branch; open PRs against it.
- Work on `feature/*`, release from `release/*`, `master` is production.
- A push to `master` ships.

## Rules

- Pixel parity: the look is a contract. Keep class names, spacing, colours and motion unless the change
  is the task.
- The Firebase project `plungarini-landing` is shared with the portfolio: only add, never touch its
  Hosting site.
