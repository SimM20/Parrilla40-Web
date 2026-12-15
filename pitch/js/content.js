/* Parrilla 40 — pitch content: the stops of the trip, their copy (es / en) and the roadside props.
   Props are drawn in game pixels (the game canvas is 480 x 270) and placed next to their stop.
   Rows used below: road from y 116 to 154, near shoulder at y 158, the ground band from y 154 down. */
(() => {
  const A = 'assets/img/';
  const T = (es, en) => ({ es, en });
  const pos = (x, y, w, extra = '') => `left:${x}px;top:${y}px;${w ? `width:${w}px;` : ''}${extra}`;
  const im = (src, x, y, w, cls = '', extra = '') => `<img class="${cls}" src="${A}${src}.png" alt="" style="${pos(x, y, w, extra)}">`;
  // Image that cycles through frames (cooking states, coal phases). An optional label below follows it.
  const seq = (srcs, x, y, w, fps, off = 0, cls = '') =>
    `<img class="${cls}" data-seq="${srcs.map((s) => A + s + '.png').join('|')}" data-fps="${fps}" data-off="${off}" src="${A}${srcs[0]}.png" alt="" style="${pos(x, y, w)}">`;
  // Customer from its idle or angry sheet (300 x 500 frames, drawn at 48 x 80).
  const cust = (n, mood, x, y, off = 0) => `<i class="cust" data-n="${n}" data-mood="${mood}" data-off="${off}" style="${pos(x, y)}"></i>`;
  const label = (text, x, y, w, cls = '') => `<span class="wl ${cls}" style="${pos(x, y, w)}">${text}</span>`;
  const bubble = (html, x, y, w, cls = '') => `<div class="bub ${cls}" style="${pos(x, y, w)}">${html}</div>`;
  // The stall counter that customers stand behind.
  const counter = (x, w, h = 80, y = 168) => `<i class="tile" style="left:${x}px;top:${y}px;width:${w}px;height:13px;background-image:url(${A}stall/mostrador-borde.png)"></i>` +
    `<i class="tile" style="left:${x}px;top:${y + 13}px;width:${w}px;height:${h}px;background-image:url(${A}stall/mostrador-frente.png)"></i>`;
  // Sparks rising from the coals.
  const embers = (x, w, y, n) => Array.from({ length: n }, (_, i) =>
    `<i class="ember" style="left:${(x + ((i * 37) % w)).toFixed(0)}px;top:${y}px;--dx:${((i * 53) % 17) - 8}px;animation-delay:${(-i * 0.37).toFixed(2)}s;animation-duration:${(1.8 + ((i * 7) % 10) / 10).toFixed(1)}s"></i>`).join('');
  const STATES = ['crudo', 'jugoso', 'hecho', 'muy-hecho', 'pasado', 'quemado'];
  const STATE_NAMES = T(['Crudo', 'Jugoso', 'Hecho', 'Bien hecho', 'Pasado', 'Quemado'], ['Raw', 'Rare', 'Medium', 'Well done', 'Overdone', 'Burnt']);

  window.PITCH = {
    first: 300,   // world x of the first stop (game pixels)
    spacing: 620, // distance between stops
    // A place starts at stop `from`. Mendoza and Cachi have no landscape of their own in the game yet:
    // they use the game's road landscape, as the game does.
    places: [
      { name: 'Río Gallegos', img: 'paisaje-rio-gallegos', from: 0, km: 0 },
      { name: 'Bariloche', img: 'paisaje-bariloche', from: 3, km: 1900 },
      { name: 'Mendoza', img: 'paisaje-ruta', from: 6, km: 3200 },
      { name: 'Cachi', img: 'paisaje-ruta', from: 8, km: 4400 }
    ],
    kmEnd: 4520,
    welcome: T('Bienvenidos a', 'Welcome to'),

    ui: {
      es: { title: 'Parrilla 40 — Un viaje por la Ruta 40', lang: 'EN', langLabel: 'Switch to English', fs: 'Pantalla completa (F)', route: 'Paradas del recorrido', stop: 'Parada' },
      en: { title: 'Parrilla 40 — A trip up Route 40', lang: 'ES', langLabel: 'Cambiar a español', fs: 'Full screen (F)', route: 'Stops on the trip', stop: 'Stop' }
    },

    stops: [
      /* 0 · Departure, Río Gallegos at dawn ------------------------------------------------- */
      {
        layout: 'intro', name: T('Salida', 'Departure'),
        sky: T(
          '<h1 class="logo">Parrilla 40</h1><p class="logo-sub">Parrilla rutera</p>',
          '<h1 class="logo">Parrilla 40</h1><p class="logo-sub">Roadside grill</p>'),
        ground: T(
          '<p class="lead">Una parrilla al costado de la ruta más larga de Argentina.</p><p class="hint">Deslizá o tocá <b>→</b> para arrancar el viaje</p>',
          '<p class="lead">A roadside grill on Argentina’s longest highway.</p><p class="hint">Scroll or press <b>→</b> to start the trip</p>'),
        w: 0, dx: 0,
        props: () => im('scene/cartel-ruta-40', 172, 94)
      },

      /* 1 · The ritual ---------------------------------------------------------------------- */
      {
        name: T('El ritual', 'The ritual'),
        ground: T(
          '<p class="k">El asado</p><h2 class="t">En Argentina, el asado no se come: <em>se hace.</em></h2><p class="b">Es el fuego del domingo, la familia alrededor y el choripán al costado de la ruta. Un ritual que se entiende en cualquier idioma.</p>',
          '<p class="k">Asado</p><h2 class="t">In Argentina you don’t just eat asado. <em>You make it.</em></h2><p class="b">It’s the Sunday fire, the family around it and the choripán by the side of the road. A ritual that needs no translation.</p>'),
        w: 200,
        props: () => {
          const cuts = [['chorizo', 24, 178], ['tira', 64, 174], ['vacio', 104, 178], ['paty', 146, 176],
            ['costillita', 18, 206], ['chinchulin', 60, 208], ['matambre', 100, 206], ['pata-de-pollo', 144, 206]];
          return im('stall/parrilla', 0, 166, 200) +
            '<i class="glow glow--grill" style="left:10px;top:172px;width:180px;height:66px"></i>' +
            cuts.map(([c, x, y], i) => seq(STATES.slice(0, 4).map((s) => `food/${c}-${s}`), x, y, 0, 0.3, i * 0.7, 'sizzle')).join('') +
            embers(16, 168, 186, 16) +
            [20, 70, 120, 160].map((x, i) => `<i class="puff" style="left:${x}px;top:176px;animation-delay:${-i * 1.1}s"></i>`).join('');
        }
      },

      /* 2 · The opening --------------------------------------------------------------------- */
      {
        name: T('La oportunidad', 'The opening'),
        sky: T(
          '<p class="stat">+<b data-count="250">250</b>%</p><p class="stat__l">creció lo cozy en Steam desde 2024</p>',
          '<p class="stat">+<b data-count="250">250</b>%</p><p class="stat__l">cozy growth on Steam since 2024</p>'),
        ground: T(
          '<p class="k">La oportunidad</p><h2 class="t">En Steam hay sushi, pizza y ramen. Asado argentino, <em>ninguno.</em></h2><p class="b">Lo cozy no para de crecer y la parrilla todavía no tiene su juego.</p><p class="src">Fuente: PC Gamer, 2026</p>',
          '<p class="k">The opening</p><h2 class="t">Steam has sushi, pizza and ramen. Argentine asado? <em>None.</em></h2><p class="b">Cozy keeps growing, and the grill still doesn’t have its game.</p><p class="src">Source: PC Gamer, 2026</p>'),
        w: 190,
        props: (l) => {
          const yes = l === 'es' ? 'SÍ' : 'YES';
          const rows = [['SUSHI', yes], ['PIZZA', yes], ['RAMEN', yes]];
          return '<i class="post" style="left:34px;top:104px;height:56px"></i><i class="post" style="left:152px;top:104px;height:56px"></i>' +
            `<div class="gsign" style="${pos(0, 26, 190)}">${rows.map(([a, b]) => `<p><span>${a}</span><i></i><span>${b}</span></p>`).join('')}` +
            `<p class="hl"><span>ASADO</span><i></i><span>→ PARRILLA 40</span></p></div>`;
        }
      },

      /* 3 · The game ------------------------------------------------------------------------ */
      {
        name: T('El juego', 'The game'),
        ground: T(
          '<p class="k">El juego</p><h2 class="t">Atendés una <em>parrilla rutera.</em></h2><p class="b">Cocinás a la brasa, armás cada pedido y cobrás antes de que el cliente se canse de esperar.</p><p class="tags"><span>Gestión y cocina contrarreloj</span><span>PC · Steam</span><span>Español e inglés</span></p>',
          '<p class="k">The game</p><h2 class="t">You run a <em>roadside grill.</em></h2><p class="b">Cook over charcoal, put each order together and get paid before the customer runs out of patience.</p><p class="tags"><span>Time-management cooking</span><span>PC · Steam</span><span>Spanish and English</span></p>'),
        w: 222,
        props: (l) => {
          const orders = l === 'es' ? ['CHORIPÁN', 'VACÍO', 'TIRA'] : ['CHORIPÁN', 'FLANK', 'SHORT RIB'];
          return cust(1, 'idle', 14, 98) + cust(2, 'idle', 88, 96, 3) + cust(6, 'idle', 162, 98, 6) +
            [[16, 'choripan-hecho', 0], [90, 'vacio-jugoso', 1], [164, 'tira-hecho', 2]].map(([x, f, i]) =>
              bubble(`<img src="${A}food/${f}.png" alt="">${orders[i]}`, x - 4, 64, 52, 'bub--order') +
              `<i class="pat" style="left:${x + 6}px;top:90px"><b style="animation-delay:${-i * 2.6}s"></b></i>`).join('') +
            counter(0, 222) +
            im('food/choripan-hecho', 132, 160, 0) + im('food/salsa-criolla', 112, 152, 0);
        }
      },

      /* 4 · How it plays -------------------------------------------------------------------- */
      {
        name: T('Cómo se juega', 'How it plays'),
        ground: T(
          '<p class="k">Cómo se juega</p><h2 class="t">Prendé. Cociná. <em>Cobrá.</em></h2><p class="b">Repartís las brasas, das vuelta cada corte en su punto y armás el plato como lo pidieron. Se entiende al toque; dominarlo con tres clientes esperando, no tanto.</p>',
          '<p class="k">How it plays</p><h2 class="t">Light. Cook. <em>Get paid.</em></h2><p class="b">Spread the embers, flip each cut at the right moment and plate it the way it was ordered. Easy to read; mastering it with three customers waiting is another story.</p>'),
        w: 232,
        props: (l) => {
          const coal = ['coal/carbon-apagado', 'coal/carbon-prendido-fase-1', 'coal/carbon-prendido-fase-2', 'coal/carbon-prendido-fase-3', 'coal/carbon-prendido-fase-3', 'coal/carbon-ceniza'];
          const names = l === 'es' ? ['FUEGO', 'PUNTO', 'PEDIDO'] : ['FIRE', 'DONENESS', 'ORDER'];
          const subs = l === 'es' ? ['Hasta 3 brasas por celda', 'Al plato o al pan'] : ['Up to 3 embers per cell', 'On a plate or in bread'];
          return '<i class="glow glow--sm" style="left:6px;top:178px;width:64px;height:40px"></i>' +
            im('coal/carbon-prendido-fase-3', 8, 192, 26) + im('coal/carbon-prendido-fase-2', 42, 194, 24) +
            seq(coal, 22, 176, 30, 1.1) + embers(10, 52, 196, 7) + im('ui/cursor-pala', 52, 168, 18, '', 'transform:rotate(-20deg)') +
            seq(STATES.map((s) => `food/vacio-${s}`), 92, 184, 48, 0.9) +
            im('stall/tabla', 160, 190, 70) + im('food/choripan-hecho', 168, 190, 36) +
            im('food/salsa-criolla', 206, 174, 13) + im('food/chimichurri', 218, 178, 11) + im('food/papas-fritas', 200, 196, 18) +
            label(names[0], 0, 226, 76) + label(subs[0], 0, 235, 76, 'wl--sub') +
            label(names[1], 78, 226, 76) +
            `<span class="wl wl--sub" data-labels="${STATE_NAMES[l].join('|')}" data-fps="0.9" style="${pos(78, 235, 76)}">${STATE_NAMES[l][0]}</span>` +
            label(names[2], 156, 226, 76) + label(subs[1], 156, 235, 76, 'wl--sub');
        }
      },

      /* 5 · The pressure -------------------------------------------------------------------- */
      {
        name: T('La presión', 'The pressure'),
        ground: T(
          '<p class="k">La presión</p><h2 class="t">Cuatro minutos por jornada. <em>Ni uno más.</em></h2><p class="b">Cada cliente tiene su paciencia. Si se van tres enojados, te clavan el cartel y cerrás por hoy. Partidas cortas, intensas y siempre para una más.</p>',
          '<p class="k">The pressure</p><h2 class="t">Four minutes per shift. <em>Not one more.</em></h2><p class="b">Every customer has their patience. Three angry ones and they nail the sign on you: closed for the day. Short, intense runs that always ask for one more.</p>'),
        w: 220,
        props: (l) => cust(3, 'enojado', 20, 96) + counter(0, 220) +
          bubble(`<img src="${A}food/vacio-quemado.png" alt="">${l === 'es' ? 'Esto es carbón, no carne.' : 'That’s charcoal, not meat.'}`, 34, 72, 118, 'bub--say') +
          `<div class="strikes" style="${pos(86, 40)}">${[0, 1, 2].map((i) => `<span><img src="${A}ui/hud-casilla.png" alt=""><img class="x" style="animation-delay:${0.6 + i * 0.7}s" src="${A}ui/hud-strike-x.png" alt=""></span>`).join('')}</div>` +
          `<div class="faja" style="${pos(60, 174, 150)}"><img src="${A}ui/faja-clausurado.png" alt=""><span>${l === 'es' ? 'CLAUSURADO' : 'CLOSED'}</span></div>`
      },

      /* 6 · The road is the progression ----------------------------------------------------- */
      {
        name: T('La ruta', 'The road'),
        ground: T(
          '<p class="k">Progresión</p><h2 class="t">La ruta es <em>la progresión.</em></h2><p class="b">Con lo que ganás, mudás la parrilla hacia el norte. Cada parada trae su paisaje, sus cortes y su clientela.</p>',
          '<p class="k">Progression</p><h2 class="t">The road is <em>the progression.</em></h2><p class="b">What you earn moves the grill north. Every stop brings its own landscape, cuts and customers.</p>'),
        w: 232,
        props: () => {
          const N = [['RÍO GALLEGOS', 0, 200, ['chorizo', 'tira']], ['BARILOCHE', 58, 184, ['vacio', 'paty']],
            ['MENDOZA', 116, 168, ['costillita', 'chinchulin'], 1], ['CACHI', 174, 152, ['pata-de-pollo', 'matambre']]];
          return `<svg class="trail" viewBox="0 0 232 270" style="${pos(0, 0, 232, 'height:270px')}"><polyline points="${N.map(([, x, y]) => `${x + 29},${y + 7}`).join(' ')}"/></svg>` +
            N.map(([name, x, y, cuts, sel]) =>
              `<div class="plaque${sel ? ' plaque--sel' : ''}" style="${pos(x, y, 58)}"><img src="${A}ui/boton-ruta${sel ? '-sel' : ''}.png" alt=""><span>${name}</span></div>` +
              cuts.map((c, i) => im(`food/${c}-hecho`, x + 8 + i * 24, y + 17, 18, 'bob', `animation-delay:${-i * 0.4 - x / 90}s`)).join('')).join('');
        }
      },

      /* 7 · Between shifts ------------------------------------------------------------------ */
      {
        name: T('La tienda', 'The shop'),
        ground: T(
          '<p class="k">Entre jornadas</p><h2 class="t">Lo que cobrás hoy decide <em>con qué abrís mañana.</em></h2><p class="b">Carbón, carne, salsas y mejoras: una radio para que esperen más, una mesa extra, un frasco para las propinas.</p>',
          '<p class="k">Between shifts</p><h2 class="t">What you earn today decides <em>how you open tomorrow.</em></h2><p class="b">Charcoal, meat, sauces and upgrades: a radio so they wait longer, an extra table, a tip jar.</p>'),
        w: 224,
        props: (l) => {
          const tags = l === 'es' ? ['CARBÓN', 'CARNE', 'RADIO', 'MESA EXTRA'] : ['CHARCOAL', 'MEAT', 'RADIO', 'EXTRA TABLE'];
          return im('coal/carbon-apagado', 10, 196, 20) + im('coal/carbon-apagado', 26, 198, 20) + im('coal/carbon-prendido-fase-3', 18, 186, 20) +
            im('food/chorizo-crudo', 62, 196, 26) + im('food/tira-crudo', 84, 186, 24) +
            `<img class="smooth" src="../assets/ui/radio.png" alt="" style="${pos(116, 182, 44)}">` +
            im('stall/tabla', 172, 190, 48) +
            tags.map((t, i) => `<span class="tag" style="${pos(i * 56, 218, 52)}">${t}</span>`).join('') +
            [40, 100, 190].map((x, i) => im('ui/hud-icono-dinero', x, 164, 12, 'coin', `animation-delay:${-i * 0.5}s`)).join('');
        }
      },

      /* 8 · Why Parrilla 40 ----------------------------------------------------------------- */
      {
        layout: 'wide', name: T('Por qué', 'Why'),
        sky: T(
          '<p class="k">Por qué Parrilla 40</p><h2 class="t t--sky">Un sabor que <em>el género no tiene.</em></h2>',
          '<p class="k">Why Parrilla 40</p><h2 class="t t--sky">A flavor <em>the genre is missing.</em></h2>'),
        ground: T(
          '<ul class="pillars"><li><img src="assets/img/food/choripan-hecho.png" alt=""><b>Identidad</b>Asado, choripán y clientes que hablan como se habla en la ruta.</li><li><img src="assets/img/food/vacio-jugoso.png" alt=""><b>Se lee solo</b>El cliente pide jugoso y ya sabés qué hacer.</li><li><img src="assets/img/vehicles/camioneta-bordo.png" alt=""><b>Un viaje</b>La Ruta 40 entera como mapa de progreso.</li></ul>',
          '<ul class="pillars"><li><img src="assets/img/food/choripan-hecho.png" alt=""><b>Identity</b>Asado, choripán and customers who talk the way the road talks.</li><li><img src="assets/img/food/vacio-jugoso.png" alt=""><b>Reads itself</b>The customer asks for rare and you already know what to do.</li><li><img src="assets/img/vehicles/camioneta-bordo.png" alt=""><b>A road trip</b>All of Route 40 as the progression map.</li></ul>'),
        w: 200,
        props: (l) => cust(5, 'idle', 30, 84) + cust(4, 'idle', 128, 86, 4) + counter(0, 200, 10, 156) +
          bubble(l === 'es' ? '¡Me alegraste el viaje!' : 'You made my trip!', 17, 70, 74, 'bub--say bub--happy') +
          bubble(l === 'es' ? '¡Qué joyita, maestro!' : 'What a gem, chef!', 115, 90, 74, 'bub--say bub--happy')
      },

      /* 9 · Where it stands ----------------------------------------------------------------- */
      {
        name: T('El estado', 'Where it stands'),
        ground: T(
          '<p class="k">Hoy</p><h2 class="t">El juego ya se juega <em>de punta a punta.</em></h2><p class="b">Falta el último tramo: llevarlo a Steam con el socio correcto.</p>',
          '<p class="k">Today</p><h2 class="t">The game is playable <em>end to end.</em></h2><p class="b">What’s left is the last stretch: bringing it to Steam with the right partner.</p>'),
        aside: T(
          '<div class="ticket"><p class="ticket__h">Comanda Nº 40</p><ul><li>Ciclo completo: fuego, cocción, armado, entrega, cobro y tienda</li><li>8 cortes × 6 puntos</li><li>4 paradas en la Ruta 40</li><li>Español e inglés</li><li>Mouse y teclado o joystick, con DualSense</li><li>Steamworks y 20 logros</li></ul><p class="ticket__f">Listo para servir</p></div>',
          '<div class="ticket"><p class="ticket__h">Order Nº 40</p><ul><li>Full loop: fire, cooking, plating, serving, payment and shop</li><li>8 cuts × 6 doneness levels</li><li>4 stops along Route 40</li><li>Spanish and English</li><li>Mouse and keyboard or gamepad, with DualSense</li><li>Steamworks and 20 achievements</li></ul><p class="ticket__f">Ready to serve</p></div>'),
        w: 0, dx: 0,
        props: () => ''
      },

      /* 10 · Night: the road goes on -------------------------------------------------------- */
      {
        layout: 'end', name: T('La ruta sigue', 'The road goes on'),
        sky: T(
          '<p class="logo logo--end">Parrilla 40</p><p class="logo-sub">Parrilla rutera</p>',
          '<p class="logo logo--end">Parrilla 40</p><p class="logo-sub">Roadside grill</p>'),
        ground: T(
          '<h2 class="t t--center">La Ruta 40 sigue hasta La Quiaca.</h2><p class="b b--center">Buscamos un publisher para hacer el viaje completo.</p><p class="contact"><a href="https://parrilla40.com.ar/">parrilla40.com.ar</a></p>',
          '<h2 class="t t--center">Route 40 goes all the way to La Quiaca.</h2><p class="b b--center">We’re looking for a publisher to make the whole trip with us.</p><p class="contact"><a href="https://parrilla40.com.ar/">parrilla40.com.ar</a></p>'),
        w: 0, dx: 80,
        props: (l) => '<i class="post" style="left:40px;top:96px;height:62px"></i>' +
          `<div class="gsign gsign--dest" style="${pos(0, 52, 84)}"><p class="hl"><span>${l === 'es' ? 'NORTE' : 'NORTH'}</span></p><p><span>LA QUIACA</span><span>→</span></p></div>` +
          im('scene/cartel-ruta-40', 100, 94)
      },
      {
        layout: 'finance', name: T('Presupuesto', 'Budget'),
        ground: T("<div class=\"finance-card\"><p class=\"finance-k\">PARADA FINAL · MODELO FINANCIERO</p><h2>El próximo tramo</h2><div class=\"finance-grid\"><div class=\"finance-summary\"><p>Inversión total</p><strong data-finance-total></strong><p class=\"finance-muted\" data-finance-ars></p><dl><div><dt>Steam Direct</dt><dd>US$ 100</dd></div><div><dt>Playday</dt><dd>US$ 58.82</dd></div><div><dt>Arte y música</dt><dd>US$ 182.35</dd></div><div><dt>Web</dt><dd>US$ 4.71</dd></div><div><dt>Equipo · 6 × 12 meses</dt><dd>US$ 100,800</dd></div></dl><p class=\"finance-muted\">US$ 1.400 por persona/mes · ARS 1.700/USD</p></div><div class=\"finance-sim\"><p>Simulador · Latinoamérica</p><div class=\"finance-price\">US$ 4.29 <small>por copia</small></div><p class=\"finance-muted\">Steam 30% · Neto US$ 3,003 por copia</p><label>Copias vendidas <input data-finance-copies type=\"number\" min=\"0\" max=\"10000000\" step=\"1\" value=\"1000\"></label><input data-finance-slider type=\"range\" min=\"0\" max=\"100000\" step=\"100\" value=\"1000\" aria-label=\"Copias vendidas\"><div class=\"finance-results\"><div><span>Break-even</span><strong data-finance-be></strong></div><div><span>Ingresos netos</span><strong data-finance-net></strong></div><div><span>Resultado</span><strong data-finance-profit></strong></div></div><p class=\"finance-muted\">A precio completo, sin impuestos, devoluciones ni participación del publisher.</p></div></div></div>", "<div class=\"finance-card\"><p class=\"finance-k\">FINAL STOP · FINANCIAL MODEL</p><h2>The next stretch</h2><div class=\"finance-grid\"><div class=\"finance-summary\"><p>Total investment</p><strong data-finance-total></strong><p class=\"finance-muted\" data-finance-ars></p><dl><div><dt>Steam Direct</dt><dd>US$ 100</dd></div><div><dt>Playday</dt><dd>US$ 58.82</dd></div><div><dt>Art and music</dt><dd>US$ 182.35</dd></div><div><dt>Web</dt><dd>US$ 4.71</dd></div><div><dt>Team · 6 × 12 months</dt><dd>US$ 100,800</dd></div></dl><p class=\"finance-muted\">US$ 1,400 per person/month · ARS 1,700/USD</p></div><div class=\"finance-sim\"><p>Simulator · Latin America</p><div class=\"finance-price\">US$ 4.29 <small>per copy</small></div><p class=\"finance-muted\">Steam 30% · Net US$ 3.003 per copy</p><label>Copies sold <input data-finance-copies type=\"number\" min=\"0\" max=\"10000000\" step=\"1\" value=\"1000\"></label><input data-finance-slider type=\"range\" min=\"0\" max=\"100000\" step=\"100\" value=\"1000\" aria-label=\"Copies sold\"><div class=\"finance-results\"><div><span>Break-even</span><strong data-finance-be></strong></div><div><span>Net revenue</span><strong data-finance-net></strong></div><div><span>Profit / loss</span><strong data-finance-profit></strong></div></div><p class=\"finance-muted\">Full price, excluding taxes, refunds and publisher share.</p></div></div></div>"),
        w: 0, dx: 0, props: () => ''
      }
    ]
  };
})();
