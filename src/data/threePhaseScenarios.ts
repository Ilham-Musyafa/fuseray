import type {
  BoardComponentDef,
  CircuitLoadoutJson,
  SimulationResult,
  WireConnection,
} from '../types/circuit'
import type { BeginnerScenario, ScenarioCheckItem } from './beginnerScenarios'
import { instantiateCatalogComponent } from './lightingCatalog'

function makeSupply3P(): BoardComponentDef {
  return {
    id: 'pln',
    kind: 'supply-3p',
    tag: 'PLN 3Φ',
    labelEn: '3-Phase Supply (400V R-S-T-N-PE)',
    labelId: 'Sumber PLN 3-Fasa (400V R-S-T)',
    x: 24,
    y: 72,
    width: 192,
    height: 126,
    pins: [
      { id: 'L1', label: 'R/L1', role: 'phase', dx: 24, dy: 110 },
      { id: 'L2', label: 'S/L2', role: 'phase', dx: 60, dy: 110 },
      { id: 'L3', label: 'T/L3', role: 'phase', dx: 96, dy: 110 },
      { id: 'N', label: 'N', role: 'neutral', dx: 132, dy: 110 },
      { id: 'PE', label: 'PE', role: 'earth', dx: 168, dy: 110 },
    ],
    coachEn: '400V 3-Phase AC Mains (R/L1, S/L2, T/L3 = 400V line-to-line; L-N = 230V control voltage; PE = Protective Earth).',
    coachId: 'Sumber PLN 3-Fasa 400V (antar fasa R-S-T = 400V, fasa ke Netral = 230V untuk rangkaian kontrol, PE = Ground).',
  }
}

function makeMcb3P(id = 'mcb1', x = 232): BoardComponentDef {
  return {
    id,
    kind: 'mcb-3p',
    tag: 'Q1 · 3P',
    labelEn: 'MCB 3-Phase (C16 · 400V)',
    labelId: 'MCB 3-Fasa (C16 · 400V)',
    x,
    y: 72,
    width: 176,
    height: 158,
    ratingAmps: 16,
    pins: [
      { id: 'L1', label: '1/L1', role: 'phase', dx: 30, dy: 18 },
      { id: 'L2', label: '3/L2', role: 'phase', dx: 88, dy: 18 },
      { id: 'L3', label: '5/L3', role: 'phase', dx: 146, dy: 18 },
      { id: 'T1', label: '2/T1', role: 'switched', dx: 30, dy: 140 },
      { id: 'T2', label: '4/T2', role: 'switched', dx: 88, dy: 140 },
      { id: 'T3', label: '6/T3', role: 'switched', dx: 146, dy: 140 },
      { id: 'PE', label: '⏚ PE', role: 'earth', dx: 164, dy: 79 },
    ],
    coachEn: '3-Pole MCB C16 (400V). Connect R-S-T to 1/L1, 3/L2, 5/L3 and bond PE to the panel earth lug.',
    coachId: 'MCB 3-Fasa C16 (400V). Masukkan R-S-T ke 1/L1, 3/L2, 5/L3 dan sambungkan PE ke lug Ground boks panel.',
  }
}

function makePart(
  catalogId: string,
  id: string,
  x: number,
  y: number,
  labelId: string,
  labelEn: string,
  tag?: string,
): BoardComponentDef {
  const base = instantiateCatalogComponent(catalogId, 1, { x, y })
  if (!base) {
    throw new Error(`Missing catalog item "${catalogId}" in threePhaseScenarios`)
  }
  return {
    ...base,
    id,
    tag: tag ?? base.tag,
    labelId,
    labelEn,
  }
}

function build3PLoadout(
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

function countWired(wires: WireConnection[], ids: string[]): number {
  const touched = new Set<string>()
  for (const w of wires) {
    touched.add(w.fromComponentId)
    touched.add(w.toComponentId)
  }
  return ids.filter((id) => touched.has(id)).length
}

function baseSafetyChecks(sim: SimulationResult, mcbClosed: boolean): ScenarioCheckItem[] {
  return [
    {
      id: 'mcb-on',
      labelId: 'MCB 3-Fasa dalam posisi ON (tidak trip)',
      labelEn: '3-Phase MCB is ON (not tripped)',
      passed: mcbClosed && !sim.mcbTripped,
    },
    {
      id: 'no-short',
      labelId: 'Aman tanpa korsleting 400V atau pelanggaran bahaya',
      labelEn: 'Zero 400V short-circuits or critical errors',
      passed: !sim.shortCircuit && !sim.violations.some((v) => v.severity === 'error'),
    },
  ]
}

export const THREE_PHASE_SCENARIOS: BeginnerScenario[] = [
  {
    id: 'scn-3p-01-phb-seimbang',
    number: 1,
    difficulty: 'dasar',
    titleId: 'Panel PHB 3-Fasa Seimbang (Busbar R–S–T + Indikator)',
    titleEn: 'Balanced 3-Phase PHB Panel (R–S–T Busbar + Indicator)',
    briefId:
      'Rakit panel distribusi PHB 3-Fasa! Bagi beban 3 grup lampu secara seimbang pada fasa R (L1), S (L2), dan T (L3) melalui Busbar Tembaga R–S–T lengkap dengan Lampu Indikator Fasa.',
    briefEn:
      'Build a balanced 3-Phase distribution panel! Split 3 lighting groups evenly across R (L1), S (L2), and T (L3) via the Copper Busbar with an R–S–T Phase Indicator bank.',
    hintId:
      'PLN R/S/T › MCB 3P (1/3/5) › keluaran (2/4/6) › Busbar R·IN/S·IN/T·IN. Dari Busbar R·OUT › Lampu R & Indikator R; S·OUT › Lampu S & Indikator S; T·OUT › Lampu T & Indikator T. Semua N ke PLN N!',
    hintEn:
      'Mains R/S/T › 3P MCB (1/3/5) › outputs (2/4/6) › Busbar R/S/T IN. Feed Lamp R + Indicator R from R·OUT, Lamp S from S·OUT, Lamp T from T·OUT, and tie all Neutrals to Mains N!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P C16', 'Busbar R–S–T', 'Indikator Fasa R–S–T', '3× Lampu Grup R/S/T'],
    toolsEn: ['400V 3P Mains', '3P MCB C16', 'R–S–T Busbar', 'R–S–T Indicator', '3× Group Lamps R/S/T'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #1 — PHB 3-Fasa Seimbang', [
        makeSupply3P(),
        makeMcb3P('mcb1', 232),
        makePart('dist-busbar-3p', 'bb1', 428, 92, 'Busbar R–S–T', 'R–S–T Busbar', 'BB1'),
        makePart('ind-pilot-rst', 'rst1', 648, 92, 'Indikator R–S–T', 'R–S–T Indicator', 'HRST'),
        makePart('load-lamp', 'lampR', 180, 316, 'Grup Fasa R', 'Phase R Group', 'LR'),
        makePart('load-lamp', 'lampS', 420, 316, 'Grup Fasa S', 'Phase S Group', 'LS'),
        makePart('load-lamp', 'lampT', 660, 316, 'Grup Fasa T', 'Phase T Group', 'LT'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'busbar-rst',
          labelId: 'Busbar R–S–T & Indikator Fasa terpasang',
          labelEn: 'R–S–T Busbar & Phase Indicator wired',
          passed: countWired(wires, ['bb1', 'rst1']) === 2,
        },
        {
          id: 'all-3-lamps',
          labelId: 'Ketiga lampu grup (R, S, T) menyala serentak',
          labelEn: 'All 3 phase group lamps (R, S, T) energized',
          passed:
            sim.energizedLampIds.includes('lampR') &&
            sim.energizedLampIds.includes('lampS') &&
            sim.energizedLampIds.includes('lampT'),
        },
        {
          id: 'balanced',
          labelId: 'Beban 3-Fasa seimbang (Imbalance ≤ 25%)',
          labelEn: 'Balanced 3-Phase load (Imbalance ≤ 25%)',
          passed:
            sim.phaseLoads.L1 > 0 &&
            sim.phaseLoads.L2 > 0 &&
            sim.phaseLoads.L3 > 0 &&
            sim.phaseImbalancePct <= 25,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-02-dol-pilot-lamps',
    number: 2,
    difficulty: 'dasar',
    titleId: 'Starter DOL + Lampu Indikator (RUN Hijau & TRIP Kuning)',
    titleEn: 'DOL Starter + Pilot Lamps (Green RUN & Amber TRIP)',
    briefId:
      'Rakit rangkaian motor 3-Fasa DOL lengkap dengan Lampu Pilot Hijau (RUN saat motor jalan) dan Lampu Pilot Kuning (TRIP otomatis menyala melalui TOR 97–98 NO saat beban lebih!).',
    briefEn:
      'Wire a complete 3-Phase DOL Motor Starter with a Green RUN Pilot Lamp and an Amber TRIP Pilot Lamp driven by TOR 97–98 NO on overload!',
    hintId:
      'Daya: MCB 3P (2/4/6) › KM1 (1/3/5) › KM1 (2/4/6) › Motor (U1/V1/W1) + PE. Kontrol: MCB 2/T1 › TOR 95–96 › PB Stop 1–2 › PB Start 3–4 (paralel KM1 13–14) › KM1 A1 & Pilot RUN X1; A2 & X2 › PLN N. Untuk TRIP: MCB 2/T1 › TOR 97 › TOR 98 › Pilot TRIP X1 (X2 › PLN N)!',
    hintEn:
      'Power: MCB 3P › KM1 (1-3-5 / 2-4-6) › Motor U1/V1/W1 + PE. Control: MCB T1 › TOR 95-96 › Stop › Start (latch 13-14) › KM1 A1 & RUN X1. For TRIP: MCB T1 › TOR 97-98 › TRIP X1!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'TOR (95–98)', 'Kontaktor KM1', 'PB Stop & Start', 'Pilot RUN & TRIP', 'Motor 3P'],
    toolsEn: ['3P Mains', '3P MCB', 'TOR (95–98)', 'Contactor KM1', 'Stop & Start PB', 'RUN & TRIP Pilots', '3P Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #2 — DOL + Pilot Lamp RUN & TRIP', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-tor', 'tor1', 420, 72, 'TOR (95–96 / 97–98)', 'TOR (95–96 / 97–98)', 'F2'),
        makePart('ctrl-contactor', 'km1', 586, 72, 'Kontaktor KM1', 'Contactor KM1', 'KM1'),
        makePart('ctrl-pb-stop', 'pb-stop', 40, 318, 'PB Stop (NC)', 'Stop PB (NC)', 'S0'),
        makePart('ctrl-pb-start', 'pb-start', 180, 318, 'PB Start (NO)', 'Start PB (NO)', 'S1'),
        makePart('ind-pilot-run', 'hRun', 326, 326, 'Pilot Hijau RUN', 'Green RUN Lamp', 'H1'),
        makePart('ind-pilot-trip', 'hTrip', 442, 326, 'Pilot Kuning TRIP', 'Amber TRIP Lamp', 'H3'),
        makePart('load-motor-3p', 'motor1', 580, 304, 'Motor Induksi 3P', '3P Induction Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'motor-run',
          labelId: 'Motor 3-Fasa berputar aktif melalui KM1 & TOR',
          labelEn: '3-Phase Motor running cleanly via KM1 & TOR',
          passed: sim.motorRunning && countWired(wires, ['tor1', 'km1']) === 2,
        },
        {
          id: 'pilot-run',
          labelId: 'Pilot Lamp Hijau (RUN) menyala saat motor jalan',
          labelEn: 'Green RUN Pilot Lamp lit while motor runs',
          passed: sim.energizedLampIds.includes('hRun'),
        },
        {
          id: 'pilot-trip-wired',
          labelId: 'Pilot Lamp Kuning (TRIP) tersambung ke TOR 97–98 NO',
          labelEn: 'Amber TRIP Pilot Lamp wired to TOR 97–98 NO',
          passed: countWired(wires, ['hTrip']) === 1,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-03-dol-estop-buzzer',
    number: 3,
    difficulty: 'dasar',
    titleId: 'DOL Industri + Emergency Stop & Buzzer Alarm',
    titleEn: 'Industrial DOL + Emergency Stop & Alarm Buzzer',
    briefId:
      'Tambahkan sistem keselamatan wajib pabrik: tombol jamur merah Emergency Stop (1–2 NC) di paling depan jalur kontrol dan Buzzer Alarm 85dB pada kontak TOR 97–98 NO.',
    briefEn:
      'Add mandatory factory safety: wire the latching red mushroom Emergency Stop (1–2 NC) at the front of the control loop and an 85dB Alarm Buzzer on TOR 97–98 NO.',
    hintId:
      'Pasang seri: MCB T1 › E-Stop (1–2 NC) › TOR (95–96 NC) › PB Stop › PB Start (paralel KM1 13–14) › KM1 A1. Sambungkan Buzzer X1 ke TOR 98 (dengan Fasa di TOR 97) dan X2 ke PLN N!',
    hintEn:
      'Wire in series: MCB T1 › E-Stop (1–2 NC) › TOR (95–96 NC) › Stop › Start (latch 13–14) › KM1 A1. Connect Buzzer X1 to TOR 98 (Phase on 97) and X2 to Mains N!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'Emergency Stop', 'TOR (95–98)', 'Kontaktor KM1', 'PB Stop/Start', 'Buzzer Alarm', 'Motor 3P'],
    toolsEn: ['3P Mains', '3P MCB', 'Emergency Stop', 'TOR (95–98)', 'Contactor KM1', 'Stop/Start PB', 'Alarm Buzzer', '3P Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #3 — DOL + E-Stop & Buzzer Alarm', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-tor', 'tor1', 420, 72, 'TOR (95–98)', 'TOR (95–98)', 'F2'),
        makePart('ctrl-contactor', 'km1', 586, 72, 'Kontaktor KM1', 'Contactor KM1', 'KM1'),
        makePart('ctrl-estop', 'es1', 30, 316, 'Emergency Stop', 'Emergency Stop', 'ES1'),
        makePart('ctrl-pb-stop', 'pb-stop', 174, 318, 'PB Stop', 'Stop PB', 'S0'),
        makePart('ctrl-pb-start', 'pb-start', 314, 318, 'PB Start', 'Start PB', 'S1'),
        makePart('ind-buzzer-panel', 'bz1', 456, 326, 'Buzzer Alarm', 'Alarm Buzzer', 'BZ1'),
        makePart('load-motor-3p', 'motor1', 580, 304, 'Motor 3P', '3P Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'estop-wired',
          labelId: 'Emergency Stop (ES1) terpasang seri di kontrol & tidak terkunci',
          labelEn: 'Emergency Stop (ES1) wired in control loop & released',
          passed:
            countWired(wires, ['es1']) === 1 &&
            !sim.diagnostics.some((d) => d.code === 'ESTOP_LATCHED'),
        },
        {
          id: 'buzzer-wired',
          labelId: 'Buzzer Alarm (BZ1) terpasang pada rangkaian proteksi',
          labelEn: 'Alarm Buzzer (BZ1) wired into fault circuit',
          passed: countWired(wires, ['bz1']) === 1,
        },
        {
          id: 'motor-run',
          labelId: 'Motor 3-Fasa berjalan aman melalui KM1',
          labelEn: '3-Phase Motor running safely via KM1',
          passed: sim.motorRunning,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-04-forward-reverse',
    number: 4,
    difficulty: 'menengah',
    titleId: 'Motor Forward–Reverse + Interlock Ganda (21–22 NC)',
    titleEn: 'Forward–Reverse Motor + Dual NC Interlock (21–22)',
    briefId:
      'Rakit kontrol motor 2 arah (Maju CW / Mundur CCW) menggunakan KM1 & KM2! Wajib pasang interlock silang NC 21–22 agar KM1 dan KM2 mustahil aktif bersamaan.',
    briefEn:
      'Wire a bidirectional (CW/CCW) motor starter using KM1 & KM2! Cross-interlock both coils via NC 21–22 so KM1 and KM2 can never short L1↔L3 together.',
    hintId:
      'Tukar 2 fasa (L1 ↔ L3) pada keluaran daya KM2 ke Motor! Pada kontrol: jalur ke koil KM1 A1 wajib melewati KM2 (21–22 NC), dan jalur ke koil KM2 A1 wajib melewati KM1 (21–22 NC).',
    hintEn:
      'Swap 2 phases (L1 ↔ L3) on KM2 power outputs to the Motor! In control: route KM1 coil through KM2 NC 21–22, and KM2 coil through KM1 NC 21–22.',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'KM1 (FWD)', 'KM2 (REV)', 'PB Stop', 'PB FWD & REV', 'Motor 3P'],
    toolsEn: ['3P Mains', '3P MCB', 'KM1 (FWD)', 'KM2 (REV)', 'Stop PB', 'FWD & REV PBs', '3P Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #4 — Forward-Reverse + Interlock', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-contactor', 'km1', 420, 72, 'KM1 (Maju CW)', 'KM1 (FWD CW)', 'KM1'),
        makePart('ctrl-contactor', 'km2', 676, 72, 'KM2 (Mundur CCW)', 'KM2 (REV CCW)', 'KM2'),
        makePart('ctrl-pb-stop', 'pb-stop', 40, 318, 'PB Stop', 'Stop PB', 'S0'),
        makePart('ctrl-pb-start', 'pb-fwd', 184, 318, 'PB Maju (FWD)', 'FWD PB', 'S1'),
        makePart('ctrl-pb-start', 'pb-rev', 328, 318, 'PB Mundur (REV)', 'REV PB', 'S2'),
        makePart('load-motor-3p', 'motor1', 540, 304, 'Motor 3P', '3P Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'both-km',
          labelId: 'KM1 (FWD) dan KM2 (REV) keduanya terpasang di rangkaian',
          labelEn: 'Both KM1 (FWD) & KM2 (REV) wired in circuit',
          passed: countWired(wires, ['km1', 'km2']) === 2,
        },
        {
          id: 'no-interlock-err',
          labelId: 'Interlock silang NC 21–22 terpasang (bebas MISSING_INTERLOCK)',
          labelEn: 'Cross-interlock NC 21–22 wired (no MISSING_INTERLOCK)',
          passed: !sim.violations.some((v) => v.code === 'MISSING_INTERLOCK'),
        },
        {
          id: 'motor-run',
          labelId: 'Motor 3-Fasa berjalan mulus (CW atau CCW)',
          labelEn: '3-Phase Motor running smoothly (CW or CCW)',
          passed: sim.motorRunning && (sim.motorDirection === 'cw' || sim.motorDirection === 'ccw'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-05-star-delta',
    number: 5,
    difficulty: 'menengah',
    titleId: 'Motor Star–Delta (Y-Δ) 6-Terminal + Timer H3CR',
    titleEn: 'Star–Delta (Y-Δ) 6-Terminal Motor + H3CR Timer',
    briefId:
      'Ikon utama instalasi industri 3-Fasa! Rangkai Motor 6-Terminal (U1-V1-W1 & W2-U2-V2) agar start lembut di mode Bintang (Y · 33% arus) lalu berpindah otomatis ke mode Segitiga (Δ · 100%) via Timer H3CR!',
    briefEn:
      'The signature industrial 3-Phase starter! Wire the 6-Terminal Motor (U1-V1-W1 & W2-U2-V2) for smooth Star (Y · 33% current) start and Delta (Δ · 100%) full-power run with the H3CR Timer!',
    hintId:
      'KM-Utama menyuplai R-S-T ke U1-V1-W1. Untuk Star (Y): KM-Star menjumper W2↔U2↔V2 bersama (tanpa fasa langsung!). Untuk Delta (Δ): KM-Delta menyambung silang L1→W2, L2→U2, L3→V2! Pasang interlock NC 21–22 antara KM-Star & KM-Delta.',
    hintEn:
      'KM-Main feeds R-S-T to U1-V1-W1. For Star (Y): KM-Star bridges W2↔U2↔V2 together (no direct live feed!). For Delta (Δ): KM-Delta cross-feeds L1→W2, L2→U2, L3→V2! Interlock KM-Star & KM-Delta via NC 21–22.',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'KM-Utama', 'KM-Star (Y)', 'KM-Delta (Δ)', 'Timer H3CR 8-Pin', 'Motor 6-Terminal Y-Δ'],
    toolsEn: ['3P Mains', '3P MCB', 'KM-Main', 'KM-Star (Y)', 'KM-Delta (Δ)', '8-Pin H3CR Timer', '6-Term Y-Δ Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #5 — Motor Star-Delta (Y-Δ) 6-Terminal', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-contactor', 'kmMain', 420, 72, 'KM1 (Utama)', 'KM1 (Main)', 'KM1'),
        makePart('ctrl-contactor', 'kmStar', 676, 72, 'KM2 (Star Y)', 'KM2 (Star Y)', 'KMY'),
        makePart('ctrl-contactor', 'kmDelta', 34, 308, 'KM3 (Delta Δ)', 'KM3 (Delta Δ)', 'KMΔ'),
        makePart('sw-timer-h3cr', 'tmr1', 292, 304, 'Timer H3CR (Y→Δ)', 'H3CR Timer (Y→Δ)', 'KT1'),
        makePart('load-motor-3p-yd', 'motorYd', 524, 300, 'Motor 6-Terminal Y-Δ', '6-Terminal Y-Δ Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'no-yd-err',
          labelId: 'Bebas kesalahan pasangan kumparan / korslet Y+Δ',
          labelEn: 'Zero Star-Delta winding or Y+Δ interlock errors',
          passed: !sim.violations.some((v) => v.code === 'STAR_DELTA_WIRING_ERROR'),
        },
        {
          id: 'yd-hardware',
          labelId: 'Motor 6-Terminal Y-Δ & Kontaktor Star/Delta terhubung',
          labelEn: '6-Terminal Y-Δ Motor & Star/Delta contactors wired',
          passed: countWired(wires, ['motorYd', 'kmMain']) === 2,
        },
        {
          id: 'yd-running',
          labelId: 'Motor 6-Terminal aktif di mode Star (Y · 33%) atau Delta (Δ · 100%)',
          labelEn: '6-Terminal Motor running in Star (Y · 33%) or Delta (Δ · 100%)',
          passed:
            sim.motorRunning &&
            (sim.motorStarDeltaMode === 'star' || sim.motorStarDeltaMode === 'delta'),
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-06-sequential-2motor',
    number: 6,
    difficulty: 'menengah',
    titleId: 'Kontrol 2 Kontaktor Berurutan (Sequential Conveyor)',
    titleEn: '2-Stage Sequential Conveyor Start (KM1 → KM2)',
    briefId:
      'Standar jalur conveyor pabrik! Kontaktor KM2 (Conveyor 2) hanya boleh bisa dinyalakan SETELAH Kontaktor KM1 (Conveyor 1) aktif terlebih dahulu melalui kontak bantu NO 13–14 KM1.',
    briefEn:
      'Factory conveyor interlock! Contactor KM2 (Conveyor 2) must only energize AFTER Contactor KM1 (Conveyor 1) is already latched via KM1 NO 13–14.',
    hintId:
      'Rakit KM1 sebagai DOL biasa dengan pengunci 13–14 & Pilot RUN 1. Ambil suplai PB Start 2 dari keluaran pin 14 NO KM1 (agar PB Start 2 tidak bertegangan sebelum KM1 aktif!), lalu kunci KM2 & nyalakan Pilot RUN 2!',
    hintEn:
      'Wire KM1 as a standard latched DOL + RUN 1 lamp. Feed PB Start 2 from KM1 pin 14 NO so KM2 can only start after KM1 is latched, then latch KM2 + RUN 2 lamp!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'KM1 (Conveyor 1)', 'KM2 (Conveyor 2)', 'PB Stop', 'PB Start 1 & 2', '2× Pilot RUN'],
    toolsEn: ['3P Mains', '3P MCB', 'KM1 (Conveyor 1)', 'KM2 (Conveyor 2)', 'Stop PB', 'Start 1 & 2 PBs', '2× RUN Pilots'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #6 — Sequential 2 Kontaktor Conveyor', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-contactor', 'km1', 420, 72, 'KM1 (Conveyor 1)', 'KM1 (Conveyor 1)', 'KM1'),
        makePart('ctrl-contactor', 'km2', 676, 72, 'KM2 (Conveyor 2)', 'KM2 (Conveyor 2)', 'KM2'),
        makePart('ctrl-pb-stop', 'pb-stop', 40, 318, 'PB Stop Utama', 'Master Stop PB', 'S0'),
        makePart('ctrl-pb-start', 'pb-s1', 184, 318, 'Start Conv 1', 'Start Conv 1', 'S1'),
        makePart('ctrl-pb-start', 'pb-s2', 328, 318, 'Start Conv 2', 'Start Conv 2', 'S2'),
        makePart('ind-pilot-run', 'h1', 484, 326, 'RUN Conv 1', 'Conv 1 RUN', 'H1'),
        makePart('ind-pilot-run', 'h2', 604, 326, 'RUN Conv 2', 'Conv 2 RUN', 'H2'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'both-latched',
          labelId: 'KM1 dan KM2 keduanya aktif (latched) secara berurutan',
          labelEn: 'Both KM1 & KM2 energized (latched) sequentially',
          passed:
            sim.latchedContactorIds.includes('km1') &&
            sim.latchedContactorIds.includes('km2'),
        },
        {
          id: 'both-pilots',
          labelId: 'Kedua lampu indikator RUN Conveyor 1 & 2 menyala',
          labelEn: 'Both Conveyor 1 & 2 RUN pilot lamps energized',
          passed:
            sim.energizedLampIds.includes('h1') &&
            sim.energizedLampIds.includes('h2') &&
            countWired(wires, ['km1', 'km2']) === 2,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-07-manual-auto-limit',
    number: 7,
    difficulty: 'menengah',
    titleId: 'Panel Manual–Off–Auto (Selector M-0-A + Limit Switch)',
    titleEn: 'Manual–Off–Auto Panel (M-0-A Selector + Limit Switch)',
    briefId:
      'Bangun panel dual-mode industri! Posisi MAN menyalakan motor lewat PB Start, posisi 0 mematikan total, dan posisi AUTO memicu motor secara otomatis saat Limit Switch (13–14 NO) tertekan.',
    briefEn:
      'Build a dual-mode industrial panel! MAN runs the motor via Start PB, 0 cuts control completely, and AUTO triggers the motor automatically when the Limit Switch (13–14 NO) actuates.',
    hintId:
      'MCB T1 › Selector IN (COM). Keluaran MAN › PB Start (3–4) › KM1 A1. Keluaran AUTO › Limit Switch (13–14 NO) › KM1 A1. Klik knob Selector ke MAN atau AUTO lalu uji!',
    hintEn:
      'MCB T1 › Selector IN (COM). MAN output › Start PB (3–4) › KM1 A1. AUTO output › Limit Switch (13–14 NO) › KM1 A1. Click Selector to MAN or AUTO to test!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'Kontaktor KM1', 'Selector MAN–0–AUTO', 'PB Start', 'Limit Switch', 'Motor 3P'],
    toolsEn: ['3P Mains', '3P MCB', 'Contactor KM1', 'MAN–0–AUTO Selector', 'Start PB', 'Limit Switch', '3P Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #7 — Panel Manual-Off-Auto + Limit Switch', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('ctrl-contactor', 'km1', 430, 72, 'Kontaktor KM1', 'Contactor KM1', 'KM1'),
        makePart('ctrl-selector-moa', 'sa1', 36, 316, 'Selector M–0–A', 'M–0–A Selector', 'SA1'),
        makePart('ctrl-pb-start', 'pb-start', 194, 318, 'PB Start (MAN)', 'MAN Start PB', 'S1'),
        makePart('ctrl-limit-switch', 'ls1', 338, 316, 'Limit Switch (AUTO)', 'AUTO Limit Switch', 'LS1'),
        makePart('load-motor-3p', 'motor1', 506, 304, 'Motor 3P', '3P Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'selector-limit',
          labelId: 'Selector MAN–0–AUTO & Limit Switch terpasang di rangkaian kontrol',
          labelEn: 'MAN–0–AUTO Selector & Limit Switch wired into control loop',
          passed: countWired(wires, ['sa1', 'ls1']) === 2,
        },
        {
          id: 'motor-run',
          labelId: 'Motor 3-Fasa berputar aktif (uji via MAN atau AUTO)',
          labelEn: '3-Phase Motor running cleanly (tested in MAN or AUTO)',
          passed: sim.motorRunning,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
  {
    id: 'scn-3p-08-pfr-panel-meter',
    number: 8,
    difficulty: 'menengah',
    titleId: 'Proteksi Hilang Fasa (PFR) & Panel Meter Digital 400V',
    titleEn: 'Phase Failure Protection (PFR) & 400V Digital Meter',
    briefId:
      'Ujian akhir Panel 3-Fasa! Lindungi motor mahal dengan Phase Failure Relay (PFR) yang memantau R–S–T (kontak 15–18 NO ke kontrol, 15–16 NC ke Buzzer) plus Panel Meter Digital 400V live.',
    briefEn:
      '3-Phase Capstone! Protect an industrial motor with a Phase Failure Relay (PFR) monitoring R–S–T (15–18 NO to control, 15–16 NC to Alarm Buzzer) plus a live 400V Digital Panel Meter.',
    hintId:
      'Hubungkan R, S, T dari MCB 3P ke PFR (L1/L2/L3) dan Panel Meter (L1/L2/L3 + N). Seri-kan PFR 15–18 NO sebelum koil KM1 A1, dan PFR 15–16 NC ke Buzzer Alarm (X1–X2)!',
    hintEn:
      'Wire R, S, T from 3P MCB to PFR (L1/L2/L3) and Panel Meter (L1/L2/L3 + N). Series PFR 15–18 NO before KM1 coil A1, and PFR 15–16 NC to Alarm Buzzer (X1–X2)!',
    toolsId: ['PLN 3-Fasa', 'MCB 3P', 'Phase Failure Relay (PFR)', 'Panel Meter 3P Digital', 'Kontaktor KM1', 'Buzzer Alarm', 'Motor 3P'],
    toolsEn: ['3P Mains', '3P MCB', 'Phase Failure Relay (PFR)', '3P Digital Meter', 'Contactor KM1', 'Alarm Buzzer', '3P Motor'],
    buildLoadout: () =>
      build3PLoadout('Soal 3P #8 — Proteksi PFR & Panel Meter 400V', [
        makeSupply3P(),
        makeMcb3P('mcb1', 228),
        makePart('prot-pfr-3p', 'pfr1', 420, 72, 'Phase Failure Relay', 'Phase Failure Relay', 'KF1'),
        makePart('meter-3p-digital', 'pm1', 590, 82, 'Panel Meter 400V', '400V Panel Meter', 'PM1'),
        makePart('ctrl-contactor', 'km1', 40, 308, 'Kontaktor KM1', 'Contactor KM1', 'KM1'),
        makePart('ind-buzzer-panel', 'bz1', 300, 326, 'Buzzer Hilang Fasa', 'Phase-Loss Buzzer', 'BZ1'),
        makePart('load-motor-3p', 'motor1', 432, 304, 'Motor 3P', '3P Motor', 'M1'),
      ]),
    evaluate: (_components, wires, sim, mcbClosed) => {
      const checks: ScenarioCheckItem[] = [
        ...baseSafetyChecks(sim, mcbClosed),
        {
          id: 'pfr-ok',
          labelId: 'PFR terhubung ke 3 fasa lengkap (bebas PFR_PHASE_LOSS)',
          labelEn: 'PFR wired to all 3 phases cleanly (no PFR_PHASE_LOSS)',
          passed:
            countWired(wires, ['pfr1']) === 1 &&
            !sim.violations.some((v) => v.code === 'PFR_PHASE_LOSS'),
        },
        {
          id: 'meter-wired',
          labelId: 'Panel Meter 400V Digital terhubung memantau R–S–T',
          labelEn: '400V Digital Panel Meter wired monitoring R–S–T',
          passed: countWired(wires, ['pm1']) === 1,
        },
        {
          id: 'motor-run',
          labelId: 'Motor 3-Fasa berjalan aman di bawah proteksi PFR',
          labelEn: '3-Phase Motor running safely under PFR protection',
          passed: sim.motorRunning,
        },
      ]
      return { passed: checks.every((c) => c.passed), checks }
    },
  },
]
