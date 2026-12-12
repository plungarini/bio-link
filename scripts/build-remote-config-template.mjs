import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

// Remote Config caps a parameter description at 100 characters.
const PARAMETERS = [
	{
		key: 'home_links',
		file: 'home-links.json',
		description:
			'List: id, kind card|referral|highlight, title, description, note, url, enabled, tracking',
	},
	{
		key: 'social_links',
		file: 'social-links.json',
		description: 'Ordered list: id, icon x|mail|instagram|github|link, label, url, enabled',
	},
	{
		key: 'app_overrides',
		file: 'app-overrides.json',
		description: 'Order = card order. packageId, color, name, tagline, about, url, hidden (optional)',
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
const template = { conditions: [], parameters: Object.fromEntries(entries) };

await mkdir(new URL('remote-config/', root), { recursive: true });
await writeFile(
	new URL('remote-config/server-template.json', root),
	`${JSON.stringify(template, null, '\t')}\n`,
);
console.log('Wrote remote-config/server-template.json');
