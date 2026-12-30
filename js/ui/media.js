// Fills the room frames and the film section from the files listed in media/manifest.json.
// media/<room>.mp4 (poster media/<room>.jpg), media/<room>.jpg,
// media/film.mp4 (poster media/film.jpg), and media/evening/<room>.jpg for
// the evening side of each room's Day / Evening switch.
import { MEDIA_NOTE, ROOMS_NOTE, EVENING_NOTE } from '../../data/content.js';
import { manifest } from './manifest.js';
import { asset } from './site.js';
import { S } from './strings.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const near = (node, fn, rootMargin = '700px 0px') => {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin });
  io.observe(node);
};

// ---- Day / Evening on a room frame -------------------------------------------
// The day side is whatever fillRoom puts there; the evening side lies over it.
const isEvening = (figure) => figure.classList.contains('is-evening');

function caption(figure) {
  figure.querySelector('figcaption').textContent = isEvening(figure)
    ? figure.dataset.eveningNote || EVENING_NOTE
    : figure.dataset.dayNote;
}

function playDay(figure, visible) {
  const video = figure.querySelector('video');
  if (!video) return;
  video.inert = isEvening(figure);
  if (isEvening(figure) || !visible) video.pause();
  else if (!reduced.matches) video.play().catch(() => { video.controls = true; });
}

async function fillEvening(figure) {
  if (figure.dataset.eveningAsked) return;
  figure.dataset.eveningAsked = '1';
  const id = figure.dataset.media;
  if (!(await manifest()).has(`evening/${id}.jpg`)) return;
  const img = new Image();
  img.alt = S.eveningAlt(figure.closest('.room').querySelector('h3').textContent, MEDIA_NOTE);
  img.addEventListener('load', () => {
    figure.querySelector('.room__evening').replaceChildren(img);
    figure.dataset.eveningNote = MEDIA_NOTE;
    caption(figure);
  }, { once: true });
  img.src = asset(`media/evening/${id}.jpg`);
}

function setEvening(figure, on) {
  figure.classList.toggle('is-evening', on);
  figure.querySelector('.room__evening').setAttribute('aria-hidden', String(!on));
  figure.querySelectorAll('[data-room-time]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.roomTime === '1') === on)));
  caption(figure);
  playDay(figure, true); // the observer in fillRoom pauses it again if it is off screen
  // Far-off rooms fetch their evening picture when they come near.
  if (on) near(figure, () => fillEvening(figure));
}

async function fillRoom(frame) {
  const base = asset(`media/${frame.dataset.media}`);
  const files = await manifest();
  const film = files.has(`${frame.dataset.media}.mp4`);
  const still = files.has(`${frame.dataset.media}.jpg`);
  if (!film && !still) return;
  const title = frame.closest('.room').querySelector('h3').textContent;
  let node;
  if (film) {
    node = document.createElement('video');
    Object.assign(node, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
    node.setAttribute('aria-label', S.pictureAlt(title, MEDIA_NOTE));
    if (still) node.poster = `${base}.jpg`;
    if (reduced.matches) node.controls = true;
    else new IntersectionObserver(([e]) => {
      playDay(frame, e.isIntersecting);
    }, { threshold: 0.25 }).observe(frame);
  } else {
    node = new Image();
    node.alt = S.pictureAlt(title, MEDIA_NOTE);
  }
  const swap = () => {
    frame.querySelector('.study')?.replaceWith(node);
    frame.dataset.dayNote = MEDIA_NOTE;
    node.inert = isEvening(frame);
    caption(frame);
    document.getElementById('rooms-note').textContent = ROOMS_NOTE;
  };
  node.addEventListener(film ? 'loadedmetadata' : 'load', swap, { once: true });
  node.src = film ? `${base}.mp4` : `${base}.jpg`;
  if (film) node.load();
}

async function fillFilm(frame) {
  const files = await manifest();
  if (!files.has('film.mp4')) return;
  const video = document.createElement('video');
  Object.assign(video, { playsInline: true, preload: 'metadata' });
  if (files.has('film.jpg')) video.poster = asset('media/film.jpg');
  video.setAttribute('aria-label', S.filmLabel(MEDIA_NOTE));
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'film__play';
  play.id = 'film-play';
  const words = document.createElement('span');
  words.textContent = S.filmPlay;
  play.append(words);
  const heading = document.createElement('h2');
  heading.id = 'film-title';
  heading.className = 'film__note wrap';
  heading.style.cssText = 'font:inherit;letter-spacing:0';
  heading.textContent = S.filmNote(MEDIA_NOTE);
  play.addEventListener('click', async () => {
    try {
      await video.play();
      play.hidden = true;
      video.controls = true;
      video.focus();
    } catch {
      video.controls = true;
      play.hidden = true;
    }
  });
  video.addEventListener('ended', () => { video.controls = false; play.hidden = false; });
  video.addEventListener('loadedmetadata', () => {
    frame.replaceChildren(video, play);
    frame.after(heading);
  }, { once: true });
  video.src = asset('media/film.mp4');
  video.load();
}

export function initMedia() {
  const rooms = document.querySelectorAll('.room__media');
  rooms.forEach((f) => near(f, () => fillRoom(f)));
  document.getElementById('rooms-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-room-time]');
    if (b) setEvening(b.closest('.room__media'), b.dataset.roomTime === '1');
  });
  // The site-wide switch turns every room; a room's own switch turns only that room.
  addEventListener('c11:time-of-day', (e) => {
    const v = Number(e.detail?.value);
    if (!Number.isFinite(v) || e.detail.replay) return;
    rooms.forEach((f) => { if (isEvening(f) !== v >= 0.5) setEvening(f, v >= 0.5); });
  });
  const film = document.getElementById('film-frame');
  near(film, () => fillFilm(film));
}
