import type { BoardComponentDef, ExerciseId, ExerciseLayout } from '../types/circuit'

const SUPPLY_BLOCK: BoardComponentDef = {
  id: 'pln',
  kind: 'supply',
  tag: 'PLN 230V',
  labelEn: 'AC Supply (L / N / PE)',
  labelId: 'Sumber PLN (L / N / PE)',
  x: 56,
  y: 78,
  width: 156,
  height: 146,
  pins: [
    { id: 'L', label: 'L1', dx: 36, dy: 130, role: 'phase' },
    { id: 'N', label: 'N', dx: 78, dy: 130, role: 'neutral' },
    { id: 'PE', label: 'PE', dx: 120, dy: 130, role: 'earth' },
  ],
  coachEn:
    '230V AC 50Hz mains terminal block. L1 (Brown) carries live voltage, N (Blue) is the return path, and PE (Green-Yellow) protects metal enclosures and sockets.',
  coachId:
    'Terminal sumber listrik 230V AC 50Hz. L1 (Cokelat) membawa tegangan fase, N (Biru) jalur kembali netral, dan PE (Hijau-Kuning) pengaman pembumian.',
}

const MCB_1P: BoardComponentDef = {
  id: 'mcb1',
  kind: 'mcb',
  tag: 'MCB C10',
  labelEn: '1-Pole Breaker (10A)',
  labelId: 'MCB 1-Phase (10A)',
  x: 280,
  y: 72,
  width: 108,
  height: 158,
  pins: [
    { id: 'IN', label: '1 · IN', dx: 54, dy: 18, role: 'phase' },
    { id: 'OUT', label: '2 · OUT', dx: 54, dy: 142, role: 'phase' },
  ],
  coachEn:
    'Miniature Circuit Breaker (C10). Always wire Phase (L1) through IN (1) → OUT (2). Trips automatically within milliseconds on a short circuit.',
  coachId:
    'MCB 1-Phase C10 sebagai pengaman arus lebih & korsleting. Wajib dipasang di jalur Fase (L1): masuk pin IN (1), keluar pin OUT (2).',
}

export const LIGHTING_LAYOUTS: Record<ExerciseId, ExerciseLayout> = {
  'lighting-single': {
    exerciseId: 'lighting-single',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'sw1',
        kind: 'switch-single',
        tag: 'S1',
        labelEn: 'Single-Pole Switch',
        labelId: 'Saklar Tunggal',
        x: 274,
        y: 332,
        width: 120,
        height: 136,
        pins: [
          { id: 'COM', label: 'COM', dx: 36, dy: 18, role: 'common' },
          { id: 'L1', label: 'OUT', dx: 84, dy: 18, role: 'switched' },
        ],
        coachEn:
          'Single-pole (SPST) lighting switch. Per IEC 60364 / PUIL, it must interrupt Phase (L1) so the lamp socket is dead when turned OFF.',
        coachId:
          'Saklar tunggal (SPST). Sesuai PUIL/IEC, saklar wajib memutus kabel Fase (L1) agar fiting lampu tidak bertegangan saat dimatikan.',
      },
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Ceiling Lamp 1',
        labelId: 'Lampu Plafon 1',
        x: 520,
        y: 76,
        width: 136,
        height: 150,
        pins: [
          { id: 'L', label: 'L', dx: 42, dy: 134, role: 'switched' },
          { id: 'N', label: 'N', dx: 94, dy: 134, role: 'neutral' },
        ],
        coachEn:
          'E27 ceiling lamp fitting. Connect switched Phase to the center contact (L) and Neutral directly to the outer shell terminal (N).',
        coachId:
          'Fiting lampu E27. Sambungkan Fase keluaran saklar ke kontak tengah (L) dan Netral langsung ke terminal ulir (N).',
      },
      {
        id: 'sock1',
        kind: 'socket',
        tag: 'X1',
        labelEn: 'Wall Socket (16A)',
        labelId: 'Stop Kontak (16A)',
        x: 696,
        y: 332,
        width: 146,
        height: 136,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 18, role: 'phase' },
          { id: 'PE', label: 'PE', dx: 73, dy: 18, role: 'earth' },
          { id: 'N', label: 'N', dx: 112, dy: 18, role: 'neutral' },
        ],
        coachEn:
          'Type-F grounded wall outlet. Must receive continuous Phase directly from MCB OUT (bypassing the light switch), Neutral (N), and Protective Earth (PE).',
        coachId:
          'Stop kontak ber-arde. Harus mendapat Fase langsung dari keluaran MCB (tidak lewat saklar lampu), Netral (N), dan Ground (PE).',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'sock1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-series': {
    exerciseId: 'lighting-series',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'sw-ser',
        kind: 'switch-series',
        tag: 'S1 / S2',
        labelEn: 'Dual-Gang Series Switch',
        labelId: 'Saklar Seri (2 Gang)',
        x: 262,
        y: 332,
        width: 148,
        height: 136,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 18, role: 'common' },
          { id: 'L1', label: 'OUT 1', dx: 74, dy: 18, role: 'switched' },
          { id: 'L2', label: 'OUT 2', dx: 114, dy: 18, role: 'switched' },
        ],
        coachEn:
          '2-Gang series switch with shared Phase feed (COM) and two independent switched outputs (OUT 1 → H1, OUT 2 → H2).',
        coachId:
          'Saklar seri 2 tombol dengan satu input Fase bersama (COM) dan dua keluaran terpisah (OUT 1 → H1, OUT 2 → H2).',
      },
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Room Lamp A',
        labelId: 'Lampu Ruang A',
        x: 492,
        y: 76,
        width: 136,
        height: 150,
        pins: [
          { id: 'L', label: 'L', dx: 42, dy: 134, role: 'switched' },
          { id: 'N', label: 'N', dx: 94, dy: 134, role: 'neutral' },
        ],
        coachEn: 'Lamp A controlled by Gang 1 (OUT 1) of the dual-gang switch.',
        coachId: 'Lampu A yang dikontrol oleh tombol 1 (OUT 1) pada saklar seri.',
      },
      {
        id: 'lamp2',
        kind: 'lamp',
        tag: 'H2',
        labelEn: 'Room Lamp B',
        labelId: 'Lampu Ruang B',
        x: 700,
        y: 76,
        width: 136,
        height: 150,
        pins: [
          { id: 'L', label: 'L', dx: 42, dy: 134, role: 'switched' },
          { id: 'N', label: 'N', dx: 94, dy: 134, role: 'neutral' },
        ],
        coachEn: 'Lamp B controlled independently by Gang 2 (OUT 2) of the dual-gang switch.',
        coachId: 'Lampu B yang dikontrol terpisah oleh tombol 2 (OUT 2) pada saklar seri.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-ser', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-ser', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'sw-ser', fromPinId: 'L2', toComponentId: 'lamp2', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp2', toPinId: 'N', wireType: 'N' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-ser', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-ser', fromPinId: 'L1', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
        { fromComponentId: 'sw-ser', fromPinId: 'L2', toComponentId: 'lamp2', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp2', toPinId: 'N', wireType: 'N' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp2', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw-ser', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw-ser', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'sw-ser', fromPinId: 'L2', toComponentId: 'lamp2', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-hotel': {
    exerciseId: 'lighting-hotel',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'sw-h1',
        kind: 'switch-hotel',
        tag: 'S1 (SPDT)',
        labelEn: 'Two-Way Switch A',
        labelId: 'Saklar Tukar A (Bawah)',
        x: 244,
        y: 332,
        width: 146,
        height: 136,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 18, role: 'common' },
          { id: 'T1', label: 'T1', dx: 73, dy: 18, role: 'traveler' },
          { id: 'T2', label: 'T2', dx: 112, dy: 18, role: 'traveler' },
        ],
        coachEn:
          'First SPDT two-way switch. Feed Phase from MCB OUT into COM, then run two traveler wires (T1→T1, T2→T2) to Switch B.',
        coachId:
          'Saklar tukar pertama (SPDT). Sambungkan Fase dari MCB OUT ke COM, lalu tarik 2 kabel traveler (T1→T1, T2→T2) ke Saklar B.',
      },
      {
        id: 'sw-h2',
        kind: 'switch-hotel',
        tag: 'S2 (SPDT)',
        labelEn: 'Two-Way Switch B',
        labelId: 'Saklar Tukar B (Atas)',
        x: 500,
        y: 332,
        width: 146,
        height: 136,
        pins: [
          { id: 'T1', label: 'T1', dx: 34, dy: 18, role: 'traveler' },
          { id: 'T2', label: 'T2', dx: 73, dy: 18, role: 'traveler' },
          { id: 'COM', label: 'COM', dx: 112, dy: 18, role: 'common' },
        ],
        coachEn:
          'Second SPDT two-way switch. Receives travelers T1 & T2 from Switch A; its COM terminal feeds switched Phase to the corridor lamp.',
        coachId:
          'Saklar tukar kedua (SPDT). Menerima traveler T1 & T2 dari Saklar A; terminal COM-nya mengirim Fase ke lampu koridor.',
      },
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Corridor Lamp',
        labelId: 'Lampu Koridor / Tangga',
        x: 696,
        y: 76,
        width: 136,
        height: 150,
        pins: [
          { id: 'L', label: 'L', dx: 42, dy: 134, role: 'switched' },
          { id: 'N', label: 'N', dx: 94, dy: 134, role: 'neutral' },
        ],
        coachEn:
          'Corridor lamp controlled from either Switch A or Switch B. Toggling either switch flips the lamp state.',
        coachId:
          'Lampu koridor yang bisa dinyalakan/dimatikan dari Saklar A maupun Saklar B secara bergantian.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'sw-h2', toPinId: 'T1', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T2', toComponentId: 'sw-h2', toPinId: 'T2', wireType: 'L1' },
        { fromComponentId: 'sw-h2', fromPinId: 'COM', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T2', toComponentId: 'sw-h2', toPinId: 'T2', wireType: 'L1' },
        { fromComponentId: 'sw-h2', fromPinId: 'COM', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'sw-h2', toPinId: 'T1', wireType: 'N' },
        { fromComponentId: 'sw-h1', fromPinId: 'T2', toComponentId: 'sw-h2', toPinId: 'T2', wireType: 'N' },
        { fromComponentId: 'sw-h2', fromPinId: 'COM', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'motor-dol': {
    exerciseId: 'motor-dol',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'tor1',
        kind: 'tor',
        tag: 'F2 · TOR',
        labelEn: 'Thermal Overload (95–96)',
        labelId: 'Thermal Overload Relay (95–96)',
        x: 428,
        y: 72,
        width: 118,
        height: 158,
        pins: [
          { id: '95', label: '95 NC', dx: 34, dy: 142, role: 'phase' },
          { id: '96', label: '96 NC', dx: 84, dy: 142, role: 'switched' },
        ],
        coachEn:
          'Thermal Overload Relay (NC 95–96). Opens the control circuit automatically if motor current exceeds rated thermal limit. Click TEST TRIP to simulate overload.',
        coachId:
          'Thermal Overload Relay (kontak NC 95–96). Memutus rangkaian kontrol otomatis saat motor beban lebih. Klik TEST TRIP untuk simulasi trip.',
      },
      {
        id: 'km1',
        kind: 'contactor',
        tag: 'KM1',
        labelEn: 'Magnetic Contactor',
        labelId: 'Kontaktor Magnet (KM1)',
        x: 584,
        y: 72,
        width: 138,
        height: 158,
        pins: [
          { id: '13', label: '13 NO', dx: 26, dy: 142, role: 'common' },
          { id: '14', label: '14 NO', dx: 60, dy: 142, role: 'switched' },
          { id: 'A1', label: 'A1', dx: 94, dy: 142, role: 'phase' },
          { id: 'A2', label: 'A2', dx: 120, dy: 142, role: 'neutral' },
        ],
        coachEn:
          'Magnetic Contactor KM1. Coil A1–A2 pulls in main contacts; auxiliary NO 13–14 wired in parallel with Start PB provides self-holding (latching).',
        coachId:
          'Kontaktor Magnet KM1. Koil A1–A2 menarik kontak utama; kontak bantu NO 13–14 yang diparalel dengan PB Start berfungsi sebagai pengunci (self-holding).',
      },
      {
        id: 'pb-stop',
        kind: 'pb-stop',
        tag: 'S0 · STOP',
        labelEn: 'Push Button Stop (NC)',
        labelId: 'Tombol Stop (NC)',
        x: 112,
        y: 332,
        width: 124,
        height: 136,
        pins: [
          { id: '1', label: '1 NC', dx: 36, dy: 18, role: 'phase' },
          { id: '2', label: '2 NC', dx: 88, dy: 18, role: 'switched' },
        ],
        coachEn:
          'Normally Closed (NC 1–2) Red Stop button. Wired in series after TOR 96 so pressing STOP breaks coil latching immediately.',
        coachId:
          'Tombol Stop merah Normally Closed (NC 1–2). Dipasang seri setelah TOR 96 untuk memutus pengunci kontaktor kapan saja.',
      },
      {
        id: 'pb-start',
        kind: 'pb-start',
        tag: 'S1 · START',
        labelEn: 'Push Button Start (NO)',
        labelId: 'Tombol Start (NO)',
        x: 310,
        y: 332,
        width: 124,
        height: 136,
        pins: [
          { id: '3', label: '3 NO', dx: 36, dy: 18, role: 'common' },
          { id: '4', label: '4 NO', dx: 88, dy: 18, role: 'switched' },
        ],
        coachEn:
          'Normally Open (NO 3–4) Green Start button. Energizes KM1 coil A1; must be paralleled with KM1 13–14 so the motor stays running.',
        coachId:
          'Tombol Start hijau Normally Open (NO 3–4). Mengalirkan fase ke koil A1 KM1; wajib diparalel dengan kontak bantu 13–14 agar motor tetap menyala.',
      },
      {
        id: 'motor1',
        kind: 'motor3p',
        tag: 'M1 · 3Φ',
        labelEn: '3-Phase Induction Motor',
        labelId: 'Motor Induksi 3-Phase',
        x: 682,
        y: 320,
        width: 168,
        height: 152,
        pins: [
          { id: 'U1', label: 'U1', dx: 36, dy: 18, role: 'switched' },
          { id: 'N', label: 'N', dx: 84, dy: 18, role: 'neutral' },
          { id: 'PE', label: 'PE', dx: 132, dy: 18, role: 'earth' },
        ],
        coachEn:
          '1.5 kW 3-Phase Induction Motor (DOL Starter). Runs continuously when KM1 is latched and stops immediately on STOP or TOR 95–96 overload trip.',
        coachId:
          'Motor Induksi 3-Phase 1.5 kW (DOL Starter). Berputar saat KM1 mengunci dan langsung berhenti jika PB Stop ditekan atau TOR 95–96 trip.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tor1', toPinId: '95', wireType: 'L1' },
        { fromComponentId: 'tor1', fromPinId: '96', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km1', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '14', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'km1', fromPinId: '14', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'motor1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tor1', toPinId: '95', wireType: 'L1' },
      ],
      'neutral-switch': [
        // Missing Self-Holding 13-14 preset for Module 2 DOL!
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tor1', toPinId: '95', wireType: 'L1' },
        { fromComponentId: 'tor1', fromPinId: '96', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'km1', fromPinId: 'A1', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'motor1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
    },
  },
}
