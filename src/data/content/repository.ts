import type { SiteContent } from '../../core/content';

export interface ContentRepository {
	getContent(): Promise<SiteContent>;
	/** True for the committed stand-in of a remote source, which must not be cached for long. */
	isFallback(content: SiteContent): boolean;
}
