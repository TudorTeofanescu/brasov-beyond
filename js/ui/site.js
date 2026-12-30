// Where we are: the page's language and the addresses that depend on it.
// English lives at the root, Romanian under ro/. Both load these same modules;
// the import map in the Romanian pages swaps the text modules (see README.md).
export const LANG = document.documentElement.lang === 'ro' ? 'ro' : 'en';
export const LOCALE = LANG === 'ro' ? 'ro-RO' : 'en-GB';
export const ROOT = new URL('../../', import.meta.url); // the site's own folder, whichever page is open
export const homeOf = (lang) => ROOT.pathname + (lang === 'ro' ? 'ro/' : '');
export const HOME = homeOf(LANG);
export const asset = (path) => new URL(path, ROOT).href;
