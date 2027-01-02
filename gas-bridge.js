/**
 * Bridge SIMPRIMA (Pola DentaCare):
 * 1) Menghubungkan google.script.run.* -> fetch POST text/plain ke Apps Script doPost(e)
 * 2) Mendukung PKM_CODE untuk Protected Mode Multi-Puskesmas
 * 3) Menampilkan tombol/banner Install App otomatis di Android & panduan iPhone Safari
 */
(function () {
  const cfg = window.SIMPRIMA_CONFIG || {};
  const apiUrl = String(cfg.API_URL || '').trim();
  function getActivePkmCode() {
    try {
      const inp = document.getElementById('login-pkm-code');
      if (inp && inp.value && inp.value.trim()) {
        const v = inp.value.trim().toUpperCase();
        localStorage.setItem('simprima_pkm_code', v);
        return v;
      }
      const qp = new URLSearchParams(window.location.search).get('pkm');
      if (qp && qp.trim()) {
        const v = qp.trim().toUpperCase();
        localStorage.setItem('simprima_pkm_code', v);
        return v;
      }
      const saved = localStorage.getItem('simprima_pkm_code');
      if (saved && saved.trim()) return saved.trim().toUpperCase();
    } catch (_e) {}
    return String(cfg.PKM_CODE || '').trim().toUpperCase();
  }

  // 1. Bridge google.script.run jika berjalan di luar iframe GAS
  if (!(window.google && window.google.script && window.google.script.run)) {
    function createRunner(successHandler, failureHandler) {
      return new Proxy({}, {
        get(_target, prop) {
          if (prop === 'then' || prop === 'catch' || prop === 'finally' || typeof prop === 'symbol') {
            return undefined;
          }
          if (prop === 'withSuccessHandler') {
            return function (fn) { return createRunner(fn, failureHandler); };
          }
          if (prop === 'withFailureHandler') {
            return function (fn) { return createRunner(successHandler, fn); };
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
            const bodyObj = { action: String(prop), args: args };
            const activePkm = getActivePkmCode();
            if (activePkm) bodyObj.pkm_code = activePkm;

            fetch(apiUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(bodyObj)
            })
              .then((res) => res.text())
              .then((txt) => {
                let data;
                try { data = JSON.parse(txt); } catch (_e) {
                  data = { __gasBridgeError: true, success: false, message: 'Respons server bukan JSON valid.' };
                }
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
  }


  // Isi otomatis kolom Kode Puskesmas dari URL (?pkm=PKM-001) atau localStorage
  function hydratePkmCodeInput() {
    const inp = document.getElementById('login-pkm-code');
    if (!inp) return;
    const saved = getActivePkmCode();
    if (saved) inp.value = saved;
    inp.addEventListener('input', () => {
      try { localStorage.setItem('simprima_pkm_code', inp.value.trim().toUpperCase()); } catch (_e) {}
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydratePkmCodeInput);
  } else {
    hydratePkmCodeInput();
  }

  // 2. Registrasi Service Worker PWA
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // 3. Automatic PWA Install Banner (Android Chrome & iPhone Safari) — ala DentaCare
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const dismissKey = 'simprima_pwa_banner_dismissed_v1';

  function showInstallBanner(mode, deferredPrompt) {
    if (isStandalone) return;
    try { if (localStorage.getItem(dismissKey) === '1') return; } catch (_e) {}
    if (document.getElementById('simprima-install-banner')) return;

    const bar = document.createElement('div');
    bar.id = 'simprima-install-banner';
    bar.className = 'no-print';
    bar.style.cssText = 'position:fixed;bottom:14px;left:14px;right:14px;max-width:440px;margin:0 auto;z-index:9999;background:#064e3b;color:#ffffff;border:1px solid #10b981;border-radius:16px;padding:12px 14px;box-shadow:0 12px 28px rgba(0,0,0,0.28);display:flex;align-items:center;gap:12px;font-family:Inter,system-ui,sans-serif;';

    const textHtml = mode === 'ios'
      ? '<div style="font-size:12px;font-weight:700;">Pasang SIMPRIMA di iPhone</div><div style="font-size:11px;color:#d1fae5;margin-top:2px;">Ketuk tombol <b>Bagikan (Share)</b> lalu pilih <b>Tambah ke Layar Utama</b>.</div>'
      : '<div style="font-size:12px;font-weight:700;">Instal Aplikasi SIMPRIMA</div><div style="font-size:11px;color:#d1fae5;margin-top:2px;">Akses lebih cepat &amp; layar penuh di HP Anda.</div>';

    bar.innerHTML =
      '<img src="./icon-192.png" alt="SIMPRIMA" style="width:40px;height:40px;border-radius:10px;background:#fff;flex-shrink:0;" />' +
      '<div style="flex:1;min-width:0;">' + textHtml + '</div>' +
      (mode === 'android'
        ? '<button id="simprima-install-btn" type="button" style="background:#10b981;color:#fff;border:none;border-radius:10px;padding:7px 12px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;">Instal</button>'
        : '') +
      '<button id="simprima-install-close" type="button" aria-label="Tutup" style="background:transparent;color:#a7f3d0;border:none;font-size:18px;line-height:1;padding:2px 6px;cursor:pointer;">&times;</button>';

    document.body.appendChild(bar);
    const closeBtn = document.getElementById('simprima-install-close');
    if (closeBtn) {
      closeBtn.onclick = () => {
        try { localStorage.setItem(dismissKey, '1'); } catch (_e) {}
        bar.remove();
      };
    }
    if (mode === 'android' && deferredPrompt) {
      const btn = document.getElementById('simprima-install-btn');
      if (btn) {
        btn.onclick = async () => {
          bar.remove();
          deferredPrompt.prompt();
          try { await deferredPrompt.userChoice; } catch (_e) {}
        };
      }
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.addEventListener('load', () => showInstallBanner('android', e));
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      showInstallBanner('android', e);
    }
  });

  // Deteksi iPhone / iPad Safari
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  if (isIOS && !isStandalone) {
    window.addEventListener('load', () => setTimeout(() => showInstallBanner('ios', null), 1200));
  }
})();
