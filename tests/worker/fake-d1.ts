import type { D1Database, D1Statement } from '../../server/src/env';

export interface Call {
	sql: string;
	values: unknown[];
}

/** A D1 stand-in: records every statement and answers each one from `answer` (by SQL text). */
export function fakeD1(answer: (sql: string, values: unknown[]) => unknown[] = () => []) {
	const prepared: Call[] = [];
	const batched: Call[][] = [];
	const statement = (sql: string, values: unknown[] = []): D1Statement & Call => ({
		sql,
		values,
		bind: (...next) => statement(sql, next),
		first: async () => (answer(sql, values)[0] as never) ?? null,
		all: async () => ({ results: answer(sql, values) as never[] }),
	});
	const db: D1Database = {
		prepare: (sql) => {
			const made = statement(sql);
			prepared.push(made);
			return {
				...made,
				bind: (...values) => {
					const bound = statement(sql, values);
					prepared.push(bound);
					return bound;
				},
			};
		},
		batch: async (statements) => void batched.push(statements as unknown as Call[]),
	};
	return { db, prepared, batched };
}
