# Software Requirements Specification (SRS)

## Dashboard Kendali dan Monitoring MARICYCLE

| Atribut | Nilai |
|---|---|
| Versi | 1.0-draft |
| Tanggal | 2 September 2026 |
| Status | Baseline teknis untuk validasi |
| Acuan gaya | IEEE 29148 (disederhanakan) |

## 1. Pendahuluan

### 1.1 Tujuan

Dokumen ini mendefinisikan kebutuhan perangkat lunak dashboard MARICYCLE agar tim produk, UI/UX, embedded/PLC, backend, frontend, QA, dan operator memiliki acuan yang dapat diuji.

### 1.2 Ruang lingkup

Sistem mencakup:

- aplikasi web operator;
- backend/API dan autentikasi;
- telemetry ingestion dan time-series storage;
- command service ke edge gateway;
- alarm/event engine;
- laporan dan audit trail;
- edge gateway sebagai penghubung aman ke PLC/controller.

Logika proteksi keselamatan, hard interlock, emergency stop, overspeed trip, overtemperature trip, BMS protection, dan safe-state actuator berada di controller lokal independen dari dashboard.

### 1.3 Definisi

| Istilah | Definisi |
|---|---|
| Telemetry | Data pengukuran/status dari unit ke dashboard |
| Command | Permintaan perubahan keadaan/setpoint dari pengguna |
| Interlock | Kondisi yang mencegah operasi tidak aman |
| Permissive | Syarat yang harus benar sebelum sequence/command dimulai |
| Trip | Penghentian otomatis akibat kondisi bahaya |
| Stale | Data yang melewati batas usia dan tidak lagi dianggap current |
| PLC | Pengendali logika lokal mesin |
| Edge gateway | Perantara komunikasi, buffering, validasi, dan sinkronisasi |
| BESS/BMS | Battery Energy Storage System/Battery Management System |

## 2. Gambaran sistem

### 2.1 Konteks

```text
Sensor/Actuator <-> PLC & Safety Logic <-> Edge Gateway <=> Secure Network
                                                        <=> Backend/API
                                                            |-- Time-series DB
                                                            |-- Alarm/Event Engine
                                                            |-- Command/Audit Service
                                                            |-- Reporting
                                                            `-- Web Dashboard
```

### 2.2 Prinsip arsitektur

- Edge-first safety: unit tetap aman saat cloud/backend/dashboard gagal.
- Read path dan command path dipisahkan secara logis.
- Setiap command memiliki identity, authorization, expiry, idempotency key, dan result.
- Telemetry membawa source timestamp, server timestamp, quality, dan unit.
- Sistem menggunakan store-and-forward ketika koneksi terputus.
- Jam edge/PLC/backend disinkronkan; penyimpangan waktu dimonitor.

### 2.3 State machine unit

Keadaan minimum: `OFFLINE`, `SAFE`, `STANDBY`, `STARTING`, `RUNNING`, `PAUSED`, `STOPPING`, `FAULT`, `E_STOP`, dan `MAINTENANCE`.

Transisi hanya boleh dilakukan oleh controller berdasarkan command yang sah dan permissive aktual. Dashboard tidak boleh mengubah state tampilan secara optimistis sebelum menerima acknowledgement controller.

## 3. Kebutuhan fungsional

Kata **harus** menunjukkan requirement wajib.

### 3.1 Identitas dan akses

- **FR-AUTH-001** Sistem harus mengautentikasi pengguna sebelum memberikan akses data nonpublik.
- **FR-AUTH-002** Sistem harus menerapkan RBAC untuk Observer, Operator, Technician, Supervisor, dan Administrator.
- **FR-AUTH-003** Sistem harus membatasi akses per unit/site jika lebih dari satu unit tersedia.
- **FR-AUTH-004** Sistem harus meminta autentikasi ulang untuk command kritis dan perubahan setpoint berisiko.
- **FR-AUTH-005** Sistem harus mengakhiri sesi tidak aktif berdasarkan kebijakan yang dapat dikonfigurasi.
- **FR-AUTH-006** Sistem harus mendukung dual approval untuk command yang diklasifikasikan sangat kritis.
- **FR-AUTH-007** Administrator akun tidak otomatis memiliki hak command mesin.

### 3.2 Status dan telemetry

- **FR-TEL-001** Sistem harus menampilkan state unit, mode, health, active alarm count, dan koneksi.
- **FR-TEL-002** Setiap nilai harus menyertakan value, unit, source timestamp, receive timestamp, dan quality (`GOOD`, `UNCERTAIN`, `BAD`, `STALE`).
- **FR-TEL-003** Sistem harus menandai data stale sesuai timeout per tag/subsistem.
- **FR-TEL-004** Sistem harus menyimpan telemetry historis dan menyediakan query berdasarkan unit, tag, dan waktu.
- **FR-TEL-005** Sistem harus mendukung downsampling untuk tren jangka panjang tanpa mengubah raw data dalam masa retensinya.
- **FR-TEL-006** Sistem harus menampilkan sumber data sebagai `MEASURED`, `CALCULATED`, `ESTIMATED`, atau `MANUAL`.
- **FR-TEL-007** Sistem harus mendeteksi nilai di luar engineering range dan memberi quality flag.
- **FR-TEL-008** Sistem harus menampilkan heartbeat serta waktu komunikasi terakhir PLC/edge.

### 3.3 Overview dan process flow

- **FR-UI-001** Command Center harus menampilkan seluruh subsistem utama dan arah aliran proses.
- **FR-UI-002** Status warna harus disertai teks/ikon agar tetap dapat dipahami tanpa warna.
- **FR-UI-003** Klik subsistem harus membuka detail sensor, actuator, alarm, runtime, dan maintenance.
- **FR-UI-004** Diagram tidak boleh menganimasikan aliran bila flow sensor tidak membuktikan adanya aliran; status unknown harus terlihat.
- **FR-UI-005** Pengguna harus dapat memilih rentang waktu dan membandingkan maksimal beberapa tag dengan satuan yang kompatibel.
- **FR-UI-006** Layar harus menampilkan timezone aktif dan data age.

### 3.4 Command dan sequence

- **FR-CMD-001** Command harus berisi command ID, idempotency key, unit ID, target, action, requested value, user, issued time, expiry, dan reason jika diwajibkan.
- **FR-CMD-002** Backend harus memvalidasi hak akses, state, freshness data, range, dan approval sebelum meneruskan command.
- **FR-CMD-003** PLC/controller harus melakukan validasi final terhadap permissive/interlock.
- **FR-CMD-004** Sistem harus menampilkan lifecycle command: `REQUESTED`, `AUTHORIZED`, `SENT`, `ACCEPTED`, `EXECUTING`, `SUCCEEDED`, `REJECTED`, `FAILED`, `EXPIRED`, atau `UNKNOWN`.
- **FR-CMD-005** Command yang kedaluwarsa tidak boleh dijalankan setelah koneksi pulih.
- **FR-CMD-006** Pengulangan request dengan idempotency key sama tidak boleh menghasilkan eksekusi ganda.
- **FR-CMD-007** Sistem harus mendukung guided start-up dan shutdown checklist.
- **FR-CMD-008** Sistem harus menampilkan permissive yang gagal sebelum start.
- **FR-CMD-009** Perubahan setpoint harus dibatasi oleh range controller dan mencatat nilai lama/baru.
- **FR-CMD-010** Command berisiko harus memakai konfirmasi eksplisit yang menyebut unit, target, dan dampak.
- **FR-CMD-011** Manual jog/reverse compactor harus terbatas pada Maintenance mode, hold-to-run, dan role Technician/Supervisor.
- **FR-CMD-012** Mode thruster dan tidal generation harus mutually exclusive bila perangkat yang sama digunakan.
- **FR-CMD-013** Water discharge hanya boleh dibuka jika seluruh permissive lokal terpenuhi.
- **FR-CMD-014** Dashboard dapat meminta controlled stop, tetapi tidak boleh membatalkan E-stop/trip lokal.
- **FR-CMD-015** Reset trip hanya boleh tersedia setelah penyebab hilang dan sesuai otorisasi; reset bukan bypass.

### 3.5 Alarm dan event

- **FR-ALM-001** Sistem harus mendukung severity Info, Warning, High, dan Critical/Emergency.
- **FR-ALM-002** Alarm harus memiliki ID, source, condition, onset, severity, state, acknowledgement, clear time, message, dan SOP reference.
- **FR-ALM-003** State minimum alarm adalah `ACTIVE_UNACK`, `ACTIVE_ACK`, `CLEARED_UNACK`, dan `CLOSED`.
- **FR-ALM-004** Acknowledge harus mencatat pengguna, waktu, dan komentar bila diwajibkan.
- **FR-ALM-005** Acknowledge tidak boleh mengubah kondisi proses atau menghapus trip.
- **FR-ALM-006** Sistem harus mendukung deadband/delay/rate-of-change sesuai konfigurasi yang disetujui.
- **FR-ALM-007** Shelving harus berbatas waktu, beralasan, teraudit, dan tidak berlaku bagi alarm keselamatan yang ditetapkan non-shelvable.
- **FR-ALM-008** Sistem harus menampilkan alarm saat ini dan histori berdasarkan unit, severity, source, dan waktu.
- **FR-ALM-009** Sistem harus menghasilkan alarm kehilangan komunikasi, sensor bad/stale, dan kegagalan sinkronisasi waktu.
- **FR-ALM-010** Notifikasi eksternal harus mencegah duplikasi dan mencatat delivery status.

### 3.6 Performa proses dan lingkungan

- **FR-PERF-001** Sistem harus menghitung total volume air dari flow yang tervalidasi.
- **FR-PERF-002** Sistem harus menyimpan nilai inlet/outlet dan metode pengukuran setiap parameter kualitas air.
- **FR-PERF-003** Efisiensi pemisahan harus menampilkan formula, periode, data coverage, dan confidence/quality.
- **FR-PERF-004** Massa mikroplastik harus dibedakan antara hasil timbang, hasil lab, dan estimasi.
- **FR-PERF-005** Sistem harus menghitung mass balance dan menandai ketidaksesuaian di luar toleransi tervalidasi.
- **FR-PERF-006** Sistem harus mencatat pengosongan Cake Hopper sebagai batch dengan massa, waktu, operator, dan tujuan.
- **FR-PERF-007** Dashboard tidak boleh menyebut air “aman/bersih” hanya berdasarkan status mesin; keputusan harus mengikuti parameter dan ambang yang disetujui.

### 3.7 Energi

- **FR-ENG-001** Sistem harus menampilkan produksi, konsumsi, dan net energy per sumber/beban yang tersedia.
- **FR-ENG-002** Sistem harus menampilkan BESS SOC, SOH, power, voltage, current, temperature, mode, dan fault dari BMS.
- **FR-ENG-003** Sistem harus menghitung energi per m³ air dan persentase energy recovery dengan formula berversi.
- **FR-ENG-004** Sistem harus memberi alarm low/critical SOC, overtemperature, insulation fault, dan BMS communication loss sesuai batas controller.
- **FR-ENG-005** Dashboard tidak boleh mengoverride proteksi charge/discharge BMS.

### 3.8 Maintenance

- **FR-MNT-001** Sistem harus mencatat runtime, start count, last service, dan next due setiap aset.
- **FR-MNT-002** Teknisi harus dapat membuat dan memperbarui work order, checklist, catatan, serta lampiran.
- **FR-MNT-003** Sistem harus mencatat kalibrasi sensor, hasil, pengguna, waktu, dan due date.
- **FR-MNT-004** Maintenance mode harus terlihat jelas dan membatasi remote auto-start.
- **FR-MNT-005** Bypass/interlock inhibit, bila secara engineering diperbolehkan, harus memiliki approval, alasan, expiry, indikator persisten, dan audit; safety trip wajib tidak boleh dibypass dari dashboard.

### 3.9 Pelaporan dan audit

- **FR-RPT-001** Sistem harus membuat laporan operasi, alarm, energi, residu, kualitas air, dan maintenance.
- **FR-RPT-002** Laporan harus menampilkan unit, periode, timezone, versi formula, data coverage, dan quality caveat.
- **FR-RPT-003** Sistem harus dapat mengekspor data yang diizinkan ke CSV dan laporan ke PDF.
- **FR-AUD-001** Audit log harus mencatat login, logout, command, approval, alarm acknowledge/shelve, perubahan konfigurasi, setpoint, role, dan ekspor.
- **FR-AUD-002** Audit record harus append-only bagi pengguna aplikasi.
- **FR-AUD-003** Audit record harus berisi actor, action, target, before/after, reason, timestamp, source, dan result.

### 3.10 Konfigurasi

- **FR-CFG-001** Tag registry harus menyimpan ID, nama, subsistem, data type, unit, range, quality rule, stale timeout, dan source mapping.
- **FR-CFG-002** Perubahan alarm limit, engineering range, atau formula harus berversi, disetujui, dan teraudit.
- **FR-CFG-003** Sistem harus mendukung konfigurasi per model/unit tanpa mencampur data antarmesin.
- **FR-CFG-004** Konfigurasi produksi harus dapat diekspor dan dipulihkan secara terkendali.

## 4. Minimum tag set konseptual

Nama aktual mengikuti I/O list. `Criticality` menentukan kebutuhan redundansi dan refresh, bukan nilai ambang.

| Subsistem | Tag minimum | Criticality |
|---|---|---|
| Unit | state, mode, health, heartbeat, E-stop loop, position bila ada | High/Critical |
| Inlet/capture | inlet flow, belt speed, motor current/temp, electrostatic voltage/current, jam/fault | High |
| Hydraulic transfer | suction/discharge pressure, flow, pump state/current/temp, valve feedback, leak/dry-run | High |
| Thermal chamber | temperature, pressure, level, heater power/state, vapor flow, cover interlock, trip | Critical |
| Compactor | speed, motor current/torque, vibration, jam, discharge state | High |
| Cake Hopper | weight/level, high-high level, door/lock feedback | High |
| Steam turbine | RPM, inlet/outlet pressure/temp, vibration, generator power, overspeed trip | Critical |
| Condenser | inlet/outlet temp, pressure, coolant flow, condensate level | High |
| Water discharge | flow, valve feedback, available quality parameters, permissive | Critical |
| BESS | SOC, SOH, voltage, current, power, cell/pack temp, BMS state/fault | Critical |
| Solar | voltage, current, power, controller state/fault | Medium |
| Thruster/tidal | mode, RPM, thrust/power, current, vibration, bearing temp, fault | Critical |
| Environment | ambient/water temp, available wave/current/weather data | Medium |

Sampling rates dan retention final ditetapkan setelah karakteristik sensor, bandwidth, serta kebutuhan diagnosis diketahui.

## 5. Model data minimum

### 5.1 TelemetryPoint

`unit_id`, `tag_id`, `value`, `unit`, `source_timestamp`, `ingest_timestamp`, `quality`, `source_type`, `sequence_number`.

### 5.2 CommandRecord

`command_id`, `idempotency_key`, `unit_id`, `target`, `action`, `requested_value`, `requested_by`, `reason`, `issued_at`, `expires_at`, `approval`, `state`, `controller_result`.

### 5.3 AlarmRecord

`alarm_instance_id`, `alarm_rule_version`, `unit_id`, `source`, `severity`, `state`, `onset_at`, `cleared_at`, `ack_by`, `ack_at`, `shelved_until`, `message`, `sop_ref`.

### 5.4 ProcessBatch

`batch_id`, `unit_id`, `start_at`, `end_at`, `water_volume`, `inlet_metrics`, `outlet_metrics`, `residue_mass`, `measurement_method`, `data_coverage`, `formula_version`.

## 6. Antarmuka eksternal

### 6.1 PLC/edge

- Protokol dipilih setelah controller diketahui; kandidat industri adalah OPC UA atau MQTT Sparkplug B melalui gateway.
- Perintah tidak boleh mengandalkan write langsung dari browser ke PLC.
- Interface harus mendukung heartbeat, sequence number, acknowledgement, command expiry, quality, dan buffering.
- Edge harus memakai allowlist command dan tag yang dapat ditulis.

### 6.2 API aplikasi

- API menggunakan HTTPS dan autentikasi token/session yang aman.
- Endpoint read dan command dipisahkan secara otorisasi.
- API harus memiliki versioning, validation, rate limiting, correlation ID, dan structured error.
- Streaming real-time dapat menggunakan WebSocket/SSE; fallback polling harus tersedia jika diperlukan.

### 6.3 Notifikasi dan ekspor

- Integrasi email/SMS/WhatsApp bersifat opsional dan tidak menjadi satu-satunya jalur alarm keselamatan.
- Ekspor harus tunduk pada role dan dicatat di audit log.

## 7. Kebutuhan nonfungsional

### 7.1 Performa

- **NFR-PERF-001** Untuk koneksi sehat, 95% telemetry prioritas tinggi harus tampil ≤ 2 detik setelah diterima backend.
- **NFR-PERF-002** 95% halaman overview harus selesai memuat ≤ 3 detik pada jaringan operasional yang disepakati.
- **NFR-PERF-003** Acknowledgement penerimaan command oleh backend harus ≤ 1 detik; waktu eksekusi controller ditampilkan terpisah.
- **NFR-PERF-004** Query tren 24 jam untuk tag dalam batas UI harus selesai ≤ 5 detik pada beban nominal.

### 7.2 Availability dan resilience

- **NFR-AVL-001** Target availability backend MVP adalah 99,5% per bulan, tidak termasuk maintenance terjadwal.
- **NFR-AVL-002** Edge harus tetap menjalankan logika lokal aman tanpa backend.
- **NFR-AVL-003** Edge harus buffer telemetry ketika koneksi putus dan mengirim ulang secara berurutan saat pulih.
- **NFR-AVL-004** UI harus membedakan `offline`, `degraded`, `stale`, dan `controller unavailable`.
- **NFR-AVL-005** Backup dan restore harus diuji berkala dengan target RPO/RTO yang disepakati sebelum pilot.

### 7.3 Security

- **NFR-SEC-001** Semua komunikasi di jaringan tidak tepercaya harus terenkripsi in transit.
- **NFR-SEC-002** Secret tidak boleh disimpan di source code atau browser.
- **NFR-SEC-003** Password harus di-hash dengan algoritma modern; MFA wajib untuk role berhak command pada deployment remote.
- **NFR-SEC-004** Network PLC harus disegmentasi dari jaringan pengguna/internet.
- **NFR-SEC-005** Sistem harus melindungi dari replay, CSRF, injection, broken access control, dan session hijacking.
- **NFR-SEC-006** Dependency, vulnerability, patch, dan credential rotation harus memiliki proses operasional.
- **NFR-SEC-007** Audit log harus dilindungi dari modifikasi dan memiliki pemeriksaan integritas.
- **NFR-SEC-008** Remote command harus dapat dinonaktifkan melalui kebijakan/site switch.

### 7.4 Safety

- **NFR-SAF-001** Kegagalan dashboard/backend/jaringan tidak boleh menonaktifkan proteksi lokal.
- **NFR-SAF-002** E-stop harus berupa fungsi hardware/lokal; dashboard hanya menampilkan status dan dapat meminta controlled stop.
- **NFR-SAF-003** UI tidak boleh menyediakan generic raw register write pada produksi.
- **NFR-SAF-004** Command harus fail-closed ketika authorization, data freshness, identity unit, atau controller state tidak pasti.
- **NFR-SAF-005** Nilai ambang kritis bersumber dari engineering safety study, bukan hard-code asumsi dokumen ini.
- **NFR-SAF-006** Semua perubahan yang mempengaruhi kontrol harus diuji pada simulator/HIL sebelum pilot.

### 7.5 Usability dan accessibility

- **NFR-UX-001** UI harus dapat digunakan pada resolusi control-room desktop minimal 1366×768.
- **NFR-UX-002** Mobile MVP bersifat read-only/notifikasi kecuali ditetapkan lain oleh risk assessment.
- **NFR-UX-003** Kontras dan interaksi utama menargetkan WCAG 2.2 AA.
- **NFR-UX-004** Nilai numerik harus memiliki satuan dan konsisten; waktu menggunakan timezone site dengan opsi UTC.
- **NFR-UX-005** Bahasa awal adalah Indonesia; istilah teknik dapat mempertahankan nama Inggris yang disepakati.

### 7.6 Maintainability dan observability

- **NFR-MNT-001** Service harus menghasilkan structured log, metric, trace/correlation ID, dan health check.
- **NFR-MNT-002** Kontrak API, tag mapping, alarm rule, dan formula harus berversi.
- **NFR-MNT-003** Deployment harus mendukung rollback yang diuji.
- **NFR-MNT-004** Waktu server, edge, dan controller harus dimonitor; drift di luar toleransi menghasilkan alarm.

### 7.7 Data retention

- Raw high-resolution telemetry, agregat, event, audit, dan laporan harus memiliki kebijakan retensi terpisah.
- Nilai retensi final ditentukan dari kebutuhan riset, audit, penyimpanan, dan regulasi.
- Penghapusan data harus terotorisasi dan tidak boleh menghapus audit yang masih wajib disimpan.

## 8. Alarm awal yang perlu dirasionalisasi

Daftar berikut adalah kandidat, bukan ambang final:

- kehilangan komunikasi PLC/edge/BMS;
- E-stop aktif atau safety loop tidak sehat;
- conveyor jam, motor overload/overtemperature, electrostatic fault;
- pump dry-run/cavitation indication, pressure/flow abnormal, leak;
- chamber high-high temperature/pressure/level, heater fault, cover interlock open;
- compactor high torque/jam dan hopper high-high/door unsafe;
- turbine overspeed, high vibration, lubrication/bearing issue bila disensor;
- condenser insufficient cooling/high pressure;
- discharge quality permissive failed atau valve mismatch;
- BESS low/critical SOC, high temperature, insulation/BMS fault;
- thruster/tidal mode conflict, high vibration/current/temp;
- sensor bad/stale/out-of-range dan clock drift.

Setiap alarm wajib memiliki owner, cause, consequence, operator action, severity, limit, delay, deadband, latching behavior, dan test case.

## 9. Failure handling

| Kondisi | Perilaku wajib |
|---|---|
| Browser terputus | Tidak ada command baru; controller melanjutkan kebijakan lokal; UI menandai disconnected |
| Backend terputus dari edge | Edge buffer data; command expired tidak dieksekusi; controller masuk/bertahan pada policy aman |
| Sensor stale/bad | Nilai ditandai; perhitungan terkait degraded/invalid; command tergantung sensor ditolak |
| Command result unknown | UI tidak menganggap sukses; operator diminta verifikasi state aktual |
| Reconnect | Sinkronisasi state aktual dahulu, kemudian histori; tidak replay command expired |
| Clock drift | Quality/audit diberi penanda dan alarm sesuai toleransi |
| Database gagal | Command safety path tidak bergantung pada database untuk proteksi; kegagalan dicatat dan di-alert |

## 10. Verifikasi dan acceptance test minimum

- **AT-001 RBAC:** setiap role hanya melihat/menjalankan fungsi sesuai matriks akses.
- **AT-002 Wrong-state command:** start heater pada state/permissive tidak valid ditolak controller dan hasil terlihat.
- **AT-003 Duplicate command:** request identik dengan idempotency key sama dieksekusi maksimal sekali.
- **AT-004 Expired command:** command yang tertahan selama koneksi putus tidak dijalankan setelah expiry.
- **AT-005 Stale data:** data melewati timeout berubah menjadi STALE dan command terkait ditolak.
- **AT-006 Audit:** perubahan setpoint menghasilkan before/after, actor, reason, time, dan result.
- **AT-007 Alarm lifecycle:** onset, acknowledge, clear, dan close tercatat benar.
- **AT-008 E-stop:** aktivasi lokal segera tercermin; tidak ada fungsi web untuk membypass/reset tanpa syarat.
- **AT-009 Edge offline:** PLC tetap menjalankan safe policy dan data disinkronkan setelah reconnect.
- **AT-010 Formula:** volume, energy per m³, dan efficiency cocok dengan dataset uji serta menampilkan version/coverage.
- **AT-011 Data source:** nilai estimated tidak ditampilkan sebagai measured.
- **AT-012 Unit isolation:** pengguna/site A tidak dapat mengakses atau mengirim command ke unit di luar scope.
- **AT-013 Simulator:** normal start, stop, pause, fault, recovery, comm loss, sensor failure, dan emergency scenario lulus sebelum commissioning.
- **AT-014 Accessibility:** fungsi kritis dapat dipahami tanpa membedakan warna saja dan dapat digunakan dengan keyboard.
- **AT-015 Reporting:** laporan dapat direproduksi dari data sumber dan menyebut periode, timezone, quality, serta formula version.

## 11. Traceability ringkas

| Sasaran PRD | Requirement utama |
|---|---|
| Kendali aman | FR-AUTH, FR-CMD, NFR-SAF, AT-002–AT-008 |
| Monitoring semua subsistem | FR-TEL, FR-UI, tag set, AT-005 |
| Respons alarm | FR-ALM, bagian alarm, AT-007 |
| Bukti dampak | FR-PERF, FR-RPT, AT-010–AT-015 |
| Manajemen energi | FR-ENG, tag BESS/solar/turbine |
| Maintenance | FR-MNT, audit, condition tags |
| Operasi saat koneksi buruk | NFR-AVL, failure handling, AT-009 |

## 12. Asumsi dan hal yang belum ditetapkan

- MARICYCLE masih pada tahap konsep/prototype; komponen visual belum dianggap desain manufaktur final.
- Tidak ada daftar I/O, P&ID, cause-and-effect matrix, protokol PLC, atau HAZOP yang diberikan.
- Jenis sensor kualitas air dan metode ukur mikroplastik belum ditetapkan.
- Batas suhu, tekanan, tegangan, arus, RPM, flow, dan kualitas discharge belum boleh diasumsikan.
- Kebutuhan multi-unit, lokasi hosting, bandwidth, retention, dan regulasi site belum ditetapkan.
- Target kapasitas/efisiensi proposal adalah proyeksi yang perlu validasi.

SRS ini menjadi baseline perangkat lunak setelah semua butir di atas divalidasi bersama tim mekanik, elektrik, proses, keselamatan, dan operator.

