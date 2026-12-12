import type { SiteContent } from '../../core/content';

export interface ContentRepository {
	getContent(): Promise<SiteContent>;
	/** True while the remote source was never reached, so the answer must not be cached for long. */
	isFallback(): boolean;
}
