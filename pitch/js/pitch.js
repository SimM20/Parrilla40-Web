/* Parrilla 40 — pitch engine: a drive up Route 40.
   The world is drawn in game pixels (480 x 270 canvas) and scaled to the window. The camera moves along x;
   the hour of the day follows the trip (06:30 at the start, 21:00 at the end), like one shift in the game.
   Input: wheel / trackpad, drag or swipe, arrows / space (stop to stop), Home / End, 1-9, L (language), F. */
(() => {
  const P = window.PITCH;
  const A = 'assets/img/';
  const H = 270, Y0 = 42, PROPS_DY = Y0 - 30, GROUND = Y0 + 124, FAR = Y0 + 99, NEAR = Y0 + 117, SCEN = 0.6;
  const VS = 1.5; // vehicles are drawn a bit larger than in the game so they read at pitch distance
  const $ = (id) => document.getElementById(id);
  const make = (tag, cls, parent, html = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const X = P.stops.map((_, i) => P.first + i * P.spacing);
  const START = X[0], END = X[X.length - 1];
  const STORY_END = X[X.length - 2]; // preserve the original day cycle and mileage before the financial appendix
  const bound = (p) => (p.from === 0 ? START - 2000 : (X[p.from - 1] + X[p.from]) / 2);

  let lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'es';
  let u = 4, vw = 480, narrow = false;
  let cam = START, target = START, vel = 0, t = 0, idle = 0, snapped = true, active = -1;
  let ready = reduce || !window.LoopSmithMotion?.loader || !window.gsap; // reveals wait for the loading curtain
  const layers = { scenery: $('scenery'), road: $('road'), ground: $('ground'), props: $('props'), beams: $('beams') };

  /* ---------- Day cycle: keys by hour ---------- */
  const SKY = [ // hour, top, bottom
    [6.5, '#3a3f72', '#f3a273'], [7.6, '#6fa6dc', '#f7d6b0'], [9, '#5aa0e6', '#bfe3f7'], [13, '#4f9be6', '#a8d8f6'],
    [16.5, '#5b98dc', '#cfe4ee'], [18.2, '#4e5d9a', '#f5a25e'], [19.2, '#2c2c5e', '#c4607a'], [20.2, '#151a3e', '#3b3566'], [21, '#0b0f2a', '#1d2149']];
  const GRADE = [ // hour, brightness, sepia, hue-rotate, saturate
    [6.5, 0.8, 0.35, -10, 1.1], [8, 0.96, 0.12, 0, 1.05], [11, 1, 0, 0, 1], [16, 1, 0.08, 0, 1.05],
    [18.2, 0.93, 0.36, -12, 1.25], [19.2, 0.72, 0.42, -40, 1.1], [20.2, 0.52, 0.45, -150, 1.3], [21, 0.44, 0.5, -155, 1.25]];
  const keyAt = (keys, h) => {
    let i = 0;
    while (i < keys.length - 2 && h > keys[i + 1][0]) i += 1;
    const a = keys[i], b = keys[i + 1];
    return [a, b, clamp((h - a[0]) / (b[0] - a[0]), 0, 1)];
  };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (c1, c2, k) => `rgb(${hex(c1).map((v, i) => Math.round(lerp(v, hex(c2)[i], k))).join(',')})`;
  const ramp = (h, a, b) => clamp((h - a) / (b - a), 0, 1);

  /* ---------- Build the world ---------- */
  function buildWorld() {
    // Landscapes: the scenery band (sky line, sea, mountains) moves slower than the road band.
    P.places.forEach((p, i) => {
      const from = bound(p), to = i < P.places.length - 1 ? bound(P.places[i + 1]) : END + 2000;
      const fade = i ? `-webkit-mask-image:linear-gradient(90deg,transparent,#000 70px);mask-image:linear-gradient(90deg,transparent,#000 70px);` : '';
      make('i', 'tile', layers.scenery).setAttribute('style',
        `left:${from * SCEN - 70}px;top:${Y0}px;width:${(to - from) * SCEN + 70}px;height:86px;background-image:url(${A}scene/${p.img}.png);${fade}`);
      make('i', 'tile', layers.road).setAttribute('style',
        `left:${from - 70}px;top:${Y0 + 86}px;width:${to - from + 70}px;height:38px;background-image:url(${A}scene/${p.img}.png);background-position:0 -86px;${fade}`);
      if (i) {
        const sign = make('div', 'welcome', layers.road, `<div class="welcome__panel"><small></small><b>${p.name}</b></div><i class="post" style="left:9px;top:24px;height:14px"></i><i class="post" style="right:9px;top:24px;height:14px"></i>`);
        sign.setAttribute('style', `left:${from - 36}px;top:${Y0 + 48}px`);
      }
    });
    // Ground: each place's own earth from its landscape, under a bed that darkens toward the copy.
    P.places.forEach((p, i) => {
      const from = bound(p), to = i < P.places.length - 1 ? bound(P.places[i + 1]) : END + 2000;
      const fade = i ? `-webkit-mask-image:linear-gradient(90deg,transparent,#000 70px);mask-image:linear-gradient(90deg,transparent,#000 70px);` : '';
      make('i', 'tile', layers.ground).setAttribute('style',
        `left:${from - 70}px;top:${GROUND}px;width:${to - from + 70}px;height:${H - GROUND}px;background-image:url(${A}scene/${p.img}.png);background-position:0 -124px;${fade}`);
    });
    make('i', 'bed', layers.ground).setAttribute('style', `left:${START - 3000}px;top:${GROUND}px;width:${END - START + 6000}px;height:${H - GROUND}px`);
    // A Route 40 shield on the roadside of every stop (intro and end draw their own); layout() keeps it inside the view.
    for (let i = 1; i < X.length - 1; i += 1) {
      const e = make('img', 'shield', layers.props);
      e.src = `${A}scene/cartel-ruta-40.png`;
      e.alt = '';
      e.style.top = '94px';
      shields.push([e, X[i]]);
    }
    // Dust behind our pickup while it drives.
    for (let i = 0; i < 14; i += 1) dust.push({ e: make('i', 'dust', layers.road), life: 0 });
    // Penguins on the Río Gallegos shore (feet on row 77, as in the game).
    [[X[0], 30, 220, 5], [X[1], 60, 210, 4], [X[2], 0, 160, 3]].forEach(([sx, a, b, n]) => {
      for (let i = 0; i < n; i += 1) {
        const e = make('i', 'peng', layers.scenery);
        penguins.push({ e, min: sx * SCEN + a, max: sx * SCEN + b, x: sx * SCEN + lerp(a, b, (i + 0.5) / n), dir: Math.random() < 0.5 ? -1 : 1,
          walking: false, timer: rand(0.2, 3), frame: Math.floor(rand(0, 4)), ft: 0, speed: 7, row: Y0 + 77 - 13 + Math.round(rand(0, 1)) });
      }
    });
    // Our pickup.
    truck.e = make('i', 'veh veh--mine', layers.road);
    truck.l = make('i', 'veh veh--light', layers.beams);
    styleVehicle(truck, VEH.camioneta, 'bordo');
  }

  /* ---------- Vehicles ---------- */
  const VEH = {
    auto: { w: 52, h: 13, colors: ['azul', 'blanco', 'gris', 'rojo'] },
    autochico: { w: 45, h: 13, colors: ['celeste', 'ocre', 'verde'] },
    camioneta: { w: 56, h: 13, colors: ['blanca', 'gris'] },
    camion: { w: 75, h: 24, colors: ['azul', 'rojo'] },
    camionacoplado: { w: 102, h: 25, colors: ['blanco', 'rojo'] },
    micro: { w: 87, h: 21, colors: ['blanco', 'naranja'] }
  };
  const SHEET_FRAMES = { auto: 24, autochico: 24, camioneta: 24, camion: 24, camionacoplado: 24, micro: 24 };
  const truck = { kind: 'camioneta', frame: 0 };
  const traffic = [];
  const penguins = [];
  const shields = [], dust = [];
  let spawnTimer = 0, dustTimer = 0;

  function styleVehicle(v, type, color) {
    v.type = type;
    v.e.setAttribute('style', `width:${type.w}px;height:${type.h}px;background-image:url(${A}vehicles/${v.kind}-${color}-sheet.png)`);
    v.l.setAttribute('style', `width:${type.w}px;height:${type.h}px;background-image:url(${A}vehicles/${v.kind}-luces-sheet.png)`);
  }
  function spawn(side) {
    const kind = pick(['auto', 'auto', 'autochico', 'autochico', 'camioneta', 'camion', 'camionacoplado', 'micro']);
    const type = VEH[kind];
    const v = { kind, frame: rand(0, 24), speed: rand(55, 85) * (kind.startsWith('camion') || kind === 'micro' ? 0.85 : 1) };
    v.e = make('i', 'veh veh--flip', layers.road);
    v.l = make('i', 'veh veh--flip veh--light', layers.beams);
    styleVehicle(v, type, pick(type.colors));
    v.x = side > 0 ? cam + vw / 2 + rand(10, 60) : cam - vw / 2 - type.w * VS - rand(10, 60);
    // keep a gap with the vehicles already in the lane
    for (const o of traffic) {
      if (side > 0 && v.x < o.x + o.type.w * VS + 30) v.x = o.x + o.type.w * VS + rand(30, 90);
      if (side < 0 && v.x + type.w * VS > o.x - 30) v.x = o.x - type.w * VS - rand(30, 90);
    }
    traffic.push(v);
    return v;
  }
  function placeVehicle(v, x, y, frames) {
    const f = Math.floor(v.frame) % frames;
    const flip = v.e.classList.contains('veh--flip');
    v.e.style.transform = v.l.style.transform =
      `translate(${Math.round(x + (flip ? v.type.w * VS : 0))}px,${y - v.type.h * VS}px) scale(${flip ? -VS : VS},${VS})`;
    v.e.style.backgroundPosition = `${-f * v.type.w}px 0`;
    v.l.style.backgroundPosition = `${-(Math.floor(t * 6) % 3) * v.type.w}px 0`;
  }
  function tickTraffic(dt, hour) {
    const density = hour > 19.5 ? 0.55 : hour < 7.5 ? 0.6 : 1;
    spawnTimer -= dt;
    if (spawnTimer <= 0 && !reduce) {
      spawn(vel < -120 ? -1 : 1);
      spawnTimer = rand(1.6, 4.2) / density;
    }
    for (let i = traffic.length - 1; i >= 0; i -= 1) {
      const v = traffic[i];
      v.x -= v.speed * dt;
      v.frame += v.speed * dt * 0.7;
      if (v.x < cam - vw / 2 - 320 || v.x > cam + vw / 2 + 600) {
        v.e.remove(); v.l.remove(); traffic.splice(i, 1);
      } else placeVehicle(v, v.x, FAR, SHEET_FRAMES[v.kind]);
    }
    truck.frame += Math.abs(vel) * dt * 0.7 / VS;
    const tx = cam - vw / 2 + vw * (narrow ? 0.06 : 0.15);
    placeVehicle(truck, tx, NEAR, 24);
    dustTimer -= dt;
    if (Math.abs(vel) > 70 && dustTimer <= 0 && !reduce) {
      dustTimer = 0.05;
      const d = dust.find((p) => p.life <= 0);
      if (d) Object.assign(d, { life: 1, x: tx + (vel > 0 ? 2 : VEH.camioneta.w * VS - 10), y: NEAR - 9, vx: -Math.sign(vel) * rand(8, 26), s: rand(0.5, 0.9) });
    }
    for (const d of dust) {
      if (d.life <= 0) continue;
      d.life -= dt * 1.1;
      d.x += d.vx * dt;
      d.y -= 5 * dt;
      d.e.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px) scale(${(d.s + (1 - d.life) * 1.3).toFixed(2)})`;
      d.e.style.opacity = Math.max(0, d.life * 0.55).toFixed(2);
    }
  }

  /* ---------- Penguins (same rules as PenguinWalkers.cs) ---------- */
  const IDLE = [0.6, 0.35, 0.8, 0.12];
  function tickPenguins(dt) {
    for (const p of penguins) {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.walking = !p.walking;
        if (Math.random() < 0.4) p.dir *= -1;
        p.speed = rand(6, 9);
        p.timer = p.walking ? rand(1.5, 5) : rand(1.2, 5);
      }
      if (p.walking) {
        p.x += p.dir * p.speed * dt;
        if (p.x < p.min || p.x > p.max) { p.dir *= -1; p.x = clamp(p.x, p.min, p.max); }
      }
      p.ft -= dt;
      if (p.ft <= 0) {
        p.frame = (p.frame + 1) % 4;
        p.ft = p.walking ? 0.13 : IDLE[p.frame];
      }
      const f = p.walking ? 4 + p.frame : p.frame;
      p.e.style.transform = `translate(${Math.round(p.x)}px,${p.row}px)${p.dir < 0 ? ' scaleX(-1)' : ''}`;
      p.e.style.backgroundPosition = `${-f * 12}px 0`;
    }
  }

  /* ---------- Stops: props in the world, copy in the overlay ---------- */
  const groups = [], panels = [];
  const CUST = { 1: [5, 2], 2: [4, 2], 3: [5, 2], 4: [4, 2], 5: [4, 3], 6: [5, 2] };

  let financeCopies = 1000;
  function bindFinance(panel) {
    const number = panel.querySelector('[data-finance-copies]');
    if (!number) return;
    const slider = panel.querySelector('[data-finance-slider]');
    const total = 100 + 418000 / 1700 + 1400 * 6 * 12;
    const net = 4.29 * .7;
    const locale = lang === 'es' ? 'es-AR' : 'en-US';
    const usd = n => new Intl.NumberFormat(locale, {style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
    const write = (key,value) => { panel.querySelector('[data-finance-'+key+']').textContent = value; };
    function draw() {
      number.value = financeCopies;
      slider.value = Math.min(financeCopies, Number(slider.max));
      write('total',usd(total));
      write('ars','ARS '+Math.round(total*1700).toLocaleString(locale));
      write('be',Math.ceil(total/net).toLocaleString(locale));
      write('net',usd(financeCopies*net));
      write('profit',usd(financeCopies*net-total));
      panel.querySelector('[data-finance-profit]').classList.toggle('positive',financeCopies*net>=total);
    }
    number.addEventListener('input',()=>{if(number.value!=='' && number.validity.valid){financeCopies=Number(number.value);draw();}});
    slider.addEventListener('input',()=>{financeCopies=Number(slider.value);draw();});
    draw();
  }

  function render() {
    const ui = P.ui[lang];
    document.documentElement.lang = lang;
    document.title = ui.title;
    $('langBtn').textContent = ui.lang;
    $('langBtn').setAttribute('lang', lang === 'es' ? 'en' : 'es');
    $('langBtn').setAttribute('aria-label', ui.langLabel);
    $('fsBtn').setAttribute('aria-label', ui.fs);
    $('route').setAttribute('aria-label', ui.route);
    layers.road.querySelectorAll('.welcome small').forEach((e) => { e.textContent = P.welcome[lang]; });

    groups.forEach((g) => g.remove());
    panels.forEach((p) => p.remove());
    groups.length = panels.length = 0;
    const overlay = $('overlay');
    P.stops.forEach((s, i) => {
      const g = make('div', `grp grp--${s.layout || 'ground'}`, layers.props, s.props(lang));
      g.dataset.w = s.w ?? 200;
      g.dataset.dx = s.dx ?? 20;
      g.querySelectorAll('.cust').forEach((c) => {
        const [cols, rows] = CUST[c.dataset.n];
        c.style.backgroundImage = `url(${A}customers/pov${c.dataset.n}-${c.dataset.mood}.png)`;
        c.style.backgroundSize = `${cols * 48}px ${rows * 80}px`;
        c.dataset.cols = cols;
        c.dataset.frames = cols * rows;
      });
      groups.push(g);
      const panel = make('section', `stop stop--${s.layout || 'ground'}`, overlay);
      panel.setAttribute('aria-label', `${ui.stop} ${i + 1}: ${s.name[lang]}`);
      for (const part of ['sky', 'ground', 'aside']) {
        if (!s[part]) continue;
        const box = make('div', `stop__${part}`, panel, s[part][lang]);
        [...box.children].forEach((c) => { if (!c.matches('.t, .logo')) c.classList.add('rv'); });
        box.querySelectorAll('.t').forEach((h) => { h._type = window.PitchMotion?.prepTitle(h); });
      }
      bindFinance(panel);
      panels.push(panel);
    });
    panels.forEach((_, k) => hide(k));
    // Route bar
    const stopsList = $('routeStops');
    stopsList.innerHTML = '';
    P.stops.forEach((s, i) => {
      const li = make('li', '', stopsList, `<button type="button" title="${s.name[lang]}"><span class="sr-only">${ui.stop} ${i + 1}: ${s.name[lang]}</span></button>`);
      li.style.left = `${((X[i] - START) / (END - START)) * 100}%`;
      li.firstChild.addEventListener('click', () => goTo(i));
    });
    const placesList = $('routePlaces');
    placesList.innerHTML = '';
    P.places.forEach((p, i) => {
      const li = make('li', '', placesList, p.name);
      li.style.left = `${((Math.max(bound(p), START) - START) / (END - START)) * 100}%`;
      if (!i) li.classList.add('first');
    });
    layout();
    const was = active;
    active = -1;
    if (was >= 0) activate(was);
  }

  function layout() {
    groups.forEach((g, i) => {
      const w = +g.dataset.w;
      g.style.left = `${narrow ? X[i] - w / 2 : X[i] + Math.min(+g.dataset.dx, vw / 2 - w - 6)}px`;
    });
    shields.forEach(([e, x]) => { e.style.left = `${x - Math.min(vw / 2 - 10, 230)}px`; });
  }

  function activate(i) {
    if (i === active) return;
    if (active >= 0) {
      groups[active].classList.remove('on');
      panels[active].classList.remove('on');
      hide(active);
    }
    active = i;
    panels.forEach((p, k) => { p.setAttribute('aria-hidden', k === i ? 'false' : 'true'); if (p.classList.contains('stop--finance')) p.inert = k !== i; });
    document.body.classList.toggle('hide-brand', i >= 0 && !!P.stops[i].sky);
    if (i < 0) return;
    const g = groups[i];
    void g.offsetWidth; // restart CSS sequences (strikes, sign drop)
    g.classList.add('on');
    panels[i].classList.add('on');
    if (ready) reveal(i);
    $('live').textContent = `${P.stops[i].name[lang]}`;
    document.querySelectorAll('#routeStops button').forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    history.replaceState(null, '', `${location.search}#${i + 1}`);
  }

  // Copy leaves hidden so the next arrival reveals it again instead of flashing the old state.
  function hide(i) {
    if (!window.gsap || reduce) return;
    const p = panels[i];
    gsap.killTweensOf(p.querySelectorAll('.rv'));
    gsap.set(p.querySelectorAll('.rv'), { opacity: 0 });
    p.querySelectorAll('.t').forEach((h) => h._type?.reset());
    gsap.set(p.querySelectorAll('.logo'), { opacity: 0 });
  }
  function reveal(i) {
    const p = panels[i], M = window.PitchMotion;
    if (!M || !window.gsap || reduce) return;
    const items = p.querySelectorAll('.rv');
    gsap.killTweensOf(items);
    gsap.fromTo(items, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
    p.querySelectorAll('.logo').forEach((l, k) => { gsap.set(l, { opacity: 1 }); M.cascade(l, k * 0.2); });
    p.querySelectorAll('.t').forEach((h) => h._type?.replay());
    p.querySelectorAll('.k').forEach((k) => M.scramble(k));
    p.querySelectorAll('[data-count]').forEach((c) => M.count(c, 0.3));
  }

  /* ---------- Navigation ---------- */
  const nearest = (x) => X.reduce((best, sx, i) => (Math.abs(sx - x) < Math.abs(X[best] - x) ? i : best), 0);
  function goTo(i) {
    target = X[clamp(i, 0, X.length - 1)];
    snapped = true;
    if (reduce) cam = target;
  }
  function step(dir) {
    const here = target;
    const i = dir > 0 ? X.findIndex((x) => x > here + 2) : X.map((x, k) => [x, k]).filter(([x]) => x < here - 2).pop()?.[1];
    if (i !== undefined && i >= 0) goTo(i);
  }
  let lastDir = 1;
  function nudge(dx) {
    if (dx) lastDir = Math.sign(dx);
    target = clamp(target + dx, START, END);
    idle = 0;
    snapped = false;
  }

  addEventListener('wheel', (e) => {
    if (e.target.closest('.finance-card')) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    nudge(((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * k) / u * 0.9);
  }, { passive: false });

  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input')) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
      if (k === 'Enter' && e.target.closest('button')) return;
      step(1);
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) step(-1);
    else if (k === 'Home') goTo(0);
    else if (k === 'End') goTo(X.length - 1);
    else if (/^[1-9]$/.test(k)) goTo(+k - 1);
    else if (k === '0') goTo(9);
    else if (k.toLowerCase() === 'l') setLang(lang === 'es' ? 'en' : 'es');
    else if (k.toLowerCase() === 'f') fullscreen();
    else return;
    e.preventDefault();
  });

  let drag = null;
  const stage = $('stage');
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, .finance-card') || e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), v: 0 };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    const now = performance.now();
    drag.v = lerp(drag.v, -d / u / Math.max(1, now - drag.t) * 1000, 0.5);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    nudge(-d / u * 1.4);
  });
  const endDrag = () => {
    if (!drag) return;
    nudge(clamp(drag.v * 0.35, -900, 900));
    drag = null;
    stage.classList.remove('dragging');
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  function setLang(l) {
    lang = l;
    const q = new URLSearchParams(location.search);
    if (l === 'en') q.set('lang', 'en'); else q.delete('lang');
    const s = q.toString();
    history.replaceState(null, '', `${s ? '?' + s : location.pathname}${location.hash}`);
    render();
  }
  $('langBtn').addEventListener('click', () => setLang(lang === 'es' ? 'en' : 'es'));
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
  $('fsBtn').addEventListener('click', fullscreen);

  /* ---------- Resize ---------- */
  function resize() {
    u = innerHeight / H;
    narrow = innerWidth / u < 320;
    if (narrow) u = clamp(innerWidth / 230, 2, innerHeight / H);
    vw = innerWidth / u;
    const root = document.documentElement.style;
    root.setProperty('--u', u);
    root.setProperty('--gy', `${GROUND * u}px`);
    root.setProperty('--wh', `${H * u}px`);
    document.body.classList.toggle('narrow', narrow);
    ['world', 'celest', 'lights'].forEach((id) => {
      const e = $(id);
      e.style.width = `${vw}px`;
      e.style.transform = `scale(${u})`;
    });
    layout();
  }
  addEventListener('resize', resize);

  /* ---------- Frame ---------- */
  const px = (v) => Math.round(v * u) / u;
  function frame(dt) {
    t += dt;
    idle += dt;
    // Once input stops, finish the trip to the next stop in the direction of travel (or settle back if barely moved).
    if (!snapped && !drag && idle > 0.4) {
      const n = nearest(target);
      if (Math.abs(X[n] - target) < vw * 0.1) target = X[n];
      else {
        const next = lastDir > 0 ? X.find((x) => x > target) : [...X].reverse().find((x) => x < target);
        target = next ?? X[n];
      }
      snapped = true;
    }
    const prev = cam;
    if (reduce) cam = target;
    else {
      const diff = target - cam;
      cam += clamp(diff * (1 - Math.exp(-dt * 3.4)), -1500 * dt, 1500 * dt);
      if (Math.abs(target - cam) < 0.05) cam = target;
    }
    vel = lerp(vel, (cam - prev) / Math.max(dt, 1e-3), 0.25);

    const prog = clamp((cam - START) / (END - START), 0, 1);
    const hour = 6.5 + clamp((cam - START) / (STORY_END - START), 0, 1) * 14.5;

    // Layers
    for (const [id, f] of [['scenery', SCEN], ['road', 1], ['ground', 1], ['props', 1], ['beams', 1]]) {
      layers[id].style.transform = `translate3d(${px(vw / 2 - cam * f)}px,${id === 'props' ? PROPS_DY : 0}px,0)`;
    }
    $('cloudsFar').style.backgroundPositionX = `${px(vw / 2 - cam * 0.12 + (reduce ? 0 : t * 1.5))}px`;
    $('cloudsNear').style.backgroundPositionX = `${px(vw / 2 - cam * 0.25 + (reduce ? 0 : t * 3.5))}px`;
    $('stars').style.backgroundPositionX = `${px(-cam * 0.02)}px`;

    // Sky, grade, sun, moon, stars, lights
    const [s1, s2, ks] = keyAt(SKY, hour);
    $('sky').style.background = `linear-gradient(${mix(s1[1], s2[1], ks)}, ${mix(s1[2], s2[2], ks)} ${(Y0 + 90) / H * 100}%, ${mix(s1[2], s2[2], ks)})`;
    const [g1, g2, kg] = keyAt(GRADE, hour);
    const g = [1, 2, 3, 4].map((i) => lerp(g1[i], g2[i], kg));
    $('world').style.filter = `brightness(${g[0].toFixed(3)}) sepia(${g[1].toFixed(3)}) hue-rotate(${g[2].toFixed(1)}deg) saturate(${g[3].toFixed(3)})`;
    const sp = (hour - 5.9) / 13.9;
    const sx = lerp(0.06, 0.94, sp) * vw, sy = Y0 + 62 - Math.sin(Math.PI * clamp(sp, 0, 1)) * 84;
    $('sun').style.transform = `translate(${sx - 13}px,${sy - 13}px)`;
    $('halo').style.transform = `translate(${sx - 80}px,${sy - 80}px)`;
    $('halo').style.opacity = (0.35 + 0.5 * (1 - Math.sin(Math.PI * clamp(sp, 0, 1)))) * (1 - ramp(hour, 19.2, 19.8));
    const mp = ramp(hour, 19.1, 22.5);
    $('moon').style.transform = `translate(${lerp(0.1, 0.5, mp) * vw}px,${lerp(Y0 + 50, 18, Math.sqrt(mp))}px)`;
    $('moon').style.opacity = ramp(hour, 19.1, 19.8);
    $('stars').style.opacity = Math.max(0.75 * (1 - ramp(hour, 6.5, 7.3)), ramp(hour, 19.3, 20.6));
    layers.beams.style.opacity = ramp(hour, 18.9, 19.9);

    tickTraffic(dt, hour);
    if (!reduce) tickPenguins(dt);

    // Copy panels follow their stop, a little slower than the world.
    let best = -1, bestD = Infinity;
    panels.forEach((panel, i) => {
      const d = X[i] - cam;
      const o = clamp(1 - (Math.abs(d) - vw * 0.16) / (vw * 0.26), 0, 1);
      panel.style.opacity = o;
      panel.style.visibility = o > 0 ? 'visible' : 'hidden';
      panel.style.transform = `translate3d(${(d * u * 0.55).toFixed(1)}px,0,0)`;
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
    });
    activate(bestD < vw * 0.3 ? best : -1);

    // Sprite animation in the stops near the camera.
    const lo = clamp(best - 1, 0, groups.length - 1), hi = clamp(best + 1, 0, groups.length - 1);
    for (let i = lo; i <= hi; i += 1) {
      groups[i].querySelectorAll('.cust').forEach((c) => {
        const f = Math.floor(t * 8 + +c.dataset.off) % +c.dataset.frames;
        const cols = +c.dataset.cols;
        c.style.backgroundPosition = `${-(f % cols) * 48}px ${-Math.floor(f / cols) * 80}px`;
      });
      groups[i].querySelectorAll('[data-seq]').forEach((e) => {
        const list = e.dataset.seq.split('|');
        const src = list[Math.floor(t * +e.dataset.fps + +e.dataset.off) % list.length];
        if (e.getAttribute('src') !== src) e.setAttribute('src', src);
      });
      groups[i].querySelectorAll('[data-labels]').forEach((e) => {
        const list = e.dataset.labels.split('|');
        const text = list[Math.floor(t * +e.dataset.fps) % list.length];
        if (e.textContent !== text) e.textContent = text;
      });
    }

    // HUD
    const m = Math.round((hour * 60) / 5) * 5;
    $('clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const anchors = P.places.map((p) => [Math.max(bound(p), START), p.km]).concat([[STORY_END, P.kmEnd]]);
    let km = 0;
    for (let i = 0; i < anchors.length - 1; i += 1) {
      if (cam <= anchors[i + 1][0]) { km = lerp(anchors[i][1], anchors[i + 1][1], clamp((cam - anchors[i][0]) / (anchors[i + 1][0] - anchors[i][0]), 0, 1)); break; }
      km = anchors[i + 1][1];
    }
    $('km').textContent = `KM ${Math.round(km / 10) * 10}`;
    $('routeCar').style.left = `${prog * 100}%`;
  }

  /* ---------- Start ---------- */
  buildWorld();
  resize();
  const fromHash = parseInt(location.hash.slice(1), 10);
  if (fromHash >= 1 && fromHash <= X.length) cam = target = X[fromHash - 1];
  render();
  for (let i = 0, x = cam - vw / 2 + rand(0, 80); i < 4 && !reduce; i += 1) { const v = spawn(1); v.x = x; x += v.type.w + rand(60, 160); }
  let last = performance.now();
  const loop = (now) => {
    frame(clamp((now - last) / 1000, 0, 0.05)); // the first rAF time can precede `last`
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Loading curtain (LoopSmith loader): the odometer follows the real image loading, then the curtain lifts.
  if (ready) $('loader').remove();
  else {
    const curtain = window.LoopSmithMotion.loader($('loader'), { exit: 0.9, color: '#140c06', ease: 'power4.inOut' });
    const urls = [...new Set([...document.querySelectorAll('img')].map((e) => e.src)
      .concat(P.places.map((p) => new URL(`${A}scene/${p.img}.png`, location.href).href)))];
    let loaded = 0, shown = 0;
    urls.forEach((src) => { const im = new Image(); im.onload = im.onerror = () => { loaded += 1; }; im.src = src; });
    const started = performance.now();
    const tick = () => {
      const real = performance.now() - started > 8000 ? 100 : (loaded / urls.length) * 100;
      shown = Math.min(real, shown + 1.6);
      curtain.setProgress(shown);
      if (shown < 100) { requestAnimationFrame(tick); return; }
      curtain.finish();
      gsap.delayedCall(0.45, () => { ready = true; if (active >= 0) reveal(active); });
    };
    tick();
  }
  window.__pitch = { state: () => ({ stop: active, cam, target, lang }), goTo, stops: X.length };
})();
