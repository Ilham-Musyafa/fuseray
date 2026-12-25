import type { ExerciseMeta, Locale, WireSpec } from '../types/circuit'

export const WIRE_SPECS: WireSpec[] = [
  {
    id: 'L1',
    labelEn: 'Phase / Line (L1)',
    labelId: 'Fase / Line (L1)',
    iecCode: 'IEC Brown · 230V AC',
    colorHex: '#D97706',
    availableInLighting: true,
  },
  {
    id: 'N',
    labelEn: 'Neutral (N)',
    labelId: 'Netral (N)',
    iecCode: 'IEC Blue · 0V Return',
    colorHex: '#38BDF8',
    availableInLighting: true,
  },
  {
    id: 'PE',
    labelEn: 'Protective Earth (PE)',
    labelId: 'Ground / Pembumian (PE)',
    iecCode: 'IEC Green-Yellow · Ground',
    colorHex: '#84CC16',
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
    id: 'motor-dol',
    moduleId: 'motor3p',
    level: 4,
    titleEn: '3-Phase Motor DOL Starter',
    titleId: 'Kontrol Motor 3-Phase (DOL Starter)',
    summaryEn:
      'MCB 1P/3P, Stop NC, Start NO, Contactor coil A1-A2, self-holding 13-14, and TOR 95-96.',
    summaryId:
      'MCB 1P/3P, PB Stop NC, Start NO, koil kontaktor A1-A2, pengunci 13-14, dan TOR 95-96.',
    standardRef: 'IEC 60947-4-1',
    ready: false,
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
    workbenchReadyBadge: 'PR #1 Shell · Board Engine Next',
    workbenchPlaceholderTitle: 'SVG Pin-to-Pin Wiring Canvas Ready',
    workbenchPlaceholderBody:
      'This studio workbench hosts the interactive IEC/PUIL electrical panel, real-time short-circuit MCB trip simulation, and live current-flow animation.',
    mcbLabel: 'Main MCB 10A',
    mcbOn: 'ENERGIZED',
    mcbOff: 'ISOLATED',
    mentorHeading: '3-Agent AI Mentor',
    mentorSubtitle: 'Netlist-grounded safety & fault pipeline',
    tabInspector: 'Inspector',
    tabTroubleshooter: 'Troubleshooter',
    tabCoach: 'Lab Coach',
    tabTrace: 'Trace',
    agent1Title: '1. Safety & Netlist Inspector',
    agent1Desc:
      'Validates JSON wire netlist against IEC/PUIL polarity, grounding (PE), and short-circuit rules.',
    agent2Title: '2. Fault Troubleshooter (Adaption)',
    agent2Desc:
      'Pinpoints root causes and outputs pin-by-pin repair steps highlighted directly on the SVG board.',
    agent3Title: '3. Lab Coach',
    agent3Desc:
      'Explains clicked terminals and recommends the next vocational wiring challenge.',
    traceNote:
      'Multi-agent handoff trace (Inspector → Troubleshooter → Lab Coach) will stream live latency & JSON payloads here.',
    footerStatus: 'Offline-ready PWA · Built for ForgeHacks Dec 2026',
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
    workbenchReadyBadge: 'PR #1 Fondasi · Engine di PR #2',
    workbenchPlaceholderTitle: 'Kanvas Wiring SVG Pin-ke-Pin Siap',
    workbenchPlaceholderBody:
      'Area kerja ini akan memuat panel instalasi listrik interaktif standar PUIL, simulasi MCB trip otomatis saat korsleting, dan animasi aliran arus real-time.',
    mcbLabel: 'MCB Utama 10A',
    mcbOn: 'BERTEGANGAN',
    mcbOff: 'TERPUTUS',
    mentorHeading: 'Mentor AI 3-Agent',
    mentorSubtitle: 'Analisis keselamatan & gangguan berbasis JSON netlist',
    tabInspector: 'Inspektor',
    tabTroubleshooter: 'Troubleshooter',
    tabCoach: 'Pelatih Lab',
    tabTrace: 'Trace',
    agent1Title: '1. Safety & Netlist Inspector',
    agent1Desc:
      'Memvalidasi JSON netlist kabel terhadap standar PUIL: polaritas fase, grounding PE, dan korsleting.',
    agent2Title: '2. Fault Troubleshooter (Adaption)',
    agent2Desc:
      'Menjelaskan akar masalah dan langkah perbaikan pin-per-pin yang langsung disorot di papan SVG.',
    agent3Title: '3. Lab Coach',
    agent3Desc:
      'Menjelaskan fungsi terminal yang diklik serta memberi tantangan praktik SMK berikutnya.',
    traceNote:
      'Jejak koordinasi multi-agent (Inspector → Troubleshooter → Lab Coach) akan menampilkan latensi & JSON handoff secara langsung.',
    footerStatus: 'PWA Siap Offline · Dibangun untuk ForgeHacks Des 2026',
  },
}
