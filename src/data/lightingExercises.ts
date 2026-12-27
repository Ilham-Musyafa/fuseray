import type { BoardComponentDef, ExerciseId, ExerciseLayout } from '../types/circuit'

const SUPPLY_BLOCK: BoardComponentDef = {
  id: 'pln',
  kind: 'supply',
  tag: 'PLN 230V',
  labelEn: 'AC Supply (L / N / PE)',
  labelId: 'Sumber PLN (L / N / PE)',
  x: 56,
  y: 78,
  width: 164,
  height: 144,
  pins: [
    { id: 'L', label: 'L1', dx: 36, dy: 128, role: 'phase' },
    { id: 'N', label: 'N', dx: 82, dy: 128, role: 'neutral' },
    { id: 'PE', label: 'PE', dx: 128, dy: 128, role: 'earth' },
  ],
  coachEn:
    '230V AC 50Hz mains terminal block. L1 (Brown/Red) carries live voltage, N (Blue) is the return path, and PE (Green-Yellow) protects metal enclosures and sockets.',
  coachId:
    'Terminal sumber listrik 230V AC 50Hz. L1 (Cokelat/Merah) membawa tegangan fase, N (Biru) jalur kembali netral, dan PE (Hijau-Kuning) pengaman pembumian.',
}

const MCB_1P: BoardComponentDef = {
  id: 'mcb1',
  kind: 'mcb',
  tag: 'MCB C10',
  labelEn: '1-Pole Breaker (10A)',
  labelId: 'MCB 1-Phase (10A)',
  x: 280,
  y: 72,
  width: 84,
  height: 166,
  ratingAmps: 10,
  pins: [
    { id: 'IN', label: '1 · IN', dx: 42, dy: 18, role: 'phase' },
    { id: 'OUT', label: '2 · OUT', dx: 42, dy: 146, role: 'phase' },
    { id: 'PE', label: 'PE', dx: 74, dy: 150, role: 'earth' },
  ],
  coachEn:
    'Miniature Circuit Breaker (C10). Always wire Phase (L1) through IN (1) → OUT (2), and bond the DIN-rail panel chassis lug (PE) to Protective Earth. Trips automatically within milliseconds on a short circuit.',
  coachId:
    'MCB 1-Phase C10 sebagai pengaman arus lebih & korsleting. Wajib dipasang di jalur Fase (L1): masuk pin IN (1), keluar pin OUT (2), serta hubungkan lug rel DIN (PE) ke pembumian.',
}

const SUPPLY_3P: BoardComponentDef = {
  id: 'pln',
  kind: 'supply-3p',
  tag: 'PLN 400V · 3Φ',
  labelEn: '3-Phase AC Supply (R-S-T-N-PE)',
  labelId: 'Sumber PLN 3-Phase (R-S-T-N-PE)',
  x: 28,
  y: 74,
  width: 196,
  height: 152,
  pins: [
    { id: 'L1', label: 'L1/R', dx: 22, dy: 136, role: 'phase' },
    { id: 'L2', label: 'L2/S', dx: 60, dy: 136, role: 'phase' },
    { id: 'L3', label: 'L3/T', dx: 98, dy: 136, role: 'phase' },
    { id: 'N', label: 'N', dx: 136, dy: 136, role: 'neutral' },
    { id: 'PE', label: 'PE', dx: 174, dy: 136, role: 'earth' },
  ],
  coachEn:
    '400V 3-Phase 50Hz industrial feeder (R/L1 Red, S/L2 Brown, T/L3 Black, N Blue, PE Green-Yellow). Line-to-Line measures 400V AC for 3Φ motor power; Line-to-Neutral measures 230V AC for contactor control coils.',
  coachId:
    'Sumber listrik industri 3-Phase 400V 50Hz (R/L1 Merah, S/L2 Cokelat, T/L3 Hitam, N Biru, PE Hijau-Kuning). Tegangan antar-fasa 400V AC untuk daya motor 3Φ; fasa-netral 230V AC untuk rangkaian kontrol koil.',
}

const MCB_3P: BoardComponentDef = {
  id: 'mcb1',
  kind: 'mcb-3p',
  tag: 'MCB 3P C16',
  labelEn: '3-Pole Breaker (C16 · 400V)',
  labelId: 'MCB 3-Phase (C16 · 400V)',
  x: 252,
  y: 72,
  width: 152,
  height: 162,
  ratingAmps: 16,
  pins: [
    { id: 'L1', label: '1/L1', dx: 28, dy: 18, role: 'phase' },
    { id: 'L2', label: '3/L2', dx: 66, dy: 18, role: 'phase' },
    { id: 'L3', label: '5/L3', dx: 104, dy: 18, role: 'phase' },
    { id: 'T1', label: '2/T1', dx: 28, dy: 144, role: 'switched' },
    { id: 'T2', label: '4/T2', dx: 66, dy: 144, role: 'switched' },
    { id: 'T3', label: '6/T3', dx: 104, dy: 144, role: 'switched' },
    { id: 'PE', label: 'PE', dx: 136, dy: 144, role: 'earth' },
  ],
  coachEn:
    'Ganged 3-Pole Miniature Circuit Breaker (C16 · 400V). Disconnects all three phases (L1→T1, L2→T2, L3→T3) simultaneously on any 400V phase-to-phase short circuit, earth fault, or overload.',
  coachId:
    'MCB 3-Kutub C16 (400V) terkopel mekanis. Memutus ketiga fasa (L1→T1, L2→T2, L3→T3) secara serentak saat terjadi korsleting antar-fasa 400V, gangguan tanah, atau beban lebih.',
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
        width: 116,
        height: 116,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 16, role: 'common' },
          { id: 'L1', label: 'OUT', dx: 82, dy: 16, role: 'switched' },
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
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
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
        width: 116,
        height: 116,
        pins: [
          { id: 'L', label: 'L', dx: 26, dy: 16, role: 'phase' },
          { id: 'PE', label: 'PE', dx: 58, dy: 16, role: 'earth' },
          { id: 'N', label: 'N', dx: 90, dy: 16, role: 'neutral' },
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
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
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
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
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
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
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
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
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
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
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
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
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

  'lighting-intermediate': {
    exerciseId: 'lighting-intermediate',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Hallway Lamp (3-Way)',
        labelId: 'Lampu Lorong (3 Titik)',
        x: 604,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
        ],
        coachEn:
          'Hallway lamp controlled independently from 3 switch locations (S1 SPDT → S2 Cross → S3 SPDT).',
        coachId:
          'Lampu lorong yang dapat dinyalakan/dimatikan bebas dari 3 titik (S1 Tukar → S2 Silang → S3 Tukar).',
      },
      {
        id: 'sw-h1',
        kind: 'switch-hotel',
        tag: 'S1 · SPDT',
        labelEn: 'Two-Way Switch 1',
        labelId: 'Saklar Tukar 1 (Ujung A)',
        x: 84,
        y: 332,
        width: 146,
        height: 136,
        pins: [
          { id: 'COM', label: 'COM', dx: 30, dy: 18, role: 'common' },
          { id: 'T1', label: 'T1', dx: 73, dy: 18, role: 'traveler' },
          { id: 'T2', label: 'T2', dx: 116, dy: 18, role: 'traveler' },
        ],
        coachEn:
          'First SPDT switch. Receives Phase from MCB OUT at COM and feeds two travelers (T1, T2) into Cross Switch S2 (A1, A2).',
        coachId:
          'Saklar tukar pertama. Menerima Fase MCB di COM lalu mengirim dua kabel traveler (T1, T2) ke Saklar Silang S2 (A1, A2).',
      },
      {
        id: 'sw-cross',
        kind: 'switch-cross',
        tag: 'S2 · CROSS',
        labelEn: 'Intermediate Cross Switch',
        labelId: 'Saklar Silang (Titik Tengah)',
        x: 354,
        y: 332,
        width: 184,
        height: 136,
        pins: [
          { id: 'A1', label: 'A1', dx: 28, dy: 18, role: 'traveler' },
          { id: 'A2', label: 'A2', dx: 72, dy: 18, role: 'traveler' },
          { id: 'B1', label: 'B1', dx: 116, dy: 18, role: 'traveler' },
          { id: 'B2', label: 'B2', dx: 158, dy: 18, role: 'traveler' },
        ],
        coachEn:
          '4-pin Intermediate (Cross) Switch. Swaps travelers between Straight (A1-B1, A2-B2) and Crossed (A1-B2, A2-B1) on every click.',
        coachId:
          'Saklar Silang 4-pin. Menukar jalur traveler antara Lurus (A1-B1, A2-B2) dan Silang (A1-B2, A2-B1) setiap kali ditekan.',
      },
      {
        id: 'sw-h2',
        kind: 'switch-hotel',
        tag: 'S3 · SPDT',
        labelEn: 'Two-Way Switch 2',
        labelId: 'Saklar Tukar 2 (Ujung B)',
        x: 660,
        y: 332,
        width: 146,
        height: 136,
        pins: [
          { id: 'T1', label: 'T1', dx: 30, dy: 18, role: 'traveler' },
          { id: 'T2', label: 'T2', dx: 73, dy: 18, role: 'traveler' },
          { id: 'COM', label: 'COM', dx: 116, dy: 18, role: 'switched' },
        ],
        coachEn:
          'Final SPDT switch. Receives travelers from Cross Switch S2 (B1, B2) and sends switched Phase from COM to Lamp H1.',
        coachId:
          'Saklar tukar akhir. Menerima traveler dari Saklar Silang S2 (B1, B2) dan meneruskan Fase dari COM ke Lampu H1.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'sw-cross', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T2', toComponentId: 'sw-cross', toPinId: 'A2', wireType: 'L1' },
        { fromComponentId: 'sw-cross', fromPinId: 'B1', toComponentId: 'sw-h2', toPinId: 'T1', wireType: 'L1' },
        { fromComponentId: 'sw-cross', fromPinId: 'B2', toComponentId: 'sw-h2', toPinId: 'T2', wireType: 'L1' },
        { fromComponentId: 'sw-h2', fromPinId: 'COM', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw-h1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw-h1', fromPinId: 'T1', toComponentId: 'sw-cross', toPinId: 'A1', wireType: 'N' },
        { fromComponentId: 'sw-h1', fromPinId: 'T2', toComponentId: 'sw-cross', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'sw-cross', fromPinId: 'B1', toComponentId: 'sw-h2', toPinId: 'T1', wireType: 'N' },
        { fromComponentId: 'sw-cross', fromPinId: 'B2', toComponentId: 'sw-h2', toPinId: 'T2', wireType: 'N' },
        { fromComponentId: 'sw-h2', fromPinId: 'COM', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-dual-group': {
    exerciseId: 'lighting-dual-group',
    components: [
      SUPPLY_BLOCK,
      {
        ...MCB_1P,
        id: 'mcb1',
        tag: 'Q1 · 6A',
        labelEn: 'MCB Group 1 (6A Lamp)',
        labelId: 'MCB Grup 1 (6A Lampu)',
        x: 274,
        ratingAmps: 6,
      },
      {
        ...MCB_1P,
        id: 'mcb2',
        tag: 'Q2 · 10A',
        labelEn: 'MCB Group 2 (10A Socket)',
        labelId: 'MCB Grup 2 (10A Stop Kontak)',
        x: 454,
        ratingAmps: 10,
        coachEn:
          'Dedicated 10A MCB for Wall Socket Group 2. Per PUIL §314, separating lighting and socket groups keeps lights ON if an appliance trips the socket breaker.',
        coachId:
          'MCB 10A khusus Grup 2 Stop Kontak. Sesuai PUIL §314, pemisahan grup lampu dan stop kontak menjaga lampu tetap menyala bila beban stop kontak trip.',
      },
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Group 1 Ceiling Lamp',
        labelId: 'Lampu Grup 1 (6A)',
        x: 656,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
        ],
        coachEn: 'Lighting load protected exclusively by MCB Group 1 (6A).',
        coachId: 'Beban penerangan yang diproteksi khusus oleh MCB Grup 1 (6A).',
      },
      {
        id: 'sw1',
        kind: 'switch-single',
        tag: 'S1',
        labelEn: 'Group 1 Switch',
        labelId: 'Saklar Grup 1',
        x: 224,
        y: 332,
        width: 116,
        height: 116,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 16, role: 'common' },
          { id: 'L1', label: 'OUT', dx: 82, dy: 16, role: 'switched' },
        ],
        coachEn: 'Controls Group 1 Ceiling Lamp from MCB Q1 (6A) Phase output.',
        coachId: 'Mengontrol Lampu Grup 1 dari keluaran Fase MCB Q1 (6A).',
      },
      {
        id: 'sock1',
        kind: 'socket',
        tag: 'X1',
        labelEn: 'Group 2 Socket (16A)',
        labelId: 'Stop Kontak Grup 2 (16A)',
        x: 560,
        y: 330,
        width: 116,
        height: 116,
        pins: [
          { id: 'L', label: 'L', dx: 26, dy: 16, role: 'phase' },
          { id: 'PE', label: 'PE', dx: 58, dy: 16, role: 'earth' },
          { id: 'N', label: 'N', dx: 90, dy: 16, role: 'neutral' },
        ],
        coachEn: 'Dedicated power socket fed by MCB Q2 (10A) with mandatory PE earth conductor.',
        coachId: 'Stop kontak khusus disuplai MCB Q2 (10A) dengan kabel pembumian PE wajib terpasang.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'IN', toComponentId: 'mcb2', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'mcb2', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'sock1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'mcb1', fromPinId: 'PE', toComponentId: 'mcb2', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'IN', toComponentId: 'mcb2', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb2', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'IN', toComponentId: 'mcb2', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'mcb2', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-sandbox': {
    exerciseId: 'lighting-sandbox',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Ceiling Lamp 1',
        labelId: 'Lampu Plafon 1',
        x: 520,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
        ],
        coachEn:
          'Sandbox Lamp H1. Turn on Edit Layout to drag its position or add more lamps and switches.',
        coachId:
          'Lampu Sandbox H1. Aktifkan mode Geser/Edit untuk memindahkan posisinya atau menambah lampu & saklar baru.',
      },
      {
        id: 'sw1',
        kind: 'switch-single',
        tag: 'S1',
        labelEn: 'Single-Pole Switch',
        labelId: 'Saklar Tunggal',
        x: 220,
        y: 332,
        width: 116,
        height: 116,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 16, role: 'common' },
          { id: 'L1', label: 'OUT', dx: 82, dy: 16, role: 'switched' },
        ],
        coachEn:
          'Sandbox Switch S1. Drag it anywhere on the panel in Edit Layout mode.',
        coachId:
          'Saklar Sandbox S1. Geser ke mana saja di papan saat mode Geser/Edit aktif.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'sw1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-elcb': {
    exerciseId: 'lighting-elcb',
    components: [
      SUPPLY_BLOCK,
      {
        id: 'elcb1',
        kind: 'elcb',
        tag: 'ELCB 30mA',
        labelEn: 'ELCB / RCCB (30mA)',
        labelId: 'ELCB / RCCB 30mA',
        x: 266,
        y: 72,
        width: 132,
        height: 158,
        pins: [
          { id: 'LIN', label: 'L·IN', dx: 36, dy: 16, role: 'phase' },
          { id: 'NIN', label: 'N·IN', dx: 96, dy: 16, role: 'neutral' },
          { id: 'LOUT', label: 'L·OUT', dx: 36, dy: 142, role: 'phase' },
          { id: 'NOUT', label: 'N·OUT', dx: 96, dy: 142, role: 'neutral' },
        ],
        coachEn:
          '2-Pole Earth Leakage Circuit Breaker (IΔn = 30mA). Cuts both Phase and Neutral instantaneously if leakage current to earth occurs. Click T·TEST to verify trip.',
        coachId:
          'ELCB / RCCB 2-Kutub (30mA). Memutus Fase dan Netral sekaligus jika terjadi arus bocor/kesetrum. Klik tombol T·TEST untuk uji trip.',
      },
      {
        ...MCB_1P,
        id: 'mcb1',
        x: 446,
      },
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1',
        labelEn: 'Protected Lamp H1',
        labelId: 'Lampu Terproteksi H1',
        x: 626,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
        ],
        coachEn: 'Lamp protected by both ELCB 30mA (shock) and MCB C10 (short circuit).',
        coachId: 'Lampu yang dilindungi ELCB 30mA (anti-setrum) dan MCB C10 (anti-korslet).',
      },
      {
        id: 'sw1',
        kind: 'switch-single',
        tag: 'S1',
        labelEn: 'Single-Pole Switch',
        labelId: 'Saklar Tunggal',
        x: 224,
        y: 332,
        width: 116,
        height: 116,
        pins: [
          { id: 'COM', label: 'COM', dx: 34, dy: 16, role: 'common' },
          { id: 'L1', label: 'OUT', dx: 82, dy: 16, role: 'switched' },
        ],
        coachEn: 'Phase-interrupting switch downstream of ELCB and MCB.',
        coachId: 'Saklar pemutus fase setelah ELCB dan MCB.',
      },
      {
        id: 'sock1',
        kind: 'socket',
        tag: 'X1',
        labelEn: 'ELCB Protected Socket',
        labelId: 'Stop Kontak Proteksi ELCB',
        x: 560,
        y: 330,
        width: 116,
        height: 116,
        pins: [
          { id: 'L', label: 'L', dx: 26, dy: 16, role: 'phase' },
          { id: 'PE', label: 'PE', dx: 58, dy: 16, role: 'earth' },
          { id: 'N', label: 'N', dx: 90, dy: 16, role: 'neutral' },
        ],
        coachEn: 'Bathroom/kitchen socket protected by 30mA ELCB + PE grounding.',
        coachId: 'Stop kontak area basah yang wajib dilindungi ELCB 30mA + grounding PE.',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'elcb1', toPinId: 'LIN', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'elcb1', toPinId: 'NIN', wireType: 'N' },
        { fromComponentId: 'elcb1', fromPinId: 'LOUT', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'elcb1', fromPinId: 'NOUT', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'elcb1', fromPinId: 'NOUT', toComponentId: 'sock1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'sock1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'elcb1', toPinId: 'LIN', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'elcb1', toPinId: 'NIN', wireType: 'N' },
        { fromComponentId: 'elcb1', fromPinId: 'LOUT', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'elcb1', toPinId: 'NOUT', wireType: 'L1' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'elcb1', toPinId: 'LIN', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'elcb1', toPinId: 'NIN', wireType: 'N' },
        { fromComponentId: 'elcb1', fromPinId: 'LOUT', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'elcb1', fromPinId: 'NOUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'N' },
        { fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'lighting-ldr': {
    exerciseId: 'lighting-ldr',
    components: [
      SUPPLY_BLOCK,
      MCB_1P,
      {
        id: 'lamp1',
        kind: 'lamp',
        tag: 'H1 · GARDEN',
        labelEn: 'Automatic Garden Lamp',
        labelId: 'Lampu Taman Otomatis',
        x: 560,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
        ],
        coachEn: 'Outdoor garden lamp switched automatically by the LDR photoswitch at dusk.',
        coachId: 'Lampu taman luar ruangan yang menyala otomatis saat sensor LDR mendeteksi gelap/malam.',
      },
      {
        id: 'ldr1',
        kind: 'ldr',
        tag: 'B1 · LDR',
        labelEn: 'LDR Photoswitch Sensor',
        labelId: 'Sensor Cahaya (LDR / Photocell)',
        x: 340,
        y: 330,
        width: 164,
        height: 140,
        pins: [
          { id: 'L', label: 'L·IN', dx: 34, dy: 18, role: 'phase' },
          { id: 'N', label: 'N', dx: 82, dy: 18, role: 'neutral' },
          { id: 'LOAD', label: 'LOAD', dx: 130, dy: 18, role: 'switched' },
        ],
        coachEn:
          'Dusk-to-Dawn Photoswitch (LDR). Click the ☀️ DAY / 🌙 NIGHT toggle on the sensor body to simulate ambient daylight and watch the lamp switch automatically!',
        coachId:
          'Sensor Cahaya Otomatis (LDR). Klik tombol ☀️ SIANG / 🌙 MALAM pada bodi sensor untuk menguji nyala otomatis lampu taman!',
      },
    ],
    presets: {
      correct: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'ldr1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'ldr1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'ldr1', fromPinId: 'LOAD', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'N', wireType: 'L1' },
      ],
      'neutral-switch': [
        { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'ldr1', toPinId: 'L', wireType: 'N' },
        { fromComponentId: 'ldr1', fromPinId: 'LOAD', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      ],
    },
  },

  'motor-phb-3p': {
    exerciseId: 'motor-phb-3p',
    components: [
      SUPPLY_3P,
      MCB_3P,
      {
        id: 'mcb-r',
        kind: 'mcb',
        tag: 'Q1 · R (6A)',
        labelEn: 'Group R Breaker (6A)',
        labelId: 'MCB Grup R (6A)',
        x: 452,
        y: 72,
        width: 108,
        height: 162,
        ratingAmps: 6,
        pins: [
          { id: 'IN', label: '1 · IN', dx: 54, dy: 18, role: 'phase' },
          { id: 'OUT', label: '2 · OUT', dx: 54, dy: 144, role: 'switched' },
        ],
        coachEn:
          'Branch Breaker Q1 (Phase R / L1 · 230V to Neutral). Protects Lighting Group R independently.',
        coachId:
          'MCB Cabang Q1 (Fasa R / L1 · 230V ke Netral). Melindungi grup penerangan R secara terpisah.',
      },
      {
        id: 'mcb-s',
        kind: 'mcb',
        tag: 'Q2 · S (6A)',
        labelEn: 'Group S Breaker (6A)',
        labelId: 'MCB Grup S (6A)',
        x: 598,
        y: 72,
        width: 108,
        height: 162,
        ratingAmps: 6,
        pins: [
          { id: 'IN', label: '1 · IN', dx: 54, dy: 18, role: 'phase' },
          { id: 'OUT', label: '2 · OUT', dx: 54, dy: 144, role: 'switched' },
        ],
        coachEn:
          'Branch Breaker Q2 (Phase S / L2 · 230V to Neutral). Feeds Lighting Group S to balance 3-phase current.',
        coachId:
          'MCB Cabang Q2 (Fasa S / L2 · 230V ke Netral). Menyuplai grup penerangan S agar beban 3-phase seimbang.',
      },
      {
        id: 'mcb-t',
        kind: 'mcb',
        tag: 'Q3 · T (10A)',
        labelEn: 'Group T Breaker (10A)',
        labelId: 'MCB Grup T (10A)',
        x: 744,
        y: 72,
        width: 108,
        height: 162,
        ratingAmps: 10,
        pins: [
          { id: 'IN', label: '1 · IN', dx: 54, dy: 18, role: 'phase' },
          { id: 'OUT', label: '2 · OUT', dx: 54, dy: 144, role: 'switched' },
        ],
        coachEn:
          'Branch Breaker Q3 (Phase T / L3 · 230V to Neutral). Protects the grounded 16A socket branch.',
        coachId:
          'MCB Cabang Q3 (Fasa T / L3 · 230V ke Netral). Melindungi grup stop kontak 16A ber-grounding.',
      },
      {
        id: 'lamp-r',
        kind: 'lamp',
        tag: 'H1 · Grup R',
        labelEn: 'Room Lamp R (60W)',
        labelId: 'Lampu Ruang R (60W)',
        x: 170,
        y: 326,
        width: 112,
        height: 118,
        watts: 60,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 104, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 104, role: 'neutral' },
        ],
        coachEn:
          '230V Ceiling Lamp fed from Phase R (L1) and shared Neutral (N). Measures 230V between L and N.',
        coachId:
          'Lampu Plafon 230V disuplai dari Fasa R (L1) dan Netral (N) bersama. Tegangan L–N = 230V.',
      },
      {
        id: 'lamp-s',
        kind: 'lamp',
        tag: 'H2 · Grup S',
        labelEn: 'Room Lamp S (60W)',
        labelId: 'Lampu Ruang S (60W)',
        x: 410,
        y: 326,
        width: 112,
        height: 118,
        watts: 60,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 104, role: 'switched' },
          { id: 'N', label: 'N', dx: 78, dy: 104, role: 'neutral' },
        ],
        coachEn:
          '230V Ceiling Lamp fed from Phase S (L2) and Neutral (N). Notice 400V between H1.L (R) and H2.L (S)!',
        coachId:
          'Lampu Plafon 230V disuplai dari Fasa S (L2) dan Netral (N). Coba ukur pakai AVO: antara H1.L (R) dan H2.L (S) = 400V!',
      },
      {
        id: 'socket-t',
        kind: 'socket',
        tag: 'X1 · Grup T',
        labelEn: 'Socket Group T (60W Load)',
        labelId: 'Stop Kontak Grup T (60W)',
        x: 650,
        y: 326,
        width: 116,
        height: 116,
        watts: 60,
        pins: [
          { id: 'L', label: 'L', dx: 24, dy: 16, role: 'phase' },
          { id: 'PE', label: 'PE', dx: 58, dy: 16, role: 'earth' },
          { id: 'N', label: 'N', dx: 92, dy: 16, role: 'neutral' },
        ],
        coachEn:
          'Grounded 16A Wall Socket on Phase T (L3) + Neutral (N) + PE Ground. Completes balanced R–S–T distribution (60W each).',
        coachId:
          'Stop Kontak 16A ber-grounding pada Fasa T (L3) + Netral (N) + Ground PE. Menyempurnakan pembagian beban R–S–T seimbang (masing-masing 60W).',
      },
    ],
    presets: {
      correct: [
        // Stage 1: 3-Phase Main Feeder (R-S-T -> MCB 3P)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        // Stage 2: Split R / S / T to 3 Branch 1P MCBs
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb-r', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'mcb-s', toPinId: 'IN', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'mcb-t', toPinId: 'IN', wireType: 'L3' },
        // Stage 3: Branch Outputs to Loads
        { fromComponentId: 'mcb-r', fromPinId: 'OUT', toComponentId: 'lamp-r', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'mcb-s', fromPinId: 'OUT', toComponentId: 'lamp-s', toPinId: 'L', wireType: 'L2' },
        { fromComponentId: 'mcb-t', fromPinId: 'OUT', toComponentId: 'socket-t', toPinId: 'L', wireType: 'L3' },
        // Stage 4: Shared Neutral (N) & Protective Earth (PE)
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp-r', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'lamp-r', fromPinId: 'N', toComponentId: 'lamp-s', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'lamp-s', fromPinId: 'N', toComponentId: 'socket-t', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'mcb1', fromPinId: 'PE', toComponentId: 'socket-t', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        // 400V Phase-to-Phase Short (L1 <-> L2)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb1', toPinId: 'T2', wireType: 'L1' },
      ],
      'neutral-switch': [
        // Unbalanced 3-Phase Fault: all 3 branch MCBs stacked onto Phase R (L1) only!
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb-r', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb-s', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb-t', toPinId: 'IN', wireType: 'L1' },
        { fromComponentId: 'mcb-r', fromPinId: 'OUT', toComponentId: 'lamp-r', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'mcb-s', fromPinId: 'OUT', toComponentId: 'lamp-s', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'mcb-t', fromPinId: 'OUT', toComponentId: 'socket-t', toPinId: 'L', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp-r', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'lamp-r', fromPinId: 'N', toComponentId: 'lamp-s', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'lamp-s', fromPinId: 'N', toComponentId: 'socket-t', toPinId: 'N', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'mcb1', fromPinId: 'PE', toComponentId: 'socket-t', toPinId: 'PE', wireType: 'PE' },
      ],
    },
  },

  'motor-dol': {
    exerciseId: 'motor-dol',
    components: [
      SUPPLY_3P,
      MCB_3P,
      {
        id: 'tor1',
        kind: 'tor',
        tag: 'F2 · TOR',
        labelEn: 'Thermal Overload (95–96)',
        labelId: 'Thermal Overload Relay (95–96)',
        x: 438,
        y: 72,
        width: 118,
        height: 158,
        pins: [
          { id: '95', label: '95 NC', dx: 34, dy: 142, role: 'phase' },
          { id: '96', label: '96 NC', dx: 84, dy: 142, role: 'switched' },
        ],
        coachEn:
          'Thermal Overload Relay (NC 95–96). Opens the 230V control loop automatically if 3-phase motor current exceeds thermal limits. Click TEST TRIP to simulate overload.',
        coachId:
          'Thermal Overload Relay (kontak NC 95–96). Memutus rangkaian kontrol 230V otomatis saat motor 3-phase beban lebih. Klik TEST TRIP untuk simulasi trip.',
      },
      {
        id: 'km1',
        kind: 'contactor',
        tag: 'KM1',
        labelEn: '3Φ Magnetic Contactor',
        labelId: 'Kontaktor Magnet 3Φ (KM1)',
        x: 594,
        y: 72,
        width: 236,
        height: 162,
        pins: [
          { id: '1', label: '1/L1', dx: 23, dy: 18, role: 'phase' },
          { id: '3', label: '3/L2', dx: 61, dy: 18, role: 'phase' },
          { id: '5', label: '5/L3', dx: 99, dy: 18, role: 'phase' },
          { id: '13', label: '13 NO', dx: 137, dy: 18, role: 'common' },
          { id: '21', label: '21 NC', dx: 175, dy: 18, role: 'traveler' },
          { id: 'A1', label: 'A1', dx: 213, dy: 18, role: 'phase' },
          { id: '2', label: '2/T1', dx: 23, dy: 144, role: 'switched' },
          { id: '4', label: '4/T2', dx: 61, dy: 144, role: 'switched' },
          { id: '6', label: '6/T3', dx: 99, dy: 144, role: 'switched' },
          { id: '14', label: '14 NO', dx: 137, dy: 144, role: 'switched' },
          { id: '22', label: '22 NC', dx: 175, dy: 144, role: 'traveler' },
          { id: 'A2', label: 'A2', dx: 213, dy: 144, role: 'neutral' },
        ],
        coachEn:
          '3-Phase Magnetic Contactor KM1. Energizing 230V coil A1–A2 pulls in main power poles 1–2 (L1), 3–4 (L2), 5–6 (L3) and NO 13–14 self-holding contact, while opening NC 21–22.',
        coachId:
          'Kontaktor Magnet 3-Phase KM1. Koil 230V A1–A2 menutup kontak daya utama 1–2 (R), 3–4 (S), 5–6 (T) dan pengunci NO 13–14, sekaligus membuka kontak NC 21–22.',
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
          'Normally Open (NO 3–4) Green Start button. Energizes KM1 coil A1; must be paralleled with KM1 13–14 so the 3-phase motor stays running after release.',
        coachId:
          'Tombol Start hijau Normally Open (NO 3–4). Mengalirkan fase ke koil A1 KM1; wajib diparalel dengan kontak bantu 13–14 agar motor tetap berjalan saat tombol dilepas.',
      },
      {
        id: 'motor1',
        kind: 'motor3p',
        tag: 'M1 · 3Φ',
        labelEn: '3-Phase Induction Motor (400V)',
        labelId: 'Motor Induksi 3-Phase (400V)',
        x: 682,
        y: 320,
        width: 184,
        height: 156,
        pins: [
          { id: 'U1', label: 'U1', dx: 28, dy: 18, role: 'switched' },
          { id: 'V1', label: 'V1', dx: 70, dy: 18, role: 'switched' },
          { id: 'W1', label: 'W1', dx: 112, dy: 18, role: 'switched' },
          { id: 'PE', label: 'PE', dx: 156, dy: 18, role: 'earth' },
        ],
        coachEn:
          'Authentic 1.5 kW 400V 3-Phase Induction Motor (U1, V1, W1, PE — NO Neutral!). Requires all 3 distinct phases (R-S-T) to create a rotating magnetic field; losing any phase causes Single-Phasing stall.',
        coachId:
          'Motor Induksi 3-Phase 400V 1.5 kW asli (U1, V1, W1, PE — TANPA Netral!). Wajib menerima ketiga fasa R-S-T berbeda agar timbul medan putar; kehilangan 1 fasa menyebabkan Single-Phasing (mendengung/macet).',
      },
    ],
    presets: {
      correct: [
        // 400V 3-Phase Power Circuit (R-S-T via MCB 3P -> KM1 1-2 / 3-4 / 5-6 -> Motor U1-V1-W1)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km1', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km1', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km1', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km1', fromPinId: '2', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km1', fromPinId: '6', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L3' },
        // 230V Control & Self-Holding Loop (L1 -> TOR 95-96 -> STOP 1-2 -> START 3-4 || KM1 13-14 -> KM1 A1-A2 -> N)
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'tor1', toPinId: '95', wireType: 'L1' },
        { fromComponentId: 'tor1', fromPinId: '96', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km1', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '14', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        // Protective Earth (PE)
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        // Authentic 400V Phase-to-Phase Short Circuit (L1 <-> L2)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb1', toPinId: 'T2', wireType: 'L1' },
      ],
      'neutral-switch': [
        // Missing Self-Holding 13-14 preset for Module 2 DOL (power circuit intact, latch omitted!)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km1', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km1', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km1', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km1', fromPinId: '2', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km1', fromPinId: '6', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'tor1', toPinId: '95', wireType: 'L1' },
        { fromComponentId: 'tor1', fromPinId: '96', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
    },
  },

  'motor-fwd-rev': {
    exerciseId: 'motor-fwd-rev',
    components: [
      SUPPLY_3P,
      MCB_3P,
      {
        id: 'km1',
        kind: 'contactor',
        tag: 'KM1 · FWD',
        labelEn: 'Contactor KM1 (CW · L1-L2-L3)',
        labelId: 'Kontaktor KM1 (Maju · R-S-T)',
        x: 444,
        y: 72,
        width: 236,
        height: 162,
        pins: [
          { id: '1', label: '1/L1', dx: 23, dy: 18, role: 'phase' },
          { id: '3', label: '3/L2', dx: 61, dy: 18, role: 'phase' },
          { id: '5', label: '5/L3', dx: 99, dy: 18, role: 'phase' },
          { id: '13', label: '13 NO', dx: 137, dy: 18, role: 'common' },
          { id: '21', label: '21 NC', dx: 175, dy: 18, role: 'traveler' },
          { id: 'A1', label: 'A1', dx: 213, dy: 18, role: 'phase' },
          { id: '2', label: '2/T1', dx: 23, dy: 144, role: 'switched' },
          { id: '4', label: '4/T2', dx: 61, dy: 144, role: 'switched' },
          { id: '6', label: '6/T3', dx: 99, dy: 144, role: 'switched' },
          { id: '14', label: '14 NO', dx: 137, dy: 144, role: 'switched' },
          { id: '22', label: '22 NC', dx: 175, dy: 144, role: 'traveler' },
          { id: 'A2', label: 'A2', dx: 213, dy: 144, role: 'neutral' },
        ],
        coachEn:
          'Forward Contactor KM1. Delivers positive sequence L1→U1, L2→V1, L3→W1 (CW ↻). Its NC contact 21–22 opens when latched to electrically interlock KM2.',
        coachId:
          'Kontaktor Maju KM1. Mengalirkan urutan fasa R→U1, S→V1, T→W1 (CW ↻). Kontak NC 21–22 terbuka saat KM1 mengunci untuk mengunci-silang (interlock) KM2.',
      },
      {
        id: 'km2',
        kind: 'contactor',
        tag: 'KM2 · REV',
        labelEn: 'Contactor KM2 (CCW · L3-L2-L1)',
        labelId: 'Kontaktor KM2 (Mundur · T-S-R)',
        x: 724,
        y: 72,
        width: 236,
        height: 162,
        pins: [
          { id: '1', label: '1/L1', dx: 23, dy: 18, role: 'phase' },
          { id: '3', label: '3/L2', dx: 61, dy: 18, role: 'phase' },
          { id: '5', label: '5/L3', dx: 99, dy: 18, role: 'phase' },
          { id: '13', label: '13 NO', dx: 137, dy: 18, role: 'common' },
          { id: '21', label: '21 NC', dx: 175, dy: 18, role: 'traveler' },
          { id: 'A1', label: 'A1', dx: 213, dy: 18, role: 'phase' },
          { id: '2', label: '2/T1', dx: 23, dy: 144, role: 'switched' },
          { id: '4', label: '4/T2', dx: 61, dy: 144, role: 'switched' },
          { id: '6', label: '6/T3', dx: 99, dy: 144, role: 'switched' },
          { id: '14', label: '14 NO', dx: 137, dy: 144, role: 'switched' },
          { id: '22', label: '22 NC', dx: 175, dy: 144, role: 'traveler' },
          { id: 'A2', label: 'A2', dx: 213, dy: 144, role: 'neutral' },
        ],
        coachEn:
          'Reverse Contactor KM2. Swaps L1 ↔ L3 (L1→W1, L2→V1, L3→U1) to reverse the stator magnetic field (CCW ↺). NC 21–22 interlocks KM1 against 400V short circuits.',
        coachId:
          'Kontaktor Mundur KM2. Menukar fasa R ↔ T (L1→W1, L2→V1, L3→U1) untuk membalik putaran medan stator (CCW ↺). Kontak NC 21–22 mencegah KM1 aktif bersamaan.',
      },
      {
        id: 'pb-stop',
        kind: 'pb-stop',
        tag: 'S0 · STOP',
        labelEn: 'Stop PB (NC)',
        labelId: 'Tombol Stop (NC)',
        x: 70,
        y: 332,
        width: 124,
        height: 136,
        pins: [
          { id: '1', label: '1 NC', dx: 36, dy: 18, role: 'phase' },
          { id: '2', label: '2 NC', dx: 88, dy: 18, role: 'switched' },
        ],
        coachEn: 'Master Stop button (NC). Press STOP first before reversing motor direction from CW to CCW.',
        coachId: 'Tombol Stop utama (NC). Tekan STOP terlebih dahulu sebelum membalik arah putaran motor dari CW ke CCW.',
      },
      {
        id: 'pb-start',
        kind: 'pb-start',
        tag: 'S1 · FWD',
        labelEn: 'Forward PB (NO)',
        labelId: 'Tombol Maju (NO)',
        x: 232,
        y: 332,
        width: 124,
        height: 136,
        pins: [
          { id: '3', label: '3 NO', dx: 36, dy: 18, role: 'common' },
          { id: '4', label: '4 NO', dx: 88, dy: 18, role: 'switched' },
        ],
        coachEn: 'Press S1 FWD to energize KM1 (Clockwise ↻) when KM2 is OFF (KM2 21–22 NC closed).',
        coachId: 'Tekan S1 FWD untuk menyalakan KM1 (putar kanan ↻) saat KM2 mati (kontak NC 21–22 KM2 tertutup).',
      },
      {
        id: 'pb-rev',
        kind: 'pb-start',
        tag: 'S2 · REV',
        labelEn: 'Reverse PB (NO)',
        labelId: 'Tombol Mundur (NO)',
        x: 394,
        y: 332,
        width: 124,
        height: 136,
        pins: [
          { id: '3', label: '3 NO', dx: 36, dy: 18, role: 'common' },
          { id: '4', label: '4 NO', dx: 88, dy: 18, role: 'switched' },
        ],
        coachEn: 'Press S2 REV after STOP to energize KM2 (Counter-Clockwise ↺) through KM1 21–22 NC interlock.',
        coachId: 'Tekan S2 REV setelah STOP untuk menyalakan KM2 (putar kiri ↺) melewati interlock NC 21–22 KM1.',
      },
      {
        id: 'motor1',
        kind: 'motor3p',
        tag: 'M1 · 3Φ',
        labelEn: '3-Phase Motor (CW / CCW)',
        labelId: 'Motor 3-Phase (Maju/Mundur)',
        x: 690,
        y: 320,
        width: 184,
        height: 156,
        pins: [
          { id: 'U1', label: 'U1', dx: 28, dy: 18, role: 'switched' },
          { id: 'V1', label: 'V1', dx: 70, dy: 18, role: 'switched' },
          { id: 'W1', label: 'W1', dx: 112, dy: 18, role: 'switched' },
          { id: 'PE', label: 'PE', dx: 156, dy: 18, role: 'earth' },
        ],
        coachEn: 'Reversible 400V 3-Phase Motor (U1, V1, W1, PE). Spins CW ↻ on (L1-L2-L3) and reverses CCW ↺ when any two phases swap (L3-L2-L1).',
        coachId: 'Motor 3-Phase 400V Bolak-Balik (U1, V1, W1, PE). Berputar CW ↻ pada urutan (R-S-T) dan berbalik CCW ↺ saat 2 fasa ditukar (T-S-R).',
      },
    ],
    presets: {
      correct: [
        // 400V 3-Phase Feeder -> MCB 3P
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        // KM1 Forward Power Path (L1->U1, L2->V1, L3->W1 => CW)
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km1', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km1', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km1', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km1', fromPinId: '2', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km1', fromPinId: '6', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L3' },
        // KM2 Reverse Power Path (Swaps L1 <-> L3: L1->W1, L2->V1, L3->U1 => CCW!)
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km2', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km2', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km2', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km2', fromPinId: '2', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L1' },
        { fromComponentId: 'km2', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km2', fromPinId: '6', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L3' },
        // 230V Cross-Interlocked Control Loop (KM1 via KM2:21-22 NC, KM2 via KM1:21-22 NC)
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km2', toPinId: '21', wireType: 'L1' },
        { fromComponentId: 'km2', fromPinId: '22', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km1', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '14', toComponentId: 'pb-start', toPinId: '4', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-rev', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-rev', fromPinId: '4', toComponentId: 'km1', toPinId: '21', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '22', toComponentId: 'km2', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km2', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km2', fromPinId: '14', toComponentId: 'pb-rev', toPinId: '4', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km2', toPinId: 'A2', wireType: 'N' },
        // Protective Earth (PE)
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
      short: [
        // 400V Phase-to-Phase Short Circuit (L1 <-> L3)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'mcb1', toPinId: 'T3', wireType: 'L1' },
      ],
      'neutral-switch': [
        // Missing 21-22 NC Electrical Cross-Interlock preset (pressing FWD+REV together shorts 400V L1 <-> L3!)
        { fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
        { fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km1', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km1', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km1', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km1', fromPinId: '2', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km1', fromPinId: '6', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'km2', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'km2', toPinId: '3', wireType: 'L2' },
        { fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'km2', toPinId: '5', wireType: 'L3' },
        { fromComponentId: 'km2', fromPinId: '2', toComponentId: 'motor1', toPinId: 'W1', wireType: 'L1' },
        { fromComponentId: 'km2', fromPinId: '4', toComponentId: 'motor1', toPinId: 'V1', wireType: 'L2' },
        { fromComponentId: 'km2', fromPinId: '6', toComponentId: 'motor1', toPinId: 'U1', wireType: 'L3' },
        { fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'pb-stop', toPinId: '1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-start', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-start', fromPinId: '4', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km1', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km1', fromPinId: '14', toComponentId: 'km1', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km1', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'pb-rev', toPinId: '3', wireType: 'L1' },
        { fromComponentId: 'pb-rev', fromPinId: '4', toComponentId: 'km2', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pb-stop', fromPinId: '2', toComponentId: 'km2', toPinId: '13', wireType: 'L1' },
        { fromComponentId: 'km2', fromPinId: '14', toComponentId: 'km2', toPinId: 'A1', wireType: 'L1' },
        { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'km2', toPinId: 'A2', wireType: 'N' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
        { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motor1', toPinId: 'PE', wireType: 'PE' },
      ],
    },
  },
}

export type SpawnableComponentKind =
  | 'mcb'
  | 'switch-single'
  | 'switch-hotel'
  | 'switch-cross'
  | 'lamp'
  | 'socket'

export function createCustomComponent(
  kind: SpawnableComponentKind,
  seq: number,
): BoardComponentDef {
  const jitter = ((seq - 1) % 3) * 30
  if (kind === 'mcb') {
    return {
      ...MCB_1P,
      id: `mcb-c${seq}`,
      tag: `Q${seq + 1} · 10A`,
      labelEn: `Extra Breaker Q${seq + 1}`,
      labelId: `MCB Tambahan Q${seq + 1}`,
      x: Math.min(760, 396 + jitter),
      y: 72,
    }
  }
  if (kind === 'lamp') {
    return {
      id: `lamp-c${seq}`,
      kind: 'lamp',
      tag: `H${seq + 1}`,
      labelEn: `Custom Lamp H${seq + 1}`,
      labelId: `Lampu Kustom H${seq + 1}`,
      x: Math.min(740, 700 - jitter),
      y: 80,
      width: 112,
      height: 122,
      pins: [
        { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' },
        { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' },
      ],
      coachEn: 'Custom Ceiling Lamp added in Sandbox/Edit mode.',
      coachId: 'Lampu plafon tambahan yang dipasang di mode Sandbox/Edit.',
    }
  }
  if (kind === 'socket') {
    return {
      id: `sock-c${seq}`,
      kind: 'socket',
      tag: `X${seq + 1}`,
      labelEn: `Custom Socket X${seq + 1}`,
      labelId: `Stop Kontak X${seq + 1}`,
      x: Math.min(720, 640 - jitter),
      y: 330,
      width: 116,
      height: 116,
      pins: [
        { id: 'L', label: 'L', dx: 26, dy: 16, role: 'phase' },
        { id: 'PE', label: 'PE', dx: 58, dy: 16, role: 'earth' },
        { id: 'N', label: 'N', dx: 90, dy: 16, role: 'neutral' },
      ],
      coachEn: 'Custom Wall Socket — remember to connect PE Earth!',
      coachId: 'Stop kontak tambahan — jangan lupa pasang kabel ground PE!',
    }
  }
  if (kind === 'switch-hotel') {
    return {
      id: `swh-c${seq}`,
      kind: 'switch-hotel',
      tag: `SH${seq}`,
      labelEn: `2-Way Switch SH${seq}`,
      labelId: `Saklar Tukar SH${seq}`,
      x: Math.min(720, 420 + jitter),
      y: 332,
      width: 146,
      height: 136,
      pins: [
        { id: 'COM', label: 'COM', dx: 30, dy: 18, role: 'common' },
        { id: 'T1', label: 'T1', dx: 73, dy: 18, role: 'traveler' },
        { id: 'T2', label: 'T2', dx: 116, dy: 18, role: 'traveler' },
      ],
      coachEn: 'Custom Two-Way (SPDT / 3-Way) switch.',
      coachId: 'Saklar Tukar (SPDT) tambahan.',
    }
  }
  if (kind === 'switch-cross') {
    return {
      id: `swc-c${seq}`,
      kind: 'switch-cross',
      tag: `SC${seq}`,
      labelEn: `Cross Switch SC${seq}`,
      labelId: `Saklar Silang SC${seq}`,
      x: Math.min(700, 400 + jitter),
      y: 332,
      width: 184,
      height: 136,
      pins: [
        { id: 'A1', label: 'A1', dx: 28, dy: 18, role: 'traveler' },
        { id: 'A2', label: 'A2', dx: 72, dy: 18, role: 'traveler' },
        { id: 'B1', label: 'B1', dx: 116, dy: 18, role: 'traveler' },
        { id: 'B2', label: 'B2', dx: 158, dy: 18, role: 'traveler' },
      ],
      coachEn: 'Custom 4-pin Intermediate Cross switch.',
      coachId: 'Saklar Silang 4-pin tambahan.',
    }
  }
  return {
    id: `sw-c${seq}`,
    kind: 'switch-single',
    tag: `S${seq + 1}`,
    labelEn: `Custom Switch S${seq + 1}`,
    labelId: `Saklar Tunggal S${seq + 1}`,
    x: Math.min(740, 420 + jitter),
    y: 332,
    width: 116,
    height: 116,
    pins: [
      { id: 'COM', label: 'COM', dx: 34, dy: 16, role: 'common' },
      { id: 'L1', label: 'OUT', dx: 82, dy: 16, role: 'switched' },
    ],
    coachEn: 'Custom Single-Pole switch added in Edit/Sandbox mode.',
    coachId: 'Saklar tunggal tambahan di mode Edit/Sandbox.',
  }
}

