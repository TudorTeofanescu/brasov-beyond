// Builds the list sections from data/content.js. Runs before
// DOMContentLoaded so the form-restore snippet sees every field.
import { rooms, homes, experiences, seasons, interests, views, sectionLabels } from '../../data/content.js';
import { el } from './dom.js';
import { panoButton } from './pano.js';
import { HOME } from './site.js';
import { S } from './strings.js';

// Placeholder pictures: flat walls and one light source, 800 x 560.
const STUDIES = {
  living: '<path class="a" d="M0 0h800v560H0z"/><path class="c" d="M0 400h800v160H0z"/><path class="l" d="M190 110h92v190h-92zM300 110h92v290h-92z"/><path class="m" d="M300 400h92l150 160H400z"/><path class="n" d="M190 400h92l118 160H262z"/><path class="b" d="M566 336h234v104H566zM538 366h34v74h-34z"/>',
  kitchen: '<path class="a" d="M0 0h800v560H0z"/><path class="b" d="M430 0h370v190H430z"/><path class="c" d="M400 330h400v230H400z"/><path class="n" d="M430 200h370v130H430z"/><path class="l" d="M600 0h3v118h-3zM556 118h90l26 40H530z"/><path class="m" d="M400 322h400v10H400z"/><path class="l" d="M110 70h118v490H110z"/><path class="a" d="M165 70h6v490h-6zM110 310h118v6H110z"/>',
  bed1: '<path class="a" d="M0 0h800v560H0z"/><path class="s" d="M250 90h330v210H250z"/><path class="q" d="M250 226c70-60 130-34 190-52s100-6 140 20v106H250z"/><path class="b" d="M170 60h96v330h-96zM564 60h96v330h-96z"/><path class="c" d="M0 440h800v120H0z"/><path class="t" d="M120 392h560v72H120z"/><path class="l" d="M702 262h64l16 58h-96zM731 320h6v74h-6z"/>',
  bed2: '<path class="b" d="M0 0h800v560H0z"/><path class="n" d="M0 0h360l220 560H0z"/><path class="a" d="M430 90h370v240H430z"/><path class="c" d="M0 430h800v130H0z"/><path class="s" d="M330 330h470v110H330z"/><path class="q" d="M330 376h470v84H330z"/><path class="l" d="M170 190h76l24 74H146zM205 264h6v166h-6z"/>',
  bath: '<path class="q" d="M0 0h800v560H0z"/><path class="a" d="M0 0h260v560H0z"/><circle class="l" cx="500" cy="190" r="112"/><circle class="s" cx="500" cy="190" r="100"/><path class="c" d="M340 366h320v34H340z"/><path class="b" d="M340 400h320v160H340z"/><path class="m" d="M494 316h12v50h-12zM494 316h44v10h-44z"/>',
  balcony: '<path class="s" d="M0 0h800v560H0z"/><path class="q" d="M0 262c90-70 170-40 260-92s150-64 240-10 180 30 300 78v322H0z"/><path class="a" d="M0 350c140-60 260-26 400-54s260-20 400 30v234H0z"/><path class="c" d="M0 424h800v136H0z"/><path class="l" d="M0 418h800v6H0z"/><path class="b" d="M0 0h800v22H0zM196 0h10v424h-10zM394 0h12v424h-12zM594 0h10v424h-10z"/>',
};

function room(r) {
  const media = el('figure', { className: 'room__media' });
  media.dataset.media = r.id;
  const frame = el('div', { className: 'room__frame' });
  const study = `<svg class="study" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${STUDIES[r.id] || ''}</svg>`;
  frame.innerHTML = `${study}<div class="room__evening" aria-hidden="true">${study}</div>`;
  const times = [S.day, S.evening].map((t, i) => {
    const b = el('button', { type: 'button', textContent: t });
    b.setAttribute('aria-pressed', String(i === 0));
    b.dataset.roomTime = i;
    return b;
  });
  const time = el('div', { className: 'room__time' }, ...times);
  time.setAttribute('role', 'group');
  time.setAttribute('aria-label', S.dayOrEvening(r.title));
  frame.append(time);
  media.dataset.dayNote = r.slot;
  media.append(frame, el('figcaption', { textContent: r.slot }));
  const text = el('div', { className: 'room__text' });
  const plan = document.querySelector('.stage--viewer .plan')?.cloneNode(true);
  if (plan) {
    plan.querySelector('.plan__labels')?.remove();
    const here = r.id === 'kitchen' ? ['kitchen', 'niche'] : [r.id];
    here.forEach((id) => plan.querySelector(`[data-room="${id}"]`)?.classList.add('is-here'));
    text.append(plan);
  }
  const enter = el('button', { className: 'btn', type: 'button', textContent: S.enterRoom });
  enter.setAttribute('aria-label', S.enterRoomNamed(r.title));
  enter.dataset.enter = r.id;
  text.append(
    el('h3', { textContent: r.title }),
    el('p', { className: 'room__area', textContent: r.area }),
    el('p', { textContent: r.copy }),
    el('div', { className: 'room__acts' }, enter, panoButton(r.id, r.title)),
  );
  return el('article', { className: 'room', id: `room-${r.id}` }, media, text);
}

function experience(x) {
  const add = el('button', { className: 'exp__add', type: 'button' }, el('span', { textContent: S.add }));
  add.setAttribute('aria-pressed', 'false');
  add.setAttribute('aria-describedby', `exp-${x.id}`);
  add.dataset.interest = x.id;
  return el('li', { className: 'exp' },
    el('h3', { id: `exp-${x.id}`, textContent: x.title }),
    el('div', { className: 'exp__copy' }, el('p', { textContent: x.copy }), el('p', { className: 'exp__ask' }, el('span', { textContent: S.askLead }), x.ask)),
    el('div', { className: 'exp__side' }, el('span', { className: 'exp__season', textContent: x.season }), add));
}

function season(s, i) {
  const button = el('button', { type: 'button', textContent: s.title });
  button.setAttribute('aria-expanded', String(i === 0));
  button.setAttribute('aria-controls', `season-${s.id}`);
  const node = el('article', { className: `season season--${s.id}${i === 0 ? ' is-open' : ''}` },
    el('h3', {}, button),
    el('div', { className: 'season__body', id: `season-${s.id}` },
      el('p', { textContent: s.copy })),
    el('p', { className: 'season__months' }, el('span', { textContent: s.months }), el('span', { textContent: s.days })));
  const open = () => {
    for (const other of node.parentNode.children) {
      const on = other === node;
      other.classList.toggle('is-open', on);
      other.querySelector('button').setAttribute('aria-expanded', String(on));
    }
  };
  button.addEventListener('click', open);
  return node;
}

function tick(x) {
  const input = el('input', { type: 'checkbox', id: `rq-i-${x.id}`, name: 'interests', value: x.interest });
  return el('label', { className: 'tick' }, input, el('span', { textContent: x.interest }));
}

// A home in the list at the end of Stays.
function home(h) {
  return el('li', { className: 'home' },
    el('h3', { textContent: h.title }),
    el('div', { className: 'home__about' }, el('p', { className: 'home__where', textContent: h.where }), el('p', { textContent: h.copy }), el('p', { className: 'home__status', textContent: h.status })),
    el('div', { className: 'home__links' }, ...h.links.map(([text, hash], i) => el('a', { className: i ? 'home__link' : 'btn', href: `#${hash}`, textContent: text }))));
}

// Bar, menu, footer and the short index at the top of each view.
function navigation() {
  const named = views.filter((v) => v.title);
  const link = (id, text, props = {}) => el('a', { href: `#${id}`, textContent: text, ...props });
  const viewLink = (v) => {
    // A real address, for new tabs and sharing; a plain click stays on this page (views.js).
    const a = el('a', { href: `${HOME}${v.id}.html`, textContent: v.title });
    a.dataset.viewLink = v.id;
    return a;
  };
  const inner = (v) => v.sections.filter((id) => sectionLabels[id]);
  // The view it is listed under, for a section that stands in several (views.js).
  const innerLinks = (v) => inner(v).map((id) => { const a = link(id, sectionLabels[id]); a.dataset.under = v.id; return a; });
  document.getElementById('bar-links').append(...named.map(viewLink));
  document.getElementById('menu-links').prepend(...named.map((v) => el('div', { className: 'menu__view' }, viewLink(v),
    el('div', { className: 'menu__inner' }, ...innerLinks(v)))));
  document.getElementById('foot-links').prepend(...named.map((v) => el('div', {}, viewLink(v), ...innerLinks(v))));
  document.querySelectorAll('[data-jump]').forEach((nav) => {
    const v = views.find((x) => x.sections.includes(nav.closest('section').id));
    if (v) nav.append(...innerLinks(v));
  });
}

export function render() {
  navigation();
  document.getElementById('homes-list').prepend(...homes.map(home));
  document.getElementById('rooms-list').append(...rooms.map(room));
  document.getElementById('exp-list').append(...experiences.map(experience));
  document.getElementById('seasons-band').append(...seasons.map(season));
  document.getElementById('rq-interests').append(...interests.map(tick));
}
