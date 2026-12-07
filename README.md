# Dashboard MARICYCLE – Dummy Web Dashboard

## Tentang Proyek

Dashboard MARICYCLE merupakan **web dashboard dummy (simulasi)** yang dikembangkan untuk mendukung kebutuhan visualisasi dan pembuatan video presentasi proyek MARICYCLE dalam program **Program Kreativitas Mahasiswa – Video Gagasan Konstruktif (PKM-VGK)**.

Dashboard ini dirancang untuk memberikan gambaran visual mengenai konsep sistem monitoring dan pengendalian MARICYCLE, termasuk informasi kondisi operasional, parameter pemantauan, status komponen, serta visualisasi data.

**Penting untuk diketahui:**
- Dashboard ini merupakan prototipe visual untuk keperluan demonstrasi dan pembuatan video PKM-VGK.
- Data yang ditampilkan merupakan data dummy/simulasi, bukan hasil pembacaan sensor secara langsung.
- Dashboard belum terhubung dengan perangkat keras, sensor, PLC, maupun mesin MARICYCLE yang sebenarnya.
- Status, grafik, angka pengukuran, dan indikator pada dashboard hanya menggambarkan skenario penggunaan sistem.
- Dashboard ini tidak ditujukan untuk pengoperasian, pemantauan, atau pengendalian mesin secara nyata.

Dengan demikian, seluruh tampilan dan fitur yang tersedia perlu dipahami sebagai **representasi konsep sistem MARICYCLE**, bukan implementasi sistem monitoring yang telah beroperasi secara aktual.

## Dokumen Referensi

Dokumen berikut digunakan sebagai acuan dalam perancangan konsep dashboard:

- [PRD Dashboard MARICYCLE](PRD_Dashboard_Maricycle.md) — berisi gambaran kebutuhan, pengguna, fitur, tampilan, prioritas, KPI, risiko, dan roadmap pengembangan.
- [SRS Dashboard MARICYCLE](SRS_Dashboard_Maricycle.md) — berisi rancangan arsitektur, kebutuhan sistem, data, antarmuka, keamanan, dan skenario pengujian.

Sumber referensi yang digunakan:
- Proposal **Mini Projek Rendy Syahputra Riyadi.pdf**.
- Naskah **untuk script ppt bgianku saja.docx**.
- Tiga render visual MARICYCLE yang diberikan sebagai referensi desain.

Dokumen dan sumber tersebut digunakan sebagai referensi konsep serta visualisasi. Data kapasitas, efisiensi, dan parameter lainnya tidak dapat dianggap sebagai hasil pengujian aktual hanya berdasarkan tampilan dashboard.

## Menjalankan Dashboard

Dashboard dikembangkan menggunakan Vite dan membutuhkan Node.js versi 20.19 atau lebih baru.

Instalasi dependensi:

```bash
npm install
