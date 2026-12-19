import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');
const pages = ['src/pages/index.astro', 'src/pages/404.astro', 'src/pages/evenhub-apps/index.astro', 'src/pages/evenhub-apps/[slug].astro'];

describe('page landmarks', () => {
	it('the layout puts the header and footer slots outside main', () => {
		const layout = read('src/layouts/BaseLayout.astro');
		const main = layout.slice(layout.indexOf('<main'), layout.indexOf('</main>'));
		expect(main).not.toContain('slot name=');
		expect(layout.indexOf('slot name="header"')).toBeLessThan(layout.indexOf('<main'));
		expect(layout.indexOf('slot name="footer"')).toBeGreaterThan(layout.indexOf('</main>'));
	});

	it.each(pages)('%s sends the top bar and footer to the banner and contentinfo slots', (page) => {
		const source = read(page);
		const header = source.match(/<Fragment slot="header">([\s\S]*?)<\/Fragment>\s*(?=[\s\S]*<\/BaseLayout>)/);
		expect(header?.[1]).toContain('<TopBar');
		expect(source).toMatch(/<Fragment slot="footer">\s*<Footer \/>\s*<\/Fragment>/);
		const rest = source.replace(/<Fragment slot="(header|footer)">[\s\S]*?<\/Fragment>/g, '');
		expect(rest).not.toContain('<TopBar');
		expect(rest).not.toContain('<Footer');
	});
});
