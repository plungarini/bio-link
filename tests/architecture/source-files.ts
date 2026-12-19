import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** Project-relative paths, forward slashes, of every file under a folder. */
export function filesUnder(folder: string, pattern = /./): string[] {
	const start = join(ROOT, folder);
	if (!existsSync(start)) return [];
	return readdirSync(start, { recursive: true, encoding: 'utf8' })
		.map((name) => join(start, name))
		.filter((path) => statSync(path).isFile())
		.map((path) => relative(ROOT, path).split(sep).join('/'))
		.filter((path) => pattern.test(path));
}

export const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');

const STRING_OR_COMMENT =
	/('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/[^\n]*/g;

/** Comments are blanked, line numbers stay. */
export function withoutComments(text: string): string {
	return text.replace(STRING_OR_COMMENT, (match, string?: string) => string ?? match.replace(/[^\n]/g, ' '));
}

/** An `.astro` file's code is its frontmatter; other files are all code. */
export function codeOf(file: string): string {
	const text = read(file);
	if (!file.endsWith('.astro')) return withoutComments(text);
	return withoutComments(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '');
}

const SPECIFIER =
	/(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s*['"]([^'"]+)['"]/gm;

export interface Import {
	specifier: string;
	/** Project-relative target of a relative import, `undefined` for a package. */
	target: string | undefined;
}

/** Astro bundles what a component's `<script>` imports, so those count as its imports too. */
function scriptsOf(file: string): string {
	if (!file.endsWith('.astro')) return '';
	const markup = read(file).replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
	return [...markup.matchAll(/<script\b[^>]*(?<!\/)>([\s\S]*?)<\/script>/g)]
		.map((match) => withoutComments(match[1] ?? ''))
		.join('\n');
}

export function importsOf(file: string): Import[] {
	return [...`${codeOf(file)}\n${scriptsOf(file)}`.matchAll(SPECIFIER)].map((match) => {
		const specifier = match[1] ?? match[2] ?? match[3] ?? '';
		const target = specifier.startsWith('.')
			? relative(ROOT, resolve(ROOT, dirname(file), specifier)).split(sep).join('/')
			: undefined;
		return { specifier, target };
	});
}

/** `path:line` of every match, for failure messages. */
export function matchesIn(file: string, text: string, pattern: RegExp): string[] {
	return text
		.split('\n')
		.flatMap((line, index) => (pattern.test(line) ? [`${file}:${index + 1}: ${line.trim().slice(0, 120)}`] : []));
}

/** Newest modification time, in ms, of a file or of any file under a folder; 0 when it does not exist. */
export function newestMtime(path: string): number {
	if (!existsSync(path)) return 0;
	const stat = statSync(path);
	if (!stat.isDirectory()) return stat.mtimeMs;
	return readdirSync(path, { recursive: true, encoding: 'utf8' })
		.map((name) => statSync(join(path, name)))
		.filter((entry) => entry.isFile())
		.reduce((newest, entry) => Math.max(newest, entry.mtimeMs), 0);
}

/** Throws when anything the build reads is newer than its server entry. */
export function assertBuildFresh(entry: string, sources: string[]): void {
	if (!existsSync(entry)) throw new Error('dist is stale: run npm run build');
	const built = statSync(entry).mtimeMs;
	const stale = sources.filter((source) => newestMtime(source) > built);
	if (stale.length > 0) throw new Error('dist is stale: run npm run build');
}

/** The check the guard tests run before they read `dist/`. */
export function assertDistFresh(outDir = join(ROOT, 'dist')): void {
	assertBuildFresh(join(outDir, 'server/entry.mjs'), ['src', 'public', 'astro.config.mjs'].map((name) => join(ROOT, name)));
}
