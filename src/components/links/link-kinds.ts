import type { LinkKind } from '../../core/content';
import BirdieCard from './BirdieCard.astro';
import BmcCard from './BmcCard.astro';
import type { LinkEntryProps } from './link-entry';
import LinkCard from './LinkCard.astro';
import RefCard from './RefCard.astro';

type LinkKindComponent = (props: LinkEntryProps) => any;

export const LINK_KIND_COMPONENTS: Record<LinkKind, LinkKindComponent> = {
	card: LinkCard,
	referral: RefCard,
	highlight: BmcCard,
	birdie: BirdieCard,
};
