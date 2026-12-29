// Se ejecuta antes de pintar: marca que hay JavaScript y recupera el «mundo» elegido sin parpadeos.
(function () {
  var h = document.documentElement;
  var mundo = 'orden';
  h.classList.add('js');
  try { if (localStorage.getItem('oyd-mundo') === 'desorden') mundo = 'desorden'; } catch (e) { /* almacenamiento bloqueado */ }
  // Enlace para compartir la web ya con la grieta abierta: .../#grieta
  if (location.hash === '#grieta') mundo = 'desorden';
  h.setAttribute('data-mundo', mundo);
})();
