'use strict';
(() => {
  const button = document.querySelector('#protect-storage');
  const status = document.querySelector('#protection-status');
  if (!button || !status) return;
  const panel = button.parentElement;
  let busy = false;
  function show(state, message, disabled = false) {
    panel.dataset.state = state;
    button.textContent = state === 'granted' ? 'Almacenamiento protegido' : 'Proteger almacenamiento';
    status.textContent = message;
    button.disabled = disabled;
  }
  function manager() {
    try {
      const storage = navigator.storage;
      return storage && typeof storage.persist === 'function' &&
        typeof storage.persisted === 'function' ? storage : null;
    } catch { return null; }
  }
  const granted = () => show('granted', 'Protección frente al borrado automático activada. No sustituye una copia de seguridad.', true);
  const unsupported = () => show('unsupported', 'Este navegador no permite solicitar protección. Evita la navegación privada y conserva tus datos.', true);
  const failed = () => show('error', 'No se pudo comprobar o activar la protección. Puedes volver a intentarlo.');
  async function refresh() {
    if (busy) return;
    busy = true;
    try {
      const storage = manager();
      if (!storage) { unsupported(); return; }
      if (await storage.persisted() === true) granted();
      else show('available', 'Solicita protección frente al borrado automático de datos.');
    } catch { failed(); }
    finally { busy = false; }
  }
  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    show('requesting', 'Solicitando protección…', true);
    try {
      const storage = manager();
      if (!storage) { unsupported(); return; }
      // Call directly from the user gesture, before awaiting any other operation.
      await storage.persist();
      if (await storage.persisted() === true) granted();
      else show('denied', 'El navegador no ha concedido la protección. Los datos siguen guardándose normalmente. Prueba a instalar la app y vuelve a comprobarlo.');
    } catch { failed(); }
    finally { busy = false; }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) void refresh(); });
  void refresh();
})();
