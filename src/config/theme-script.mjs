// Plain JS, so astro.config.mjs can hash the very text the page renders for its CSP.
export const THEME_STORAGE_KEY = 'pastel-theme-choice';

/** Runs before first paint so the page never flashes the wrong theme. */
export const THEME_SCRIPT = `(function(){var key=${JSON.stringify(THEME_STORAGE_KEY)};var stored=null;try{stored=localStorage.getItem(key)}catch(e){}var system=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var theme=stored==='light'||stored==='dark'?stored:system;document.documentElement.setAttribute('data-theme',theme);var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=meta.dataset[theme]})();`;
