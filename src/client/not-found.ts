// The tracker records the page view with its address; this event only marks it as a missing page.
const MAX_PATH = 100;

window.umami?.track('not_found_view', { path: location.pathname.slice(0, MAX_PATH) });

export {};
