/** Asks GitHub for the avatar at the size it is painted on a 3x screen. */
export function sizedAvatar(avatarUrl: string, size: number): string {
	const url = new URL(avatarUrl);
	url.searchParams.set('s', String(size));
	return url.href;
}
