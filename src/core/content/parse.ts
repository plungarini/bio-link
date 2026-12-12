import { z } from 'zod';
import { appOverrideSchema, homeLinkSchema, socialLinkSchema } from './schema';
import type { SiteContent } from './types';

type RawContent = Partial<Record<keyof SiteContent, string>>;
type OnInvalid = (key: string, reason: string) => void;

export function parseSiteContent(
	raw: RawContent,
	fallback: SiteContent,
	onInvalid?: OnInvalid,
): SiteContent {
	const read = <T>(key: keyof SiteContent, item: z.ZodType<T>, otherwise: T[]): T[] => {
		const json = raw[key];
		if (json === undefined) return otherwise;
		const result = parseList(json, item);
		if (result.ok) return result.items;
		onInvalid?.(key, result.reason);
		return otherwise;
	};
	const updatedAt = readDate(raw.updatedAt, onInvalid);
	return {
		homeLinks: read('homeLinks', homeLinkSchema, fallback.homeLinks),
		socialLinks: read('socialLinks', socialLinkSchema, fallback.socialLinks),
		appOverrides: read('appOverrides', appOverrideSchema, fallback.appOverrides),
		...(updatedAt && { updatedAt }),
	};
}

function readDate(value: string | undefined, onInvalid?: OnInvalid): string | undefined {
	if (value === undefined) return undefined;
	if (!Number.isNaN(Date.parse(value))) return value;
	onInvalid?.('updatedAt', 'not a date');
	return undefined;
}

function parseList<T>(
	json: string,
	item: z.ZodType<T>,
): { ok: true; items: T[] } | { ok: false; reason: string } {
	let value: unknown;
	try {
		value = JSON.parse(json);
	} catch {
		return { ok: false, reason: 'not valid JSON' };
	}
	const parsed = z.array(item).safeParse(value);
	if (parsed.success) return { ok: true, items: parsed.data };
	const reason = parsed.error.issues
		.map((issue) => `${issue.path.join('.') || 'value'}: ${issue.message}`)
		.join('; ');
	return { ok: false, reason };
}
