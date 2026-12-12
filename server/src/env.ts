/** Just the parts of the Workers runtime this worker uses, so the repo needs no extra dependency. */
export interface D1Statement {
	bind(...values: unknown[]): D1Statement;
	first<T = Record<string, any>>(): Promise<T | null>;
	all<T = Record<string, any>>(): Promise<{ results: T[] }>;
}

export interface D1Database {
	prepare(sql: string): D1Statement;
	batch(statements: D1Statement[]): Promise<unknown>;
}

export interface Env {
	DB: D1Database;
	/** Secret: the bearer token of the private routes. */
	API_TOKEN?: string;
	/** Secret: the ntfy.sh topic that gets the "stats are stale" alert. */
	NTFY_TOPIC?: string;
}

/** A JSON value whose shape the Even Hub collector decides, read defensively. */
export type Loose = Record<string, any>;
