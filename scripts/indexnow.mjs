// Tells Bing, Yandex, Naver and Seznam which pages changed (https://www.indexnow.org). Google does not
// take part: it reads the sitemap dates. A dry run is the default; --send really posts.
//
//   npm run indexnow                          what would be sent, for every page
//   npm run indexnow -- --since 24h           only pages changed in the last day
//   npm run indexnow -- --since 24h --send    post it (needs the site live with the key file)
//   --wait-for-version <12 hex>               first wait until the live site serves that release
import { pathToFileURL } from 'node:url';

/** Public by design: the search engine fetches `/<key>.txt` to check the site owns it. */
export const INDEXNOW_KEY = 'a9e94f18d8929947120217eadd0eed3f';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const SITE = 'https://bio.pietro.lungarini.it';

const decode = (text) =>
	text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[name]);

/** The pages of a sitemap, each with its date when it has one. */
export function parseSitemap(xml) {
	return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => {
		const url = /<loc>\s*([^<]+?)\s*<\/loc>/.exec(entry)?.[1];
		const modified = /<lastmod>\s*([^<]+?)\s*<\/lastmod>/.exec(entry)?.[1];
		return { url: decode(url ?? ''), ...(modified && { modified }) };
	}).filter(({ url }) => url);
}

/** Pages of the host changed since the time. A page with no date may have changed, so it is kept. */
export function selectUrls(pages, host, since) {
	return pages
		.filter(({ url }) => new URL(url).host === host)
		.filter(({ modified }) => !since || !modified || Date.parse(modified) >= since.getTime())
		.map(({ url }) => url);
}

export function buildPayload(host, urlList) {
	return { host, key: INDEXNOW_KEY, keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`, urlList };
}

/** Waits until the live site reports this release (its `X-Content-Version` header), or throws. */
export async function waitForVersion({
	site,
	version,
	fetcher = fetch,
	sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
	attempts = 60,
	intervalMs = 20_000,
}) {
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const response = await fetcher(`${site}/`);
			if (response.headers.get('x-content-version') === version) return;
		} catch {
			// The site may be restarting while the release rolls out.
		}
		if (attempt < attempts) await sleep(intervalMs);
	}
	throw new Error(`Release ${version} is not live at ${site} yet: nothing was sent.`);
}

function readSince(value) {
	if (!value) return undefined;
	const hours = /^(\d+)h$/.exec(value);
	const since = hours ? new Date(Date.now() - Number(hours[1]) * 3_600_000) : new Date(value);
	if (Number.isNaN(since.getTime())) throw new Error('--since takes a time like 24h or 2026-12-12T00:00:00Z');
	return since;
}

const REASONS = {
	400: 'the request was malformed',
	403: 'the key was not found at the site: the key file must be live first',
	422: 'a url does not belong to the host, or the key is not valid',
	429: 'too many requests: wait before sending again',
};

async function main(args) {
	const option = (name) => args[args.indexOf(name) + 1];
	const site = args.includes('--site') ? option('--site') : SITE;
	const send = args.includes('--send');
	const since = readSince(args.includes('--since') ? option('--since') : undefined);

	if (args.includes('--wait-for-version')) await waitForVersion({ site, version: option('--wait-for-version') });
	const response = await fetch(`${site}/sitemap.xml`);
	if (!response.ok) throw new Error(`${site}/sitemap.xml answered ${response.status}`);
	const host = new URL(site).host;
	const urls = selectUrls(parseSitemap(await response.text()), host, since);
	if (urls.length === 0) return console.log('No page changed in that time: nothing to send.');

	const payload = buildPayload(host, urls);
	console.log(`${send ? 'Sending' : 'Dry run, would send'} ${urls.length} url(s) to ${ENDPOINT}:`);
	console.log(JSON.stringify(payload, null, 2));
	if (!send) return console.log('Add --send to post it.');

	const answer = await fetch(ENDPOINT, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
		body: JSON.stringify(payload),
	});
	if (answer.status === 200 || answer.status === 202) return console.log(`Accepted (${answer.status}).`);
	throw new Error(`IndexNow answered ${answer.status}: ${REASONS[answer.status] ?? 'unexpected answer'}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main(process.argv.slice(2)).catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
}
