import { parseSiteContent } from '../../core/content';
import type { SiteContent } from '../../core/content';
import { createCachedValue } from '../cache';
import { warnOnFailure, withTimeout } from '../http';
import type { ContentRepository } from './repository';
import { openServerTemplate } from './server-template';
import type { TemplateLike } from './server-template';

const PARAMETERS = {
	homeLinks: 'home_links',
	socialLinks: 'social_links',
	appOverrides: 'app_overrides',
	updatedAt: 'content_updated',
} as const;

export interface RemoteContentOptions {
	fallback: SiteContent;
	openTemplate?: () => Promise<TemplateLike>;
	now?: () => number;
}

function readParameters(template: TemplateLike): Partial<Record<keyof typeof PARAMETERS, string>> {
	const config = template.evaluate();
	const raw: Partial<Record<keyof typeof PARAMETERS, string>> = {};
	for (const [field, parameter] of Object.entries(PARAMETERS)) {
		// An unpublished parameter reads as '', which means "use the default", not "invalid".
		const value = config.getString(parameter);
		if (value) raw[field as keyof typeof PARAMETERS] = value;
	}
	return raw;
}

function warnInvalid(key: string, reason: string): void {
	console.warn(`[remote-config] ${key} ignored: ${reason.slice(0, 160)}`);
}

export function createRemoteContentRepository(options: RemoteContentOptions): ContentRepository {
	const { fallback, openTemplate = openServerTemplate, now } = options;
	let template: TemplateLike | null = null;
	let loaded = false;

	const load = async (): Promise<SiteContent> => {
		template ??= await openTemplate();
		// The first load also pays for credentials and TLS (3.5 s from a laptop). Visitors never wait for
		// it: a cold read gives up after 800 ms and serves the defaults.
		await withTimeout(template.load(), loaded ? 1500 : 10_000);
		loaded = true;
		return parseSiteContent(readParameters(template), fallback, warnInvalid);
	};
	const cache = createCachedValue({
		load: warnOnFailure('remote-config', load),
		ttlMs: 5 * 60_000,
		maxStaleMs: 30 * 60_000,
		retryMs: 30_000,
		...(now && { now }),
	});

	return {
		getContent: async () => (await cache.get()) ?? fallback,
		isFallback: (content) => content === fallback,
	};
}
