// Descarga: busca la última versión publicada en GitHub y acompaña al visitante al pulsar el botón.
// Si GitHub no responde, se queda con el enlace fijo de config/sitio.json.
(() => {
  'use strict';
  const { datos, raiz, $, $$, dialogo, copiar, medir, toast } = window.OYD;
  const cfg = datos.descarga;
  if (!cfg || !cfg.activa) return;

  const esWindows = navigator.userAgentData
    ? navigator.userAgentData.platform === 'Windows'
    : /Windows NT/.test(navigator.userAgent);
  const megas = (b) => `${(b / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;
  const numeros = (v) => String(v).replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
  const comparar = (a, b) => {
    const x = numeros(a), y = numeros(b);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  };

  async function ultimaPublicada() {
    const clave = 'oyd-release';
    try {
      const c = JSON.parse(sessionStorage.getItem(clave));
      if (c && Date.now() - c.t < 30 * 60e3) return c.v;
    } catch { /* sin caché */ }
    const r = await fetch(`https://api.github.com/repos/${cfg.repositorio}/releases?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
    const lista = (await r.json())
      .filter((x) => !x.draft && !x.prerelease && /^v?\d+(\.\d+){1,2}$/.test(x.tag_name))
      .sort((a, b) => comparar(b.tag_name, a.tag_name));
    if (!lista.length) return null;
    const patron = new RegExp(cfg.patronInstalador);
    const prefijo = `https://github.com/${cfg.repositorio}/releases/download/`;
    let instalador = null;
    for (const release of lista) {
      const a = release.assets.find((x) => x.state === 'uploaded' && patron.test(x.name) && x.browser_download_url.startsWith(prefijo));
      if (a) {
        instalador = { fichero: a.name, url: a.browser_download_url, bytes: a.size, sha256: String(a.digest || '').replace(/^sha256:/, '') };
        break;
      }
    }
    // Descargas del instalador sumadas en todas las releases (cifra de GitHub: descargas, no personas).
    const descargas = lista.reduce((s, r) => s + r.assets.filter((x) => patron.test(x.name)).reduce((t, x) => t + (x.download_count || 0), 0), 0);
    const v = { version: lista[0].tag_name.replace(/^v/i, ''), instalador, descargas };
    try { sessionStorage.setItem(clave, JSON.stringify({ t: Date.now(), v })); } catch { /* lleno */ }
    return v;
  }

  // En un teléfono o tableta Android los botones ofrecen la APK (menos el del panel del instalador de Windows).
  const apk = datos.android;
  if (apk && /Android/i.test(navigator.userAgent)) {
    for (const a of $$('[data-descarga]')) {
      if (a.closest('.panel-descarga')) {
        a.closest('p').insertAdjacentHTML('beforebegin', '<p class="centrado"><a class="enlace" href="#android">¿Estás en el móvil? Baja aquí la versión para Android</a></p>');
        continue;
      }
      a.removeAttribute('data-descarga');
      a.setAttribute('data-descarga-android', '');
      a.href = apk.url;
      const nota = a.querySelector('small');
      if (nota) nota.textContent = `para Android · APK de ${megas(apk.bytes)}`;
    }
    for (const b of $$('[data-solo-pc]')) b.remove();
    for (const p of $$('.portada__nota')) {
      p.innerHTML = `Todavía sin probar en un teléfono real · <a href="${raiz}descargar.html#android">cómo instalarla y requisitos</a> · en un ordenador, baja la versión para Windows`;
    }
  }

  let enlace = cfg.fijo.url;
  function aplicar(v) {
    if (!v || comparar(v.version, datos.version) < 0) return;
    $$('[data-version]').forEach((e) => { e.textContent = v.version; });
    const i = v.instalador;
    if (!i) return;
    enlace = i.url;
    $$('[data-descarga]').forEach((a) => { a.href = i.url; });
    $$('[data-peso]').forEach((e) => { e.textContent = megas(i.bytes); });
    $$('[data-fichero]').forEach((e) => { e.textContent = i.fichero; });
    // Si GitHub no da la huella de un fichero nuevo, mejor no enseñar la antigua.
    const sha = i.sha256 || (i.fichero === cfg.fijo.fichero ? cfg.fijo.sha256 : '');
    $$('[data-sha]').forEach((e) => { e.textContent = sha || '—'; });
  }

  // ------------------------------------------------------------ objetivo comunitario (datos reales)
  // Se enseña solo si está activado en config/sitio.json y ya se ha llegado al mínimo visible.
  function pintarObjetivo(total) {
    const o = datos.objetivo;
    const zona = $('[data-objetivo]');
    if (!zona || !o?.activo || !(o.meta > 0) || total < (o.minimoVisible || 0)) return;
    const num = (n) => n.toLocaleString('es-ES');
    $('[data-objetivo-texto]', zona).textContent = o.texto;
    $('[data-objetivo-cuenta]', zona).textContent = num(total);
    $('[data-objetivo-meta]', zona).textContent = num(o.meta);
    Object.assign($('[data-objetivo-barra]', zona), { max: o.meta, value: Math.min(total, o.meta) });
    $('[data-objetivo-premio]', zona).textContent = total >= o.meta ? `¡Conseguido! ${o.premio}`.trim() : o.premio;
    zona.hidden = false;
  }

  if (cfg.buscarUltima) {
    ultimaPublicada().then((v) => { aplicar(v); if (v) pintarObjetivo(v.descargas || 0); }).catch(() => {});
  }

  // ------------------------------------------------------------ al pulsar «Descargar»
  function avisoNoWindows() {
    const web = new URL(`${raiz}index.html`, location.href).href;
    const d = dialogo(`
      <h2>Este juego es para Windows</h2>
      <p>Parece que estás en otro dispositivo. Guarda el enlace y descárgalo desde tu ordenador con Windows 10 u 11.</p>
      ${/iPhone|iPad|iPod/.test(navigator.userAgent) ? `<p class="centrado"><a class="enlace" href="${raiz}descargar.html#iphone">En tu iPhone puedes usar OYD Companion: cómo instalarla</a></p>` : ''}
      <p class="portada__botones">
        <button type="button" class="boton boton--oro" data-guardar-enlace>${navigator.share ? 'Enviarme el enlace' : 'Copiar el enlace'}</button>
      </p>
      <p class="centrado"><a href="${enlace}" data-forzar>Descargar de todos modos</a></p>`, { clase: 'dialogo--aviso', etiqueta: 'Aviso: juego para Windows' });
    $('[data-guardar-enlace]', d).addEventListener('click', async () => {
      if (navigator.share) {
        try { await navigator.share({ title: 'Orden y Desorden', text: 'Juego de cartas de fantasía (beta para Windows)', url: web }); } catch { /* cancelado */ }
      } else if (await copiar(web)) toast('Enlace copiado');
      medir('enlace-para-pc');
    });
    $('[data-forzar]', d).addEventListener('click', () => { medir('descarga'); d.close(); });
  }

  function siguientesPasos() {
    if ($('#instalar') || $('.aviso-flotante')) return;
    dialogo(`
      <h2>¡Descarga en marcha!</h2>
      <ol>
        <li>Extrae el ZIP («Extraer todo»).</li>
        <li>Abre <strong>ABRIR_LAUNCHER.exe</strong>.</li>
        <li>Pulsa <strong>INSTALAR ONLINE</strong> y luego <strong>JUGAR</strong>.</li>
      </ol>
      <p><a href="${raiz}descargar.html#instalar">Guía completa y ayuda</a></p>`, { clase: 'dialogo--aviso aviso-flotante', etiqueta: 'Siguientes pasos', modal: false });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-descarga-android]')) { medir('descarga-android'); return; }
    const a = e.target.closest('[data-descarga]');
    if (!a) return;
    if (!esWindows) {
      e.preventDefault();
      avisoNoWindows();
      return;
    }
    medir('descarga');
    setTimeout(siguientesPasos, 700);
  });
})();
