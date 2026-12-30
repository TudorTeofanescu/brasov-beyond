// The EN | RO links. The page's own markup already points to the same page in
// the other language; this adds the hash, just before the link is used. On the
// main pages js/ui/views.js also keeps the page name in step with the view.
document.querySelectorAll('a[data-lang]').forEach((a) => {
  const carry = () => { a.hash = location.hash; };
  for (const type of ['pointerenter', 'focus', 'click']) a.addEventListener(type, carry);
});
