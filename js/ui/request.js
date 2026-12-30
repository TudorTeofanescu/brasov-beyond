// The enquiry: interests stay in step between the experience list, the form
// and `c11:request-stay` ({ interest, note? }; the note goes into the message).
// The request goes to the project owner by email through Web3Forms. Without an
// access key, or when sending fails, the visitor gets the text to copy and is
// told that nothing was sent.
import { interests, BRAND, FORM_ACCESS_KEY, HOME_INTEREST } from '../../data/content.js';
import { scrollToSection } from './views.js';
import { LANG } from './site.js';
import { S } from './strings.js';

const ENDPOINT = 'https://api.web3forms.com/submit';
const $ = (id) => document.getElementById(id);
const boxFor = (id) => $(`rq-i-${id}`);

function sync() {
  const n = document.querySelectorAll('#rq-interests input:checked').length;
  document.querySelectorAll('.exp__add').forEach((b) => {
    const on = boxFor(b.dataset.interest).checked;
    b.setAttribute('aria-pressed', String(on));
    b.firstElementChild.textContent = on ? S.added : S.add;
    b.closest('.exp').classList.toggle('is-added', on);
  });
  document.querySelectorAll('[data-count]').forEach((c) => {
    c.hidden = n === 0;
    c.textContent = n;
    c.setAttribute('aria-label', S.count(n));
  });
}

// Change the checkbox the way a visitor would, so the draft restore sees it.
function setInterest(id, on) {
  const box = boxFor(id);
  if (!box || box.checked === on) return;
  box.checked = on;
  box.dispatchEvent(new Event('input', { bubbles: true }));
  box.dispatchEvent(new Event('change', { bubbles: true }));
}

function findInterest(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return interests.find((x) => x.id === HOME_INTEREST); // the 3D walkthrough asks about the home itself
  return interests.find((x) => x.id === t || x.interest.toLowerCase() === t || x.title.toLowerCase() === t)
    || interests.find((x) => x.match.some((m) => t.includes(m)))
    || null;
}

function addToMessage(line) {
  const m = $('rq-message');
  if (m.value.includes(line)) return;
  m.value = `${m.value}${m.value ? '\n' : ''}${line}`;
  m.dispatchEvent(new Event('input', { bubbles: true }));
}

function read(form) {
  const d = new FormData(form);
  const get = (k) => String(d.get(k) || '').trim();
  const wishes = d.getAll('interests');
  const home = boxFor(HOME_INTEREST).checked;
  const subject = home ? S.subjectHome(BRAND) : S.subject(BRAND);
  const lines = [
    subject,
    '',
    S.lineName(get('name')),
    S.lineEmail(get('email')),
    ...(get('dates') ? [S.lineDates(get('dates'))] : []),
    ...(wishes.length ? [S.lineWishes(wishes.join(', '))] : []),
    S.lineLanguage,
    ...(get('message') ? ['', get('message')] : []),
  ];
  return { name: get('name'), email: get('email'), subject, text: lines.join('\n'), trapped: $('rq-botcheck').checked };
}

/** 'sent', 'refused' (the service answered no) or 'silent' (no answer at all). */
async function send(r) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 20000);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: FORM_ACCESS_KEY,
        subject: r.subject,
        from_name: BRAND,
        name: r.name,
        email: r.email,
        message: r.text,
        language: LANG,
        ...(r.trapped ? { botcheck: true } : {}),
      }),
      signal: stop.signal,
    });
    const answer = await res.json().catch(() => ({}));
    return res.ok && answer.success ? 'sent' : 'refused';
  } catch {
    return 'silent';
  } finally {
    clearTimeout(timer);
  }
}

const OUTCOMES = {
  sent: [S.sent, S.sentMore],
  off: [S.off, S.offMore],
  refused: [S.refused, S.refusedMore],
  silent: [S.silent, S.silentMore],
};

// The browser words its checks in its own language, not the page's. Where a
// strings module has a text of its own, that one is shown instead.
function checks(form) {
  const rules = [
    ['rq-name', () => S.needName],
    ['rq-email', (v) => (v.valueMissing ? S.needEmail : S.badEmail)],
    ['rq-consent', () => S.needConsent],
  ];
  for (const [id, say] of rules) {
    const field = $(id);
    field.addEventListener('invalid', () => { if (!field.validity.customError) field.setCustomValidity(say(field.validity)); });
    const clear = () => field.setCustomValidity('');
    field.addEventListener('input', clear);
    field.addEventListener('change', clear);
  }
  form.addEventListener('reset', () => rules.forEach(([id]) => $(id).setCustomValidity('')));
}

export function initRequest() {
  const form = $('request-form');
  const outcome = $('request-outcome');
  const text = $('request-composed');
  const copied = $('request-copied');
  const button = $('request-send');

  $('exp-list').addEventListener('click', (e) => {
    const b = e.target.closest('.exp__add');
    if (b) setInterest(b.dataset.interest, b.getAttribute('aria-pressed') !== 'true');
  });
  checks(form);
  form.addEventListener('change', sync);
  sync();

  const showForm = () => { outcome.hidden = true; form.hidden = false; };

  addEventListener('c11:request-stay', (e) => {
    const wish = e.detail?.interest;
    const hit = findInterest(wish);
    if (hit) setInterest(hit.id, true);
    else if (wish) {
      setInterest('other', true);
      addToMessage(S.noteWish(wish));
    }
    if (e.detail?.note) addToMessage(e.detail.note);
    showForm();
    scrollToSection('request');
    $('request-title').focus({ preventScroll: true });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const request = read(form);
    let result = 'off';
    if (FORM_ACCESS_KEY) {
      const label = button.textContent;
      button.disabled = true;
      button.textContent = S.sending;
      result = await send(request);
      button.disabled = false;
      button.textContent = label;
    }
    const sent = result === 'sent';
    [$('request-say').textContent, $('request-more').textContent] = OUTCOMES[result];
    text.value = request.text;
    text.hidden = $('request-copy').hidden = sent;
    $('request-edit').textContent = sent ? S.another : S.edit;
    copied.textContent = '';
    if (sent) { form.reset(); sync(); }
    form.hidden = true;
    outcome.hidden = false;
    scrollToSection('request');
    outcome.focus({ preventScroll: true });
  });

  $('request-edit').addEventListener('click', () => { showForm(); $('rq-name').focus(); });

  $('request-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      copied.textContent = S.copied;
    } catch {
      text.focus();
      text.select();
      copied.textContent = S.selected;
    }
  });
}
