/* Credtent motion, round three. No libraries. Search-safe: no text is ever hidden or injected.
   - header shadow on scroll
   - scroll reveal on cards and photos only (never headings or paragraphs); base style stays visible, the class is added here
   - the steps arrows draw when the steps enter the viewport
   - the creative marquee gets a hidden clone so the loop is seamless (the text stays once in the HTML)
   - a pause button on pages whose hero moves on its own (a control, not page text; it has a name for screen readers)
   Does nothing but the header shadow under prefers-reduced-motion or without IntersectionObserver. */
(function () {
  var d = document, root = d.documentElement;
  var h = d.querySelector('.site-header');
  function onScroll() { if (h) h.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion');
  var marq = d.querySelector('.marq');
  if (marq) {
    var items = [].slice.call(marq.children);
    for (var k = 0; k < 2; k++) items.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); marq.appendChild(c); });
  }
  // The button sits in the hero, before its text, so it is the first thing a keyboard reaches there.
  var hero = d.querySelector('.hero-l');
  if (hero && (marq || hero.querySelector('.stage, .pc, .duo .node, .tile'))) {
    var toggle = d.createElement('button');
    toggle.type = 'button';
    toggle.className = 'motion-toggle';
    toggle.innerHTML = '<svg class="pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg><svg class="play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4l13 8-13 8z"/></svg>';
    var name = function (paused) { var label = paused ? 'Play motion' : 'Pause motion'; toggle.setAttribute('aria-label', label); toggle.title = label; };
    name(false);
    toggle.addEventListener('click', function () { name(root.classList.toggle('motion-paused')); });
    hero.insertBefore(toggle, hero.firstChild);
  }
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var cards = 'main .card, main .step, main .fact, main .person, main .photo-band figure, main .media-wide figure, main .diagram, main .resource-card';
  [].forEach.call(d.querySelectorAll(cards), function (el) {
    if (el.closest('.hero-l')) return;
    var i = [].indexOf.call(el.parentElement.children, el);
    el.style.setProperty('--d', Math.min(i, 5) * 70 + 'ms');
    el.classList.add('reveal');
    io.observe(el);
  });
  [].forEach.call(d.querySelectorAll('main .steps'), function (el) { io.observe(el); });
})();
