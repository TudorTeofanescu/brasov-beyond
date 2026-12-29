// The enquiry: interests stay in step between the experience list, the form
// and `c11:request-stay` ({ interest, note? }; the note goes into the message). Nothing is sent; the visitor copies the text.
import { interests } from '../../data/content.js';
import { scrollToSection } from './views.js';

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
  if (!t) return null;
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

function compose(form) {
  const d = new FormData(form);
  const get = (k) => String(d.get(k) || '').trim();
  const lines = [
    'Request for a stay at Carpenului 11, Brașov',
    null,
    `Name: ${get('name')}`,
    `Email: ${get('email')}`,
    get('country') && `Country: ${get('country')}`,
    get('dates') && `Preferred dates: ${get('dates')}`,
    get('guests') && `Guests: ${get('guests')}`,
    d.getAll('interests').length && `Interests: ${d.getAll('interests').join(', ')}`,
  ].filter((l) => l || l === null).map((l) => l ?? '');
  if (get('message')) lines.push('', get('message'));
  return lines.join('\n');
}

export function initRequest() {
  const form = $('request-form');
  const outcome = $('request-outcome');
  const text = $('request-composed');
  const copied = $('request-copied');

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

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    text.value = compose(form);
    copied.textContent = '';
    form.hidden = true;
    outcome.hidden = false;
    outcome.focus({ preventScroll: true });
    scrollToSection('request');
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
