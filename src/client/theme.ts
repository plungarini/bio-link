type Theme = 'light' | 'dark';

const root = document.documentElement;
const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const storageKey = button?.dataset['storageKey'] ?? '';
const system = window.matchMedia('(prefers-color-scheme: dark)');

function apply(theme: Theme): void {
	root.setAttribute('data-theme', theme);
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
	window.umami?.track('ui_toggle', { control: 'theme', value: next });
});

system.addEventListener('change', (event) => {
	if (!chosen) apply(event.matches ? 'dark' : 'light');
});

export {};
