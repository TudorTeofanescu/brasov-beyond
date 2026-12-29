// Day / evening. The event is the single source of truth: the buttons only
// dispatch it, and the page follows whoever dispatched.
const root = document.documentElement;
let value = 1;
let touched = false;

export const currentTime = () => ({ value, touched });

export function initTime() {
  const buttons = document.querySelectorAll('[data-time-set]');
  addEventListener('c11:time-of-day', (e) => {
    const v = Number(e.detail?.value);
    if (!Number.isFinite(v)) return;
    value = Math.min(1, Math.max(0, v));
    touched = true;
    root.dataset.time = value < 0.5 ? 'day' : 'evening';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.timeSet === '1') === (value >= 0.5))));
  });
  buttons.forEach((b) => b.addEventListener('click', () => {
    dispatchEvent(new CustomEvent('c11:time-of-day', { detail: { value: Number(b.dataset.timeSet) } }));
  }));
}
