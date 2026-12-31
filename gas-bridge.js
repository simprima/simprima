/**
 * Bridge SIMPRIMA: Menghubungkan google.script.run di luar iframe GAS
 * (untuk PWA Cloudflare Pages / GitHub Pages & Android Capacitor APK).
 *
 * Pasang <script src="./config.js"></script> dan <script src="./gas-bridge.js"></script>
 * SEBELUM script utama aplikasi dimuat.
 */
(function () {
  // Jika sudah berjalan di dalam iframe Google Apps Script, biarkan native
  if (window.google && window.google.script && window.google.script.run) {
    return;
  }

  const apiUrl = (window.SIMPRIMA_CONFIG && window.SIMPRIMA_CONFIG.API_URL) || '';

  function createRunner(successHandler, failureHandler) {
    return new Proxy({}, {
      get(_target, prop) {
        if (prop === 'withSuccessHandler') {
          return function (fn) { return createRunner(fn, failureHandler); };
        }
        if (prop === 'withFailureHandler') {
          return function (fn) { return createRunner(successHandler, fn); };
        }
        if (prop === 'then' || prop === 'catch' || prop === 'finally' || typeof prop === 'symbol') {
          return undefined;
        }
        if (prop === 'withUserObject') {
          return function () { return createRunner(successHandler, failureHandler); };
        }
        return function (...args) {
          if (!apiUrl || apiUrl.includes('GANTI_DENGAN_ID_DEPLOYMENT')) {
            const err = new Error('API_URL belum diatur di config.js');
            if (typeof failureHandler === 'function') failureHandler(err);
            return;
          }
          // Menggunakan text/plain agar terhindar dari CORS preflight OPTIONS di GAS
          fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: String(prop), args: args })
          })
            .then((res) => res.text())
            .then((txt) => {
              let data;
              try { data = JSON.parse(txt); } catch (_e) { data = { success: false, message: 'Respons server bukan JSON valid.' }; }
              if (data && data.__gasBridgeError) {
                if (typeof failureHandler === 'function') failureHandler(new Error(data.message || 'Server error'));
              } else {
                if (typeof successHandler === 'function') successHandler(data);
              }
            })
            .catch((err) => {
              if (typeof failureHandler === 'function') failureHandler(err);
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner(null, null);

  // Registrasi Service Worker PWA
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
