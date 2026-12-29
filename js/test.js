// Test de facción: seis preguntas, resultado y estandarte para compartir. Nada sale del navegador.
(() => {
  'use strict';
  const { datos, raiz, $, $$, sonido, copiar, toast, medir } = window.OYD;
  const zona = $('[data-test]');
  if (!zona) return;

  const intro = $('[data-intro]', zona);
  const bloque = $('[data-preguntas]', zona);
  const preguntas = $$('[data-pregunta]', zona);
  const resultado = $('[data-resultado]', zona);
  const atras = $('[data-atras]', zona);
  const barra = $('[data-barra]', zona);
  const lienzo = $('[data-estandarte]', zona);
  const campoNombre = $('[data-nombre]', zona);
  const respuestas = [];
  let actual = 0, ganadora = null;

  function mostrar(i) {
    actual = i;
    preguntas.forEach((p, k) => { p.hidden = k !== i; });
    atras.hidden = i === 0;
    barra.style.width = `${(i / preguntas.length) * 100}%`;
    $('button', preguntas[i]).focus({ preventScroll: true });
  }

  function calcular() {
    const puntos = Object.fromEntries(datos.facciones.map((f) => [f.id, 0]));
    respuestas.forEach((k, i) => {
      for (const [f, v] of Object.entries(datos.test[i][k])) puntos[f] += v;
    });
    const maximo = Math.max(...Object.values(puntos));
    const empatadas = Object.keys(puntos).filter((f) => puntos[f] === maximo);
    // En un empate manda la respuesta más reciente.
    for (let i = respuestas.length - 1; i >= 0; i--) {
      const f = empatadas.find((x) => datos.test[i][respuestas[i]][x]);
      if (f) return datos.facciones.find((x) => x.id === f);
    }
    return datos.facciones.find((x) => x.id === empatadas[0]);
  }

  const enlaceCompartir = () => new URL(`faccion/${ganadora.id}.html`, location.href).href;
  const textoCompartir = () => `He jurado lealtad a ${ganadora.nombre} en Orden y Desorden. ¿Y tú?`;

  async function acabar() {
    ganadora = calcular();
    bloque.hidden = true;
    resultado.hidden = false;
    resultado.dataset.faccion = ganadora.id;
    const cm = datos.comandantes.find((c) => c.id === ganadora.comandante);
    $('[data-res-nombre]', zona).textContent = ganadora.nombre;
    $('[data-res-lema]', zona).textContent = `«${ganadora.lema}»`;
    $('[data-res-texto]', zona).textContent = ganadora.texto;
    $('[data-res-poder]', zona).replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: `Tu comandante: ${cm.n} · ${cm.poder}` }),
      document.createElement('br'), cm.desc,
    );
    $('[data-res-galeria]', zona).href = `cartas.html?faccion=${ganadora.id}`;
    const url = enlaceCompartir();
    $('[data-wa]', zona).href = `https://wa.me/?text=${encodeURIComponent(`${textoCompartir()} ${url}`)}`;
    $('[data-x]', zona).href = `https://x.com/intent/post?text=${encodeURIComponent(textoCompartir())}&url=${encodeURIComponent(url)}`;
    sonido('invocacion', 0.6);
    medir(`test-${ganadora.id}`);
    resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
    await dibujar();
  }

  // ------------------------------------------------------------ estandarte (imagen para compartir)
  const imagen = (src) => new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = mal;
    i.src = `${raiz}${src}`;
  });

  function textoAjustado(g, texto, x, y, maximo, linea) {
    const palabras = texto.split(' ');
    let fila = '';
    for (const p of palabras) {
      if (fila && g.measureText(`${fila} ${p}`).width > maximo) { g.fillText(fila, x, y); y += linea; fila = p; }
      else fila = fila ? `${fila} ${p}` : p;
    }
    g.fillText(fila, x, y);
    return y;
  }

  // Ventana con forma de arco, como los retratos de la web.
  function arco(g, x, y, w, h) {
    const rx = w / 2, ry = h * 0.36, r = 22;
    g.beginPath();
    g.moveTo(x, y + ry);
    g.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 2);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.closePath();
  }

  async function dibujar() {
    if (!ganadora) return;
    const f = ganadora;
    const sufijo = document.documentElement.dataset.mundo === 'desorden' ? '-d' : '';
    const [arena, retrato, logo] = await Promise.all([
      imagen(`recursos/arenas/${f.id}.webp`),
      imagen(`recursos/retratos/${f.id}${sufijo}.webp`),
      imagen('recursos/marca/logo-560.webp'),
      document.fonts.load('700 80px "OYD Titulo"'),
    ]);
    const g = lienzo.getContext('2d');
    const W = lienzo.width, H = lienzo.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#0a0f1f';
    g.fillRect(0, 0, W, H);
    // fondo de la arena, recortado para cubrir
    const k = Math.max(W / arena.width, H / arena.height);
    g.globalAlpha = 0.55;
    g.drawImage(arena, (W - arena.width * k) / 2, (H - arena.height * k) / 2, arena.width * k, arena.height * k);
    g.globalAlpha = 1;
    const brillo = g.createRadialGradient(W / 2, 560, 60, W / 2, 560, 640);
    brillo.addColorStop(0, `${f.color}88`);
    brillo.addColorStop(1, 'rgba(10,15,31,0)');
    g.fillStyle = brillo;
    g.fillRect(0, 0, W, H);
    // logo
    const lw = 430;
    g.drawImage(logo, (W - lw) / 2, 48, lw, (logo.height / logo.width) * lw);
    // retrato en arco
    const aw = 540, ah = 675, ax = (W - aw) / 2, ay = 228;
    g.save();
    g.shadowColor = f.color;
    g.shadowBlur = 45;
    arco(g, ax, ay, aw, ah);
    g.fillStyle = '#0a0f1f';
    g.fill();
    g.shadowBlur = 0;
    g.clip();
    const e = Math.max(aw / retrato.width, ah / retrato.height);
    g.drawImage(retrato, ax + (aw - retrato.width * e) / 2, ay + (ah - retrato.height * e) / 2, retrato.width * e, retrato.height * e);
    g.restore();
    arco(g, ax, ay, aw, ah);
    g.strokeStyle = f.color;
    g.lineWidth = 6;
    g.stroke();
    arco(g, ax - 12, ay - 12, aw + 24, ah + 24);
    g.strokeStyle = '#c99f57';
    g.lineWidth = 2;
    g.stroke();
    // textos
    g.textAlign = 'center';
    g.fillStyle = '#f4d08a';
    g.font = '700 30px system-ui, sans-serif';
    const nombre = campoNombre.value.trim();
    g.fillText(nombre ? `EL JURAMENTO DE ${nombre.toLocaleUpperCase('es')}` : 'MI JURAMENTO ES PARA', W / 2, 970, W - 120);
    g.fillStyle = f.color;
    g.shadowColor = 'rgba(0,0,0,.8)';
    g.shadowBlur = 18;
    g.font = '700 100px "OYD Titulo", serif';
    g.fillText(f.nombre, W / 2, 1070, W - 110);
    g.fillStyle = '#eef1fb';
    g.font = '700 42px "OYD Titulo", serif';
    textoAjustado(g, `«${f.lema}»`, W / 2, 1132, W - 160, 48);
    g.shadowBlur = 0;
    g.fillStyle = '#bac3df';
    g.font = '600 26px system-ui, sans-serif';
    g.fillText('¿Y tú? Haz el test · Beta abierta para Windows', W / 2, 1238);
    g.fillText('twitch.tv/planeta_aceituna · @ordenydesordentcg', W / 2, 1280);
    // marco doble
    g.strokeStyle = '#c99f57';
    g.lineWidth = 6;
    g.strokeRect(20, 20, W - 40, H - 40);
    g.lineWidth = 2;
    g.strokeRect(36, 36, W - 72, H - 72);
    for (const [x, y] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) {
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillStyle = f.color;
      g.fillRect(-13, -13, 26, 26);
      g.strokeRect(-13, -13, 26, 26);
      g.restore();
    }
    lienzo.setAttribute('aria-label', `Estandarte: ${nombre ? `el juramento de ${nombre}` : 'mi juramento'} es para ${f.nombre}. «${f.lema}»`);
  }

  const aBlob = () => new Promise((ok) => lienzo.toBlob(ok, 'image/png'));

  $('[data-empezar]', zona).addEventListener('click', () => {
    intro.hidden = true;
    bloque.hidden = false;
    respuestas.length = 0;
    mostrar(0);
    sonido('paso');
  });
  preguntas.forEach((p, i) => p.addEventListener('click', (e) => {
    const b = e.target.closest('[data-opcion]');
    if (!b) return;
    respuestas[i] = Number(b.dataset.opcion);
    sonido('paso');
    if (i < preguntas.length - 1) mostrar(i + 1);
    else { barra.style.width = '100%'; acabar(); }
  }));
  atras.addEventListener('click', () => mostrar(Math.max(0, actual - 1)));
  $('[data-repetir]', zona).addEventListener('click', () => {
    resultado.hidden = true;
    bloque.hidden = false;
    respuestas.length = 0;
    mostrar(0);
  });

  let retardo;
  campoNombre.addEventListener('input', () => { clearTimeout(retardo); retardo = setTimeout(dibujar, 200); });

  $('[data-guardar-estandarte]', zona).addEventListener('click', async () => {
    const blob = await aBlob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `estandarte-orden-y-desorden-${ganadora.id}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    medir('guardar-estandarte');
  });

  $('[data-compartir]', zona).addEventListener('click', async () => {
    const url = enlaceCompartir();
    const blob = await aBlob();
    const fichero = new File([blob], 'estandarte.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [fichero] })) await navigator.share({ files: [fichero], text: `${textoCompartir()} ${url}` });
      else if (navigator.share) await navigator.share({ title: 'Orden y Desorden', text: textoCompartir(), url });
      else if (await copiar(`${textoCompartir()} ${url}`)) toast('Mensaje copiado');
      medir('compartir-test');
    } catch { /* cancelado */ }
  });

  $('[data-copiar-resultado]', zona).addEventListener('click', async () => {
    if (await copiar(enlaceCompartir())) toast('Enlace copiado');
  });
})();
