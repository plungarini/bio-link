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

/** The page's grain in the dark theme: the noise tile's edge in pixels and its opacity over the card. */
export const OG_GRAIN = { tile: 512, opacity: 0.05 } as const;

/** The share card layout, in pixels. All three cards share it so the composition is identical. */
export const OG_LAYOUT = {
	padding: 60,
	/** The big tile: the avatar and the app icon share one rounded square. */
	tile: 240,
	gap: 44,
	/** The text column: the card minus both paddings, the tile and the gap. Wide enough for a 47 character tagline. */
	column: 796,
	titleSize: 88,
	monoSize: 28,
	addressSize: 24,
	/** Ink gaps, not layout boxes: the card builder compensates the font's own leading. */
	gapTitleSub: 20,
	gapSubNext: 34,
	gapRowAddress: 36,
	gapSubAddress: 36,
	/** How many lines the app tagline may take. */
	subLines: 2,
	/** The mono font's advance as a share of its size, to tell whether a word fits a line. */
	monoAdvance: 0.6,
	shadow: '0 7px 24px rgba(0,0,0,0.5)',
	/** The avatar tile's border colour and the pink behind its picture; its border width and radius are the app tile's. */
	ring: { color: '#EE9AB5', fill: '#E46898' },
	/** The big tile's border and corner radius (avatar and apps alike), and the app icon inside it. */
	appTile: { border: 5.5, radius: 52, icon: 148 },
	/** The dot clusters: `x`, `y` place the first cluster off the tile's top left corner, `bottomGap` the second one off its bottom. */
	dots: { grid: 6, pitch: 25, radius: 2, color: '#4a4d53', x: -43, y: -62, bottomGap: 33 },
} as const;

/**
 * Hosts the share cards may fetch an app icon from: the Even Hub asset CDN, which is where the stats API points
 * every `assets.icon`. An icon URL on any other host is ignored (the card shows the first letter), so remote
 * content cannot make the server fetch arbitrary addresses.
 */
export const OG_ICON_HOSTS: readonly string[] = ['cdn-pub.evenhub.evenrealities.com'];

/** Limits for fetching one icon: time, body size and how long a failure is remembered. */
export const OG_ICON_FETCH = { timeoutMs: 3000, maxBytes: 64 * 1024, failureTtlMs: 60_000, maxEntries: 128 } as const;
