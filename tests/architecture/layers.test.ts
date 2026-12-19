import { describe, expect, it } from 'vitest';
import { filesUnder, importsOf, read } from './source-files';

const files = filesUnder('src', /\.(ts|mjs|astro)$/);

/** The layer table of ARCHITECTURE.md. A layer always may import itself. */
const LAYERS: Record<string, string[]> = {
	core: [],
	config: ['core'],
	data: ['core', 'config'],
	server: ['core', 'config', 'data', 'assets'],
	components: ['core', 'config', 'assets', 'client'],
	client: [],
};

/** Core modules and the core modules each may import. A file at the root of core imports none. */
const CORE: Record<string, string[]> = {
	content: [],
	apps: ['content'],
	github: [],
	og: ['apps'],
	seo: ['apps', 'github', 'content'],
	'site-files': ['seo', 'apps', 'github', 'content'],
};

const layerOf = (path: string) => path.split('/')[1] ?? '';
const moduleOf = (path: string) => /^src\/core\/([^/.]+)(?:\/|$)/.exec(path)?.[1];

describe('layers', () => {
	it('scans the source tree', () => {
		expect(files.length).toBeGreaterThan(40);
	});

	it('only imports downwards', () => {
		const broken = files.flatMap((file) => {
			const allowed = LAYERS[layerOf(file)];
			if (!allowed) return [];
			return importsOf(file)
				.filter(({ target }) => target?.startsWith('src/'))
				.filter(({ target }) => ![layerOf(file), ...allowed].includes(layerOf(target!)))
				.map(({ specifier }) => `${file} must not import ${specifier}`);
		});
		expect(broken).toEqual([]);
	});

	it('keeps core to zod and itself, and the client free of packages', () => {
		const broken = files.flatMap((file) => {
			const layer = layerOf(file);
			if (layer !== 'core' && layer !== 'client') return [];
			return importsOf(file)
				.filter(({ specifier, target }) => !target && !(layer === 'core' && specifier === 'zod'))
				.map(({ specifier }) => `${file} must not import ${specifier}`);
		});
		expect(broken).toEqual([]);
	});

	it('follows the core module graph, so it has no cycles', () => {
		const broken = files.flatMap((file) => {
			if (layerOf(file) !== 'core') return [];
			const own = moduleOf(file);
			const allowed = own ? CORE[own] : [];
			if (!allowed) return [`${file}: core module "${own}" is not in the graph of this test`];
			return importsOf(file)
				.flatMap(({ target }) => (target && moduleOf(target)) || [])
				.filter((other) => other !== own && !allowed.includes(other))
				.map((other) => `${file} must not import core/${other}`);
		});
		expect(broken).toEqual([]);
	});

	it('keeps the stats worker free of src', () => {
		const worker = filesUnder('server/src', /\.ts$/);
		expect(worker.length).toBeGreaterThan(0);
		const broken = worker.flatMap((file) =>
			importsOf(file)
				.filter(({ target }) => target?.startsWith('src/'))
				.map(({ specifier }) => `${file} must not import ${specifier}`),
		);
		expect(broken).toEqual([]);
	});

	it('lets components fetch nothing', () => {
		const broken = files
			.filter((file) => layerOf(file) === 'components')
			.filter((file) => /\bfetch\(/.test(read(file)))
			.map((file) => `${file} must not fetch`);
		expect(broken).toEqual([]);
	});

	it('constructs adapters only in src/server/services.ts', () => {
		const broken = files
			.filter((file) => !['src/server/services.ts'].includes(file) && /^src\/(pages|layouts|components)\//.test(file))
			.filter((file) => importsOf(file).some(({ target }) => target?.startsWith('src/data')))
			.map((file) => `${file} must not import the data layer`);
		expect(broken).toEqual([]);
	});
});
