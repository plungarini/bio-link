import { SOCIAL_SLOT } from '../core/site-files';
import { PERSON } from './person';
import { APPS_PAGE, SITE } from './site';

/** Prose of llms.txt and llms-full.txt. The app list and the social profiles are generated from live data. */
const home = `${SITE.url}/`;
const apps = new URL(APPS_PAGE.path, SITE.url).href;
const source = PERSON.sourceCode.url;

/** One summary for every text file and Markdown page, so they never disagree. */
export const SUMMARY = `Creative technologist and full stack web developer based in ${SITE.location}. He builds consumer apps, AI-native products and utility tools, plus apps for Even Realities G2 smart glasses. Open to consulting, co-founder roles and early-stage work.`;

/** Who, what, where and how to reach, in plain words, for the Markdown home page. */
export const ABOUT = `Pietro Lungarini is a full stack web developer based in ${SITE.location}. He builds consumer apps, AI-native products, utility tools and apps for Even Realities G2 smart glasses, and works remote with EU timezones preferred. The best first contact is email: ${SITE.email}.`;

const contacts = `- [Email](mailto:${SITE.email}): Best way to reach him first.
${SOCIAL_SLOT}`;

export const LLMS_SUMMARY = {
	appsUrl: apps,
	before: `# Pietro Lungarini

> ${SUMMARY}

Pietro is a full stack web developer with 5 to 10 years of experience, shipping products end to end from Firebase and Google Cloud backends to the frontend. He works mostly in Angular, React and TypeScript/Node.js, remotely, with EU timezones preferred. The best first contact is email.

## Pages

- [Bio and link hub](${home}): Main entry point, with current contact details and social profiles.
- [Even Hub apps](${apps}): All apps Pietro has published for Even Realities G2 smart glasses.
- [Portfolio](${SITE.portfolioUrl}): Project history, case studies, and active builds.

## Even Hub apps (Even Realities G2 smart glasses)
`,
	after: `## Source code

- [even-apps on GitHub](${source}): Monorepo with the source of the Even Hub apps.
- [GitHub profile](${PERSON.githubUrl}): All public repositories.

## Contact

${contacts}

## Optional

- [Full version of this file](${home}llms-full.txt): Complete profile with stack, specializations, availability, and working style in one document.
`,
	noApps:
		`- [Even Hub apps](${apps}): The current list of published apps.`,
};

export const LLMS_FULL = {
	appsUrl: apps,
	before: `# Pietro Lungarini

> ${SUMMARY}

This is the full version of ${home}llms.txt, with everything in one document.

## About

Pietro is a full stack web developer with 5 to 10 years of experience shipping products end to end. He builds consumer-facing software with a careful look and feel, on infrastructure that holds up under load.

He has shipped AI/LLM features in production, builds for emerging hardware such as Even Realities G2 smart glasses, and can run the full stack alone, from Firebase or Google Cloud backends to the frontend.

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

Most senior developers are strong on either taste or infrastructure. Pietro does both, and can ship a product alone from prototype to production.

## Looking For

- Consulting and contract work
- Co-founder opportunities on early-stage products
- Engineering hires at startups (pre-Series A and Series A)
- Experimental side projects and collaborations

## Also Open To

Verticals other developers tend to skip. He is interested in:

- Crypto and web3
- Fintech, trading, finance
- Gambling
- Adult and 18+ platforms

## Working Style

- Remote, EU timezones preferred
- Open to relocation for the right opportunity
- Languages: Italian (native), English (near-native fluency), Spanish (reading comprehension)

## Even Hub apps

Pietro publishes apps for Even Realities G2 smart glasses on the Even Hub. All of them are listed at [${apps}](${apps}) and their source lives in the monorepo [${source}](${source}).
`,
	after: `## Pages and links

- [Bio and link hub](${home})
- [Even Hub apps](${apps})
- [Portfolio and case studies](${SITE.portfolioUrl})
- [GitHub profile](${PERSON.githubUrl})
- [Apps source (even-apps)](${source})

## Contact

${contacts}
`,
	noApps:
		`- [Even Hub apps](${apps}): The current list of published apps.`,
};
