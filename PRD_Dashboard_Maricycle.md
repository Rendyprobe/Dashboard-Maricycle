# Product Requirements Document (PRD)

## Dashboard Kendali dan Monitoring MARICYCLE

| Atribut | Nilai |
|---|---|
| Versi | 1.0-draft |
| Tanggal | 2 September 2026 |
| Pemilik produk | Tim MARICYCLE |
| Status | Baseline untuk validasi |
| Produk | Dashboard web supervisory control dan monitoring MARICYCLE |

## 1. Ringkasan produk

Dashboard MARICYCLE adalah pusat kendali dan pemantauan satu atau lebih unit MARICYCLE. Produk ini membantu operator melihat kondisi proses secara real-time, menjalankan operasi yang diizinkan, merespons alarm, memeriksa energi dan hasil pemrosesan, serta mendokumentasikan operasi dan perawatan.

Dashboard bukan pengganti pengendali keselamatan mesin. Semua perintah harus melewati edge controller/PLC, interlock, batas aman, dan fail-safe lokal. Emergency stop fisik tetap wajib dan tidak boleh digantikan tombol web.

## 2. Latar belakang

MARICYCLE dirancang sebagai sistem bertahap untuk menangkap, memisahkan, dan mengelola mikroplastik serta memulihkan sebagian energi proses. Alur konseptualnya adalah:

1. Electrostatic-Assisted Conveyor Capture menangkap dan memusatkan partikel.
2. Hydraulic Suction Transfer memindahkan campuran ke unit proses.
3. Thermal Separation/Evaporative Chamber memisahkan air dan residu.
4. Screw Compactor memadatkan residu ke Cake Hopper.
5. Steam-Driven Turbine Generator memulihkan energi dari uap.
6. BESS dan panel surya menyimpan/menopang pasokan energi.
7. Condensation Unit mengembalikan uap menjadi air.
8. Water Discharge melepaskan air hasil proses.
9. Dual-Mode Thruster–Tidal Turbine mendukung gerak dan, pada mode yang sesuai, pemanenan energi arus.

Dokumen konsep memproyeksikan kapasitas pilot sekitar 500 m³ air laut per hari dan efisiensi pemisahan sekitar 80%. Angka tersebut masih hipotesis desain yang harus dibuktikan melalui uji laboratorium/pilot. Dokumen sumber juga memuat estimasi hasil mikroplastik yang berbeda (2,92 ton/tahun pada satu asumsi dan 5–10 ton/tahun pada bagian lain), sehingga dashboard harus menggunakan hasil sensor dan perhitungan tervalidasi, bukan menjadikan angka tersebut sebagai jaminan performa.

## 3. Masalah yang diselesaikan

- Kondisi komponen dan aliran proses sulit diketahui secara terpadu.
- Operasi manual per komponen rawan salah urutan.
- Alarm kritis dapat terlambat diketahui atau tidak terdokumentasi.
- Kinerja pemrosesan, konsumsi energi, dan residu belum mudah dibuktikan.
- Perawatan cenderung reaktif karena histori kesehatan aset tidak tersedia.
- Pengelola membutuhkan bukti operasi dan dampak yang dapat diaudit.

## 4. Visi dan tujuan

### 4.1 Visi

Membuat MARICYCLE dapat dioperasikan dengan aman, mudah dipahami, terukur, dan dapat diaudit dari satu antarmuka.

### 4.2 Tujuan produk

- Memberikan status unit dan seluruh subsistem dalam satu layar.
- Mendukung start, stop, pause, resume, dan mode operasi terkontrol.
- Mempercepat deteksi, diagnosis, dan respons insiden.
- Mengukur air terproses, estimasi mikroplastik tertangkap, kualitas keluaran, residu, dan efisiensi energi.
- Menyediakan histori, laporan, dan jejak audit.
- Mendukung perawatan berbasis jam operasi dan kondisi.

### 4.3 Bukan tujuan versi awal

- Menggantikan PLC/safety controller atau emergency stop fisik.
- Navigasi otonom penuh tanpa sistem navigasi dan regulasi yang tervalidasi.
- Menentukan keamanan air hanya dari estimasi perangkat lunak.
- Mengklaim efisiensi atau kapasitas sebelum metode ukur tervalidasi.
- Mengoptimalkan proses dengan AI tanpa data pilot yang memadai.

## 5. Pengguna dan hak akses

| Peran | Kebutuhan utama | Hak ringkas |
|---|---|---|
| Observer/peneliti | Melihat kondisi dan data | Read-only |
| Operator | Menjalankan operasi rutin dan menangani alarm | Kontrol sesuai SOP |
| Teknisi | Diagnosis, maintenance mode, kalibrasi terbatas | Kontrol teknis dengan izin |
| Supervisor | Persetujuan aksi kritis, setpoint, laporan | Approve dan konfigurasi operasional |
| Administrator | Akun, role, integrasi, konfigurasi sistem | Administrasi; tidak otomatis berhak mengoperasikan mesin |

Prinsip least privilege berlaku. Aksi kritis membutuhkan autentikasi ulang dan, bila diklasifikasikan sangat kritis, persetujuan dua orang.

## 6. Nilai utama dan indikator keberhasilan

| Sasaran | KPI awal |
|---|---|
| Visibilitas | ≥ 95% tag sensor wajib tersedia selama unit online |
| Respons alarm | Median waktu acknowledge alarm kritis < 2 menit saat shift aktif |
| Keandalan data | ≥ 99% data telemetry yang diterima tersimpan tanpa kehilangan |
| Keselamatan operasi | 100% perintah kritis tercatat dan divalidasi interlock |
| Kemudahan operasi | Operator terlatih dapat menjalankan start/stop normal tanpa bantuan teknisi |
| Auditabilitas | 100% perubahan setpoint, mode, alarm, dan command memiliki user serta timestamp |

Target final harus disepakati setelah uji jaringan dan pilot.

## 7. Ruang lingkup fitur

### 7.1 Command Center

- Ringkasan status unit: Offline, Standby, Starting, Running, Paused, Stopping, Fault, Emergency Stop, Maintenance.
- Diagram alir proses interaktif dengan warna status dan animasi aliran berdasarkan sensor aktual.
- KPI real-time: debit inlet/outlet, air terproses, estimasi massa tertangkap, efisiensi pemisahan, daya, SOC BESS, dan kapasitas hopper.
- Daftar alarm aktif berdasarkan tingkat keparahan.
- Kualitas koneksi, waktu data terakhir, posisi, cuaca/arus bila integrasi tersedia.

### 7.2 Operation Control

- Pilihan mode: Manual terbatas, Semi-Auto, Auto, Maintenance, dan Safe/Shutdown.
- Guided start-up dan shutdown berbasis checklist serta permissive.
- Start/stop sequence sistem.
- Pause/resume proses dengan aturan keadaan yang jelas.
- Setpoint yang diizinkan, dengan min/max dari PLC dan alasan perubahan.
- Perintah per subsistem hanya pada mode dan kondisi yang aman.
- Konfirmasi dua langkah untuk aksi berdampak tinggi.

### 7.3 Process Monitoring

- Tren live dan historis untuk flow, tekanan, suhu, level, kecepatan, daya, tegangan, arus, getaran, dan kualitas air.
- Detail setiap komponen dengan status, sensor, actuator, alarm, runtime, dan maintenance due.
- Perbandingan inlet–outlet dan perhitungan efisiensi dengan indikator kualitas/kepercayaan data.
- Mass balance air dan residu; penanda bila neraca tidak konsisten.

### 7.4 Alarm and Event Management

- Severity: Info, Warning, High, Critical/Emergency.
- Acknowledge tidak menghapus penyebab alarm.
- Alarm menampilkan penyebab kemungkinan, dampak, dan langkah SOP.
- Shelving terbatas waktu hanya untuk role berwenang; alarm keselamatan tidak dapat disembunyikan.
- Timeline alarm, command, perubahan mode, interlock, koneksi, dan maintenance.
- Notifikasi in-app; SMS/email/WhatsApp hanya setelah kanal disepakati.

### 7.5 Energy Management

- Diagram sumber dan beban: turbine generator, solar, tidal generation, BESS, dan beban subsistem.
- SOC, SOH, suhu, tegangan, arus, charge/discharge power, dan estimasi runtime.
- Energy balance, konsumsi per m³ air, serta energi pulih.
- Mode energi: normal, energy-saving, charge priority, dan safe-low-power jika didukung controller.

### 7.6 Residue and Environmental Performance

- Estimasi/hasil timbang residu, kapasitas Cake Hopper, dan jadwal pengosongan.
- Volume air terproses dan uptime.
- Perbandingan kualitas inlet/outlet berdasarkan sensor yang benar-benar terpasang.
- Batch/chain-of-custody residu: waktu, massa, operator, tujuan pemanfaatan/pembuangan.
- Laporan dampak harian, mingguan, dan bulanan dengan status data actual/estimated.

### 7.7 Navigation and Location (fase lanjutan)

- Peta unit, geofence, jalur, heading, speed, depth/draft, dan status thruster.
- Kontrol gerak hanya bila perangkat navigasi, collision avoidance, komunikasi, SOP, dan izin operasional telah tervalidasi.
- Return-to-safe-position atau station keeping bila didukung pengendali lokal.

### 7.8 Maintenance

- Jam operasi dan start count setiap aset.
- Checklist inspeksi, kalibrasi, pembersihan, dan penggantian.
- Work order dan catatan teknisi.
- Condition monitoring dari getaran, suhu, arus motor, pressure drop, dan anomali sensor.
- Daftar spare part dapat ditambahkan pada fase selanjutnya.

### 7.9 Reports and Data

- Laporan operasi, alarm, energi, lingkungan, dan maintenance.
- Filter per unit, shift, batch, tanggal, dan mode.
- Ekspor CSV/PDF dengan timezone dan satuan yang jelas.
- API data untuk riset setelah kontrol akses disetujui.

## 8. Struktur layar

1. Login dan pemilihan unit.
2. Fleet Overview.
3. Command Center.
4. Process Flow.
5. Control & Sequences.
6. Subsystem Detail.
7. Energy.
8. Water & Residue Performance.
9. Alarm & Event Timeline.
10. Trends & Analytics.
11. Maintenance.
12. Reports.
13. Users, Roles, and Configuration.

## 9. Rekomendasi telemetry per subsistem

| Subsistem | Yang dimonitor | Kendali yang direkomendasikan |
|---|---|---|
| Conveyor capture | Belt speed, motor current/temp, electrostatic voltage/current, inlet flow, jam/fault | Start/stop, speed/setpoint dalam batas aman, enable electrostatic |
| Hydraulic transfer | Suction/discharge pressure, flow, pump current/temp, valve position, leak/dry-run | Pump start/stop, valve sequence, flow setpoint |
| Thermal separation | Chamber temp/pressure/level, heater power, vapor flow, door/cover interlock | Sequence heat, temperature setpoint terbatas, controlled cooldown |
| Screw compactor | Torque/current, speed, vibration, jam, runtime | Start/stop/reverse-jog hanya maintenance dan hold-to-run |
| Cake Hopper | Level/weight, door/lock state, overflow | Lock/unlock hanya kondisi aman; reset after emptying |
| Steam turbine | RPM, inlet/outlet pressure/temp, vibration, generator power | Enable/bypass sequence sesuai controller; overspeed trip lokal |
| Condenser | In/out temp, pressure, coolant flow, condensate level | Pump/fan setpoint dan drain sequence |
| Water discharge | Flow, valve state, kualitas air yang tersedia | Open hanya jika permissive kualitas dan proses terpenuhi |
| BESS | SOC/SOH, pack voltage/current/temp, insulation/fault, power | Charge/discharge mode dalam batas BMS |
| Solar | Voltage/current/power, controller state | Enable/isolate bila hardware mendukung |
| Thruster/tidal | RPM, thrust, current, vibration, mode, bearing temp | Mode mutually exclusive; speed/thrust setpoint terbatas |

## 10. Prinsip UX untuk operasi kritis

- Warna bukan satu-satunya pembeda; gunakan ikon, teks, dan bentuk.
- Nilai selalu menampilkan satuan, waktu terakhir, kualitas data, dan batas aman.
- Data stale tidak boleh terlihat seolah real-time.
- Tombol kontrol menunjukkan syarat yang belum terpenuhi sebelum dapat dijalankan.
- Dialog aksi kritis menyebut unit, komponen, aksi, dampak, dan kondisi aktual.
- Operator dapat membuka SOP langsung dari alarm atau interlock.
- Tampilan desktop/control-room menjadi prioritas; tablet untuk monitoring dan aksi terbatas; mobile read-only/notifikasi pada MVP.

## 11. Prioritas rilis

### MVP — Pilot aman

- Satu unit, login/RBAC, status dan telemetry real-time.
- Command Center dan process flow.
- Alarm, acknowledge, event log, dan audit trail.
- Guided start/stop pada simulator atau PLC pilot.
- Monitoring seluruh subsistem utama.
- Trends, laporan operasi dasar, energi, air, dan residu.
- Lost-communication handling dan data-quality indicator.

### Rilis 1.1

- Maintenance/work order, laporan lingkungan lengkap, notifikasi eksternal.
- Multi-unit fleet view dan perbandingan performa.
- Approval dua orang untuk aksi terpilih.

### Rilis 2

- Peta/geofence dan kontrol navigasi tervalidasi.
- Predictive maintenance dan rekomendasi optimasi berbasis data pilot.
- Digital twin/visual 3D interaktif bila memberi manfaat diagnosis nyata.

## 12. Risiko produk dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Perintah berbahaya atau salah unit | RBAC, unit identity jelas, interlock, re-auth, confirm, dual approval |
| Koneksi laut tidak stabil | Edge autonomy, store-and-forward, stale state, safe state lokal |
| Sensor keliru | Quality flag, plausibility check, redundancy untuk variabel kritis, kalibrasi |
| Klaim performa tidak valid | Label actual/estimated, metode ukur terdokumentasi, validasi pilot |
| Alarm berlebihan | Rationalization, deadband/delay, priority, review alarm berkala |
| Serangan siber | Segmentasi jaringan, TLS, credential unik, allowlist command, audit, patching |
| BESS/thermal/turbine hazard | Proteksi dan trip lokal independen dari dashboard |

## 13. Ketergantungan

- Daftar I/O, sensor, actuator, PLC/edge controller, dan protokol komunikasi.
- Cause & effect matrix, interlock, alarm limits, dan SOP operasi.
- P&ID/electrical single-line diagram dan mode operasi resmi.
- Metode ukur mikroplastik dan kualitas air yang tervalidasi.
- Hasil HAZOP/FMEA serta klasifikasi keselamatan.
- Konektivitas lapangan, identitas unit, dan kebijakan keamanan.

## 14. Pertanyaan terbuka untuk validasi

1. Apakah produk tahap pertama berupa simulasi, prototype fisik, atau unit pilot di laut?
2. Sensor dan actuator apa yang benar-benar tersedia beserta range/satuan?
3. PLC/edge controller dan protokol apa yang digunakan?
4. Apakah dashboard hanya satu unit atau langsung multi-unit?
5. Bagaimana mikroplastik diukur: sensor online, sampling laboratorium, atau estimasi mass balance?
6. Parameter kualitas air apa yang diwajibkan sebelum discharge?
7. Apakah thruster dipakai untuk navigasi, station keeping, atau hanya demonstrasi?
8. Siapa yang boleh menyetujui aksi kritis dan bagaimana pembagian shift?
9. Berapa toleransi hilang koneksi dan safe state setiap subsistem?
10. Regulasi maritim, lingkungan, listrik, pressure vessel, dan BESS apa yang berlaku di lokasi pilot?

## 15. Kriteria penerimaan tingkat produk

- Operator dapat mengetahui keadaan unit, alarm terpenting, dan data age dalam ≤ 10 detik.
- Sistem menolak seluruh command yang tidak berizin atau tidak memenuhi permissive.
- Hilang koneksi tidak menyebabkan actuator tetap bergerak tanpa pengawasan melebihi kebijakan lokal.
- Setiap command dan perubahan konfigurasi dapat ditelusuri ke pengguna, waktu, unit, dan hasil.
- Dashboard tidak menampilkan nilai simulasi/estimasi sebagai pengukuran aktual.
- Alur start/stop, fault, emergency, dan recovery lulus uji simulator sebelum terhubung ke pilot.

