# ARCHITECTURE.md

Rules for `bio-link`. Apply with judgment. Extend this file by adding rules or directions only, never
inventories.

## Goal

Understand the site by walking the tree. Every file has one scope, every folder is a module with a clear
job, nothing is a monolith. Anything you would describe with "and" is two files.

## Size limits

| Thing | Target | Hard cap |
| --- | --- | --- |
| File | up to 150 lines | 250 lines |
| Function | up to 30 lines | 60 lines |
| Component (`.astro`) | up to 100 lines | 150 lines |
| CSS file | up to 150 lines | 250 lines, one per component or concern |
| Test file | up to 200 lines | 300 lines |

Data files (default content, tokens, SVG paths) may exceed the cap if they hold no logic.

## Layers and the dependency rule

| Layer | Folder | What it is | May import |
| --- | --- | --- | --- |
| Core | `src/core/` | Types, schemas, mapping, formatting, SEO and text builders. Pure: no `fetch`, no timers, no env | `zod` |
| Config | `src/config/` | Site constants and default content. No logic | core types |
| Data | `src/data/` | Ports and the adapters that talk to Remote Config, the stats API and GitHub | core, config |
| Server | `src/server/` | Composition root: builds adapters, loads page data, sets headers | core, config, data, `src/assets` (`?inline` noise) |
| Components | `src/components/` | Props in, HTML out. No data fetching | core (types, pure helpers), config, `src/client` scripts |
| Client | `src/client/` | The few browser scripts | nothing |
| Layouts, pages | `src/layouts/`, `src/pages/` | Compose only | everything above |
| Stats worker | `server/` | The Cloudflare Worker behind the stats API, deployed on its own. Same layering inside: one file per route or concern | nothing from `src/` |

`server.mjs` is only the production entry: what it does lives in `src/server/node/`, in plain JavaScript
because Node runs it unbuilt.

Never the other way round. Outside a module, import from its `index.ts` barrel; barrels only re-export.

## SOLID in this repo

- **S**: one repository per upstream, one builder per document, one component per visual block.
- **O**: a new link kind or social icon is a schema enum value, a component and one registry line (also
  list it in the template script). No growing `if` chains in pages. The apps page picks
  the link kinds it shows.
- **L**: any adapter behind a port (live, default, fake) is interchangeable and never throws to a page.
- **I**: a component takes only the fields it renders.
- **D**: page loaders receive their repositories; only `src/server/services.ts` constructs adapters.

## Content and data

1. Nothing about an app is hardcoded: the list comes from the stats API, overrides come from content.
2. Remote content is untrusted input. It is schema validated, and URLs are limited to safe schemes.
3. Upstreams are called server side only, cached, time limited, and may fail: serve the last good value or
   a committed fallback. A page never fails because an upstream did.
4. A missing or zero statistic is hidden, never shown as `0`.

## Rendering

1. Server rendered and CDN cacheable: no cookies, nothing per visitor in the HTML.
2. No framework JavaScript in the browser. A script needs a reason that HTML and CSS cannot cover.
3. No third party request except analytics, the app images and the GitHub avatar.
4. The look is a contract. Change class names, spacing, colours or motion only on purpose.
5. Component CSS sits next to its component and is global (no scoped styles), class names unchanged.

## Code

- Folders and files are kebab-case, components PascalCase. No `utils.ts`, `helpers.ts`, `common.ts`.
- Comments are rare and state a why. No em dash in user-facing copy.
- `tests/` mirrors `src/`. Core and data are tested directly with fakes. A bug fix starts with a failing test.
- Done means: `npm run typecheck`, `npm test`, `npm run build`, then a browser check of each kind of page in both
  themes.
- Plans, research, notes and other working artifacts belong in `.docs/`, which is ignored and never committed.

## Decisions of 2026-12-18

- The CSP uses script hashes with `'strict-dynamic'`, plus `require-trusted-types-for 'script'` and a
  Trusted Types policy that only the analytics loader uses, with one fixed allowed URL.
- Analytics shares one Umami website with the portfolio. The two sites are told apart by `data-tag`
  (`bio-link` here), never by a second website.
- The event registry in `src/core/content` is the only place event names and their property keys live.
  Markup and scripts use names from it, and a test checks every `data-umami-event` against it.
- `tests/architecture/` enforces this file: layers, barrels, naming, size caps, core purity, colour tokens.
  `tests/server/budget.test.ts` enforces the weight budgets against `dist/`.
