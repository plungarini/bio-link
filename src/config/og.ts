/** The card that shows when an app page is shared. Colours are the dark theme's, as hex, which Satori reads. */
export const APP_OG = {
	width: 1200,
	height: 630,
	background: '#1f2125',
	tile: '#24272b',
	border: '#3a3e44',
	title: '#f5eddc',
	text: '#a39e93',
	mono: '#8f8a7e',
	link: '#e8688f',
	ink: '#221811',
	/** The pastel of each app colour in the dark theme. */
	pastel: {
		peach: '#dfb396',
		sage: '#a5c8ab',
		lilac: '#bdb8df',
		rose: '#dba9a8',
		butter: '#e1d195',
		mint: '#a3cfc2',
		sky: '#96c6dd',
		clay: '#caa091',
	},
} as const;

/**
 * The card's grain, fitted to the original card: the noise tile's edge in pixels, its opacity at the top left of the
 * card, how much of that is left at the bottom and at the right edge, how far the noise swings around its mean, and
 * the mean colour of the noise (its blue tilt is what gives the card its cool cast).
 */
export const OG_GRAIN = { tile: 512, opacity: 0.12, bottom: 0.38, right: 0.8, gain: 1.5, mean: [78, 89, 94] } as const;

/** The share card layout, in pixels. All three cards share it so the composition is identical. */
export const OG_LAYOUT = {
	/** The safe margin: no text or tile comes closer than this to any edge of the card. */
	padding: 72,
	/** The big tile: the avatar and the app icon share one rounded square. */
	tile: 240,
	gap: 55,
	titleSize: 88,
	monoSize: 28,
	addressSize: 24,
	/** The smallest a line shrinks to when it does not fit the room beside the tile; past that it is cut with an ellipsis. */
	minTitleSize: 44,
	minMonoSize: 18,
	/** Ink gaps, not layout boxes: the card builder compensates the font's own leading. */
	gapTitleSub: 20,
	gapSubNext: 34,
	gapRowAddress: 36,
	gapSubAddress: 36,
	shadow: '0 7px 24px rgba(0,0,0,0.5)',
	/** The avatar tile's border colour and the pink behind its picture; its border width and radius are the app tile's. */
	ring: { color: '#EE9AB5', fill: '#E46898' },
	/** The big tile's border and corner radius (avatar and apps alike), and the app icon inside it. */
	appTile: { border: 5.5, radius: 52, icon: 148 },
	/** The dot clusters: `x`, `y` place the first cluster off the tile's top left corner, `bottomGap` the second one off its bottom. */
	dots: { grid: 6, pitch: 25, radius: 2, color: '#4a4d53', x: -43, y: -62, bottomGap: 33 },
	/** Where the dot clusters sit: the card's left padding and the tile's old top, so the backdrop never moves with the content. */
	backdropAnchor: { left: 60, top: 195 },
	/** The black shade over the background: its opacity at the top, at the bottom and across to the right edge. */
	shade: { top: 0, bottom: 0.22, side: 0.045, color: '#03060c' },
	/** The link icon before the address and the room it takes, in pixels. */
	link: { icon: 24, gap: 20 },
	/** The small tiles: the apps row and the social row (shorter, like the buttons of the original card). */
	smallTile: { apps: 72, social: 62, gap: 14 },
} as const;

/**
 * Hosts the share cards may fetch an app icon from: the Even Hub asset CDN, which is where the stats API points
 * every `assets.icon`. An icon URL on any other host is ignored (the card shows the first letter), so remote
 * content cannot make the server fetch arbitrary addresses.
 */
export const OG_ICON_HOSTS: readonly string[] = ['cdn-pub.evenhub.evenrealities.com'];

/** Limits for fetching one icon: time, body size and how long a failure is remembered. */
export const OG_ICON_FETCH = { timeoutMs: 3000, maxBytes: 64 * 1024, failureTtlMs: 60_000, maxEntries: 128 } as const;
