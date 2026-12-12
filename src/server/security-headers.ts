import { SITE } from '../config/site';
// JSON, so the plain Node entry point can send the same headers.
import securityHeaders from './security-headers.json';

/** Only the platform's own domains are hidden: an unknown host must never deindex the site. */
const PLATFORM_HOST = /\.(hosted|run)\.app$/;

function hostsIn(value: string | null): string[] {
	return (value ?? '')
		.split(',')
		.map((host) => host.trim().toLowerCase().replace(/:\d+$/, ''))
		.filter(Boolean);
}

export function isPlatformOnlyHost(headers: Headers): boolean {
	const forwarded = hostsIn(headers.get('x-forwarded-host'));
	const direct = hostsIn(headers.get('host'));
	// Anyone can send X-Forwarded-Host, so the real domain wins over every other claim.
	if ([...forwarded, ...direct].includes(SITE.host)) return false;
	return PLATFORM_HOST.test(forwarded[0] ?? direct[0] ?? '');
}

/** A page already carries the full policy Astro built for it, so only a missing header is filled in. */
export function applySecurityHeaders(headers: Headers): void {
	for (const [name, value] of Object.entries(securityHeaders)) {
		if (name === 'Content-Security-Policy' && headers.has(name)) continue;
		headers.set(name, value);
	}
}
