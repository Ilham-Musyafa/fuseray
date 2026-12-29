import type {
  BoardComponentDef,
  CircuitLoadoutJson,
  SimulationResult,
  WireConnection,
} from '../types/circuit'
import { instantiateCatalogComponent } from './lightingCatalog'

export interface ScenarioCheckItem {
  id: string
  labelId: string
  labelEn: string
  passed: boolean
}

export interface ScenarioEvalResult {
  passed: boolean
  checks: ScenarioCheckItem[]
}

export interface BeginnerScenario {
  id: string
  number: number
  difficulty: 'dasar' | 'menengah'
  titleId: string
  titleEn: string
  briefId: string
  briefEn: string
  hintId: string
  hintEn: string
  toolsId: string[]
  toolsEn: string[]
  buildLoadout: () => CircuitLoadoutJson
  evaluate: (
    components: BoardComponentDef[],
    wires: WireConnection[],
    sim: SimulationResult,
    mcbClosed: boolean,
  ) => ScenarioEvalResult
}

function makeSupply(): BoardComponentDef {
  return {
    id: 'supply',
    kind: 'supply',
    tag: 'PLN',
    labelEn: 'AC Mains Supply (230V)',
    labelId: 'Sumber PLN (L / N / PE)',
    x: 34,
    y: 82,
    width: 172,
    height: 112,
    pins: [
      { id: 'L1', label: 'L1', role: 'phase', dx: 42, dy: 96 },
      { id: 'N', label: 'N', role: 'neutral', dx: 86, dy: 96 },
      { id: 'PE', label: 'PE', role: 'earth', dx: 130, dy: 96 },
    ],
    coachEn: '230V AC residential mains feeder (Phase L1, Neutral N, Protective Earth PE).',
    coachId: 'Sumber listrik utama PLN 230V AC (Fasa L1, Netral N, Ground PE).',
  }
}

function makeMcb(
  id: string,
  x: number,
  amps: 6 | 10 | 16,
  labelId: string,
  labelEn: string,
): BoardComponentDef {
  return {
    id,
    kind: 'mcb',
    tag: id.toUpperCase().replace('MCB', 'Q'),
    labelId,
    labelEn,
    ratingAmps: amps,
    x,
    y: 82,
    width: 104,
    height: 116,
    pins: [
      { id: 'IN', label: 'IN', role: 'phase', dx: 52, dy: 14 },
      { id: 'OUT', label: 'OUT', role: 'phase', dx: 52, dy: 102 },
    ],
    coachEn: `C${amps} (${amps}A) Miniature Circuit Breaker protecting downstream cables from overload & short circuits.`,
    coachId: `MCB C${amps} (${amps}A) pelindung kabel dari beban lebih dan korsleting.`,
  }
}

const CATALOG_ALIAS: Record<string, string> = {
  'lamp-ceiling': 'load-lamp',
  'lamp-downlight': 'load-downlight',
  'lamp-tl': 'load-tl',
  'lamp-sconce': 'load-sconce',
  'lamp-floodlight': 'load-floodlight',
  'socket-wall': 'load-socket',
  'bell-chime': 'load-bell',
  'switch-single': 'sw-single',
  'switch-series': 'sw-series',
  'switch-hotel': 'sw-hotel',
  'switch-dimmer': 'sw-dimmer',
  'switch-bell': 'sw-bell',
  'ldr-photocell': 'sw-ldr',
  'elcb-30ma': 'prot-elcb',
  'junction-tdos': 'dist-tdos',
  'tl-ballast': 'supp-ballast',
  'tl-starter': 'supp-starter-tl',
  'timer-h3cr': 'sw-timer-h3cr',
}

function makeCatalog(
  catalogKey: string,
  id: string,
  x: number,
  y: number,
  labelId?: string,
  labelEn?: string,
): BoardComponentDef {
  const realId = CATALOG_ALIAS[catalogKey] ?? catalogKey
  const base = instantiateCatalogComponent(realId, 1, { x, y })
  if (!base) {
    throw new Error(`Unknown catalogId in beginner scenario: ${catalogKey} (${realId})`)
  }
  return {
    ...base,
    id,
    labelId: labelId ?? base.labelId,
    labelEn: labelEn ?? base.labelEn,
  }
}

function buildScenarioLoadout(
  title: string,
  components: BoardComponentDef[],
): CircuitLoadoutJson {
  return {
    schemaVersion: 'fuseray-loadout/v1',
    exportedAt: new Date().toISOString(),
    exerciseId: 'lighting-sandbox',
    title,
    mcbClosed: false,
    wires: [],
    positionOverrides: {},
    customComponents: components,
  }
}

function countWiredComponents(
  components: BoardComponentDef[],
  wires: WireConnection[],
  ids: string[],
): number {
  const wired = new Set<string>()
  for (const w of wires) {
    wired.add(w.fromComponentId)
    wired.add(w.toComponentId)
  }
  return ids.filter((id) => wired.has(id) && components.some((c) => c.id === id)).length
}

function standardSafetyChecks(
  sim: SimulationResult,
  mcbClosed: boolean,
): ScenarioCheckItem[] {
  const noErrors =
    !sim.shortCircuit &&
    !sim.mcbTripped &&
    !sim.elcbTripped &&
    sim.violations.filter((v) => v.severity === 'error').length === 0
  return [
    {
      id: 'sim-on',
      labelId: 'Simulasi aktif (MCB posisi ON)',
      labelEn: 'Simulation active (MCB turned ON)',
      passed: mcbClosed,
    },
    {
      id: 'safe-puil',
      labelId: 'Aman tanpa korsleting / pelanggaran PUIL',
      labelEn: 'Safe with zero short circuits or PUIL errors',
      passed: mcbClosed && noErrors,
    },
  ]
}

export const BEGINNER_SCENARIOS: BeginnerScenario[] = [
  {
    id: 'scn-01-kamar-dasar',
    number: 1,
    difficulty: 'dasar',
    titleId: 'Kamar Tidur Dasar (1 Saklar + 1 Lampu)',
    titleEn: 'Basic Bedroom (1 Switch + 1 Lamp)',
    briefId:
      'Buat instalasi penerangan paling dasar untuk 1 kamar tidur: alirkan listrik dari PLN melalui MCB 10A ke Saklar Tunggal untuk menyalakan 1 Lampu Plafon dengan aman.',
    briefEn:
      'Wire the most fundamental bedroom lighting circuit: feed power from Mains through a 10A MCB to a Single Switch to safely turn on 1 Ceiling Lamp.',
    hintId:
      'Alur Fasa (merah): PLN L1 › MCB IN, MCB OUT › Saklar COM, Saklar OUT › Lampu L. Alur Netral (biru): Lampu N › PLN N. Lalu klik Mulai Simulasi dan nyalakan saklar!',
    hintEn:
      'Phase path (red): Mains L1 › MCB IN, MCB OUT › Switch COM, Switch OUT › Lamp L. Neutral (blue): Lamp N › Mains N. Start simulation and flip the switch ON!',
    toolsId: ['Sumber PLN 230V', 'MCB 10A', '1× Saklar Tunggal', '1× Lampu Plafon'],
    toolsEn: ['230V Mains', '10A MCB', '1× Single Switch', '1× Ceiling Lamp'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 1 — Kamar Tidur Dasar', [
        makeSupply(),
        makeMcb('mcb1', 260, 10, 'MCB Utama (10A)', 'Main MCB (10A)'),
        makeCatalog('lamp-ceiling', 'lamp1', 560, 82, 'Lampu Kamar', 'Bedroom Lamp'),
        makeCatalog('switch-single', 'sw1', 420, 304, 'Saklar Kamar', 'Bedroom Switch'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'sw-wired',
          labelId: 'Saklar Kamar terhubung memutus Fasa',
          labelEn: 'Bedroom Switch wired on Phase path',
          passed: countWiredComponents(components, wires, ['sw1']) === 1,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Kamar menyala terang (100%)',
          labelEn: 'Bedroom Lamp energized and lit',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-02-kamar-stopkontak',
    number: 2,
    difficulty: 'dasar',
    titleId: 'Kamar Tidur + Stop Kontak Charger (Wajib Ground)',
    titleEn: 'Bedroom Lamp + Grounded Charger Socket',
    briefId:
      'Lengkapi kamar tidur dengan 1 Lampu (dikontrol Saklar Tunggal) dan 1 Stop Kontak 16A untuk charger HP. Stop kontak harus bertegangan 230V lengkap dengan Ground (PE) dan TIDAK ikut mati saat saklar lampu OFF.',
    briefEn:
      'Wire a bedroom with 1 switched Ceiling Lamp and 1 grounded 16A Wall Socket for chargers. The socket must have 230V + PE Earth and stay powered independently of the lamp switch.',
    hintId:
      'Dari MCB OUT, cabang kabel Fasa ke 2 tempat (paralel): ke Saklar COM dan langsung ke Stop Kontak L! Jangan lupa sambung kabel Biru (N) ke keduanya dan Hijau-Kuning (PE) ke pin PE Stop Kontak.',
    hintEn:
      'From MCB OUT, branch Phase to BOTH Switch COM and directly to Socket L! Connect Blue Neutral to both loads and Green-Yellow PE to Socket PE.',
    toolsId: ['Sumber PLN', 'MCB 10A', '1× Saklar Tunggal', '1× Lampu', '1× Stop Kontak'],
    toolsEn: ['230V Mains', '10A MCB', '1× Single Switch', '1× Lamp', '1× Socket'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 2 — Kamar + Stop Kontak', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Utama (10A)', 'Main MCB (10A)'),
        makeCatalog('lamp-ceiling', 'lamp1', 540, 82, 'Lampu Kamar', 'Bedroom Lamp'),
        makeCatalog('switch-single', 'sw1', 300, 304, 'Saklar Lampu', 'Lamp Switch'),
        makeCatalog('socket-wall', 'sock1', 640, 304, 'Stop Kontak Charger', 'Charger Socket'),
      ]),
    evaluate: (_components, _wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'lamp-on',
          labelId: 'Lampu Kamar menyala lewat Saklar',
          labelEn: 'Bedroom Lamp lit via switch',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
        {
          id: 'sock-on',
          labelId: 'Stop Kontak aktif 230V',
          labelEn: 'Wall Socket energized at 230V',
          passed: sim.energizedSocketIds.includes('sock1'),
        },
        {
          id: 'sock-pe',
          labelId: 'Stop Kontak terhubung Ground (PE)',
          labelEn: 'Wall Socket safely grounded (PE)',
          passed: sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-03-ruang-tamu-seri',
    number: 3,
    difficulty: 'dasar',
    titleId: 'Ruang Tamu 2 Lampu dengan Saklar Seri',
    titleEn: 'Living Room 2 Lamps with Dual-Gang Series Switch',
    briefId:
      'Ruang tamu memiliki Lampu Utama dan Lampu Teras. Rakit keduanya memakai 1 Saklar Seri (2-Gang) agar masing-masing lampu bisa dinyalakan secara terpisah.',
    briefEn:
      'A living room has a Main Lamp and Porch Lamp. Wire both using 1 Dual-Gang Series Switch so each lamp is independently controlled.',
    hintId:
      'Sambungkan Fasa dari MCB OUT ke pin COM Saklar Seri. Lalu OUT1 › Lampu Utama L, OUT2 › Lampu Teras L. Hubungkan pin N kedua lampu ke jalur Netral PLN.',
    hintEn:
      'Feed MCB OUT to Series Switch COM. Wire OUT1 › Main Lamp L and OUT2 › Porch Lamp L. Tie both lamp N pins back to Mains Neutral.',
    toolsId: ['Sumber PLN', 'MCB 10A', '1× Saklar Seri (2-Gang)', '2× Lampu Plafon'],
    toolsEn: ['230V Mains', '10A MCB', '1× Series Switch (2-Gang)', '2× Ceiling Lamps'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 3 — Ruang Tamu Saklar Seri', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Ruang Tamu (10A)', 'Living Room MCB (10A)'),
        makeCatalog('lamp-ceiling', 'lamp1', 480, 82, 'Lampu Ruang Tamu', 'Living Lamp'),
        makeCatalog('lamp-downlight', 'lamp2', 760, 82, 'Lampu Teras', 'Porch Lamp'),
        makeCatalog('switch-series', 'sw1', 490, 304, 'Saklar Seri 2-Gang', '2-Gang Series Switch'),
      ]),
    evaluate: (_components, _wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'lamp1',
          labelId: 'Lampu Ruang Tamu menyala',
          labelEn: 'Living Room Lamp energized',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
        {
          id: 'lamp2',
          labelId: 'Lampu Teras menyala',
          labelEn: 'Porch Lamp energized',
          passed: sim.energizedLampIds.includes('lamp2'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-04-rumah-2-kamar',
    number: 4,
    difficulty: 'dasar',
    titleId: 'Rumah 2 Kamar (1 Saklar + 1 Stop Kontak Tiap Kamar)',
    titleEn: '2-Bedroom Home (1 Switch + 1 Socket per Room)',
    briefId:
      'Simulasikan instalasi rumah 2 kamar tidur: masing-masing kamar memiliki 1 Saklar Tunggal untuk Lampu Kamar dan 1 Stop Kontak ber-Ground. Semua disuplai paralel dari 1 MCB 10A.',
    briefEn:
      'Build a 2-bedroom residential circuit: each bedroom has 1 Single Switch controlling its own Lamp plus 1 Grounded Socket, all fed in parallel from 1× 10A MCB.',
    hintId:
      'Prinsip paralel: dari MCB OUT tarik Fasa ke Saklar K1 (COM), Stop Kontak K1 (L), Saklar K2 (COM), dan Stop Kontak K2 (L). Lalu OUT masing-masing saklar ke Lampu kamarnya. Jangan lupa Netral (N) ke 4 beban & Ground (PE) ke 2 stop kontak!',
    hintEn:
      'Parallel distribution: feed MCB OUT to Room 1 Switch COM & Socket L, and Room 2 Switch COM & Socket L. Wire each Switch OUT to its room Lamp L, connect Neutral to all 4 loads, and PE to both sockets!',
    toolsId: [
      'Sumber PLN',
      'MCB 10A',
      '2× Saklar Tunggal (K1 & K2)',
      '2× Lampu Kamar',
      '2× Stop Kontak (K1 & K2)',
    ],
    toolsEn: [
      '230V Mains',
      '10A MCB',
      '2× Single Switches (R1 & R2)',
      '2× Room Lamps',
      '2× Wall Sockets (R1 & R2)',
    ],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 4 — Rumah 2 Kamar Lengkap', [
        makeSupply(),
        makeMcb('mcb1', 238, 10, 'MCB Rumah (10A)', 'Home MCB (10A)'),
        makeCatalog('lamp-ceiling', 'lamp1', 460, 82, 'Lampu Kamar 1', 'Room 1 Lamp'),
        makeCatalog('lamp-ceiling', 'lamp2', 780, 82, 'Lampu Kamar 2', 'Room 2 Lamp'),
        makeCatalog('switch-single', 'sw1', 150, 304, 'Saklar Kamar 1', 'Room 1 Switch'),
        makeCatalog('socket-wall', 'sock1', 390, 304, 'Stop Kontak K1', 'Room 1 Socket'),
        makeCatalog('switch-single', 'sw2', 660, 304, 'Saklar Kamar 2', 'Room 2 Switch'),
        makeCatalog('socket-wall', 'sock2', 900, 304, 'Stop Kontak K2', 'Room 2 Socket'),
      ]),
    evaluate: (_components, _wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'lamps-both',
          labelId: 'Lampu Kamar 1 & Kamar 2 menyala',
          labelEn: 'Both Room 1 & Room 2 Lamps energized',
          passed:
            sim.energizedLampIds.includes('lamp1') &&
            sim.energizedLampIds.includes('lamp2'),
        },
        {
          id: 'socks-both',
          labelId: 'Stop Kontak Kamar 1 & Kamar 2 aktif 230V',
          labelEn: 'Both Room 1 & Room 2 Sockets live (230V)',
          passed:
            sim.energizedSocketIds.includes('sock1') &&
            sim.energizedSocketIds.includes('sock2'),
        },
        {
          id: 'socks-pe',
          labelId: 'Kedua Stop Kontak terhubung Ground (PE)',
          labelEn: 'Both Sockets safely grounded (PE)',
          passed:
            sim.groundedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock2'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-05-panel-2-grup',
    number: 5,
    difficulty: 'dasar',
    titleId: 'Panel 2 Grup Standar PUIL (MCB 6A Lampu + MCB 10A Stop Kontak)',
    titleEn: 'PUIL Dual-Group Panel (6A Lighting + 10A Socket)',
    briefId:
      'Sesuai standar PUIL, pisahkan grup penerangan dan daya: MCB 6A khusus menyuplai Saklar + Lampu, sedangkan MCB 10A khusus menyuplai Stop Kontak ber-Ground.',
    briefEn:
      'Following IEC/PUIL best practice, split lighting and power circuits: use the 6A MCB exclusively for Switch + Lamp, and the 10A MCB exclusively for the Grounded Socket.',
    hintId:
      'Hubungkan PLN L1 ke MCB 6A IN dan MCB 10A IN. Keluaran MCB 6A › Saklar › Lampu; keluaran MCB 10A › Stop Kontak L. Netral keduanya tetap bertemu di bus Netral PLN!',
    hintEn:
      'Feed PLN L1 to both 6A MCB IN and 10A MCB IN. Wire 6A OUT › Switch › Lamp; 10A OUT › Socket L. Both loads share the Mains Neutral return.',
    toolsId: ['Sumber PLN', 'MCB 6A (Lampu)', 'MCB 10A (Daya)', '1× Saklar', '1× Lampu', '1× Stop Kontak'],
    toolsEn: ['230V Mains', '6A MCB (Lighting)', '10A MCB (Power)', '1× Switch', '1× Lamp', '1× Socket'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 5 — Panel 2 Grup PUIL', [
        makeSupply(),
        makeMcb('mcb1', 238, 6, 'MCB Grup 1 (6A)', 'Group 1 MCB (6A)'),
        makeMcb('mcb2', 376, 10, 'MCB Grup 2 (10A)', 'Group 2 MCB (10A)'),
        makeCatalog('lamp-tl', 'lamp1', 650, 82, 'Lampu Grup 1', 'Group 1 Lamp'),
        makeCatalog('switch-single', 'sw1', 310, 304, 'Saklar Grup 1', 'Group 1 Switch'),
        makeCatalog('socket-wall', 'sock1', 680, 304, 'Stop Kontak Grup 2', 'Group 2 Socket'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const bothMcbsWired =
        countWiredComponents(components, wires, ['mcb1', 'mcb2']) === 2
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'both-mcbs',
          labelId: 'Kedua MCB (6A & 10A) terpasang aktif',
          labelEn: 'Both 6A & 10A MCBs wired and active',
          passed: bothMcbsWired,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Grup 1 menyala',
          labelEn: 'Group 1 Lamp energized',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
        {
          id: 'sock-on',
          labelId: 'Stop Kontak Grup 2 aktif 230V + Ground (PE)',
          labelEn: 'Group 2 Socket energized + Grounded (PE)',
          passed:
            sim.energizedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-06-tangga-hotel',
    number: 6,
    difficulty: 'menengah',
    titleId: 'Lampu Tangga / Koridor 2 Arah (Saklar Hotel)',
    titleEn: '2-Way Staircase / Hallway Control (Hotel Switches)',
    briefId:
      'Pasang 1 Lampu Tangga yang bisa dinyalakan dan dimatikan dari 2 titik (Lantai 1 dan Lantai 2) menggunakan sepasang Saklar Tukar (Hotel).',
    briefEn:
      'Wire 1 Staircase Lamp controllable from 2 points (Ground Floor and 2nd Floor) using a pair of 2-Way (Hotel) Switches.',
    hintId:
      'MCB OUT › COM Saklar Lantai 1. Hubungkan kabel traveler: T1↔T1 dan T2↔T2 antara kedua saklar. Lalu COM Saklar Lantai 2 › Lampu L, dan Lampu N › PLN N!',
    hintEn:
      'MCB OUT › Floor 1 Switch COM. Connect travelers T1↔T1 and T2↔T2 between both switches. Route Floor 2 Switch COM › Lamp L, and Lamp N › Mains N!',
    toolsId: ['Sumber PLN', 'MCB 10A', '2× Saklar Tukar (Hotel)', '1× Lampu Tangga'],
    toolsEn: ['230V Mains', '10A MCB', '2× 2-Way Hotel Switches', '1× Staircase Lamp'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 6 — Lampu Tangga 2 Arah', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Tangga (10A)', 'Stair MCB (10A)'),
        makeCatalog('lamp-sconce', 'lamp1', 620, 82, 'Lampu Tangga', 'Staircase Lamp'),
        makeCatalog('switch-hotel', 'sw1', 290, 304, 'Saklar Lantai 1', '1st Floor Switch'),
        makeCatalog('switch-hotel', 'sw2', 660, 304, 'Saklar Lantai 2', '2nd Floor Switch'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'both-hotel',
          labelId: 'Kedua Saklar Tukar (Lantai 1 & 2) terhubung',
          labelEn: 'Both 2-Way Hotel switches wired',
          passed: countWiredComponents(components, wires, ['sw1', 'sw2']) === 2,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Tangga menyala (uji toggle dari kedua saklar!)',
          labelEn: 'Staircase Lamp energized (toggle either switch to verify!)',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-07-kamar-mandi-elcb',
    number: 7,
    difficulty: 'menengah',
    titleId: 'Kamar Mandi Anti-Setrum (Proteksi ELCB 30mA)',
    titleEn: 'Shock-Safe Bathroom Circuit (30mA ELCB Protection)',
    briefId:
      'Area basah seperti kamar mandi wajib dilindungi ELCB 30mA. Rakit jalur PLN › MCB 10A › ELCB 30mA › Saklar & Lampu + Stop Kontak ber-Ground. Pastikan Netral beban kembali lewat N-OUT ELCB!',
    briefEn:
      'Wet areas like bathrooms require 30mA ELCB protection. Wire Mains › 10A MCB › 30mA ELCB › Switch + Lamp & Grounded Socket. Ensure load Neutral returns through ELCB N-OUT!',
    hintId:
      'PENTING: PLN L1 › MCB IN; MCB OUT › ELCB L-IN; PLN N › ELCB N-IN. Semua beban ambil Fasa dari ELCB L-OUT dan kembalikan Netral ke ELCB N-OUT agar ELCB tidak trip!',
    hintEn:
      'IMPORTANT: Mains L1 › MCB IN; MCB OUT › ELCB L-IN; Mains N › ELCB N-IN. Feed loads from ELCB L-OUT and return Neutral to ELCB N-OUT so the ELCB stays balanced!',
    toolsId: ['Sumber PLN', 'MCB 10A', '1× ELCB 30mA', '1× Saklar', '1× Lampu', '1× Stop Kontak'],
    toolsEn: ['230V Mains', '10A MCB', '1× 30mA ELCB', '1× Switch', '1× Lamp', '1× Socket'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 7 — Kamar Mandi ELCB 30mA', [
        makeSupply(),
        makeMcb('mcb1', 238, 10, 'MCB Utama (10A)', 'Main MCB (10A)'),
        makeCatalog('elcb-30ma', 'elcb1', 385, 82, 'ELCB 30mA', '30mA ELCB'),
        makeCatalog('lamp-downlight', 'lamp1', 690, 82, 'Lampu Kamar Mandi', 'Bathroom Lamp'),
        makeCatalog('switch-single', 'sw1', 310, 304, 'Saklar Kamar Mandi', 'Bathroom Switch'),
        makeCatalog('socket-wall', 'sock1', 670, 304, 'Stop Kontak Shaver', 'Bathroom Socket'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'elcb-ok',
          labelId: 'ELCB 30mA terpasang seimbang (tidak trip)',
          labelEn: '30mA ELCB wired in balance (not tripped)',
          passed:
            countWiredComponents(components, wires, ['elcb1']) === 1 &&
            !sim.elcbTripped,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Kamar Mandi menyala aman',
          labelEn: 'Bathroom Lamp safely energized',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
        {
          id: 'sock-on',
          labelId: 'Stop Kontak aktif 230V + Ground (PE)',
          labelEn: 'Socket energized + Grounded (PE)',
          passed:
            sim.energizedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-08-taman-ldr',
    number: 8,
    difficulty: 'menengah',
    titleId: 'Lampu Teras & Taman Otomatis Malam (Sensor LDR)',
    titleEn: 'Automatic Night Garden Lamp (LDR Photocell)',
    briefId:
      'Buat lampu taman yang otomatis menyala saat malam tiba memakai Sensor Cahaya LDR (Photocell). Ingat: sensor LDR butuh kabel Fasa (L) DAN Netral (N) agar rangkaian sensornya bekerja!',
    briefEn:
      'Build a garden floodlight that turns on automatically at night using an LDR Photocell Sensor. Remember: an LDR needs both Phase (L) AND Neutral (N) to power its sensing circuit!',
    hintId:
      'MCB OUT › LDR pin L. PLN N › LDR pin N DAN Lampu Taman pin N. Lalu LDR pin LOAD › Lampu Taman pin L. Setelah simulasi ON, klik sensor LDR ke mode Malam (🌙) untuk mengujinya!',
    hintEn:
      'MCB OUT › LDR pin L. Mains N › LDR pin N AND Lamp pin N. Then LDR LOAD › Lamp pin L. Once simulation is ON, click the LDR sensor to Night mode (🌙)!',
    toolsId: ['Sumber PLN', 'MCB 10A', '1× Sensor Cahaya LDR', '1× Lampu Sorot Taman'],
    toolsEn: ['230V Mains', '10A MCB', '1× LDR Photocell', '1× Garden Floodlight'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 8 — Taman Otomatis LDR', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Taman (10A)', 'Garden MCB (10A)'),
        makeCatalog('lamp-floodlight', 'lamp1', 640, 82, 'Lampu Sorot Taman', 'Garden Floodlight'),
        makeCatalog('ldr-photocell', 'ldr1', 420, 304, 'Sensor Cahaya LDR', 'LDR Photocell'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'ldr-wired',
          labelId: 'Sensor LDR terpasang lengkap (L, N, LOAD)',
          labelEn: 'LDR Sensor wired (L, N, LOAD)',
          passed: countWiredComponents(components, wires, ['ldr1']) === 1,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Taman menyala saat LDR Mode Malam',
          labelEn: 'Garden Lamp lights up in LDR Night mode',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-09-ruang-keluarga-dimmer',
    number: 9,
    difficulty: 'menengah',
    titleId: 'Ruang Keluarga Nyaman (Saklar Dimmer + Stop Kontak TV)',
    titleEn: 'Cozy Family Room (Rotary Dimmer + TV Socket)',
    briefId:
      'Rakit instalasi ruang keluarga berisi 1 Lampu Downlight yang tingkat terangnya bisa diatur memakai Saklar Dimmer Putar, serta 1 Stop Kontak TV ber-Ground.',
    briefEn:
      'Wire a family room featuring 1 Downlight controlled by a Rotary Dimmer Switch plus 1 Grounded Wall Socket for the TV.',
    hintId:
      'Hubungkan MCB OUT ke pin L-IN Dimmer dan pin L Stop Kontak. Hubungkan pin DIM Dimmer › pin L Lampu Downlight. Sambungkan Netral ke Lampu & Stop Kontak, serta PE ke Stop Kontak. Putar tombol dimmer >0% saat simulasi!',
    hintEn:
      'Feed MCB OUT to Dimmer L-IN and Socket L. Wire Dimmer DIM › Downlight L. Tie Neutral to Lamp & Socket and PE to Socket. Turn dimmer >0% during simulation!',
    toolsId: ['Sumber PLN', 'MCB 10A', '1× Saklar Dimmer', '1× Downlight LED', '1× Stop Kontak TV'],
    toolsEn: ['230V Mains', '10A MCB', '1× Rotary Dimmer', '1× LED Downlight', '1× TV Socket'],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 9 — Ruang Keluarga Dimmer', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Ruang Keluarga (10A)', 'Lounge MCB (10A)'),
        makeCatalog('lamp-downlight', 'lamp1', 560, 82, 'Downlight Ruang Keluarga', 'Lounge Downlight'),
        makeCatalog('switch-dimmer', 'sw1', 300, 304, 'Saklar Dimmer', 'Rotary Dimmer'),
        makeCatalog('socket-wall', 'sock1', 660, 304, 'Stop Kontak TV', 'TV Socket'),
      ]),
    evaluate: (_components, _wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'lamp-on',
          labelId: 'Downlight menyala melalui Saklar Dimmer',
          labelEn: 'Downlight lit via Rotary Dimmer',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
        {
          id: 'sock-on',
          labelId: 'Stop Kontak TV aktif 230V + Ground (PE)',
          labelEn: 'TV Socket energized + Grounded (PE)',
          passed:
            sim.energizedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-10-mini-rumah-lengkap',
    number: 10,
    difficulty: 'menengah',
    titleId: 'Ujian Akhir Pemula: Mini Rumah 2 Grup + Bel Pintu',
    titleEn: 'Beginner Capstone: Dual-Group Mini Home + Doorbell',
    briefId:
      'Tantangan puncak tingkat pemula! Rakit rumah mini dengan 2 grup terpisah: MCB 6A untuk Saklar Seri (2 Lampu Kamar) + Tombol Bel & Bel Pintu, dan MCB 10A khusus Stop Kontak ber-Ground.',
    briefEn:
      'Beginner capstone! Wire a mini home with 2 separate groups: 6A MCB feeding a Series Switch (2 Room Lamps) + Bell Push & Chime, and a 10A MCB feeding a Grounded Socket.',
    hintId:
      'MCB 6A OUT › COM Saklar Seri & COM Tombol Bel; OUT1 › Lampu 1, OUT2 › Lampu 2, OUT Tombol Bel › Bel Pintu. MCB 10A OUT › Stop Kontak L. Semua pin N ke Netral PLN, dan pin PE Stop Kontak ke Ground PLN!',
    hintEn:
      '6A MCB OUT › Series Switch COM & Bell Push COM; OUT1 › Lamp 1, OUT2 › Lamp 2, Bell Push OUT › Door Chime. 10A MCB OUT › Socket L. Tie all N pins to Neutral and Socket PE to Ground!',
    toolsId: [
      'Sumber PLN',
      'MCB 6A & MCB 10A',
      '1× Saklar Seri',
      '2× Lampu Kamar',
      '1× Tombol Bel + Bel Pintu',
      '1× Stop Kontak',
    ],
    toolsEn: [
      '230V Mains',
      '6A & 10A MCBs',
      '1× Series Switch',
      '2× Room Lamps',
      '1× Bell Push + Door Chime',
      '1× Wall Socket',
    ],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 10 — Mini Rumah 2 Grup + Bel', [
        makeSupply(),
        makeMcb('mcb1', 228, 6, 'MCB Lampu (6A)', 'Lighting MCB (6A)'),
        makeMcb('mcb2', 356, 10, 'MCB Daya (10A)', 'Power MCB (10A)'),
        makeCatalog('lamp-ceiling', 'lamp1', 515, 82, 'Lampu Kamar 1', 'Room 1 Lamp'),
        makeCatalog('lamp-ceiling', 'lamp2', 690, 82, 'Lampu Kamar 2', 'Room 2 Lamp'),
        makeCatalog('bell-chime', 'bell1', 875, 82, 'Bel Pintu', 'Door Chime'),
        makeCatalog('switch-series', 'sw1', 210, 304, 'Saklar Seri (K1/K2)', 'Series Switch'),
        makeCatalog('switch-bell', 'swbell', 520, 304, 'Tombol Bel', 'Bell Push'),
        makeCatalog('socket-wall', 'sock1', 820, 304, 'Stop Kontak Utama', 'Main Socket'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'mcbs',
          labelId: 'Kedua MCB (6A & 10A) terpasang aktif',
          labelEn: 'Both 6A & 10A MCBs wired',
          passed: countWiredComponents(components, wires, ['mcb1', 'mcb2']) === 2,
        },
        {
          id: 'lamps',
          labelId: 'Lampu Kamar 1 & Kamar 2 menyala',
          labelEn: 'Both Room Lamps energized',
          passed:
            sim.energizedLampIds.includes('lamp1') &&
            sim.energizedLampIds.includes('lamp2'),
        },
        {
          id: 'bell',
          labelId: 'Tombol Bel & Bel Pintu terhubung ke rangkaian',
          labelEn: 'Bell Push & Door Chime wired into circuit',
          passed:
            countWiredComponents(components, wires, ['swbell', 'bell1']) === 2,
        },
        {
          id: 'sock',
          labelId: 'Stop Kontak aktif 230V + Ground (PE)',
          labelEn: 'Main Socket energized + Grounded (PE)',
          passed:
            sim.energizedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-11-tdos-cabang-stop-kontak',
    number: 11,
    difficulty: 'dasar',
    titleId: 'Cabang Stop Kontak & Saklar via T-Dos / Sambungan T',
    titleEn: 'Parallel Socket & Switch Branch via T-Dos / T-Joint',
    briefId:
      'Latihan anti-salah logika! Cabangkan jalur Fasa SEBELUM saklar menggunakan Kotak Sambung T-Dos (atau klik kabel Fasa lalu pakai Sambungan T) agar Stop Kontak tetap hidup 230V meski lampu dimatikan.',
    briefEn:
      'Master parallel Phase branching! Split live Phase BEFORE the switch using the T-Dos Junction Box (or click the Phase wire for a T-Joint splice) so the Wall Socket stays live at 230V even when the light is OFF.',
    hintId:
      'PLN L1 › MCB IN › MCB OUT › T-Dos L·A. Dari T-Dos L·B tarik 2 cabang: satu ke Saklar IN (lalu OUT › Lampu L), dan satu langsung ke Stop Kontak L! Sambungkan semua N lewat T-Dos N·A/N·B ke PLN N, serta PE ke Stop Kontak PE.',
    hintEn:
      'Mains L1 › MCB IN › MCB OUT › T-Dos L·A. From T-Dos L·B run 2 branches: one to Switch IN (OUT › Lamp L), and one straight to Socket L! Route Neutrals through T-Dos N·A/N·B to Mains N, and bond Socket PE to Mains PE.',
    toolsId: [
      'Sumber PLN',
      'MCB 10A',
      'Kotak Sambung T-Dos (X-Ray)',
      '1× Saklar Tunggal',
      '1× Lampu Plafon',
      '1× Stop Kontak',
    ],
    toolsEn: [
      '230V Mains',
      '10A MCB',
      'T-Dos Junction Box (X-Ray)',
      '1× Single Switch',
      '1× Ceiling Lamp',
      '1× Wall Socket',
    ],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 11 — Cabang Stop Kontak via T-Dos', [
        makeSupply(),
        makeMcb('mcb1', 250, 10, 'MCB Utama (10A)', 'Main MCB (10A)'),
        makeCatalog('junction-tdos', 'tdos1', 420, 82, 'Kotak Sambung T-Dos', 'T-Dos Junction Box'),
        makeCatalog('lamp-ceiling', 'lamp1', 640, 82, 'Lampu Ruang', 'Room Lamp'),
        makeCatalog('switch-single', 'sw1', 260, 308, 'Saklar Lampu', 'Light Switch'),
        makeCatalog('socket-wall', 'sock1', 610, 308, 'Stop Kontak 16A', 'Wall Socket 16A'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'branch-used',
          labelId: 'Menggunakan T-Dos atau Sambungan Kabel (Splice) untuk mencabang',
          labelEn: 'Uses T-Dos or Cable Splice node to branch Phase',
          passed:
            countWiredComponents(components, wires, ['tdos1']) === 1 ||
            components.some((c) => c.kind === 'splice-node'),
        },
        {
          id: 'no-series-socket',
          labelId: 'Stop Kontak paralel sebelum saklar (tidak ikut mati saat lampu OFF)',
          labelEn: 'Socket branched in parallel before switch (stays live when lamp OFF)',
          passed: !sim.violations.some((v) => v.code === 'SOCKET_SWITCHED_SERIES'),
        },
        {
          id: 'lamp-and-sock',
          labelId: 'Lampu menyala & Stop Kontak aktif 230V + Ground (PE)',
          labelEn: 'Lamp ON & Socket 230V Live + Grounded (PE)',
          passed:
            sim.energizedLampIds.includes('lamp1') &&
            sim.energizedSocketIds.includes('sock1') &&
            sim.groundedSocketIds.includes('sock1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-12-lampu-tl-ballast-starter',
    number: 12,
    difficulty: 'menengah',
    titleId: 'Rangkaian Lampu Neon TL (Ballast Magnetik + Starter)',
    titleEn: 'Conventional Fluorescent TL Tube (Ballast + Starter)',
    briefId:
      'Praktik klasik bengkel SMK! Rangkai Lampu Neon TL 36W melewati Saklar Tunggal dan Ballast Magnetik, lengkap dengan Starter TL untuk pemicu awal tabung neon.',
    briefEn:
      'Classic electrical workshop lab! Wire a 36W Fluorescent TL tube through a Single Switch and Magnetic Ballast choke, with a Glow Starter across the tube.',
    hintId:
      'PLN L1 › MCB IN › MCB OUT › Saklar IN › Saklar OUT › Ballast L › Ballast OUT › Lampu TL (L) & Starter S1. Sambungkan Lampu TL (N) & Starter S2 ke Netral PLN (N)!',
    hintEn:
      'Mains L1 › MCB IN › MCB OUT › Switch IN › Switch OUT › Ballast L › Ballast OUT › TL Lamp (L) & Starter S1. Connect TL Lamp (N) & Starter S2 to Mains Neutral (N)!',
    toolsId: [
      'Sumber PLN',
      'MCB 6A',
      '1× Saklar Tunggal',
      '1× Ballast Magnetik 36W',
      '1× Starter TL',
      '1× Lampu Neon TL 36W',
    ],
    toolsEn: [
      '230V Mains',
      '6A MCB',
      '1× Single Switch',
      '1× 36W Magnetic Ballast',
      '1× TL Glow Starter',
      '1× 36W Fluorescent TL Lamp',
    ],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 12 — Lampu TL Ballast + Starter', [
        makeSupply(),
        makeMcb('mcb1', 246, 6, 'MCB Lampu (6A)', 'Lighting MCB (6A)'),
        makeCatalog('tl-ballast', 'bal1', 410, 86, 'Ballast 36W', '36W Ballast'),
        makeCatalog('lamp-tl', 'tl1', 640, 86, 'Lampu TL 36W', '36W TL Lamp'),
        makeCatalog('switch-single', 'sw1', 250, 310, 'Saklar TL', 'TL Switch'),
        makeCatalog('tl-starter', 'st1', 560, 310, 'Starter TL', 'TL Starter'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'ballast-wired',
          labelId: 'Ballast Magnetik & Starter TL terhubung dalam rangkaian',
          labelEn: 'Magnetic Ballast & TL Starter wired in circuit',
          passed: countWiredComponents(components, wires, ['bal1', 'st1']) === 2,
        },
        {
          id: 'tl-on',
          labelId: 'Lampu Neon TL 36W menyala terang',
          labelEn: '36W Fluorescent TL Tube energized',
          passed: sim.energizedLampIds.includes('tl1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-13-timer-h3cr-koridor',
    number: 13,
    difficulty: 'menengah',
    titleId: 'Lampu Koridor Otomatis dengan Timer H3CR 8-Pin',
    titleEn: 'Automated Corridor Light with 8-Pin H3CR Timer',
    briefId:
      'Gunakan Timer Delay 8-Pin standar industri (Omron H3CR) untuk menyalakan lampu koridor secara otomatis setelah hitungan mundur 3 detik aktif!',
    briefEn:
      'Wire an industrial 8-Pin On-Delay Timer (H3CR) to automatically energize a corridor lamp after the 3-second countdown completes!',
    hintId:
      'PLN L1 › MCB IN › MCB OUT › Timer Pin 2 (Koil L) & jumper ke Pin 1 (COM). Timer Pin 7 (Koil N) › PLN N. Lalu Timer Pin 3 (NO) › Lampu Koridor (L), dan Lampu (N) › PLN N. Nyalakan MCB dan tunggu 3 detik!',
    hintEn:
      'Mains L1 › MCB IN › MCB OUT › Timer Pin 2 (Coil L) & jumper to Pin 1 (COM). Timer Pin 7 (Coil N) › Mains N. Then Timer Pin 3 (NO) › Corridor Lamp (L), and Lamp (N) › Mains N. Turn MCB ON and watch the 3s countdown!',
    toolsId: [
      'Sumber PLN',
      'MCB 6A',
      '1× Timer Delay 8-Pin (H3CR)',
      '1× Lampu Koridor',
    ],
    toolsEn: [
      '230V Mains',
      '6A MCB',
      '1× 8-Pin On-Delay Timer (H3CR)',
      '1× Corridor Lamp',
    ],
    buildLoadout: () =>
      buildScenarioLoadout('Soal 13 — Timer H3CR 8-Pin Koridor', [
        makeSupply(),
        makeMcb('mcb1', 260, 6, 'MCB Kontrol (6A)', 'Control MCB (6A)'),
        makeCatalog('timer-h3cr', 'tmr1', 450, 82, 'Timer H3CR 8-Pin', '8-Pin H3CR Timer'),
        makeCatalog('lamp-ceiling', 'lamp1', 710, 82, 'Lampu Koridor', 'Corridor Lamp'),
      ]),
    evaluate: (components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...standardSafetyChecks(sim, mcbClosed),
        {
          id: 'timer-wired',
          labelId: 'Koil (2–7) dan kontak Timer H3CR terpasang rapi',
          labelEn: 'H3CR Timer coil (2–7) and contacts wired',
          passed: countWiredComponents(components, wires, ['tmr1']) === 1,
        },
        {
          id: 'lamp-on',
          labelId: 'Lampu Koridor menyala setelah Timer H3CR aktif',
          labelEn: 'Corridor Lamp energized by H3CR Timer',
          passed: sim.energizedLampIds.includes('lamp1'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
]
