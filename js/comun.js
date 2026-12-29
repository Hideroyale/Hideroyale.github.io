// Lo que comparten todas las páginas: menú, sonido, mundo Orden/Desorden, apariciones, secretos.
(() => {
  'use strict';
  const datos = window.OYD_DATOS;
  const html = document.documentElement;
  const raiz = html.dataset.raiz || '';
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];

  const leer = (clave, defecto) => {
    try { const v = localStorage.getItem(clave); return v === null ? defecto : JSON.parse(v); } catch { return defecto; }
  };
  const guardar = (clave, valor) => {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* modo privado */ }
  };

  // ------------------------------------------------------------ sonido
  const preferencias = { efectos: leer('oyd-efectos', false), musica: leer('oyd-musica', false) };
  const sonidos = {};
  function sonido(nombre, volumen = 0.6) {
    if (!preferencias.efectos) return;
    const base = sonidos[nombre] || (sonidos[nombre] = new Audio(`${raiz}recursos/audio/${nombre}.mp3`));
    const copia = base.cloneNode();
    copia.volume = volumen;
    copia.play().catch(() => {});
  }

  let musica = null;
  const pistaMundo = () => `${raiz}recursos/audio/musica-${html.dataset.mundo === 'desorden' ? 'desorden' : 'orden'}.mp3`;
  function ponerMusica() {
    if (!preferencias.musica) {
      if (musica) musica.pause();
      return;
    }
    if (!musica) {
      musica = new Audio();
      musica.loop = true;
      musica.volume = 0.35;
    }
    const pista = pistaMundo();
    if (!musica.src.endsWith(pista.replace(/^(\.\.\/)+/, ''))) musica.src = pista;
    musica.play().catch(() => {});
  }
  // Si la música quedó activada en otra visita, el navegador exige un gesto para reanudarla.
  if (preferencias.musica) {
    const reanudar = () => { ponerMusica(); removeEventListener('pointerdown', reanudar); removeEventListener('keydown', reanudar); };
    addEventListener('pointerdown', reanudar);
    addEventListener('keydown', reanudar);
  }
  document.addEventListener('visibilitychange', () => {
    if (!musica) return;
    if (document.hidden) musica.pause(); else if (preferencias.musica) musica.play().catch(() => {});
  });

  const botonSonido = $('[data-panel-sonido]');
  const panelSonido = $('#panel-sonido');
  if (botonSonido && panelSonido) {
    const efectos = $('[data-efectos]', panelSonido);
    const conMusica = $('[data-musica]', panelSonido);
    const pintar = () => botonSonido.classList.toggle('activo', preferencias.efectos || preferencias.musica);
    efectos.checked = preferencias.efectos;
    conMusica.checked = preferencias.musica;
    pintar();
    const abrir = (si) => { panelSonido.hidden = !si; botonSonido.setAttribute('aria-expanded', String(si)); };
    botonSonido.addEventListener('click', () => abrir(panelSonido.hidden));
    efectos.addEventListener('change', () => {
      preferencias.efectos = efectos.checked;
      guardar('oyd-efectos', preferencias.efectos);
      pintar();
      sonido('brillo', 0.5);
    });
    conMusica.addEventListener('change', () => {
      preferencias.musica = conMusica.checked;
      guardar('oyd-musica', preferencias.musica);
      pintar();
      ponerMusica();
    });
    document.addEventListener('click', (e) => {
      if (!panelSonido.hidden && !panelSonido.contains(e.target) && !botonSonido.contains(e.target)) abrir(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panelSonido.hidden) abrir(false); });
  }

  // ------------------------------------------------------------ cabecera y menú
  const cabecera = $('[data-cabecera]');
  const solida = () => cabecera && cabecera.classList.toggle('es-solida', scrollY > 40);
  addEventListener('scroll', solida, { passive: true });
  solida();

  const botonMenu = $('[data-menu]');
  const nav = $('#navegacion');
  if (botonMenu && nav) {
    const abrir = (si) => {
      nav.classList.toggle('abierto', si);
      botonMenu.setAttribute('aria-expanded', String(si));
      if (si) cabecera.classList.add('es-solida'); else solida();
    };
    botonMenu.addEventListener('click', () => abrir(!nav.classList.contains('abierto')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('abierto') && !nav.contains(e.target) && !botonMenu.contains(e.target)) abrir(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('abierto')) { abrir(false); botonMenu.focus(); }
    });
  }

  // ------------------------------------------------------------ mundo Orden / Desorden
  const velo = $('[data-transicion]');
  function mundo(nuevo, { animar = true } = {}) {
    if (nuevo === html.dataset.mundo) return;
    const aplicar = () => {
      html.dataset.mundo = nuevo;
      guardar('oyd-mundo', nuevo);
      ponerMusica();
      document.dispatchEvent(new CustomEvent('oyd:mundo', { detail: nuevo }));
    };
    if (nuevo === 'desorden') { sonido('trueno', 0.7); sonido('hechizo', 0.5); } else sonido('barrido');
    if (animar && !reducir && velo) {
      velo.classList.remove('activa');
      void velo.offsetWidth; // reinicia la animación
      velo.classList.add('activa');
      setTimeout(aplicar, 430);
    } else aplicar();
  }

  // ------------------------------------------------------------ utilidades
  function toast(contenidoHtml, duracion = 3200) {
    $$('.aviso-aceituna').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'aviso-aceituna';
    t.setAttribute('role', 'status');
    t.innerHTML = contenidoHtml;
    document.body.append(t);
    setTimeout(() => t.remove(), duracion);
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      const a = document.createElement('textarea');
      a.value = texto;
      a.style.position = 'fixed';
      a.style.opacity = '0';
      document.body.append(a);
      a.select();
      const ok = document.execCommand('copy');
      a.remove();
      return ok;
    }
  }

  // Diálogo modal creado al vuelo; se elimina al cerrarse.
  function dialogo(contenidoHtml, { clase = '', etiqueta = '', modal = true } = {}) {
    const d = document.createElement('dialog');
    d.className = `dialogo ${clase}`;
    if (etiqueta) d.setAttribute('aria-label', etiqueta);
    d.innerHTML = `<div class="dialogo__caja"><button type="button" class="dialogo__cerrar" data-cerrar aria-label="Cerrar">×</button>${contenidoHtml}</div>`;
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    if (modal) d.showModal(); else d.show();
    return d;
  }
  // Cerrar con el botón × o pulsando fuera del cuadro.
  document.addEventListener('click', (e) => {
    const cerrar = e.target.closest('[data-cerrar]');
    if (cerrar) { cerrar.closest('dialog')?.close(); return; }
    if (e.target instanceof HTMLDialogElement && e.target.matches('.dialogo:modal')) {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
    }
  });

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copiar]');
    if (!b) return;
    const origen = $(b.dataset.copiar);
    if (origen && await copiar(origen.textContent.trim())) {
      const antes = b.textContent;
      b.textContent = '¡Copiado!';
      setTimeout(() => { b.textContent = antes; }, 1600);
    }
  });

  // ------------------------------------------------------------ apariciones al bajar
  const porAparecer = $$('.aparece');
  if ('IntersectionObserver' in window && !reducir) {
    const io = new IntersectionObserver((entradas) => {
      for (const x of entradas) if (x.isIntersecting) { x.target.classList.add('visible'); io.unobserve(x.target); }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    porAparecer.forEach((el) => io.observe(el));
  } else porAparecer.forEach((el) => el.classList.add('visible'));

  // ------------------------------------------------------------ secretos: cinco aceitunas
  const TOTAL = 5;
  const halladas = new Set(leer('oyd-aceitunas', []));
  const marcar = () => $$('[data-aceituna]').forEach((a) => a.classList.toggle('encontrada', halladas.has(a.dataset.aceituna)));
  marcar();

  function premio() {
    const s = datos.secreto;
    dialogo(`
      <h2>¡Las cinco aceitunas!</h2>
      <p>Planeta Aceituna te saluda. Llévate este fondo de pantalla del barco volador:</p>
      <img src="${raiz}recursos/extra/fondo-orden-y-desorden.jpg" alt="Fondo de pantalla de Orden y Desorden: la tripulación a bordo de un barco volador al atardecer">
      <p class="portada__botones"><a class="boton boton--oro" href="${raiz}recursos/extra/fondo-orden-y-desorden.jpg" download>Guardar el fondo</a></p>
      <p>Y si pasas por el <a href="${datos.social.twitch}" target="_blank" rel="noopener">directo</a>, escribe en el chat: <strong>«${s.frase}»</strong></p>
      ${s.codigoRegalo ? `<p>Código para canjear en el juego: <code>${s.codigoRegalo}</code></p>` : ''}`, { clase: 'dialogo--aviso', etiqueta: 'Premio secreto' });
  }
  function botonPremio() {
    const pie = $('.pie__legal');
    if (!pie || $('[data-premio]', pie)) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'enlace';
    b.dataset.premio = '';
    b.textContent = 'Tu premio secreto';
    b.addEventListener('click', premio);
    pie.append(' ', b);
  }
  if (halladas.size >= TOTAL) botonPremio();

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-aceituna]');
    if (!a || halladas.has(a.dataset.aceituna)) return;
    halladas.add(a.dataset.aceituna);
    guardar('oyd-aceitunas', [...halladas]);
    marcar();
    sonido('brillo');
    if (halladas.size >= TOTAL) {
      sonido('fanfarria', 0.5);
      botonPremio();
      premio();
      medir('aceitunas-completas');
    } else {
      toast(`<span class="aceituna" aria-hidden="true"></span> Aceituna ${halladas.size} de ${TOTAL}`);
    }
  });

  // ------------------------------------------------------------ medición (desactivada salvo que se configure)
  const analitica = datos.analitica;
  if (analitica && analitica.proveedor === 'goatcounter') {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${analitica.codigo}.goatcounter.com/count`;
    document.head.append(s);
  }
  const medir = (evento) => window.goatcounter?.count?.({ path: evento, title: evento, event: true });

  window.OYD = { datos, raiz, reducir, $, $$, leer, guardar, sonido, mundo, toast, copiar, dialogo, medir };
})();
