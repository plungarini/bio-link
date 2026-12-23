import { fetchJson } from '../http';
import type { FetchJsonOptions, FetchLike } from '../http';
import type { TemplateLike } from './server-template';

const TOKEN_URL = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
const API = 'https://firebaseremoteconfig.googleapis.com/v1/projects';

export interface DirectTemplateOptions {
	env?: Record<string, string | undefined>;
	fetch?: FetchLike;
}

type Json = Record<string, unknown>;

function asObject(value: unknown): Json | null {
	return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null;
}

function readProjectId(env: Record<string, string | undefined>): string {
	let configured: unknown;
	try {
		configured = asObject(JSON.parse(env['FIREBASE_CONFIG'] ?? ''))?.['projectId'];
	} catch {
		configured = undefined;
	}
	const id = configured || env['GOOGLE_CLOUD_PROJECT'] || env['GCLOUD_PROJECT'];
	if (typeof id !== 'string' || !id) throw new Error('no project id');
	return id;
}

/** `fetchJson` lets every 2xx through; this reader takes a 200 only. */
function only200(fetcher: FetchLike): FetchLike {
	return async (url, init) => {
		const response = await fetcher(url, init);
		if (response.ok && response.status !== 200) throw new Error(`HTTP ${response.status}`);
		return response;
	};
}

/** Only the status or the error name gets out: other messages can quote the token. */
async function request(step: string, url: string, options: FetchJsonOptions): Promise<Json> {
	let body: unknown;
	try {
		body = await fetchJson(url, options);
	} catch (error) {
		const { name, message } = error instanceof Error ? error : new Error();
		throw new Error(`${step}: ${/^HTTP \d+$/.test(message) ? message : name}`);
	}
	const object = asObject(body);
	if (!object) throw new Error(`${step}: unexpected body`);
	return object;
}

/** This reader does not evaluate conditions, so a template that has any is refused. */
function readParameters(body: Json): Json {
	const { conditions, parameters } = body;
	if (Array.isArray(conditions) && conditions.length) throw new Error('template has conditions');
	const all = asObject(parameters) ?? {};
	for (const parameter of Object.values(all)) {
		const conditional = asObject(asObject(parameter)?.['conditionalValues']);
		if (conditional && Object.keys(conditional).length) throw new Error('template has conditional values');
	}
	return all;
}

/** The published server template over plain fetch, with the Cloud Run service account. Read only. */
export function createDirectTemplate(options: DirectTemplateOptions = {}): TemplateLike {
	const { env = process.env, fetch: given = fetch } = options;
	const fetcher = only200(given);
	let token: { value: string; expiresAt: number } | null = null;
	let parameters: Json = {};

	const readToken = async (): Promise<string> => {
		if (token && Date.now() < token.expiresAt) return token.value;
		const headers = { 'Metadata-Flavor': 'Google' };
		const body = await request('token', TOKEN_URL, { timeoutMs: 500, headers, fetcher });
		const { access_token: value, expires_in: seconds } = body;
		if (typeof value !== 'string' || !value || typeof seconds !== 'number') throw new Error('token: unexpected body');
		token = { value, expiresAt: Date.now() + (seconds - 60) * 1000 };
		return value;
	};

	return {
		load: async () => {
			const project = encodeURIComponent(readProjectId(env));
			const url = `${API}/${project}/namespaces/firebase-server/serverRemoteConfig`;
			const headers = { Authorization: `Bearer ${await readToken()}` };
			const body = await request('template', url, { timeoutMs: 1200, headers, fetcher });
			parameters = readParameters(body);
		},
		evaluate: () => ({
			getString: (key) => {
				const value = asObject(asObject(parameters[key])?.['defaultValue'])?.['value'];
				return typeof value === 'string' ? value : '';
			},
		}),
	};
}
