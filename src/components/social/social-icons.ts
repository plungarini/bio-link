import type { SocialIcon } from '../../core/content';
import GithubIcon from '../icons/GithubIcon.astro';
import InstagramIcon from './icons/InstagramIcon.astro';
import LinkIcon from './icons/LinkIcon.astro';
import LinkedInIcon from './icons/LinkedInIcon.astro';
import MailIcon from './icons/MailIcon.astro';
import XIcon from './icons/XIcon.astro';

type IconComponent = (props: Record<string, never>) => any;

export const SOCIAL_ICON_COMPONENTS: Record<SocialIcon, IconComponent> = {
	x: XIcon,
	mail: MailIcon,
	instagram: InstagramIcon,
	github: GithubIcon,
	linkedin: LinkedInIcon,
	link: LinkIcon,
};
