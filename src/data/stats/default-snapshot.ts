import snapshot from '../../config/defaults/apps-snapshot.json';
import type { StatsSnapshot } from '../../core/apps';
import { parseSnapshot } from './parse-snapshot';

/** The committed app list, without counters, for when the API has never answered. */
export function readDefaultSnapshot(): StatsSnapshot {
	return parseSnapshot(snapshot);
}
