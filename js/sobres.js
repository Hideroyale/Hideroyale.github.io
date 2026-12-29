// Demostración de apertura de sobres. Probabilidades del juego (Main58.gd) sobre una selección de cartas.
// No toca ninguna cuenta ni da recompensas.
(() => {
  'use strict';
  const { datos, raiz, reducir, $, $$, sonido, copiar, toast, medir } = window.OYD;
  const zona = $('[data-sobres]');
  if (!zona) return;

  // Los cuatro sobres de la tienda (V0.66). La quinta carta es la que cambia de uno a otro.
  const NORMAL = { Común: 70, Rara: 23, Épica: 6, Legendaria: 1 };
  const RARA_O_MAS = { Común: 0, Rara: 78, Épica: 19, Legendaria: 3 };
  const solo = (r) => ({ Común: 0, Rara: 0, Épica: 0, Legendaria: 0, [r]: 100 });
  const QUINTA = {
    mixto: () => RARA_O_MAS,
    especial: () => RARA_O_MAS,
    mejorado: () => solo(Math.random() < 0.12 ? 'Legendaria' : 'Épica'),
    fantasia: () => solo('Legendaria'),
  };
  const ORDEN_RAREZA = ['Común', 'Rara', 'Épica', 'Legendaria'];
  const FACCIONES = datos.facciones.map((f) => f.id);
  const hoy = new Date().toISOString().slice(0, 10);
  const ocultas = new Set(datos.revelaciones.filter((r) => r.fecha > hoy).map((r) => r.carta));
  const visibles = datos.cartas.filter((c) => !ocultas.has(c.id));
  const disponibles = visibles.filter((c) => !datos.enemigos.includes(c.f));
  // El Sobre Especial no trae comunes neutrales y sí las piezas de colección de Aventuras.
  const delEspecial = visibles.filter((c) => !(c.f === 'neutral' && c.r === 'Común'));
  const neutralesComunes = disponibles.filter((c) => c.f === 'neutral' && c.r === 'Común');

  const mesa = $('[data-mesa]', zona);
  const cerrado = $('[data-sobre-cerrado]', zona);
  const huecoCartas = $('[data-sobre-cartas]', zona);
  const acciones = $('[data-sobre-acciones]', zona);
  const marcador = $('[data-marcador]', zona);
  let tipo = 'mixto', abriendo = false, abiertos = 0, legendarias = 0, sobreActual = [];

  const azar = (n) => Math.floor(Math.random() * n);
  const elegirRareza = (probabilidades) => {
    let n = Math.random() * 100;
    for (const r of ORDEN_RAREZA) if ((n -= probabilidades[r]) < 0) return r;
    return 'Común';
  };

  // «Única» (una pieza de Aventuras) se sortea con el peso de Legendaria, como en el juego.
  const peso = (c) => (c.r === 'Única' ? 'Legendaria' : c.r);

  function sacarSobre() {
    const bolsa = tipo === 'especial' ? delEspecial : disponibles;
    const sacadas = [];
    for (let i = 0; i < 5; i++) {
      const rareza = elegirRareza(i < 4 ? NORMAL : QUINTA[tipo]());
      // Si la selección de la demo no tiene ninguna de esa rareza, se prueba la más cercana.
      const orden = [rareza, ...ORDEN_RAREZA.filter((r) => r !== rareza)];
      let candidatas = [];
      for (const r of orden) {
        candidatas = bolsa.filter((c) => peso(c) === r && !sacadas.includes(c));
        if (candidatas.length) break;
      }
      sacadas.push(candidatas[azar(candidatas.length)]);
    }
    // 30 % del Especial: una de las comunes se cambia por una común neutral.
    if (tipo === 'especial' && neutralesComunes.length && Math.random() < 0.30) {
      const comunes = sacadas.map((c, i) => (c.r === 'Común' ? i : -1)).filter((i) => i >= 0);
      if (comunes.length) sacadas[comunes[azar(comunes.length)]] = neutralesComunes[azar(neutralesComunes.length)];
    }
    return sacadas;
  }

  const reversoDe = (c) => `${raiz}recursos/reversos/${FACCIONES.includes(c.f) ? c.f : FACCIONES[azar(FACCIONES.length)]}.webp`;

  function cartaBocaAbajo(c, i) {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" aria-label="Carta ${i + 1} boca abajo. Toca para revelarla">
      <span class="voltereta">
        <img class="dorso" src="${reversoDe(c)}" alt="" width="300" height="425">
        <img class="frente" src="${raiz}recursos/cartas/${c.id}.webp" alt="" width="360" height="495">
      </span></button>`;
    const boton = li.firstElementChild;
    boton.addEventListener('click', () => revelar(boton, c));
    return li;
  }

  function revelar(boton, c) {
    if (boton.classList.contains('revelada')) return;
    boton.classList.add('revelada');
    boton.dataset.rareza = peso(c);
    boton.setAttribute('aria-label', `${c.n}, ${c.r}${datos.enemigos.includes(c.f) ? ', pieza de colección' : ''}. Toca para examinarla`);
    if (peso(c) === 'Legendaria') { sonido('fanfarria', 0.6); legendarias++; }
    else if (c.r === 'Épica') sonido('brillo');
    else sonido('revelacion', 0.45);
    // Se activa después para que este mismo clic no abra el visor.
    setTimeout(() => { boton.dataset.zoom = c.id; }, 0);
    if (!$$('button:not(.revelada)', huecoCartas).length) terminar();
  }

  function terminar() {
    acciones.hidden = false;
    $('[data-revelar]', acciones).hidden = true;
    marcador.hidden = false;
    marcador.textContent = `Sobres abiertos: ${abiertos} · Legendarias: ${legendarias}`;
    const mejor = sobreActual.find((c) => peso(c) === 'Legendaria');
    let compartir = $('[data-compartir-suerte]', acciones);
    if (mejor && !compartir) {
      compartir = document.createElement('button');
      compartir.type = 'button';
      compartir.className = 'boton boton--cristal';
      compartir.dataset.compartirSuerte = '';
      compartir.textContent = 'Presumir de legendaria';
      acciones.append(compartir);
    }
    if (compartir) {
      compartir.hidden = !mejor;
      compartir.onclick = async () => {
        const texto = `¡Me ha salido ${mejor.n} en el sobre de demostración de Orden y Desorden! ¿Qué te sale a ti?`;
        const url = `${new URL(`${raiz}index.html`, location.href).href}#sobres`;
        if (navigator.share) {
          try { await navigator.share({ title: 'Orden y Desorden', text: texto, url }); } catch { /* cancelado */ }
        } else if (await copiar(`${texto} ${url}`)) toast('Mensaje copiado');
        medir('compartir-sobre');
      };
    }
  }

  function repartir() {
    abiertos++;
    medir('sobre-abierto');
    sobreActual = sacarSobre();
    huecoCartas.replaceChildren(...sobreActual.map(cartaBocaAbajo));
    acciones.hidden = false;
    $('[data-revelar]', acciones).hidden = false;
    const s = $('[data-compartir-suerte]', acciones);
    if (s) s.hidden = true;
    abriendo = false;
    $('button', huecoCartas)?.focus({ preventScroll: true });
  }

  function abrir() {
    if (abriendo) return;
    abriendo = true;
    if (reducir) { cerrado.hidden = true; sonido('rasgar'); repartir(); return; }
    cerrado.classList.add('temblando');
    setTimeout(() => {
      sonido('rasgar', 0.8);
      const img = $('img', cerrado);
      const r = img.getBoundingClientRect();
      const m = mesa.getBoundingClientRect();
      const piezas = ['arriba', 'abajo'].map((parte) => {
        const p = document.createElement('img');
        p.src = img.src;
        p.alt = '';
        p.className = `sobre-mitad sobre-mitad--${parte}`;
        p.style.top = `${r.top - m.top}px`;
        p.style.left = `${r.left - m.left}px`;
        p.style.width = `${r.width}px`;
        return p;
      });
      const destello = document.createElement('span');
      destello.className = 'sobres__destello';
      cerrado.hidden = true;
      mesa.append(...piezas, destello);
      setTimeout(() => { piezas.forEach((p) => p.remove()); destello.remove(); }, 900);
      setTimeout(repartir, 380);
    }, 520);
  }

  function reiniciar() {
    huecoCartas.replaceChildren();
    acciones.hidden = true;
    cerrado.hidden = false;
    cerrado.classList.remove('temblando');
    const img = $('img', cerrado);
    img.src = `${raiz}recursos/sobres/${tipo}.webp`;
    img.alt = `Sobre ${$(`[data-tipo-sobre="${tipo}"]`, zona).dataset.nombre}`;
    abriendo = false;
  }

  cerrado.addEventListener('click', abrir);
  $('[data-revelar]', zona).addEventListener('click', () => {
    $$('button:not(.revelada)', huecoCartas).forEach((b, i) => setTimeout(() => b.click(), i * 260));
  });
  $('[data-otro]', zona).addEventListener('click', () => { reiniciar(); cerrado.focus({ preventScroll: true }); });
  $$('[data-tipo-sobre]', zona).forEach((b) => b.addEventListener('click', () => {
    if (abriendo) return;
    tipo = b.dataset.tipoSobre;
    $$('[data-tipo-sobre]', zona).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    reiniciar();
    sonido('paso');
  }));
})();
