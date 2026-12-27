import type { ExerciseMeta, Locale, WireSpec } from '../types/circuit'

export const WIRE_SPECS: WireSpec[] = [
  {
    id: 'L1',
    labelEn: 'Phase (L1)',
    labelId: 'Fase (L1)',
    iecCode: 'Red · 230V / 400V R',
    colorHex: '#DC2626',
    availableInLighting: true,
  },
  {
    id: 'L2',
    labelEn: 'Phase S (L2)',
    labelId: 'Fase S (L2)',
    iecCode: 'Brown · 400V 3Φ S',
    colorHex: '#92400E',
    availableInLighting: false,
  },
  {
    id: 'L3',
    labelEn: 'Phase T (L3)',
    labelId: 'Fase T (L3)',
    iecCode: 'Black · 400V 3Φ T',
    colorHex: '#1E293B',
    availableInLighting: false,
  },
  {
    id: 'N',
    labelEn: 'Neutral (N)',
    labelId: 'Netral (N)',
    iecCode: 'IEC Blue · 0V Return',
    colorHex: '#0284C7',
    availableInLighting: true,
  },
  {
    id: 'PE',
    labelEn: 'Ground (PE)',
    labelId: 'Ground (PE)',
    iecCode: 'IEC Green-Yellow · Ground',
    colorHex: '#16A34A',
    stripeHex: '#FACC15',
    availableInLighting: true,
  },
]

export const EXERCISES: ExerciseMeta[] = [
  {
    id: 'lighting-single',
    moduleId: 'lighting',
    level: 1,
    titleEn: 'Single-Pole Switch + Lamp & Socket',
    titleId: 'Saklar Tunggal + Lampu & Stop Kontak',
    summaryEn:
      'Wire 230V supply through MCB so the switch interrupts Phase (L1) only, with grounded socket.',
    summaryId:
      'Rangkai suplai 230V lewat MCB agar saklar memutus Fase (L1), lengkap dengan stop kontak ber-grounding.',
    standardRef: 'IEC 60364 / PUIL 2011 §530',
    ready: true,
  },
  {
    id: 'lighting-series',
    moduleId: 'lighting',
    level: 2,
    titleEn: 'Dual-Gang Series Switch + 2 Lamps',
    titleId: 'Saklar Seri (2 Gang) + 2 Lampu',
    summaryEn:
      'Branch a single MCB phase feed into a 2-gang switch controlling two independent ceiling lamps.',
    summaryId:
      'Cabangkan satu jalur fase MCB ke saklar seri untuk mengontrol dua lampu ruangan secara terpisah.',
    standardRef: 'IEC 60364 / PUIL 2011 §559',
    ready: true,
  },
  {
    id: 'lighting-hotel',
    moduleId: 'lighting',
    level: 3,
    titleEn: 'Two-Way (Hotel) Staircase Switch',
    titleId: 'Saklar Tukar (Hotel / Tangga)',
    summaryEn:
      'Control one corridor lamp from two SPDT switches using properly routed traveler wires.',
    summaryId:
      'Kontrol satu lampu koridor dari dua saklar tukar (SPDT) menggunakan jalur kabel traveler.',
    standardRef: 'IEC 60364 / PUIL 2011 §536',
    ready: true,
  },
  {
    id: 'lighting-intermediate',
    moduleId: 'lighting',
    level: 4,
    titleEn: '3-Way Cross (Intermediate) Switch',
    titleId: 'Saklar Silang (3 Titik Kendali)',
    summaryEn:
      'Control one hallway lamp from three locations using two SPDT switches and a 4-pin intermediate cross switch.',
    summaryId:
      'Kontrol satu lampu lorong dari tiga titik memakai dua saklar tukar dan satu saklar silang 4-pin.',
    standardRef: 'IEC 60364 / PUIL 2011 §536',
    ready: true,
  },
  {
    id: 'lighting-dual-group',
    moduleId: 'lighting',
    level: 5,
    titleEn: 'Dual-Group Panel (6A Lighting + 10A Socket)',
    titleId: 'Panel 2 Grup MCB (6A Lampu + 10A Stop Kontak)',
    summaryEn:
      'Separate lighting (MCB 6A) and power outlet (MCB 10A) circuits per PUIL residential panel standards.',
    summaryId:
      'Pisahkan grup penerangan (MCB 6A) dan grup stop kontak (MCB 10A) sesuai standar panel rumah PUIL.',
    standardRef: 'IEC 60364 / PUIL 2011 §314',
    ready: true,
  },
  {
    id: 'lighting-sandbox',
    moduleId: 'lighting',
    level: 6,
    titleEn: 'Custom Panel Sandbox (Free Build)',
    titleId: 'Mode Sandbox (Bangun & Geser Panel Bebas)',
    summaryEn:
      'Add switches, lamps, sockets, or extra MCBs, drag them freely on the DIN rails, and wire your own circuit.',
    summaryId:
      'Tambah saklar, lampu, stop kontak, atau MCB sesuka hati, geser posisinya di rel DIN, dan rangkai kabel bebas.',
    standardRef: 'Custom Sandbox',
    ready: true,
  },
  {
    id: 'lighting-elcb',
    moduleId: 'lighting',
    level: 7,
    titleEn: 'ELCB / RCCB 30mA Shock Protection Panel',
    titleId: 'Panel Proteksi ELCB / RCCB 30mA Anti-Setrum',
    summaryEn:
      'Route Phase and Neutral through a 30mA Earth Leakage Circuit Breaker before MCB and grounded socket.',
    summaryId:
      'Lewatkan Fase dan Netral melalui ELCB 30mA sebelum MCB dan stop kontak untuk proteksi kesetrum.',
    standardRef: 'IEC 61008 / PUIL §411',
    ready: true,
  },
  {
    id: 'lighting-ldr',
    moduleId: 'lighting',
    level: 8,
    titleEn: 'Auto Garden Lamp (LDR Photoswitch)',
    titleId: 'Lampu Taman Otomatis (Sensor Cahaya LDR)',
    summaryEn:
      'Wire a dusk-to-dawn LDR photoswitch sensor so the garden lamp switches ON automatically at night.',
    summaryId:
      'Rangkai sensor cahaya LDR (photoswitch) agar lampu taman menyala otomatis saat malam hari.',
    standardRef: 'IEC 60669-2-1',
    ready: true,
  },
  {
    id: 'motor-phb-3p',
    moduleId: 'motor3p',
    level: 1,
    titleEn: '3-Phase Distribution Panel (R–N / S–N / T–N)',
    titleId: 'Panel PHB 3-Phase ke 1-Phase (Bagi Beban R–S–T)',
    summaryEn:
      'Beginner 3-phase bridge: split 400V/230V R-S-T supply via MCB 3P into 3 balanced 1-phase branch groups (R, S, T).',
    summaryId:
      'Jembatan pemula 3-phase: bagi suplai R-S-T 400V/230V lewat MCB 3P ke 3 grup MCB 1-phase secara seimbang.',
    standardRef: 'IEC 60364 / PUIL §314',
    ready: true,
  },
  {
    id: 'motor-dol',
    moduleId: 'motor3p',
    level: 2,
    titleEn: '3-Phase Motor DOL Starter (400V R-S-T)',
    titleId: 'Kontrol Motor 3-Phase DOL Starter (400V R-S-T)',
    summaryEn:
      '400V 3-Phase R-S-T power circuit via MCB 3P & Contactor 1-2/3-4/5-6 to Motor U1-V1-W1-PE, with 230V TOR 95-96 & 13-14 self-holding control.',
    summaryId:
      'Rangkaian daya 3-Phase 400V R-S-T lewat MCB 3P & Kontaktor 1-2/3-4/5-6 ke Motor U1-V1-W1-PE, plus kontrol 230V TOR 95-96 & pengunci 13-14.',
    standardRef: 'IEC 60947-4-1',
    ready: true,
  },
  {
    id: 'motor-fwd-rev',
    moduleId: 'motor3p',
    level: 3,
    titleEn: '3-Phase Motor Forward–Reverse (400V Interlock)',
    titleId: 'Kontrol Motor 3-Phase Forward–Reverse (Interlock 400V)',
    summaryEn:
      'Swap L1 ↔ L3 via dual 3-phase contactors (KM1 CW / KM2 CCW) protected by 21–22 NC electrical cross-interlock against 400V phase shorts.',
    summaryId:
      'Tukar fasa L1 ↔ L3 lewat dua kontaktor 3-phase (KM1 Maju / KM2 Mundur) dengan pengaman interlock elektrik NC 21–22 anti korsleting 400V.',
    standardRef: 'IEC 60947-4-1',
    ready: true,
  },
]

export interface Translations {
  tagline: string
  standardBadge: string
  modulesHeading: string
  moduleLighting: string
  moduleMotor: string
  comingSoon: string
  wirePaletteHeading: string
  wirePaletteHint: string
  presetsHeading: string
  presetCorrect: string
  presetShort: string
  presetNeutralSwitch: string
  workbenchTitle: string
  workbenchReadyBadge: string
  workbenchPlaceholderTitle: string
  workbenchPlaceholderBody: string
  mcbLabel: string
  mcbOn: string
  mcbOff: string
  mentorHeading: string
  mentorSubtitle: string
  tabInspector: string
  tabTroubleshooter: string
  tabCoach: string
  tabTrace: string
  agent1Title: string
  agent1Desc: string
  agent2Title: string
  agent2Desc: string
  agent3Title: string
  agent3Desc: string
  traceNote: string
  footerStatus: string
  clearWires: string
  wireCountLabel: string
  wiringHint: string
  pendingPinHint: string
  clickWireRemove: string
  coachSelectHint: string
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    tagline: 'Electrical Wiring Lab & 3-Agent AI Mentor',
    standardBadge: 'IEC 60364 / PUIL',
    modulesHeading: 'Practice Modules',
    moduleLighting: 'Module 1 · Lighting Installation',
    moduleMotor: 'Module 2 · 3-Phase Motor DOL',
    comingSoon: 'Next Module',
    wirePaletteHeading: 'IEC / PUIL Conductors',
    wirePaletteHint: 'Select conductor type before connecting pins',
    presetsHeading: 'Quick Judge Presets',
    presetCorrect: 'Load Correct Circuit',
    presetShort: 'Load Short-Circuit Fault',
    presetNeutralSwitch: 'Load Neutral-Switch Violation',
    workbenchTitle: 'Interactive Wiring Board',
    workbenchReadyBadge: '2.5D IEC Panel',
    workbenchPlaceholderTitle: 'SVG Pin-to-Pin Wiring Canvas Ready',
    workbenchPlaceholderBody:
      'Click any brass terminal screw to start a conductor, then click a destination terminal. Click any wire to remove it.',
    mcbLabel: 'Main MCB 10A',
    mcbOn: 'ENERGIZED',
    mcbOff: 'ISOLATED',
    mentorHeading: '3-Agent AI Mentor',
    mentorSubtitle: 'Netlist-grounded safety & fault pipeline',
    tabInspector: 'Inspector',
    tabTroubleshooter: 'Fault Fix',
    tabCoach: 'Coach',
    tabTrace: 'Trace',
    agent1Title: '1. Safety & Netlist Inspector',
    agent1Desc:
      'Validates JSON wire netlist against IEC/PUIL polarity, grounding (PE), and short-circuit rules.',
    agent2Title: '2. Fault Troubleshooter (Adaption)',
    agent2Desc:
      'Pinpoints root causes and outputs pin-by-pin repair steps highlighted directly on the SVG board.',
    agent3Title: '3. Lab Coach',
    agent3Desc:
      'Click any 2.5D component on the board to inspect its terminal functions and IEC/PUIL rules.',
    traceNote:
      'Multi-agent handoff trace (Inspector → Troubleshooter → Lab Coach) will stream live latency & JSON payloads here.',
    footerStatus: 'Offline-ready PWA · Built for ForgeHacks Dec 2026',
    clearWires: 'Reset Wires',
    wireCountLabel: 'Wires',
    wiringHint: 'Click a terminal pin to start wiring · Click any wire to inspect or edit · Click switch/MCB to toggle',
    pendingPinHint: 'Select destination terminal (or press Esc / click same pin to cancel)',
    clickWireRemove: 'Click wire to disconnect',
    coachSelectHint: 'Tip: Click any component body on the 2.5D board to inspect how it works.',
  },
  id: {
    tagline: 'Lab Instalasi Listrik & Mentor AI 3-Agent',
    standardBadge: 'PUIL / IEC 60364',
    modulesHeading: 'Modul Praktikum',
    moduleLighting: 'Modul 1 · Instalasi Penerangan',
    moduleMotor: 'Modul 2 · Kontrol Motor 3-Phase',
    comingSoon: 'Tahap Berikutnya',
    wirePaletteHeading: 'Standar Warna Kabel PUIL',
    wirePaletteHint: 'Pilih jenis kabel sebelum menyambung pin',
    presetsHeading: 'Preset Cepat Juri',
    presetCorrect: 'Muat Rangkaian Benar',
    presetShort: 'Muat Contoh Korsleting',
    presetNeutralSwitch: 'Muat Salah Polaritas (Saklar di Netral)',
    workbenchTitle: 'Papan Wiring Interaktif',
    workbenchReadyBadge: 'Panel 2.5D PUIL',
    workbenchPlaceholderTitle: 'Kanvas Wiring SVG Pin-ke-Pin Siap',
    workbenchPlaceholderBody:
      'Klik baut terminal kuningan untuk memulai kabel, lalu klik terminal tujuan. Klik kabel untuk melepasnya.',
    mcbLabel: 'MCB Utama 10A',
    mcbOn: 'BERTEGANGAN',
    mcbOff: 'TERPUTUS',
    mentorHeading: 'Mentor AI 3-Agent',
    mentorSubtitle: 'Analisis keselamatan & gangguan berbasis JSON netlist',
    tabInspector: 'Inspektor',
    tabTroubleshooter: 'Perbaikan',
    tabCoach: 'Pelatih',
    tabTrace: 'Trace',
    agent1Title: '1. Safety & Netlist Inspector',
    agent1Desc:
      'Memvalidasi JSON netlist kabel terhadap standar PUIL: polaritas fase, grounding PE, dan korsleting.',
    agent2Title: '2. Fault Troubleshooter (Adaption)',
    agent2Desc:
      'Menjelaskan akar masalah dan langkah perbaikan pin-per-pin yang langsung disorot di papan SVG.',
    agent3Title: '3. Lab Coach',
    agent3Desc:
      'Klik komponen 2.5D mana saja di papan untuk melihat fungsi terminal dan aturan PUIL-nya.',
    traceNote:
      'Jejak koordinasi multi-agent (Inspector → Troubleshooter → Lab Coach) akan menampilkan latensi & JSON handoff secara langsung.',
    footerStatus: 'PWA Siap Offline · Dibangun untuk ForgeHacks Des 2026',
    clearWires: 'Reset Kabel',
    wireCountLabel: 'Kabel',
    wiringHint: 'Klik pin terminal untuk tarik kabel · Klik kabel untuk inspeksi/edit · Klik saklar/MCB untuk ubah posisi',
    pendingPinHint: 'Klik terminal tujuan (atau tekan Esc / klik pin sama untuk batal)',
    clickWireRemove: 'Klik kabel untuk melepas',
    coachSelectHint: 'Tips: Klik bodi komponen di papan 2.5D untuk melihat penjelasan teknisnya.',
  },
}
