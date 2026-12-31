## Status Siap Pakai
`Code.gs` di `simpus-gas.zip` sudah dipasangi `doPost(e)` untuk **seluruh 22 fungsi API**, dan `index.html` di paket ini sudah dipasangi tag PWA + `config.js` + `gas-bridge.js`.

# Panduan PWA (Android & iPhone) dan Build Android APK — SIMPRIMA v1.0.0

Paket ini menyiapkan fondasi agar **SIMPRIMA v1.0.0** dapat dipasang sebagai **PWA fullscreen** di Android & iPhone (tanpa *address bar*), sekaligus siap dibungkus menjadi file **Android `.apk`** dengan **Capacitor**.

## Isi Paket
- `manifest.json` — identitas aplikasi, warna tema (`#0f766e`), mode *standalone*, dan ikon.
- `sw.js` — *Service Worker* aman (*network-only* untuk Google Apps Script & Google Drive agar data pegawai/surat tidak pernah *stale*).
- `icon-192.png` & `icon-512.png` — ikon aplikasi SIMPRIMA.
- `config.js` — tempat mengisi URL deployment Web App Google Apps Script (`/exec`) per klien.
- `gas-bridge.js` — penghubung otomatis `google.script.run.*` → `fetch POST` ke `doPost(e)`.
- `capacitor.config.json` — konfigurasi siap pakai untuk membangun `.apk` Android.

---

## Tahap 1: Tambahkan `doPost(e)` di `Code.gs`
Tambahkan fungsi berikut di bagian bawah `Code.gs` (sesuaikan daftar *allowlist* jika ada endpoint baru):

```javascript
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(payload.action || '');
    const args = Array.isArray(payload.args) ? payload.args : [];

    // Whitelist hanya fungsi API yang boleh dipanggil dari luar iframe
    const allowed = new Set([
      'apiLogin', 'apiLogout', 'apiGetBootstrapData', 'apiSyncData',
      'apiUpsertRecord', 'apiDeleteRecord', 'apiUploadFileToDrive',
      'apiSaveDocumentPdfToDrive', 'apiChangePassword', 'apiSaveTtdSignature'
    ]);
    if (!allowed.has(action) || typeof this[action] !== 'function') {
      return ContentService.createTextOutput(JSON.stringify({
        __gasBridgeError: true,
        message: 'Aksi tidak diizinkan: ' + action
      })).setMimeType(ContentService.MimeType.JSON);
    }

    const result = this[action].apply(this, args);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      __gasBridgeError: true,
      message: String(err && err.message ? err.message : err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
```
> **Penting:** setelah menambah `doPost(e)`, lakukan **Deploy → Manage Deployments → Edit → New Version** (akses: *Anyone*). Pastikan seluruh fungsi mutasi tetap memverifikasi `sessionToken` di sisi server.

---

## Tahap 2: Pasang PWA di `Index.html` (Android & iPhone)
1. Salin `Index.html` sebagai `index.html` ke dalam folder deploy (bersama `manifest.json`, `sw.js`, `config.js`, `gas-bridge.js`, `icon-192.png`, `icon-512.png`).
2. Isi URL deployment `/exec` di `config.js`.
3. Tambahkan tag berikut di dalam `<head>` pada `index.html`:
```html
<link rel="manifest" href="./manifest.json" />
<meta name="theme-color" content="#0f766e" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="SIMPRIMA" />
<link rel="apple-touch-icon" href="./icon-192.png" />
<script src="./config.js"></script>
<script src="./gas-bridge.js"></script>
```
4. Unggah folder tersebut ke **Cloudflare Pages** atau **GitHub Pages** (wajib **HTTPS** agar *Service Worker* dan *Install App* aktif).
5. **Cara pasang di HP:**
   - **Android (Chrome):** buka URL → ketuk menu titik tiga → **Instal aplikasi / Tambahkan ke layar utama**.
   - **iPhone (Safari):** buka URL → ketuk tombol **Bagikan (Share)** → **Tambah ke Layar Utama**.

---

## Tahap 3: Bungkus menjadi Android `.apk` dengan Capacitor
Di komputer yang sudah terpasang **Node.js** dan **Android Studio**:

```bash
mkdir simprima-mobile && cd simprima-mobile
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
# Salin capacitor.config.json ke folder ini, dan salin semua file PWA ke folder www/
mkdir -p www
npx cap add android
npx cap sync android
npx cap open android
```
Di **Android Studio**: klik menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
File `.apk` siap dipasang langsung di perangkat Android.

> **Catatan:** untuk pengujian tombol **Unduh PDF** dan **Cetak** di Android WebView, gunakan link unduh Google Drive (`_blank` / intent browser eksternal) agar file langsung terbuka di penampil PDF atau pengelola unduhan Android.
