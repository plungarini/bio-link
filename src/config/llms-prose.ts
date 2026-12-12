import { PERSON } from './person';
import { APPS_PAGE, SITE } from './site';

/** Prose of llms.txt and llms-full.txt. Only the app list between "before" and "after" is generated. */
const home = `${SITE.url}/`;
const apps = new URL(APPS_PAGE.path, SITE.url).href;
const source = PERSON.sourceCode.url;

export const LLMS_SUMMARY = {
	appsUrl: apps,
	before: `# Pietro Lungarini

> Creative technologist and senior full-stack developer based in Cesena, Italy. Builds consumer apps, AI-native products, and utility tools, plus apps for Even Realities G2 smart glasses. Open to consulting, co-founder roles, and early-stage opportunities.

Pietro is a senior developer with 5 to 10 years of experience shipping products end to end, from Firebase and Google Cloud backends to frontend. Primary stack: Angular, React, TypeScript/Node.js. Remote, EU timezones preferred. Preferred first contact is email.

## Pages

- [Bio and link hub](${home}): Canonical entry point with current contact methods and social profiles.
- [Even Hub apps](${apps}): All apps Pietro has published for Even Realities G2 smart glasses.
- [Portfolio](${SITE.portfolioUrl}): Project history, case studies, and active builds.

## Even Hub apps (Even Realities G2 smart glasses)
`,
	after: `## Source code

- [even-apps on GitHub](${source}): Monorepo with the source of the Even Hub apps.
- [GitHub profile](${PERSON.githubUrl}): All public repositories.

## Contact

- Email: ${SITE.email}
- X/Twitter: ${SITE.social.x}
- Instagram: ${SITE.social.instagram}

## Optional

- [Full version of this file](${home}llms-full.txt): Complete profile with stack, specializations, availability, and working style in one document.
`,
	noApps:
		`- [Even Hub apps](${apps}): The current list of published apps.`,
};

export const LLMS_FULL = {
	appsUrl: apps,
	before: `# Pietro Lungarini

> Creative technologist and senior full-stack developer based in Cesena, Italy. Builds consumer apps, AI-native products, and utility tools where aesthetic taste and engineering depth matter equally. Open to consulting, co-founder roles, and early-stage opportunities.

This is the full version of ${home}llms.txt, with everything in one document.

## About

Pietro is a senior developer with 5 to 10 years of experience shipping products end to end. His work sits at the intersection of refined aesthetics and solid engineering. He builds consumer-facing software that looks and feels considered, backed by infrastructure that holds up under load.

He has shipped production AI/LLM features, builds for emerging hardware platforms including Even Realities G2 smart glasses, and runs the full stack solo when needed, from Firebase or Google cloud infrastructure backends to frontend execution.

## Specializations

- Consumer apps (B2C, viral mechanics, social products)
- AI-native products and LLM-integrated features in production
- Productivity and utility SaaS with sharp UX
- Emerging platforms: wearables and smart glasses (Even Realities G2)

## Stack

**Frontend**
- Angular (primary, strong)
- React (familiar, ships in it)
- Vue, Next.js (working knowledge)

**Backend and Infrastructure**
- TypeScript / Node.js (primary)
- Python (comfortable, secondary)
- Firebase: Firestore, Cloud Functions, Storage, Auth, Hosting
- Google Cloud Platform: IAM, Admin SDK, CI/CD

**Mobile and Wearables**
- PWA and web-first (preferred approach)
- React Native and Flutter
- Native wearable platforms (Even Realities G2)

## The Edge

Most senior developers are strong on either taste or infrastructure. Pietro brings both. Products that look considered, backed by backends that actually work. Solo-shippable end to end, fast prototype to production, no team required.

## Looking For

- Consulting and contract work
- Co-founder opportunities on early-stage products
- Engineering hires at startups (pre-Series A and Series A)
- Experimental side projects and collaborations

## Also Open To

Verticals other developers tend to filter out. Actively interested in:

- Crypto and web3
- Fintech, trading, finance
- Gambling
- Adult and 18+ platforms

## Working Style

- Remote, EU timezones preferred
- Open to relocation for the right opportunity
- Languages: Italian (native), English (near-native fluency), Spanish (reading comprehension)

## Even Hub apps

Pietro publishes apps for Even Realities G2 smart glasses on the Even Hub. All of them are listed at ${apps} and their source lives in the monorepo ${source}.
`,
	after: `## Pages and links

- Bio and link hub: ${home}
- Even Hub apps: ${apps}
- Portfolio and case studies: ${SITE.portfolioUrl}
- GitHub profile: ${PERSON.githubUrl}
- Apps source (even-apps): ${source}

## Contact

Preferred first contact: email.

- Email: ${SITE.email}
- X/Twitter: ${SITE.social.x}
- Instagram: ${SITE.social.instagram}
- GitHub: ${PERSON.githubUrl}
`,
	noApps:
		`- The current list of published apps: ${apps}`,
};
