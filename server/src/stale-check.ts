import type { Env } from './env';

const MAX_AGE_HOURS = 20;

/** Pushes an ntfy alert when no good snapshot arrived for a while. Never throws: it runs on a timer. */
export async function staleCheck(env: Env): Promise<void> {
	try {
		const row = await env.DB.prepare('SELECT taken_at FROM snapshots WHERE ok=1 ORDER BY taken_at DESC LIMIT 1').first();
		const age = row ? (Date.now() - Date.parse(row.taken_at)) / 36e5 : null;
		if (age !== null && age < MAX_AGE_HOURS) return;
		if (!env.NTFY_TOPIC) return;
		const body = row
			? `No new Even Hub snapshot for ${Math.round(age!)} h (last: ${row.taken_at}). Check the Pi (aurora): power, network, collector timer, login.`
			: 'No Even Hub snapshot has ever arrived.';
		await fetch('https://ntfy.sh/' + env.NTFY_TOPIC, {
			method: 'POST',
			headers: { Title: 'Even Hub stats are stale', Priority: 'high', Tags: 'warning' },
			body,
		});
	} catch {
		// An alert that fails must not fail the run.
	}
}
