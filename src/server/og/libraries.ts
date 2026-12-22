import { once } from './once';

/** Both libraries are heavy and only share cards need them, so they load with the first card, not with the server. */
export const loadSharp = once(async () => (await import('sharp')).default);
export const loadSatori = once(async () => (await import('satori')).default);
