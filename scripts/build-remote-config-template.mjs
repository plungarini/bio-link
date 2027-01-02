import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

// Remote Config caps a parameter description at 100 characters.
const PARAMETERS = [
	{
		key: 'home_links',
		file: 'home-links.json',
		description:
			'id, kind card|referral|highlight|birdie, title, description, note, action, url, enabled, tracking',
	},
	{
		key: 'social_links',
		file: 'social-links.json',
		description: 'Ordered list: id, icon x|mail|instagram|github|linkedin|link, label, url, enabled',
	},
	{
		key: 'app_overrides',
		file: 'app-overrides.json',
		description: 'Order = card order. packageId, color, name, tagline, about, url, website, hidden (optional)',
	},
];

async function toParameter({ file, description }) {
	const source = await readFile(new URL(`src/config/defaults/${file}`, root), 'utf8');
	const value = JSON.stringify(JSON.parse(source));
	return { defaultValue: { value }, description, valueType: 'JSON' };
}

const entries = await Promise.all(
	PARAMETERS.map(async (parameter) => [parameter.key, await toParameter(parameter)]),
);
// The sitemap and structured data date the pages by this, so it must move whenever a value above does.
// Taken from the content version, not the clock, so the file is the same on every run (CI checks that).
const { date } = JSON.parse(await readFile(new URL('src/config/content-version.json', root), 'utf8'));
entries.push([
	'content_updated',
	{
		defaultValue: { value: `${date}T00:00:00Z` },
		description: 'Set to the current UTC time whenever you change a value here (dates the pages)',
		valueType: 'STRING',
	},
]);
const template = { conditions: [], parameters: Object.fromEntries(entries) };

await mkdir(new URL('remote-config/', root), { recursive: true });
await writeFile(
	new URL('remote-config/server-template.json', root),
	`${JSON.stringify(template, null, '\t')}\n`,
);
console.log('Wrote remote-config/server-template.json');
