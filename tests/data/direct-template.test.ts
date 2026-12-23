import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDirectTemplate, openServerTemplate } from '../../src/data/content';
import type { TemplateLike } from '../../src/data/content';

const TOKEN = 'secret-token-value';
const env = { FIREBASE_CONFIG: JSON.stringify({ projectId: 'demo' }) };
const template = { parameters: { home_links: { defaultValue: { value: '[]' } } } };

interface Replies {
	token?: () => Response;
	template?: () => Response;
}

function fakeFetch(replies: Replies = {}) {
	return vi.fn(async (url: string, _init?: RequestInit) => {
		if (url.startsWith('http://metadata.')) {
			return replies.token?.() ?? Response.json({ access_token: TOKEN, expires_in: 3600 });
		}
		return replies.template?.() ?? Response.json(template);
	});
}

const callsTo = (fetch: ReturnType<typeof fakeFetch>, host: string) =>
	fetch.mock.calls.filter(([url]) => url.includes(host));

async function failureOf(replies: Replies): Promise<string> {
	const load = createDirectTemplate({ env, fetch: fakeFetch(replies) }).load();
	return load.then(
		() => 'loaded',
		(error: Error) => error.message,
	);
}

function fakeSdk(): TemplateLike {
	return { load: async () => {}, evaluate: () => ({ getString: () => 'from sdk' }) };
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe('direct template', () => {
	it('reads the server template with a metadata token', async () => {
		const fetch = fakeFetch();
		const direct = createDirectTemplate({ env, fetch });
		await direct.load();
		expect(direct.evaluate().getString('home_links')).toBe('[]');
		expect(direct.evaluate().getString('missing')).toBe('');
		const [tokenCall, templateCall] = fetch.mock.calls;
		expect(tokenCall?.[1]?.headers).toEqual({ 'Metadata-Flavor': 'Google' });
		expect(templateCall?.[0]).toBe(
			'https://firebaseremoteconfig.googleapis.com/v1/projects/demo/namespaces/firebase-server/serverRemoteConfig',
		);
		expect(templateCall?.[1]?.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
		expect(templateCall?.[1]?.method).toBeUndefined();
	});

	it('keeps the token until 60 s before it expires', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(0);
		const fetch = fakeFetch();
		const direct = createDirectTemplate({ env, fetch });
		await direct.load();
		vi.setSystemTime(3_539_000);
		await direct.load();
		expect(callsTo(fetch, 'metadata.')).toHaveLength(1);
		vi.setSystemTime(3_540_000);
		await direct.load();
		expect(callsTo(fetch, 'metadata.')).toHaveLength(2);
	});

	it('rejects a status other than 200', async () => {
		expect(await failureOf({ token: () => new Response('', { status: 404 }) })).toBe('token: HTTP 404');
		expect(await failureOf({ template: () => new Response('', { status: 403 }) })).toBe('template: HTTP 403');
		const partial = () => Response.json(template, { status: 203 });
		expect(await failureOf({ template: partial })).toBe('template: HTTP 203');
	});

	it('rejects a bad body without quoting it', async () => {
		expect(await failureOf({ token: () => new Response(TOKEN) })).toBe('token: SyntaxError');
		expect(await failureOf({ token: () => Response.json({}) })).toBe('token: unexpected body');
		expect(await failureOf({ template: () => Response.json([]) })).toBe('template: unexpected body');
	});

	it('keeps the token out of network errors', async () => {
		const message = await failureOf({
			template: () => {
				throw new TypeError(`invalid header value "Bearer ${TOKEN}"`);
			},
		});
		expect(message).toBe('template: TypeError');
	});

	it('refuses conditions and conditional values', async () => {
		const conditions = () => Response.json({ ...template, conditions: [{ name: 'ios' }] });
		expect(await failureOf({ template: conditions })).toBe('template has conditions');
		const conditional = () => Response.json({ parameters: { a: { conditionalValues: { ios: { value: 'x' } } } } });
		expect(await failureOf({ template: conditional })).toBe('template has conditional values');
		const empty = () => Response.json({ conditions: [], parameters: { a: { conditionalValues: {} } } });
		expect(await failureOf({ template: empty })).toBe('loaded');
	});

	it('reads useInAppDefault as empty', async () => {
		const body = { parameters: { a: { defaultValue: { useInAppDefault: true } } } };
		const fetch = fakeFetch({ template: () => Response.json(body) });
		const direct = createDirectTemplate({ env, fetch });
		await direct.load();
		expect(direct.evaluate().getString('a')).toBe('');
	});

	it('takes the project id from the other variables, or fails', async () => {
		for (const name of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT']) {
			const fetch = fakeFetch();
			await createDirectTemplate({ env: { [name]: 'other' }, fetch }).load();
			expect(callsTo(fetch, '/projects/other/')).toHaveLength(1);
		}
		const fetch = fakeFetch();
		await expect(createDirectTemplate({ env: {}, fetch }).load()).rejects.toThrow('no project id');
		expect(fetch).not.toHaveBeenCalled();
	});
});

describe('server template', () => {
	const onCloudRun = { ...env, K_SERVICE: 'bio-link' };

	it('uses the direct reader on Cloud Run without opening the SDK', async () => {
		const openSdk = vi.fn(async () => fakeSdk());
		const opened = await openServerTemplate({ env: onCloudRun, fetch: fakeFetch(), openSdk });
		await opened.load();
		expect(opened.evaluate().getString('home_links')).toBe('[]');
		expect(openSdk).not.toHaveBeenCalled();
	});

	it('falls back to the SDK for good, with one warning', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const openSdk = vi.fn(async () => fakeSdk());
		const fetch = fakeFetch({ template: () => new Response('', { status: 500 }) });
		const opened = await openServerTemplate({ env: onCloudRun, fetch, openSdk });
		await opened.load();
		await opened.load();
		expect(opened.evaluate().getString('home_links')).toBe('from sdk');
		expect(openSdk).toHaveBeenCalledTimes(1);
		expect(callsTo(fetch, 'firebaseremoteconfig')).toHaveLength(1);
		expect(warn.mock.calls).toEqual([['[remote-config] direct read failed, using the SDK: template: HTTP 500']]);
	});

	it('changes nothing without K_SERVICE', async () => {
		const sdk = fakeSdk();
		const fetch = fakeFetch();
		expect(await openServerTemplate({ env, fetch, openSdk: async () => sdk })).toBe(sdk);
		expect(fetch).not.toHaveBeenCalled();
	});
});
