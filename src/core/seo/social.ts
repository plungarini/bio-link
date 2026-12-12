import type { SiteFacts } from './types';

/** The Person's profiles: the live social links that are web pages (not mailto), then the fixed extras, each once. */
export function withSocialProfiles(facts: SiteFacts, social: { url: string }[]): SiteFacts {
	const sameAs = [...new Set([...social.map(({ url }) => url).filter((url) => /^https?:/.test(url)), ...facts.person.sameAs])];
	return { ...facts, person: { ...facts.person, sameAs } };
}
