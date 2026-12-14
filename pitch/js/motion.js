/* Parrilla 40 — pitch motion. Letter cascade and scramble are adapted from the LoopSmith animation library
   (tipografia-loopsmith · 18 Letter Cascade and 28 Scramble to Identity), rebuilt for plain text instead of logo outlines.
   Titles use the library's lusion `type` reveal (js/vendor/loopsmith/type.js). */
(() => {
  const gsap = window.gsap;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ok = () => gsap && !reduce;

  // One span per letter; screen readers get the whole text from a hidden copy.
  function letters(el) {
    if (!el.dataset.split) {
      const text = el.textContent;
      el.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${[...text].map((c) => (c === ' ' ? ' ' : `<span class="ch">${c}</span>`)).join('')}</span>`;
      el.dataset.split = '1';
    }
    return [...el.querySelectorAll('.ch')];
  }

  // Letters fall one after another with their own rhythm: heavy ones squash on landing and push their neighbour.
  const SCORE = [[0, 1], [.3, .55], [.4, .4], [.5, .4], [.66, .6], [.95, .8], [1.1, .95], [1.26, .15], [1.34, .3], [1.5, .6]];
  function cascade(el, delay = 0) {
    const parts = letters(el);
    if (!ok()) return;
    const f = parseFloat(getComputedStyle(el).fontSize);
    gsap.killTweensOf(parts);
    const tl = gsap.timeline({ delay, onComplete: () => gsap.set(parts, { clearProps: 'transform' }) });
    tl.set(parts, { opacity: 0, transformOrigin: '50% 100%' }, 0);
    parts.forEach((el2, i) => {
      const [at, w] = SCORE[i % SCORE.length].map((v, k) => (k ? v : v + Math.floor(i / SCORE.length) * 1.6));
      const d = .34 + w * .22, land = at + d, prev = parts[i - 1], side = i % 2 ? 1 : -1;
      tl.set(el2, { opacity: 1 }, at)
        .fromTo(el2, { y: -innerHeight * .5 }, { y: 0, duration: d, ease: 'power2.in', immediateRender: false }, at)
        .fromTo(el2, { x: side * f * .35, rotation: side * (18 + w * 26) }, { x: 0, rotation: 0, duration: d, ease: 'power1.out', immediateRender: false }, at)
        .to(el2, { scaleY: .95 - .24 * w, scaleX: 1.03 + .14 * w, duration: .07, ease: 'power1.out' }, land)
        .to(el2, { scaleY: 1, scaleX: 1, duration: .75, ease: `elastic.out(1, ${.3 + (1 - w) * .2})` }, land + .07);
      if (w < .5) tl.to(el2, { y: -f * .09, duration: .13, ease: 'power2.out', yoyo: true, repeat: 1 }, land + .07);
      if (prev) tl.to(prev, { x: -f * .04 * w, rotation: -3 * w, duration: .08, ease: 'power2.out' }, land)
        .to(prev, { x: 0, rotation: 0, duration: .7, ease: 'elastic.out(1, .4)' }, land + .08);
    });
  }

  // Each letter cycles through random glyphs and locks, left to right.
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
  function scramble(el, hold = .04) {
    const final = (el.dataset.text ??= el.textContent);
    if (!el._out) { // screen readers keep the real words; the scrambled copy is decoration
      el.innerHTML = `<span class="sr-only">${final}</span><span aria-hidden="true"></span>`;
      el._out = el.lastChild;
    }
    if (el._scr) gsap?.ticker.remove(el._scr);
    if (!ok()) { el._out.textContent = final; return; }
    const chars = [...final];
    let t = 0, acc = 1;
    el._scr = (_time, dms) => {
      const dt = Math.min(dms, 50) / 1000;
      t += dt; acc += dt;
      const locked = Math.floor(t / hold);
      if (locked >= chars.length) { gsap.ticker.remove(el._scr); el._scr = null; el._out.textContent = final; return; }
      if (acc < 1 / 24) return;
      acc = 0;
      el._out.textContent = chars.map((c, i) => (i < locked || c === ' ' ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
    };
    gsap.ticker.add(el._scr);
  }

  function count(el, delay = 0) {
    const to = +el.dataset.count;
    if (!ok()) { el.textContent = to; return; }
    const o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, { v: to, duration: 1.8, delay, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
  }

  // Titles: plain text and <em> become lines for the library's masked letter reveal.
  function prepTitle(h) {
    if (!window.LoopSmithMotion?.type) return null;
    [...h.childNodes].forEach((n) => {
      if (n.nodeType === 3 && n.textContent.trim()) {
        const s = document.createElement('span');
        s.textContent = n.textContent;
        n.replaceWith(s);
        s.dataset.lsLine = '';
      } else if (n.nodeType === 1) n.dataset.lsLine = '';
    });
    return window.LoopSmithMotion.type(h, { mode: 'chars', duration: .6, stagger: .016, distance: 115, scale: .9 });
  }

  window.PitchMotion = { cascade, scramble, count, prepTitle };
})();
