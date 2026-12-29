// Filtros de la tabla de ajustes del parche. La tabla ya viene completa en el HTML: sin JavaScript se lee igual.
(() => {
  'use strict';
  const lista = document.querySelector('[data-parche]');
  if (!lista) return;
  const uno = (s) => document.querySelector(s);
  const filas = [...lista.children];
  const campos = {
    texto: uno('[data-p-texto]'),
    faccion: uno('[data-p-faccion]'),
    tipo: uno('[data-p-tipo]'),
    cara: uno('[data-p-cara]'),
    cambio: uno('[data-p-cambio]'),
  };
  const cuenta = uno('[data-cuenta]');
  const vacio = uno('[data-vacio]');
  const plano = (s) => s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function filtrar() {
    const q = plano(campos.texto.value.trim());
    let n = 0;
    for (const li of filas) {
      const d = li.dataset;
      const vale = (!q || d.texto.includes(q))
        && (!campos.faccion.value || d.faccion === campos.faccion.value)
        && (!campos.tipo.value || d.t === campos.tipo.value)
        && (!campos.cara.value || d.cara === campos.cara.value)
        && (!campos.cambio.value || d.cambios.split(' ').includes(campos.cambio.value));
      li.hidden = !vale;
      if (vale) n++;
    }
    cuenta.textContent = `${n} de ${filas.length} ajustes`;
    vacio.hidden = n > 0;
  }

  for (const c of Object.values(campos)) c.addEventListener(c.tagName === 'INPUT' ? 'input' : 'change', filtrar);
  uno('[data-filtros-parche]').addEventListener('submit', (e) => e.preventDefault());
  uno('[data-limpiar]').addEventListener('click', () => {
    for (const c of Object.values(campos)) c.value = '';
    filtrar();
    campos.texto.focus();
  });
  // Permite enlazar un filtro, por ejemplo parche.html?faccion=blue
  const inicial = new URLSearchParams(location.search).get('faccion');
  if (inicial) campos.faccion.value = inicial;
  filtrar();
})();
