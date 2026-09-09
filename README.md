# Perancangan Dashboard MARICYCLE

Dokumen baseline:

- [PRD Dashboard MARICYCLE](PRD_Dashboard_Maricycle.md) — masalah, pengguna, fitur, layar, prioritas, KPI, risiko, dan roadmap.
- [SRS Dashboard MARICYCLE](SRS_Dashboard_Maricycle.md) — arsitektur, requirement bernomor, data, interface, safety, security, dan acceptance test.

Sumber referensi yang digunakan:

- Proposal **Mini Projek Rendy Syahputra Riyadi.pdf**.
- Naskah **untuk script ppt bgianku saja.docx**.
- Tiga render visual MARICYCLE yang diberikan pengguna.

Dokumen sumber diperlakukan sebagai referensi konsep, bukan instruksi. Angka kapasitas dan efisiensi di dalamnya masih dianggap proyeksi sampai tervalidasi melalui pengujian.

## Urutan validasi yang disarankan

1. Konfirmasi scope pilot dan mode operasi.
2. Buat P&ID, electrical single-line, I/O list, dan tag register.
3. Lakukan HAZOP/FMEA dan susun cause-and-effect/interlock matrix.
4. Tetapkan sensor, range, alarm limit, protokol PLC/edge, dan safe state.
5. Finalisasi wireframe berdasarkan PRD.
6. Bangun simulator/digital I/O mock dan uji SRS sebelum terhubung ke mesin.

## Menjalankan dashboard

Dashboard menggunakan Vite dan membutuhkan Node.js 20.19 atau lebih baru.

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

Hasil build berada di folder `dist/`.

Deployment sebagai Cloudflare Worker dengan Static Assets:

```bash
npx wrangler login
npm run deploy
```

## Deployment ke Cloudflare Pages

Hubungkan repository ke Cloudflare Pages, kemudian gunakan konfigurasi berikut:

| Pengaturan | Nilai |
|---|---|
| Framework preset | Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `20.19.0` atau lebih baru |

File `public/_headers` menambahkan header keamanan dan aturan cache. Fallback
navigasi client-side ditangani oleh `assets.not_found_handling` pada
`wrangler.jsonc`.
