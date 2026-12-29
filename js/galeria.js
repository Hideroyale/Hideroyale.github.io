// Cartas: inclinación 3D, visor ampliado, capturas y filtros de la galería.
(() => {
  'use strict';
  const { datos, raiz, reducir, $, $$, dialogo, sonido } = window.OYD;
  const cartas = new Map(datos.cartas.map((c) => [c.id, c]));
  const FACCIONES = Object.fromEntries(datos.facciones.map((f) => [f.id, f.nombre]));
  const nombreFaccion = (f) => FACCIONES[f] || { neutral: 'Neutral', field: 'Campo', cataclismo: 'Hijos del Cataclismo' }[f] || f;
  const TIPOS = { unit: 'Criatura', spell: 'Hechizo', support: 'Apoyo', equipment: 'Objeto', energy: 'Energía' };
  const urlCarta = (id, grande, div) => `${raiz}recursos/cartas/${grande ? 'g/' : ''}${id}${div ? '_div' : ''}.webp`;

  // ------------------------------------------------------------ inclinación con el cursor
  const puntero = matchMedia('(pointer: fine)').matches;
  if (puntero && !reducir) {
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest?.('[data-inclina]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`);
    }, { passive: true });
    document.addEventListener('pointerout', (e) => {
      const el = e.target.closest?.('[data-inclina]');
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  }

  // ------------------------------------------------------------ visor
  let visor = null, lista = [], pos = 0, verDiv = false;

  function contenidoVisor() {
    return `<div class="visor">
      <div class="visor__carta">
        <div class="carta3d" data-inclina><div class="carta3d__interior">
          <div class="carta3d__cara carta3d__cara--orden"><img alt="" data-v-frente></div>
          <div class="carta3d__cara carta3d__cara--div"><img alt="Reverso de la carta" data-v-reverso></div>
        </div></div>
        <div class="visor__botones">
          <button type="button" class="boton-linea" data-v-girar>Dar la vuelta</button>
          <button type="button" class="boton-linea" data-v-div aria-pressed="false"><span class="sello-grieta__gema" aria-hidden="true"></span>La Divergencia</button>
        </div>
      </div>
      <div class="visor__info" aria-live="polite">
        <p class="kicker" data-v-clase></p>
        <h2 data-v-nombre></h2>
        <ul class="visor__datos" data-v-datos></ul>
        <p data-v-texto></p>
        <div class="forma forma--div" data-v-bloque-div><p class="forma__titulo">En La Divergencia</p><p data-v-texto-div></p></div>
        <div class="visor__nav">
          <button type="button" class="boton-linea" data-v-ant>← Anterior</button>
          <span data-v-pos></span>
          <button type="button" class="boton-linea" data-v-sig>Siguiente →</button>
        </div>
      </div>
    </div>`;
  }

  function pintar() {
    const c = cartas.get(lista[pos]);
    if (!c || !visor) return;
    const conDiv = Boolean(c.div);
    const usarDiv = verDiv && conDiv;
    const frente = $('[data-v-frente]', visor);
    frente.src = urlCarta(c.id, true, usarDiv);
    frente.alt = `${c.n}${usarDiv ? ' (forma divergente)' : ''}`;
    const tieneReverso = Boolean(FACCIONES[c.f]);
    const reverso = $('[data-v-reverso]', visor);
    if (tieneReverso) reverso.src = `${raiz}recursos/reversos/${c.f}.webp`; else reverso.removeAttribute('src');
    $('.carta3d', visor).classList.remove('esta-volteada', 'esta-girando');
    $('[data-v-girar]', visor).hidden = !tieneReverso;
    const botonDiv = $('[data-v-div]', visor);
    botonDiv.hidden = !conDiv;
    botonDiv.setAttribute('aria-pressed', String(usarDiv));
    visor.style.setProperty('--f', '');
    visor.dataset.faccion = c.f;
    $('[data-v-clase]', visor).textContent = `${nombreFaccion(c.f)} · ${TIPOS[c.t] || c.t} · ${c.r}`;
    $('[data-v-nombre]', visor).textContent = c.n;
    const datosCarta = [`Coste ${c.c}`];
    if (c.t === 'unit') datosCarta.push(`Ataque ${c.a}`, `Vida ${c.h}`);
    $('[data-v-datos]', visor).replaceChildren(...datosCarta.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    $('[data-v-texto]', visor).textContent = c.txt;
    $('[data-v-bloque-div]', visor).hidden = !conDiv;
    $('[data-v-texto-div]', visor).textContent = c.div;
    $('[data-v-pos]', visor).textContent = lista.length > 1 ? `${pos + 1} / ${lista.length}` : '';
    $('.visor__nav', visor).hidden = lista.length < 2;
  }

  function mover(paso) {
    pos = (pos + paso + lista.length) % lista.length;
    pintar();
  }

  function abrirVisor(id, ids, div = false) {
    lista = ids.length ? ids : [id];
    pos = Math.max(0, lista.indexOf(id));
    verDiv = div;
    const d = dialogo(contenidoVisor(), { clase: 'dialogo--carta', etiqueta: 'Carta ampliada' });
    visor = d;
    // El aviso «close» de un visor anterior puede llegar tarde (con el siguiente ya abierto).
    d.addEventListener('close', () => { if (visor === d) visor = null; });
    $('[data-v-ant]', d).addEventListener('click', () => mover(-1));
    $('[data-v-sig]', d).addEventListener('click', () => mover(1));
    $('[data-v-girar]', d).addEventListener('click', () => {
      const carta = $('.carta3d', d);
      carta.classList.add('esta-girando');
      carta.classList.toggle('esta-volteada');
      sonido('paso');
    });
    $('[data-v-div]', d).addEventListener('click', () => {
      verDiv = !verDiv;
      sonido(verDiv ? 'hechizo' : 'barrido', 0.45);
      pintar();
    });
    d.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') mover(-1);
      if (e.key === 'ArrowRight') mover(1);
    });
    pintar();
    sonido('revelacion', 0.4);
  }

  document.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (!z || e.target.closest('dialog')) return;
    const contenedor = z.closest('ul, ol') || z.parentElement;
    const ids = $$('[data-zoom]', contenedor).filter((el) => el.offsetParent !== null).map((el) => el.dataset.zoom);
    const enDiv = Boolean(z.closest('.galeria.ver-div'));
    abrirVisor(z.dataset.zoom, ids, enDiv);
  });

  // ------------------------------------------------------------ capturas ampliadas
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-ampliar]');
    if (!c) return;
    const d = dialogo('<img alt="">', { clase: 'dialogo--imagen', etiqueta: 'Captura del juego' });
    const img = $('img', d);
    img.src = `${raiz}${c.dataset.ampliar}`;
    img.alt = c.dataset.alt || '';
  });

  // ------------------------------------------------------------ filtros de la galería
  const galeria = $('[data-galeria]');
  if (galeria) {
    const normal = (s) => s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const estado = { f: '', t: '', r: '', q: '' };
    const fichas = $$('.ficha', galeria);
    const cuenta = $('[data-cuenta]');
    const vacio = $('[data-vacio]');
    const chips = $$('[data-filtro-faccion]');
    const botonDiv = $('[data-vista-div]');

    function filtrar() {
      let n = 0, conForma = 0;
      for (const li of fichas) {
        const ok = (!estado.f || li.dataset.f === estado.f)
          && (!estado.t || li.dataset.t === estado.t)
          && (!estado.r || li.dataset.r === estado.r)
          && (!estado.q || li.dataset.texto.includes(estado.q));
        li.hidden = !ok;
        if (ok) { n++; if (li.hasAttribute('data-con-div')) conForma++; }
      }
      const verFormas = galeria.classList.contains('ver-div');
      cuenta.textContent = `${n} ${n === 1 ? 'carta' : 'cartas'}${verFormas ? ` · ${conForma} con forma divergente` : ''}`;
      vacio.hidden = n > 0;
    }

    function ponerDiv(si) {
      galeria.classList.toggle('ver-div', si);
      botonDiv.setAttribute('aria-pressed', String(si));
      if (si) $$('img[data-src]', galeria).forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
      filtrar();
    }

    function ponerFaccion(f) {
      estado.f = f;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filtroFaccion === f)));
      filtrar();
    }

    $('[data-filtros]').addEventListener('submit', (e) => e.preventDefault());
    chips.forEach((c) => c.addEventListener('click', () => ponerFaccion(c.dataset.filtroFaccion)));
    $('[data-filtro-texto]').addEventListener('input', (e) => { estado.q = normal(e.target.value.trim()); filtrar(); });
    $('[data-filtro-tipo]').addEventListener('change', (e) => { estado.t = e.target.value; filtrar(); });
    $('[data-filtro-rareza]').addEventListener('change', (e) => { estado.r = e.target.value; filtrar(); });
    botonDiv.addEventListener('click', () => {
      const si = !galeria.classList.contains('ver-div');
      sonido(si ? 'hechizo' : 'barrido', 0.45);
      ponerDiv(si);
    });
    $('[data-limpiar]')?.addEventListener('click', () => {
      $('[data-filtros]').reset();
      Object.assign(estado, { t: '', r: '', q: '' });
      ponerFaccion('');
    });

    const params = new URLSearchParams(location.search);
    const f = params.get('faccion');
    if (f && chips.some((c) => c.dataset.filtroFaccion === f)) ponerFaccion(f);
    ponerDiv(params.has('div') || document.documentElement.dataset.mundo === 'desorden');
    document.addEventListener('oyd:mundo', (e) => ponerDiv(e.detail === 'desorden'));
    const pedida = params.get('carta');
    if (pedida && cartas.has(pedida)) abrirVisor(pedida, fichas.filter((li) => !li.hidden).map((li) => li.dataset.id));
  }

  window.OYD.abrirVisor = abrirVisor;
})();
