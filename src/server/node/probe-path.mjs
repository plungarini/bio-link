/** A hidden file or folder anywhere in the path, except the public `/.well-known/` folder. */
const HIDDEN = /\/\.(?!well-known\/)/;
/** Server-side script and dump extensions this site never serves. */
const FOREIGN = /\.(php\d?|aspx?|jspx?|cgi|sql|bak|ini|env)$/i;

/**
 * True for an address only a vulnerability scanner asks for, such as `/.env` or `/info.php`. It gets a plain
 * 404 of a few bytes: drawing the full 404 page for each one costs CPU for nobody.
 *
 * @param {string} url
 */
export function isProbePath(url) {
	const path = url.split(/[?#]/)[0] ?? '';
	return HIDDEN.test(path) || FOREIGN.test(path);
}
