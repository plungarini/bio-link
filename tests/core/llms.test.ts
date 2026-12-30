import { describe, expect, it } from 'vitest';
import { LLMS_FULL, LLMS_SUMMARY, SUMMARY } from '../../src/config/llms-prose';
import { buildCatalog } from '../../src/core/apps';
import { buildLlmsFull, buildLlmsTxt } from '../../src/core/site-files';
import { HUB, snapshot, statsApp } from './fixtures';

const PAGES = 'https://bio.pietro.lungarini.it/evenhub-apps/';
const three = [
	statsApp('a', 'Ay', { category: ['Education'], tags: ['bird', 'science'], description: 'Intro.\n\n» Head\nBody.' }),
	statsApp('b', 'Bee'),
	statsApp('c', 'Sea', { description: 'Sea tagline. More.' }),
];
const make = (...apps: ReturnType<typeof statsApp>[]) => buildCatalog(snapshot(...apps), [], HUB);

describe('llms.txt', () => {
	const text = buildLlmsTxt(LLMS_SUMMARY, make(...three));

	it('links each app page first, then its listing and Markdown twin', () => {
		expect(text).toContain(
			`- [Ay](${PAGES}ay/): Ay tagline. Category: Education. Tags: bird, science. Listing: ${HUB}a [Markdown](${PAGES}ay/index.md)`,
		);
		expect(text).toContain(`- [Bee](${PAGES}bee/): Bee tagline. Listing: ${HUB}b [Markdown](${PAGES}bee/index.md)`);
	});

	it('names the website of an app that has one, in both files', () => {
		const website = 'https://a.example/';
		const withSite = buildCatalog(snapshot(...three), [{ packageId: 'a', website }], HUB);
		expect(buildLlmsTxt(LLMS_SUMMARY, withSite)).toContain(`Listing: ${HUB}a Website: ${website} [Markdown]`);
		expect(buildLlmsFull(LLMS_FULL, withSite)).toContain(`- Listing: ${HUB}a\n- Website: ${website}\n`);
	});

	it('states the shared summary and real contact links', () => {
		expect(text).toContain(`> ${SUMMARY}`);
		expect(text).toMatch(/- \[Email\]\(mailto:[^)]+\)/);
		expect(text).not.toMatch(/^- Email:/m);
	});

	it('lists a fourth app with no code change, and names no count', () => {
		const four = buildLlmsTxt(LLMS_SUMMARY, make(...three, statsApp('d', 'Dee')));
		expect(four).toContain(`[Dee](${PAGES}dee/)`);
		expect(four).not.toMatch(/\b\d+ apps\b/i);
	});
});

describe('llms-full.txt', () => {
	const text = buildLlmsFull(LLMS_FULL, make(...three, statsApp('d', 'Dee')));

	it('gives each app its own H3 with the description once and the fact lines', () => {
		expect(text).toContain(
			`### Ay\n\nAy tagline. Intro. Head. Body.\n\n- Page: ${PAGES}ay/\n- Markdown: ${PAGES}ay/index.md\n- Listing: ${HUB}a\n- Package: a\n- Category: Education\n- Tags: bird, science`,
		);
		expect(text).toContain('### Dee\n\nDee tagline.');
		expect(text.match(/^### /gm)).toHaveLength(4);
	});

	it('does not repeat a tagline that opens the description', () => {
		expect(text).toContain('### Sea\n\nSea tagline. More.\n');
	});

	it('shares the summary with llms.txt', () => {
		expect(text).toContain(`> ${SUMMARY}`);
	});

	it('keeps remote text from starting headings or lists', () => {
		const evil = buildLlmsFull(
			LLMS_FULL,
			make(statsApp('a', 'Ay\n## Injected', { tagline: '# Boss', description: '# Boss\n- x\n\n## Sneaky' })),
		);
		expect(evil).toContain('### Ay ## Injected');
		expect(evil).not.toMatch(/^#{1,2} (Boss|Sneaky|Injected)/m);
		expect(evil).not.toMatch(/^- x/m);
	});

	it('links the apps page when the catalog is empty', () => {
		for (const out of [buildLlmsTxt(LLMS_SUMMARY, { apps: [] }), buildLlmsFull(LLMS_FULL, { apps: [] })]) {
			expect(out).toContain('list of published apps');
			expect(out).not.toContain(HUB);
		}
	});
});

describe('role wording', () => {
	it('says full stack web developer on every surface and never misspells Even Realities', async () => {
		const { LLMS_SUMMARY, LLMS_FULL, SUMMARY } = await import('../../src/config/llms-prose');
		const { PERSON } = await import('../../src/config/person');
		const text = [SUMMARY, LLMS_SUMMARY.before, LLMS_FULL.before, PERSON.description].join('\n');
		expect(text).not.toMatch(/senior full-stack developer|is a senior developer/i);
		expect(text).not.toContain('EvenRealities');
		expect(SUMMARY).toContain('full stack web developer');
		expect(PERSON.jobTitle).toBe('Full stack web developer');
	});
});
