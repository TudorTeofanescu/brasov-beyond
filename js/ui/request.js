// The enquiry: interests stay in step between the experience list, the form
// and `c11:request-stay` ({ interest, note? }; the note goes into the message).
// The request goes to the project owner by email through Web3Forms. Without an
// access key, or when sending fails, the visitor gets the text to copy and is
// told that nothing was sent.
import { interests, BRAND, FORM_ACCESS_KEY, HOME_INTEREST } from '../../data/content.js';
import { scrollToSection } from './views.js';

const ENDPOINT = 'https://api.web3forms.com/submit';
const $ = (id) => document.getElementById(id);
const boxFor = (id) => $(`rq-i-${id}`);

function sync() {
  const n = document.querySelectorAll('#rq-interests input:checked').length;
  document.querySelectorAll('.exp__add').forEach((b) => {
    const on = boxFor(b.dataset.interest).checked;
    b.setAttribute('aria-pressed', String(on));
    b.firstElementChild.textContent = on ? 'In your request' : 'Add to my request';
    b.closest('.exp').classList.toggle('is-added', on);
  });
  document.querySelectorAll('[data-count]').forEach((c) => {
    c.hidden = n === 0;
    c.textContent = n;
    c.setAttribute('aria-label', `${n} added`);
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
  const subject = home ? `${BRAND}: a request about Carpenului 11` : `${BRAND}: a request`;
  const lines = [
    subject,
    '',
    `Name: ${get('name')}`,
    `Email: ${get('email')}`,
    ...(get('dates') ? [`Dates: ${get('dates')}`] : []),
    ...(wishes.length ? [`Would like: ${wishes.join(', ')}`] : []),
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
  sent: ['Your request has been sent.', 'It went to us by email. A person reads it and answers when they can. This is not a booking, and nothing has been reserved.'],
  off: ['Nothing was sent.', 'The form is not connected yet, because this is a pilot. You can copy your text below and keep it.'],
  refused: ['Nothing was sent.', 'The form service did not accept the request. Go back and try again in a few minutes, or copy your text below and keep it.'],
  silent: ['We could not send this.', 'The form service did not answer, so please assume that nothing arrived. Go back and try again, or copy your text below and keep it.'],
};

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
  form.addEventListener('change', sync);
  sync();

  const showForm = () => { outcome.hidden = true; form.hidden = false; };

  addEventListener('c11:request-stay', (e) => {
    const wish = e.detail?.interest;
    const hit = findInterest(wish);
    if (hit) setInterest(hit.id, true);
    else if (wish) {
      setInterest('other', true);
      addToMessage(`I am interested in: ${wish}`);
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
      button.textContent = 'Sending';
      result = await send(request);
      button.disabled = false;
      button.textContent = label;
    }
    const sent = result === 'sent';
    [$('request-say').textContent, $('request-more').textContent] = OUTCOMES[result];
    text.value = request.text;
    text.hidden = $('request-copy').hidden = sent;
    $('request-edit').textContent = sent ? 'Write another' : 'Change something';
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
      copied.textContent = 'Copied';
    } catch {
      text.focus();
      text.select();
      copied.textContent = 'Selected. Copy it with your keyboard or the text menu.';
    }
  });
}
