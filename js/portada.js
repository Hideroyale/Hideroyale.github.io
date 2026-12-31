// Portada: polvo mágico, profundidad, La Divergencia, tráiler, facciones, revelaciones y Twitch.
(() => {
  'use strict';
  const { datos, reducir, $, $$, mundo, sonido, dialogo } = window.OYD;
  const html = document.documentElement;
  const portada = $('.portada');
  const puntero = matchMedia('(pointer: fine)').matches;

  // ------------------------------------------------------------ partículas
  const lienzo = $('[data-particulas]');
  if (lienzo && !reducir) {
    const g = lienzo.getContext('2d');
    let motas = [], ancho = 0, alto = 0, cuadro = 0, visible = true;
    const paletas = { orden: ['255,214,140', '255,240,200', '120,190,255'], desorden: ['190,130,255', '94,240,212', '239,111,209'] };
    function medir() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      ancho = lienzo.clientWidth;
      alto = lienzo.clientHeight;
      lienzo.width = ancho * dpr;
      lienzo.height = alto * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = ancho < 700 ? 45 : 110;
      motas = Array.from({ length: n }, () => nueva(true));
    }
    function nueva(enCualquierSitio) {
      return {
        x: Math.random() * ancho,
        y: enCualquierSitio ? Math.random() * alto : alto + 10,
        r: 0.6 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.15 + Math.random() * 0.55),
        fase: Math.random() * Math.PI * 2,
        color: Math.floor(Math.random() * 3),
      };
    }
    function animar(t) {
      cuadro = 0;
      if (!visible || document.hidden) return;
      const desorden = html.dataset.mundo === 'desorden';
      const paleta = paletas[desorden ? 'desorden' : 'orden'];
      g.clearRect(0, 0, ancho, alto);
      g.globalCompositeOperation = 'lighter';
      for (const m of motas) {
        m.x += m.vx + Math.sin(t / 1400 + m.fase) * (desorden ? 0.6 : 0.15);
        m.y += m.vy * (desorden ? 1.5 : 1);
        if (m.y < -10 || m.x < -10 || m.x > ancho + 10) Object.assign(m, nueva(false));
        const brillo = 0.45 + 0.4 * Math.sin(t / 500 + m.fase);
        g.fillStyle = `rgba(${paleta[m.color]},${brillo.toFixed(3)})`;
        g.beginPath();
        if (desorden && m.color === 0) { // esquirlas de la grieta
          g.moveTo(m.x, m.y - m.r * 3);
          g.lineTo(m.x + m.r, m.y);
          g.lineTo(m.x, m.y + m.r * 2);
          g.lineTo(m.x - m.r, m.y);
        } else g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        g.fill();
      }
      cuadro = requestAnimationFrame(animar);
    }
    const arrancar = () => { if (!cuadro) cuadro = requestAnimationFrame(animar); };
    medir();
    addEventListener('resize', medir);
    new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) arrancar(); }).observe(lienzo);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) arrancar(); });
    arrancar();
  }

  // ------------------------------------------------------------ profundidad con el cursor
  const capas = $$('[data-profundidad]', portada);
  if (puntero && !reducir && portada) {
    let px = 0, py = 0, pendiente = false;
    const aplicar = () => {
      pendiente = false;
      for (const c of capas) {
        const k = Number(c.dataset.profundidad);
        c.style.translate = `${(-px * k * 900).toFixed(1)}px ${(-py * k * 500).toFixed(1)}px`;
      }
    };
    portada.addEventListener('pointermove', (e) => {
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
      if (!pendiente) { pendiente = true; requestAnimationFrame(aplicar); }
    }, { passive: true });
  }

  // ------------------------------------------------------------ la grieta
  const sellos = $$('[data-grieta]');
  const pintarSellos = () => {
    const abierta = html.dataset.mundo === 'desorden';
    sellos.forEach((b) => {
      b.setAttribute('aria-pressed', String(abierta));
      $('[data-grieta-texto]', b).textContent = abierta ? 'Cerrar la Divergencia' : 'Abrir la Divergencia';
    });
  };
  // La ilustración de Desorden (unos 250 KB) solo se descarga cuando se va a usar.
  const capaDesorden = $('.portada__capa--desorden');
  function cargarDesorden() {
    if (!capaDesorden?.querySelector('[data-srcset]')) return;
    $$('[data-srcset]', capaDesorden).forEach((el) => { el.srcset = el.dataset.srcset; el.removeAttribute('data-srcset'); });
    $$('img[data-src]', capaDesorden).forEach((img) => { img.src = img.dataset.src; });
  }
  if (html.dataset.mundo === 'desorden') cargarDesorden();
  document.addEventListener('oyd:mundo', (e) => { if (e.detail === 'desorden') cargarDesorden(); });
  sellos.forEach((b) => {
    // Se adelanta al pasar el ratón o enfocar el botón, para que ya esté cuando se abra la grieta.
    b.addEventListener('pointerenter', cargarDesorden, { once: true });
    b.addEventListener('focus', cargarDesorden, { once: true });
    b.addEventListener('click', () => { cargarDesorden(); mundo(html.dataset.mundo === 'desorden' ? 'orden' : 'desorden'); });
  });
  pintarSellos();

  // ------------------------------------------------------------ tráiler
  $$('[data-abrir]').forEach((b) => b.addEventListener('click', () => {
    const d = document.getElementById(b.dataset.abrir);
    const video = $('video', d);
    if (video && !video.src) { video.poster = video.dataset.poster; video.src = video.dataset.src; }
    d.showModal();
    video?.play().catch(() => {});
    if (video) window.OYD.medir('trailer');
  }));
  $$('dialog.dialogo--video').forEach((d) => d.addEventListener('close', () => $('video', d)?.pause()));

  // ------------------------------------------------------------ cara a cara (colosos)
  const escena = $('[data-caraacara]');
  if (escena) {
    const cartas = new Map(datos.cartas.map((c) => [c.id, c]));
    const carta = $('[data-carta3d]', escena);
    const voltear = $('[data-voltear]', escena);
    const [imgOrden, imgDiv] = [$('[data-cara-orden] img', escena), $('[data-cara-div] img', escena)];
    const textos = $$('.forma', escena);

    function girar(abrir) {
      carta.classList.add('esta-girando');
      carta.classList.toggle('esta-volteada', abrir);
      voltear.setAttribute('aria-pressed', String(abrir));
      voltear.textContent = abrir ? 'Cerrar la grieta' : 'Abrir la grieta';
      textos[0].style.opacity = abrir ? '.45' : '1';
      textos[1].style.opacity = abrir ? '1' : '.45';
    }
    function elegir(id) {
      const c = cartas.get(id);
      const src = (grande, div) => `recursos/cartas/${grande ? 'g/' : ''}${id}${div ? '_div' : ''}.webp`;
      for (const [img, div] of [[imgOrden, false], [imgDiv, true]]) {
        img.srcset = `${src(false, div)} 360w, ${src(true, div)} 720w`;
        img.src = src(false, div);
        img.alt = div ? `Forma divergente de ${c.n}: ${c.div}` : `${c.n}: ${c.txt}`;
      }
      $('[data-coloso-nombre]', escena).textContent = c.n;
      $('[data-coloso-orden]', escena).textContent = c.txt;
      $('[data-coloso-div]', escena).textContent = c.div;
    }
    $$('[data-coloso]', escena).forEach((b) => b.addEventListener('click', () => {
      $$('[data-coloso]', escena).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      elegir(b.dataset.coloso);
      girar(html.dataset.mundo === 'desorden');
      sonido('paso');
    }));
    voltear.addEventListener('click', () => {
      const abrir = !carta.classList.contains('esta-volteada');
      sonido(abrir ? 'hechizo' : 'barrido', 0.5);
      girar(abrir);
    });
    girar(html.dataset.mundo === 'desorden');
    document.addEventListener('oyd:mundo', (e) => girar(e.detail === 'desorden'));
  }
  document.addEventListener('oyd:mundo', pintarSellos);

  // ------------------------------------------------------------ comparadores (día/noche y la mesa)
  for (const comparador of document.querySelectorAll('[data-comparador]')) {
    const marco = $('.comparador__marco', comparador);
    const control = $('.comparador__control', comparador);
    const poner = (v) => marco.style.setProperty('--corte', `${v}%`);
    let tocado = false;
    control.addEventListener('input', () => { tocado = true; poner(control.value); });
    // Un barrido inicial enseña que se puede deslizar.
    if (!reducir && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([x]) => {
        if (!x.isIntersecting) return;
        io.disconnect();
        const inicio = performance.now();
        const paso = (t) => {
          if (tocado) return;
          const k = Math.min(1, (t - inicio) / 1600);
          const v = 55 + Math.sin(k * Math.PI * 2) * 30 * (1 - k * 0.3);
          poner(v);
          if (k < 1) requestAnimationFrame(paso); else poner(control.value);
        };
        requestAnimationFrame(paso);
      }, { threshold: 0.6 });
      io.observe(marco);
    }
  }

  // ------------------------------------------------------------ facciones
  const zona = $('[data-facciones]');
  if (zona) {
    const pestanas = $$('[role="tab"]', zona);
    const paneles = $$('[role="tabpanel"]', zona);
    function activar(tab, foco) {
      pestanas.forEach((p) => {
        const si = p === tab;
        p.setAttribute('aria-selected', String(si));
        p.tabIndex = si ? 0 : -1;
      });
      paneles.forEach((panel) => panel.toggleAttribute('data-oculta', panel.id !== tab.getAttribute('aria-controls')));
      if (foco) tab.focus();
      sonido('paso');
    }
    pestanas.forEach((p, i) => {
      p.addEventListener('click', () => activar(p));
      p.addEventListener('keydown', (e) => {
        const saltos = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: pestanas.length - 1 - i };
        if (!(e.key in saltos)) return;
        e.preventDefault();
        activar(pestanas[(i + saltos[e.key] + pestanas.length) % pestanas.length], true);
      });
    });
    zona.addEventListener('click', (e) => {
      const b = e.target.closest('[data-comandante]');
      if (!b) return;
      const panel = b.closest('[role="tabpanel"]');
      $$('[data-comandante]', panel).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      $$('[data-poder]', panel).forEach((p) => { p.hidden = p.dataset.poder !== b.dataset.comandante; });
      sonido('paso');
    });
  }

  // ------------------------------------------------------------ revelaciones semanales
  const hoy = new Date();
  const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const porId = new Map(datos.cartas.map((c) => [c.id, c]));
  let siguiente = null;
  for (const li of $$('[data-revela]')) {
    const c = porId.get(li.dataset.carta);
    if (li.dataset.revela > iso) {
      if (!siguiente || li.dataset.revela < siguiente.dataset.revela) siguiente = li;
      continue;
    }
    const boton = $('button', li);
    const img = $('img', li);
    img.src = `recursos/cartas/${c.id}.webp`;
    img.width = 360;
    img.height = 495;
    img.alt = `${c.n}: ${c.txt}`;
    boton.disabled = false;
    boton.dataset.zoom = c.id;
    boton.setAttribute('aria-label', `Examinar ${c.n}`);
    li.classList.add('esta-revelada');
    $('.revelacion__nombre', li).textContent = c.n;
    $('.revelacion__fecha', li).textContent = 'Revelada';
  }
  if (siguiente) {
    const dias = Math.round((new Date(`${siguiente.dataset.revela}T00:00:00`) - new Date(`${iso}T00:00:00`)) / 864e5);
    $('.revelacion__fecha', siguiente).textContent = dias === 1 ? 'Se revela mañana' : `Se revela en ${dias} días`;
  }

  // ------------------------------------------------------------ Twitch (solo si el visitante quiere)
  $('[data-cargar-twitch]')?.addEventListener('click', (e) => {
    const caja = e.target.closest('[data-twitch]');
    const canal = caja.dataset.twitch;
    if (!location.hostname) {
      window.open(`https://www.twitch.tv/${canal}`, '_blank', 'noopener');
      return;
    }
    const f = document.createElement('iframe');
    f.src = `https://player.twitch.tv/?channel=${encodeURIComponent(canal)}&parent=${location.hostname}&autoplay=true&muted=true`;
    f.title = 'Directo de Planeta Aceituna en Twitch';
    f.allow = 'autoplay; fullscreen';
    f.allowFullscreen = true;
    caja.replaceChildren(f);
    caja.classList.add('cargado');
  });
})();
