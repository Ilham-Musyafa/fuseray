export interface GuidebookRoadmapStep {
  step: number
  badgeId: string
  badgeEn: string
  titleId: string
  titleEn: string
  summaryId: string
  summaryEn: string
  bulletsId: string[]
  bulletsEn: string[]
  safetyRuleId: string
  safetyRuleEn: string
}

export type GlossaryCategory =
  | 'basics'
  | 'protection'
  | 'switches'
  | 'loads'
  | 'instruments'

export interface GlossaryItem {
  id: string
  category: GlossaryCategory
  symbol: string
  termId: string
  termEn: string
  definitionId: string
  definitionEn: string
  realWorldId: string
  realWorldEn: string
}

export const LIGHTING_ROADMAP_STEPS: GuidebookRoadmapStep[] = [
  {
    step: 1,
    badgeId: 'Tahap 1 · Dasar Kabel',
    badgeEn: 'Stage 1 · Conductors',
    titleId: 'Kenali 3 Kabel Utama: Fasa (L1), Netral (N), & Ground (PE)',
    titleEn: 'Know the 3 Core Conductors: Phase (L1), Neutral (N), & Earth (PE)',
    summaryId:
      'Sebelum menyentuh panel, kenali dulu fungsi, tegangan, dan kode warna standar PUIL / IEC 60446 agar tidak pernah tertukar saat praktik nyata.',
    summaryEn:
      'Before touching any panel, learn the role, voltage, and standard IEC / PUIL color code of each wire so you never mix them up in real installations.',
    bulletsId: [
      'Fasa / Line (L1 — Merah / Cokelat / Hitam): Membawa tegangan aktif 230V AC dari PLN. Menyala saat dicek dengan Testpen.',
      'Netral (N — Biru wajib): Jalur balik arus menuju sumber (0V terhadap tanah). Tanpa kabel Netral, lampu tidak akan menyala.',
      'Ground / PE (Hijau-Kuning wajib): Jalur pengaman pembumian menuju tanah. Tidak dilalui arus normal, hanya membuang arus bocor agar pengguna tidak tersetrum.',
    ],
    bulletsEn: [
      'Phase / Line (L1 — Red / Brown / Black): Carries live 230V AC from the supply. Lights up a voltage tester (Testpen).',
      'Neutral (N — Blue required): Return path back to the source (0V to earth). Without Neutral, lamps cannot complete a circuit.',
      'Protective Earth (PE — Green-Yellow required): Safety grounding path to earth. Carries no normal load current; safely diverts fault leakage.',
    ],
    safetyRuleId:
      'Aturan Emas: Jangan pernah menggabungkan Fasa langsung ke Netral (korsleting!) dan jangan pernah memakai kabel Hijau-Kuning (PE) untuk Fasa atau Netral.',
    safetyRuleEn:
      'Golden Rule: Never connect Phase directly to Neutral (short circuit!) and never repurpose Green-Yellow (PE) wire for Phase or Neutral.',
  },
  {
    step: 2,
    badgeId: 'Tahap 2 · Logika Listrik',
    badgeEn: 'Stage 2 · Circuit Logic',
    titleId: 'Prinsip Rangkaian Tertutup & Posisi Saklar yang Benar',
    titleEn: 'Closed-Loop Current Principle & Proper Switch Placement',
    summaryId:
      'Listrik hanya mengalir jika ada beda potensial (230V ke 0V) dalam jalur tertutup (closed circuit). Saklar bertugas memutus-sambung jalur tersebut secara aman.',
    summaryEn:
      'Current only flows when there is a voltage difference (230V to 0V) across a closed loop. A switch safely opens and closes that loop.',
    bulletsId: [
      'Syarat Lampu Menyala: Pin L mendapat Fasa (230V) DAN pin N terhubung ke Netral (0V) sampai sumber PLN.',
      'Kenapa Saklar Wajib Memutus Fasa (L)? Jika saklar memutus Netral, lampu memang mati saat saklar OFF, tetapi rumah lampu tetap bertegangan 230V — sangat berbahaya saat mengganti bohlam!',
      'Paralel vs Seri: Lampu rumah dan stop kontak dipasang PARALEL agar masing-masing mendapat tegangan penuh 230V dan bisa menyala/mati independen.',
    ],
    bulletsEn: [
      'Lamp Operating Condition: Pin L must receive live Phase (230V) AND pin N must return to Neutral (0V) at the supply.',
      'Why Switches Must Break Phase (L): Switching Neutral turns the lamp off, but leaves the lamp socket energized at 230V — a severe shock hazard when changing bulbs!',
      'Parallel vs Series: Household lamps and sockets are wired in PARALLEL so every load gets full 230V and operates independently.',
    ],
    safetyRuleId:
      'Tips Diagnosa Cepat: Jika MCB ON tetapi lampu mati, cek 3 hal: (1) Saklar masih OFF? (2) Netral belum nyambung? (3) Kabel Fasa belum sampai ke pin L?',
    safetyRuleEn:
      'Quick Diagnostic Tip: If MCB is ON but a lamp stays dark, check 3 things: (1) Switch still OFF? (2) Neutral open? (3) Live Phase missing at pin L?',
  },
  {
    step: 3,
    badgeId: 'Tahap 3 · Proteksi Panel',
    badgeEn: 'Stage 3 · Protection',
    titleId: 'Pahami Beda MCB (6A/10A) dan ELCB 30mA (Anti-Setrum)',
    titleEn: 'Understand MCB (6A/10A) vs ELCB / RCCB 30mA (Anti-Shock)',
    summaryId:
      'Setiap instalasi penerangan wajib memiliki proteksi di panel PHB sebelum arus masuk ke ruangan.',
    summaryEn:
      'Every lighting installation requires circuit protection inside the distribution board before feeding rooms.',
    bulletsId: [
      'MCB (Miniature Circuit Breaker): Memutus otomatis saat terjadi Korsleting (hubung singkat) atau Beban Lebih (overload) agar kabel tidak terbakar.',
      'Pembagian Grup PUIL: Gunakan MCB 6A untuk grup penerangan (lampu) dan MCB 10A/16A terpisah untuk grup stop kontak agar jika alat elektronik korslet, lampu rumah tetap menyala.',
      'ELCB / RCCB 30mA: Memantau keseimbangan arus Fasa masuk dan Netral keluar (ΣI = 0). Jika ada kebocoran ≥30mA ke tubuh manusia/tanah, ELCB langsung trip dalam milidetik!',
    ],
    bulletsEn: [
      'MCB (Miniature Circuit Breaker): Trips automatically on Short Circuit or Overload to prevent cable fires.',
      'PUIL / IEC Circuit Splitting: Use a 6A MCB for lighting and a separate 10A/16A MCB for sockets so a faulty appliance never plunges the room into darkness.',
      'ELCB / RCCB 30mA: Monitors current balance between Phase and Neutral (ΣI = 0). Any ≥30mA leakage to earth/human body trips it within milliseconds!',
    ],
    safetyRuleId:
      'Aturan ELCB: Kabel Netral beban yang dilindungi ELCB wajib kembali ke terminal N-OUT ELCB (jangan langsung ke bus Netral PLN), jika tidak ELCB akan langsung trip!',
    safetyRuleEn:
      'ELCB Rule: Neutral from ELCB-protected loads must return to ELCB N-OUT (never bypass directly to main PLN Neutral), otherwise ELCB trips immediately!',
  },
  {
    step: 4,
    badgeId: 'Tahap 4 · SOP Rakit',
    badgeEn: 'Stage 4 · Wiring SOP',
    titleId: 'Urutan Pemasangan Kabel yang Rapi & Profesional',
    titleEn: 'Clean, Professional Step-by-Step Wiring Sequence',
    summaryId:
      'Teknisi berpengalaman selalu memasang kabel dengan urutan konsisten agar mudah dicek dan minim salah sambung.',
    summaryEn:
      'Experienced electricians follow a consistent wiring order so panels stay easy to trace and free of wiring mistakes.',
    bulletsId: [
      'Langkah 1 — Jalur Sumber ke Proteksi: Tarik Fasa (L1) PLN › MCB IN (dan ELCB L-IN/N-IN jika memakai ELCB).',
      'Langkah 2 — Jalur Fasa ke Saklar & Stop Kontak: Dari MCB OUT › terminal COM saklar dan pin L stop kontak (di-couple / paralel).',
      'Langkah 3 — Jalur Balik Saklar ke Lampu: Dari terminal OUT (1/2) saklar › pin L lampu masing-masing.',
      'Langkah 4 — Jalur Netral (Biru): Hubungkan semua pin N lampu dan stop kontak secara paralel kembali ke terminal N PLN (atau N-OUT ELCB).',
      'Langkah 5 — Jalur Ground (Hijau-Kuning): Hubungkan semua pin PE stop kontak dan bodi panel ke busbar PE PLN.',
    ],
    bulletsEn: [
      'Step 1 — Supply to Protection: Route PLN Phase (L1) › MCB IN (and ELCB L-IN/N-IN when using ELCB).',
      'Step 2 — Phase to Switches & Sockets: Route MCB OUT › switch COM terminals and socket L pins in parallel.',
      'Step 3 — Switched Live to Lamps: Route switch OUT (1/2) › each lamp L pin.',
      'Step 4 — Neutral Return (Blue): Tie all lamp N and socket N pins back to PLN Neutral (or ELCB N-OUT).',
      'Step 5 — Protective Earth (Green-Yellow): Bond all socket PE pins and panel ground lugs to the PE bus.',
    ],
    safetyRuleId:
      'Tips FuseRay: Pastikan tuas MCB dalam posisi OFF saat merakit kabel, lalu tekan "Mulai Simulasi" setelah semua jalur selesai diperiksa.',
    safetyRuleEn:
      'FuseRay Tip: Keep MCB OFF while routing wires, then press "Start Simulation" once all conductors are verified.',
  },
  {
    step: 5,
    badgeId: 'Tahap 5 · Alat Ukur',
    badgeEn: 'Stage 5 · Diagnostics',
    titleId: 'Cara Menggunakan Testpen & AVO Meter untuk Cek Rangkaian',
    titleEn: 'Using Testpen & Digital AVO Meter to Verify Circuits',
    summaryId:
      'Jangan menebak aliran listrik secara visual saja — gunakan alat ukur untuk memastikan tegangan dan kontinuitas kabel.',
    summaryEn:
      'Never guess live voltage by eye — verify voltage and wire continuity with proper test instruments.',
    bulletsId: [
      'Testpen (Tombol Testpen / shortcut T): Sentuhkan ujung logam ke terminal. Menyala merah/oranye (⚡ LIVE 230V) pada jalur Fasa aktif, dan mati (✓ 0V SAFE) pada Netral & Ground.',
      'AVO Meter (Tombol AVO / shortcut A): Pasang probe Merah & Hitam di 2 pin berbeda. Ukur L–N pada stop kontak harus terbaca ~230V AC; ukur kabel putus memakai pembacaan kontinuitas (0.2 Ω · BEEP).',
      'Baca Petunjuk Diagnosa Live: Saat simulasi aktif di FuseRay, sistem akan otomatis memberi tahu jika ada lampu mati karena Netral putus, Saklar OFF, atau Fasa belum masuk.',
    ],
    bulletsEn: [
      'Testpen (Testpen button / T key): Touch any terminal. Glows (⚡ LIVE 230V) on live Phase and stays off (✓ 0V SAFE) on Neutral & PE.',
      'AVO Meter (AVO button / A key): Place Red & Black probes across two pins. L–N on an energized socket reads ~230V AC; unbroken wire segments read continuity (0.2 Ω · BEEP).',
      'Read Live Diagnostics: When simulation is active in FuseRay, the solver automatically tells you if a lamp is dark due to an open Neutral, OFF switch, or missing Phase.',
    ],
    safetyRuleId:
      'Praktik Dunia Nyata: Selalu uji Testpen pada sumber yang diketahui hidup terlebih dahulu (Live-Dead-Live) sebelum mempercayai pembacaan 0V.',
    safetyRuleEn:
      'Real-World Practice: Always prove your voltage tester on a known live source first (Live-Dead-Live) before trusting a 0V reading.',
  },
  {
    step: 6,
    badgeId: 'Tahap 6 · Praktik Terarah',
    badgeEn: 'Stage 6 · Hands-On Practice',
    titleId: 'Siap Merakit! Lanjut ke 13 Soal Latihan Logika Dasar',
    titleEn: 'Ready to Wire! Continue to the 13 Beginner Practical Exercises',
    summaryId:
      'Setelah memahami 5 tahap dasar di atas, uji pemahaman Anda melalui 13 skenario rumah & bengkel nyata — mulai dari 1 kamar tidur hingga T-Dos, Lampu Neon TL (Ballast + Starter), dan Timer H3CR 8-Pin.',
    summaryEn:
      'Once you understand the 5 foundational stages, test your skills across 13 realistic residential & workshop scenarios — from a single bedroom to T-Dos parallel branching, Fluorescent TL (Ballast + Starter), and 8-Pin H3CR Timer.',
    bulletsId: [
      'Setiap soal sudah menyediakan komponen persis sesuai kebutuhan di papan (belum berkabel).',
      'Checklist penilaian menyala hijau secara real-time begitu rangkaian memenuhi syarat aman PUIL.',
      'Gunakan tombol "Petunjuk Logika" jika buntu tanpa langsung melihat jawaban penuh.',
    ],
    bulletsEn: [
      'Each scenario pre-places the exact required components on the board (unwired) so you can focus on wiring logic.',
      'Pass criteria check off automatically in real time as your circuit meets PUIL / IEC safety rules.',
      'Use the "Logic Hint" toggle whenever you get stuck without spoiling the full solution.',
    ],
    safetyRuleId:
      'Klik tab "Latihan 13 Soal" di atas untuk langsung memulai Soal #1!',
    safetyRuleEn:
      'Switch to the "13 Practice Exercises" tab above to launch Exercise #1!',
  },
]

export const LIGHTING_GLOSSARY: GlossaryItem[] = [
  {
    id: 'phase-line',
    category: 'basics',
    symbol: 'L1 / R',
    termId: 'Fasa / Line (Kabel Api)',
    termEn: 'Phase / Line (Live Conductor)',
    definitionId:
      'Penghantar bertegangan aktif (230V AC di Indonesia/IEC) yang mengalirkan energi listrik dari sumber PLN menuju beban.',
    definitionEn:
      'Active energized conductor (230V AC in IEC/PUIL) supplying electrical energy from the mains to loads.',
    realWorldId:
      'Warna standar PUIL: Merah, Cokelat, atau Hitam. Selalu lewatkan MCB dan Saklar pada jalur ini.',
    realWorldEn:
      'Standard IEC/PUIL colors: Red, Brown, or Black. Always place MCBs and switches on this conductor.',
  },
  {
    id: 'neutral',
    category: 'basics',
    symbol: 'N',
    termId: 'Netral (Kabel Nol)',
    termEn: 'Neutral Conductor',
    definitionId:
      'Penghantar balik arus dari beban kembali ke sumber transformator PLN dengan potensial mendekati 0V terhadap tanah.',
    definitionEn:
      'Current return path from loads back to the utility transformer neutral, near 0V relative to earth.',
    realWorldId:
      'Warna wajib Biru. Jika kabel Netral terputus (open neutral), lampu tidak akan menyala walau Fasa 230V masuk.',
    realWorldEn:
      'Mandatory Blue insulation. If Neutral is open/disconnected, lamps stay off even when 230V Phase is present.',
  },
  {
    id: 'earth-pe',
    category: 'basics',
    symbol: 'PE / ⏚',
    termId: 'Ground / Pembumian (PE)',
    termEn: 'Protective Earth (PE / Ground)',
    definitionId:
      'Penghantar pengaman yang terhubung langsung ke elektroda tanah untuk membuang arus bocor dari bodi logam alat listrik.',
    definitionEn:
      'Safety conductor bonded to earth electrodes to safely drain leakage current from exposed metal enclosures.',
    realWorldId:
      'Warna wajib Hijau-Kuning. Wajib dipasang pada terminal tengah stop kontak (Type F/Schuko) dan panel logam.',
    realWorldEn:
      'Mandatory Green-Yellow stripes. Required on socket earth clips and metallic panel enclosures.',
  },
  {
    id: 'short-circuit',
    category: 'basics',
    symbol: 'I_sc',
    termId: 'Korsleting (Hubung Singkat)',
    termEn: 'Short Circuit',
    definitionId:
      'Bertemunya penghantar Fasa langsung dengan Netral atau Ground tanpa melewati beban, menghasilkan lonjakan arus ekstrem dan percikan api.',
    definitionEn:
      'Direct low-resistance contact between Phase and Neutral/Earth without a load, causing extreme current surge and arc flash.',
    realWorldId:
      'MCB dirancang memutus (trip) dalam milidetik saat terjadi korsleting untuk mencegah kebakaran kabel.',
    realWorldEn:
      'MCBs trip magnetically in milliseconds during a short circuit to prevent cable fires.',
  },
  {
    id: 'open-circuit',
    category: 'basics',
    symbol: 'O/C',
    termId: 'Rangkaian Terbuka (Open Circuit)',
    termEn: 'Open Circuit',
    definitionId:
      'Jalur aliran listrik terputus (saklar OFF, kabel lepas, atau Netral belum tersambung) sehingga arus tidak dapat mengalir (0 A).',
    definitionEn:
      'An interrupted electrical path (switch OFF, loose wire, or open Neutral) preventing current flow (0 A).',
    realWorldId:
      'Penyebab paling umum lampu tidak menyala saat praktik pemula: kabel Netral lupa dihubungkan atau saklar masih OFF.',
    realWorldEn:
      'Most common reason a lamp stays dark in beginner labs: forgotten Neutral return wire or switch still OFF.',
  },
  {
    id: 'watt-amp',
    category: 'basics',
    symbol: 'P = V × I',
    termId: 'Daya (Watt) & Arus (Ampere)',
    termEn: 'Power (Watts) & Current (Amps)',
    definitionId:
      'Hubungan dasar daya listrik: Daya (W) = Tegangan (V) × Arus (A). Makin besar total Watt lampu/alat, makin besar arus yang lewat MCB.',
    definitionEn:
      'Fundamental power formula: Power (W) = Voltage (V) × Current (A). Higher total load wattage draws higher current through the MCB.',
    realWorldId:
      'Contoh: MCB 6A pada 230V mampu menahan beban maksimal sekitar 6 × 230 = 1.380 Watt (MCB 10A ≈ 2.300 Watt).',
    realWorldEn:
      'Example: A 6A MCB at 230V supports up to ~1,380 W (10A MCB ≈ 2,300 W).',
  },
  {
    id: 'mcb',
    category: 'protection',
    symbol: 'MCB C6/C10',
    termId: 'MCB (Miniature Circuit Breaker)',
    termEn: 'MCB (Miniature Circuit Breaker)',
    definitionId:
      'Saklar pemutus otomatis yang melindungi kabel instalasi dari beban lebih (thermal) dan korsleting (magnetik).',
    definitionEn:
      'Automatic circuit breaker protecting wiring against thermal overload and magnetic short-circuit faults.',
    realWorldId:
      'Dipasang di awal jalur Fasa setelah kWh meter. Umumnya C6 (6A) untuk lampu dan C10/C16 untuk stop kontak.',
    realWorldEn:
      'Installed at the start of each Phase group. Typically C6 (6A) for lighting and C10/C16 for sockets.',
  },
  {
    id: 'elcb',
    category: 'protection',
    symbol: 'RCCB 30mA',
    termId: 'ELCB / RCCB 30mA (Anti-Setrum)',
    termEn: 'ELCB / RCCB 30mA (Residual Current Device)',
    definitionId:
      'Gawai proteksi arus sisa yang mendeteksi selisih arus antara Fasa dan Netral (≥30mA) lalu memutus listrik sebelum fatal bagi manusia.',
    definitionEn:
      'Residual current device that detects Phase–Neutral current imbalance (≥30mA) and trips rapidly to prevent electrocution.',
    realWorldId:
      'Sangat disarankan untuk kamar mandi, dapur, taman outdoor, dan stop kontak rumah tangga. Memiliki tombol "T" (Test) bulanan.',
    realWorldEn:
      'Essential for bathrooms, kitchens, outdoor gardens, and household sockets. Includes a monthly "T" (Test) button.',
  },
  {
    id: 'phb',
    category: 'protection',
    symbol: 'PHB / DB',
    termId: 'PHB (Panel Hubung Bagi / Box MCB)',
    termEn: 'Distribution Board (Panel / Consumer Unit)',
    definitionId:
      'Kotak panel pusat yang membagi suplai listrik utama menjadi beberapa grup MCB terpisah lengkap dengan busbar Netral dan PE.',
    definitionEn:
      'Central enclosure splitting mains supply into separate protected MCB circuits with dedicated Neutral and Earth busbars.',
    realWorldId:
      'Memisahkan grup lampu dan stop kontak di PHB membuat perawatan lebih aman dan gangguan tidak mematikan seluruh rumah.',
    realWorldEn:
      'Splitting lighting and socket groups in the distribution board isolates faults and simplifies maintenance.',
  },
  {
    id: 'switch-single',
    category: 'switches',
    symbol: 'S1 (SPST)',
    termId: 'Saklar Tunggal (1-Gang)',
    termEn: 'Single-Pole Switch (1-Gang SPST)',
    definitionId:
      'Saklar 1 tombol dengan 2 terminal (COM & OUT) untuk menyalakan/mematikan 1 titik lampu atau 1 grup lampu sekaligus.',
    definitionEn:
      '1-rocker switch with 2 terminals (COM & OUT) controlling one lamp or one lighting group.',
    realWorldId:
      'Dipasang di dekat pintu kamar tidur atau kamar mandi, selalu memutus jalur Fasa (L).',
    realWorldEn:
      'Mounted near bedroom or bathroom doors, always interrupting the live Phase (L) wire.',
  },
  {
    id: 'switch-series',
    category: 'switches',
    symbol: 'S2 (2-Gang)',
    termId: 'Saklar Seri (Ganda / 2-Gang)',
    termEn: 'Double / Series Switch (2-Gang)',
    definitionId:
      'Dua saklar independen dalam satu bingkai dengan 1 input Fasa bersama (COM) dan 2 keluaran terpisah (OUT1 & OUT2).',
    definitionEn:
      'Two independent switches in one plate sharing a common Phase feed (COM) with two outputs (OUT1 & OUT2).',
    realWorldId:
      'Cocok untuk ruang tamu + teras, atau 2 zona lampu dalam satu ruangan besar.',
    realWorldEn:
      'Ideal for living room + porch, or two lighting zones inside one room.',
  },
  {
    id: 'switch-hotel',
    category: 'switches',
    symbol: 'SPDT (2-Way)',
    termId: 'Saklar Tukar / Hotel (2 Arah)',
    termEn: 'Two-Way (Hotel / Staircase) Switch',
    definitionId:
      'Saklar 3 terminal (COM, T1, T2) yang dipasang berpasangan agar 1 lampu dapat dinyalakan/dimatikan dari 2 lokasi berbeda.',
    definitionEn:
      '3-terminal switch (COM, T1, T2) wired in pairs so one lamp can be toggled from two separate locations.',
    realWorldId:
      'Wajib di tangga lantai 1–2, lorong panjang, atau pintu kamar tidur dan samping tempat tidur.',
    realWorldEn:
      'Standard for bottom/top of stairs, long hallways, or bedroom door + bedside control.',
  },
  {
    id: 'switch-cross',
    category: 'switches',
    symbol: '4-Pin (3-Way)',
    termId: 'Saklar Silang (Intermediate)',
    termEn: 'Intermediate (Cross) Switch',
    definitionId:
      'Saklar 4 terminal (A1, A2, B1, B2) yang disisipkan di antara 2 saklar hotel untuk mengendalikan 1 lampu dari 3 lokasi atau lebih.',
    definitionEn:
      '4-terminal crossover switch placed between two 2-way switches to control one lamp from 3 or more locations.',
    realWorldId:
      'Digunakan pada koridor panjang hotel, gedung bertingkat, atau ruangan dengan 3 pintu akses.',
    realWorldEn:
      'Used in long hotel corridors, multi-story stairwells, or rooms with 3 entrances.',
  },
  {
    id: 'switch-dimmer',
    category: 'switches',
    symbol: 'TRIAC / DIM',
    termId: 'Saklar Dimmer (Pengatur Terang)',
    termEn: 'Rotary Dimmer Switch',
    definitionId:
      'Saklar elektronik pengatur intensitas cahaya lampu (0%–100%) dengan memotong sudut fasa tegangan AC.',
    definitionEn:
      'Electronic switch controlling lamp brightness (0%–100%) via AC phase-angle modulation.',
    realWorldId:
      'Sering dipakai di ruang makan, ruang santai, atau kamar tidur dengan lampu LED dimmable.',
    realWorldEn:
      'Popular in dining rooms, lounges, and bedrooms paired with dimmable LED lamps.',
  },
  {
    id: 'ldr-sensor',
    category: 'switches',
    symbol: 'LDR (Lux)',
    termId: 'Sensor Cahaya (LDR / Photocell)',
    termEn: 'LDR Photocell Light Sensor',
    definitionId:
      'Saklar otomatis berbasis intensitas cahaya lingkungan: menutup kontak (ON) saat gelap/malam dan membuka (OFF) saat terang/siang.',
    definitionEn:
      'Automatic dusk-to-dawn switch that closes its load output at night and opens during daylight.',
    realWorldId:
      'Memerlukan 3 kabel: Fasa masuk (L), Netral (N) untuk rangkaian sensornya, dan keluaran ke lampu (LOAD).',
    realWorldEn:
      'Requires 3 wires: live Phase (L), Neutral (N) to power its electronics, and switched output (LOAD).',
  },
  {
    id: 'pir-sensor',
    category: 'switches',
    symbol: 'PIR (120°)',
    termId: 'Sensor Gerak (PIR Motion)',
    termEn: 'PIR Motion Sensor Switch',
    definitionId:
      'Sensor inframerah pasif yang otomatis menyalakan lampu ketika mendeteksi pergerakan panas tubuh manusia.',
    definitionEn:
      'Passive infrared sensor that automatically switches lighting ON upon detecting human movement.',
    realWorldId:
      'Hemat listrik untuk garasi, toilet umum, tangga darurat, dan gudang.',
    realWorldEn:
      'Saves energy in garages, restrooms, stairwells, and storage rooms.',
  },
  {
    id: 'socket-outlet',
    category: 'loads',
    symbol: 'X1 (16A PE)',
    termId: 'Stop Kontak (Kotak Kontak)',
    termEn: 'Wall Socket Outlet (Receptacle)',
    definitionId:
      'Terminal colokan daya 230V untuk peralatan portabel (charger, TV, kulkas). Diambil langsung dari MCB (tidak lewat saklar lampu).',
    definitionEn:
      '230V power outlet for plug-in appliances (chargers, TVs, fridges). Fed directly from an MCB, independent of lighting switches.',
    realWorldId:
      'Wajib memiliki 3 sambungan lengkap: Fasa (L), Netral (N), dan Ground (PE) pada klip logam samping/tengah.',
    realWorldEn:
      'Must have all 3 wires connected: Phase (L), Neutral (N), and Earth (PE).',
  },
  {
    id: 'junction-box',
    category: 'loads',
    symbol: 'T-Doos / JB',
    termId: 'Kotak Sambung (T-Doos / Junction Box)',
    termEn: 'Junction Box (Terminal Enclosure)',
    definitionId:
      'Kotak pelindung tempat percabangan/penyambungan kabel di plafon atau dinding menggunakan terminal blok atau konektor Wago.',
    definitionEn:
      'Protective box housing cable branches and splices in walls or ceilings using terminal blocks or Wago connectors.',
    realWorldId:
      'Sesuai PUIL, tidak boleh ada sambungan kabel di dalam pipa conduit — semua percabangan wajib di dalam kotak sambung.',
    realWorldEn:
      'Per IEC/PUIL codes, splices are forbidden inside conduit pipes — all branches must sit inside accessible junction boxes.',
  },
  {
    id: 'bell-pushbutton',
    category: 'loads',
    symbol: 'PB / Bell',
    termId: 'Tombol Bel (Momentary) & Bel Pintu',
    termEn: 'Momentary Bell Push-Button & Chime',
    definitionId:
      'Saklar tekan pegas (NO) yang hanya menutup saat ditekan dan langsung memutus kembali saat dilepas, dipasangkan dengan bel listrik.',
    definitionEn:
      'Spring-return normally-open (NO) push switch that closes only while pressed, paired with an electric door chime.',
    realWorldId:
      'Cara penyambungannya sama persis dengan saklar tunggal + lampu: Fasa › Tombol Bel › Bel › Netral.',
    realWorldEn:
      'Wired identically to a single switch + lamp: Phase › Bell Push › Door Chime › Neutral.',
  },
  {
    id: 'testpen',
    category: 'instruments',
    symbol: '⚡ 230V',
    termId: 'Testpen (Phase Tester)',
    termEn: 'Voltage Tester Pen (Testpen)',
    definitionId:
      'Alat cek cepat berbentuk obeng berlampu neon/LED untuk membedakan kabel Fasa bertegangan (menyala) dan Netral/Ground (mati).',
    definitionEn:
      'Screwdriver-style neon/LED tester used to quickly identify live Phase terminals (glows) vs Neutral/Earth (dark).',
    realWorldId:
      'Penting: Testpen hanya mendeteksi adanya Fasa, tidak bisa mengukur tegangan akurat atau mendeteksi kabel Netral putus sendirian.',
    realWorldEn:
      'Note: A testpen only detects live Phase presence; use a multimeter to verify exact voltage and Neutral return.',
  },
  {
    id: 'multimeter',
    category: 'instruments',
    symbol: 'V~ / Ω',
    termId: 'AVO Meter / Multimeter Digital',
    termEn: 'Digital Multimeter (AVO Meter)',
    definitionId:
      'Alat ukur serbaguna 2 probe untuk mengukur Arus (Ampere), Tegangan (Volt AC/DC), dan Hambatan/Kontinuitas (Ohm + Beep).',
    definitionEn:
      '2-probe instrument measuring Current (Amps), Voltage (AC/DC Volts), and Resistance/Continuity (Ohms + Beep).',
    realWorldId:
      'Di FuseRay, aktifkan AVO lalu klik 2 pin: L–N menunjukkan 230V AC, sedangkan jalur kabel tersambung menunjukkan 0.2 Ω BEEP.',
    realWorldEn:
      'In FuseRay, enable AVO and probe any 2 pins: L–N reads 230V AC, while continuous wire paths read 0.2 Ω BEEP.',
  },
  {
    id: 'puil-iec',
    category: 'instruments',
    symbol: 'PUIL / IEC',
    termId: 'Standar PUIL 2011/2020 & IEC 60364',
    termEn: 'IEC 60364 & PUIL Electrical Code',
    definitionId:
      'Standar keselamatan instalasi listrik bangunan di Indonesia (PUIL) yang selaras dengan standar internasional IEC 60364.',
    definitionEn:
      'International building wiring safety standard (IEC 60364) and its Indonesian national adoption (PUIL).',
    realWorldId:
      'Mengatur warna kabel, kewajiban MCB & Ground PE, pemisahan grup beban, hingga batas arus bocor ELCB 30mA.',
    realWorldEn:
      'Governs conductor color codes, MCB & PE grounding mandates, circuit splitting, and 30mA RCD protection.',
  },
]
