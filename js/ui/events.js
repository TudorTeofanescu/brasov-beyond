// What's On: the programme, month by month, from data/events.js.
import { el } from './dom.js';
import { LANG, LOCALE } from './site.js';
import { S } from './strings.js';

const $ = (id) => document.getElementById(id);
const day = (iso) => new Date(`${iso}T12:00:00Z`);
const fmt = (iso, opts) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...opts }).format(day(iso));
const isDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '');
// Month names as `when` writes them. Romanian "mai" (May) is also the word for
// "more", so there it counts only beside a day or a year.
const MONTHS = Array.from({ length: 12 }, (_, i) => fmt(`2026-${String(i + 1).padStart(2, '0')}-01`, { month: 'long' }).toLowerCase())
  .map((name) => (LANG === 'ro' && name === 'mai' ? /\d mai\b|\bmai(?= 20\d\d)/ : new RegExp(`\\b${name}\\b`)));
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
const label = (s) => S.kind(s || 'event');

/** 'YYYY-MM' the event is listed under, or '' when nobody knows yet. */
function monthOf(e, now) {
  let m = /^\d{4}-\d\d/.exec(e.start || '')?.[0];
  if (!m) {
    const words = String(e.when || '').toLowerCase();
    const year = /\b20\d\d\b/.exec(words)?.[0];
    const i = MONTHS.findIndex((name) => name.test(words));
    m = year && i >= 0 ? `${year}-${String(i + 1).padStart(2, '0')}` : '';
    if (m && m < now.slice(0, 7)) return ''; // the text names a past edition: the next date is not known
  }
  return m && m < now.slice(0, 7) ? now.slice(0, 7) : m; // already running: list it now
}

function isPast(e, now) {
  const last = e.end || e.start;
  if (!last) return false;
  return last < now.slice(0, last.length);
}

/** The dates in words, for the request and the door on the home view. */
function inWords(e) {
  if (e.when) return e.when;
  if (!isDay(e.start)) return S.dateOpenInline;
  const long = { day: 'numeric', month: 'long', year: 'numeric' };
  return e.end && e.end !== e.start ? S.range(fmt(e.start, long), fmt(e.end, long)) : fmt(e.start, long);
}

function dates(e, now) {
  if (!e.dateConfirmed || !isDay(e.start)) {
    return el('div', { className: 'ev__date ev__date--open' }, el('span', { textContent: S.dateOpen }), e.when ? el('small', { textContent: e.when }) : '');
  }
  const end = isDay(e.end) && e.end !== e.start ? e.end : null;
  const d = (iso) => String(Number(iso.slice(8)));
  const sameMonth = end && end.slice(0, 7) === e.start.slice(0, 7);
  const week = (iso) => fmt(iso, { weekday: 'short' });
  const running = end && e.start.slice(0, 7) < now.slice(0, 7);
  const small = running ? S.until(fmt(end, { day: 'numeric', month: 'long' })) : !end ? fmt(e.start, { weekday: 'long' }) : sameMonth ? S.weekdays(week(e.start), week(end)) : S.monthUntil(fmt(e.start, { month: 'short' }), fmt(end, { day: 'numeric', month: 'long' }));
  return el('div', { className: 'ev__date' },
    el('span', { className: 'ev__num', 'aria-hidden': 'true', textContent: running ? S.now : sameMonth ? `${d(e.start)}–${d(end)}` : d(e.start) }),
    el('small', { 'aria-hidden': 'true', textContent: small }),
    el('span', { className: 'sr', textContent: inWords({ ...e, when: '' }) }));
}

function official(url, title) {
  if (!/^https?:\/\//.test(url || '')) return '';
  return el('a', { className: 'ev__link', href: url, target: '_blank', rel: 'noopener', 'aria-label': S.officialNamed(title), textContent: S.official });
}

function row(e, now) {
  const stay = el('button', { className: 'ev__stay', type: 'button' }, el('span', { textContent: S.add }));
  stay.setAttribute('aria-label', S.addNamed(e.title));
  stay.addEventListener('click', () => {
    dispatchEvent(new CustomEvent('c11:request-stay', { detail: { interest: 'event', note: S.noteEvent(e.title, inWords(e)) } }));
  });
  const place = [e.venue, e.area].filter((x, i, all) => x && all.indexOf(x) === i && !(i && all[0]?.includes(x))).join(', ');
  const node = el('li', { className: 'ev' },
    dates(e, now),
    el('div', { className: 'ev__what' }, el('h4', { textContent: e.title }), el('p', { className: 'ev__venue', textContent: place }), e.blurb ? el('p', { textContent: e.blurb }) : ''),
    el('div', { className: 'ev__side' }, el('span', { className: 'ev__kind', textContent: label(e.kind) }), stay, official(e.url || e.source, e.title)));
  node.dataset.kind = e.kind || 'event';
  return node;
}

function month(key, list, now) {
  const head = key
    ? [document.createTextNode(fmt(`${key}-01`, { month: 'long' }).replace(/^./, (c) => c.toUpperCase())), el('span', { textContent: ` ${key.slice(0, 4)}` })]
    : [S.later];
  return el('section', { className: 'month' }, el('h3', { className: 'month__name' }, ...head), el('ol', { className: 'month__list' }, ...list.map((e) => row(e, now))));
}

function filters(kinds, root) {
  const bar = el('div', { className: 'kinds', role: 'group', 'aria-label': S.show });
  const pick = (kind) => {
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
    root.querySelectorAll('.ev').forEach((n) => { n.hidden = Boolean(kind) && n.dataset.kind !== kind; });
    root.querySelectorAll('.month').forEach((m) => { m.hidden = !m.querySelector('.ev:not([hidden])'); });
  };
  for (const kind of ['', ...kinds]) {
    const b = el('button', { type: 'button', textContent: kind ? label(kind) : S.everything });
    b.dataset.kind = kind;
    b.setAttribute('aria-pressed', String(!kind));
    b.addEventListener('click', () => pick(kind));
    bar.append(b);
  }
  return bar;
}

export async function initEvents() {
  let data = {};
  try { data = await import('../../data/events.js'); } catch { /* not written yet: the waiting state stays */ }
  const now = today();
  const events = (Array.isArray(data.events) ? data.events : []).filter((e) => e?.title && !isPast(e, now));
  const recurring = (Array.isArray(data.recurring) ? data.recurring : []).filter((r) => r?.title);

  if (events.length) {
    const groups = new Map();
    const rank = (e) => `${monthOf(e, now) || '9999'}|${e.dateConfirmed && isDay(e.start) ? e.start : '9999'}`;
    for (const e of [...events].sort((a, b) => rank(a).localeCompare(rank(b)))) {
      const key = monthOf(e, now);
      groups.set(key, [...(groups.get(key) || []), e]);
    }
    const months = el('div', { className: 'months' }, ...[...groups].map(([k, list]) => month(k, list, now)));
    const kinds = [...new Set(events.map((e) => e.kind || 'event'))];
    const checked = isDay(data.asOf) ? fmt(data.asOf, { day: 'numeric', month: 'long', year: 'numeric' }) : data.asOf;
    $('programme').replaceChildren(
      ...(kinds.length > 1 ? [filters(kinds, months)] : []),
      months,
      el('p', { className: 'programme__note', textContent: `${checked ? S.checked(checked) : ''}${S.canChange}` }),
    );
    const next = [...events].filter((e) => e.dateConfirmed && isDay(e.start)).sort((a, b) => a.start.localeCompare(b.start))[0];
    if (next) $('door-next').textContent = S.next(next.title, inWords(next));
  }

  if (recurring.length) {
    $('regular-list').replaceChildren(...recurring.map((r) => el('li', { className: 'reg' },
      el('h3', { textContent: r.title }),
      el('div', {}, el('p', { className: 'ev__venue', textContent: r.venue || '' }), el('p', { textContent: r.blurb || '' })),
      official(r.url, r.title))));
    $('regular').classList.remove('is-empty');
  }
}
