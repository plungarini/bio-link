// Plain JS, so astro.config.mjs can hash the very text the page renders for its CSP.
import contentVersion from './content-version.json' with { type: 'json' };

/** The analytics script and the site it counts. Must equal SITE.umami (tests/config/umami-loader.test.ts). */
export const UMAMI = {
	src: 'https://cloud.umami.is/script.js',
	websiteId: 'eb53456b-c8dd-4c61-a762-1aae832a90a2',
	domains: 'bio.pietro.lungarini.it',
	/** Tells this site apart from the portfolio in the one shared Umami website. */
	tag: 'bio-link',
	environment: 'production',
};

/** The content version (date and short hash), so errors and speed reports can be filtered by release. */
export const UMAMI_RELEASE = (() => {
	const { date, hash } = contentVersion;
	return `${date}-${String(hash).slice(0, 8)}`;
})();

/** Where the script sends its events: read from its source (`https://gateway.umami.is` is its default host). */
export const UMAMI_BEACON = 'https://gateway.umami.is';

/** Name of the one Trusted Types policy the loader needs, listed in the CSP `trusted-types` directive. */
export const UMAMI_POLICY = 'umami-loader';

/**
 * Inline loader for the analytics tag. With `strict-dynamic` a script added by a hashed script is trusted,
 * while a plain `<script src>` tag would need its own hash. `window.umamiConfig` is the documented start for a
 * tracker injected by another script (it names the host, which the tracker cannot infer from its own address);
 * the data attributes are set before the script is appended, because Umami reads them as it runs.
 */
export const UMAMI_LOADER = [
	`(function(){var src=${JSON.stringify(UMAMI.src)};`,
	`var tt=window.trustedTypes;var policy=tt?tt.createPolicy(${JSON.stringify(UMAMI_POLICY)},{createScriptURL:function(url){if(url!==src)throw new TypeError('blocked');return url}}):null;`,
	`window.umamiConfig={websiteId:${JSON.stringify(UMAMI.websiteId)},hostUrl:${JSON.stringify(UMAMI_BEACON)}};`,
	`var el=document.createElement('script');`,
	`el.setAttribute('data-website-id',${JSON.stringify(UMAMI.websiteId)});`,
	`el.setAttribute('data-domains',${JSON.stringify(UMAMI.domains)});`,
	`el.setAttribute('data-tag',${JSON.stringify(UMAMI.tag)});`,
	`el.setAttribute('data-do-not-track','true');`,
	`el.setAttribute('data-performance','true');`,
	`el.setAttribute('data-exclude-hash','true');`,
	`el.setAttribute('data-errors','true');`,
	`el.setAttribute('data-release',${JSON.stringify(UMAMI_RELEASE)});`,
	`el.setAttribute('data-environment',${JSON.stringify(UMAMI.environment)});`,
	`el.src=policy?policy.createScriptURL(src):src;el.async=true;document.head.appendChild(el)})();`,
].join('');
