// Vercel Web Analytics: page views only, no cookies. The script exists only on
// a Vercel deployment, so it is left out on a local server and in previews.
(() => {
  const h = location.hostname;
  if (!location.protocol.startsWith('http') || !h || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(h) || /claude/.test(h)) return;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.append(s);
})();
