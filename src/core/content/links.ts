export function linkAttributes(
	url: string,
	sponsored = false,
): { target?: '_blank'; rel?: string } {
	if (!/^https?:\/\//i.test(url)) return {};
	return { target: '_blank', rel: sponsored ? 'sponsored noopener' : 'noopener' };
}
