# Panduan Deploy Cloudflare Pages & PWA / APK — SIMPRIMA v1.0.0

Paket ini disusun dengan pola yang sama seperti **DentaCare**: frontend di **Cloudflare Pages** (dengan ikon resmi heksagon ECG **SIMPRIMA**, manifest *maskable*, *Service Worker*, serta *banner install* otomatis untuk Android & iPhone Safari), terhubung ke backend Google Apps Script via `POST text/plain`.

## Isi Paket
- `index.html` — aplikasi SIMPRIMA v1.0.0 terbaru + tag PWA & favicon SVG resmi.
- `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` — ikon resmi heksagon hijau `#059669` + garis ECG SIMPRIMA.
- `manifest.json` & `sw.js` — konfigurasi PWA *standalone* (`simprima-shell-v2.0.0`).
- `config.js` — sudah terisi URL `/exec` Anda (+ opsi `PKM_CODE` jika beralih ke **Protected Mode**).
- `gas-bridge.js` — adaptor `google.script.run.*` → `fetch POST` + *banner install* otomatis Android/iPhone.
- `capacitor.config.json` — konfigurasi jika ingin build `.apk` via Capacitor / Android Studio.

## Langkah Deploy Cloudflare Pages
1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Pages → Upload assets**.
2. Unggah seluruh isi folder hasil ekstrak ini (pastikan `index.html` berada di *root*).
3. Selesai — URL `https://*.pages.dev` langsung aktif sebagai PWA:
   - **Android (Chrome):** otomatis muncul tombol **Instal** di bagian bawah layar.
   - **iPhone (Safari):** otomatis muncul panduan **Bagikan → Tambah ke Layar Utama**.

## Bungkus Jadi `.apk` Android (2 Pilihan)
- **PWABuilder (paling cepat, tanpa Android Studio):** buka `https://www.pwabuilder.com`, masukkan URL Cloudflare Pages Anda → pilih **Package for Stores → Android** → unduh file `.apk`/`.aab`.
- **Capacitor (Android Studio):** gunakan `capacitor.config.json` di paket ini (`mkdir www`, salin semua file PWA ke `www/`, lalu jalankan `npx cap add android && npx cap sync android && npx cap open android`).
