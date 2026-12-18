type Theme = 'light' | 'dark';

const root = document.documentElement;
const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const storageKey = button?.dataset['storageKey'] ?? '';
const system = window.matchMedia('(prefers-color-scheme: dark)');

function apply(theme: Theme): void {
	root.setAttribute('data-theme', theme);
	button?.setAttribute('aria-pressed', String(theme === 'dark'));
	const color = meta?.dataset[theme];
	if (meta && color) meta.content = color;
}

function hasStoredChoice(): boolean {
	try {
		const stored = localStorage.getItem(storageKey);
		return stored === 'light' || stored === 'dark';
	} catch {
		return false;
	}
}

// The theme script has already set the attribute before first paint; mirror it on the button.
apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

// Kept in memory too, so a click still wins when storage is blocked.
let chosen = hasStoredChoice();

button?.addEventListener('click', () => {
	const next: Theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
	apply(next);
	chosen = true;
	try {
		localStorage.setItem(storageKey, next);
	} catch {
		// Storage is blocked: the choice lasts for this page view only.
	}
	window.umami?.track('theme_toggle', { theme: next });
});

system.addEventListener('change', (event) => {
	if (!chosen) apply(event.matches ? 'dark' : 'light');
});

export {};
