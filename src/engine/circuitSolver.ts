import { getDefaultWattsForKind } from '../data/lightingCatalog'
import type {
  BoardComponentDef,
  CircuitViolation,
  SimulationResult,
  WireConnection,
} from '../types/circuit'

function pinKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`
}

function addEdge(adj: Map<string, Set<string>>, a: string, b: string): void {
  if (!adj.has(a)) adj.set(a, new Set())
  if (!adj.has(b)) adj.set(b, new Set())
  adj.get(a)!.add(b)
  adj.get(b)!.add(a)
}

function buildConductiveGraph(
  components: BoardComponentDef[],
  wires: WireConnection[],
  mcbClosed: boolean,
  switchStates: Record<string, boolean>,
  torTripped = false,
  latchedContactorIds: Set<string> = new Set(),
  elcbTripped = false,
  ldrNightMode = true,
  poweredSmartIds: Set<string> = new Set(),
): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>()

  // External user wires
  for (const w of wires) {
    addEdge(
      adj,
      pinKey(w.fromComponentId, w.fromPinId),
      pinKey(w.toComponentId, w.toPinId),
    )
  }

  // Internal closed switch / breaker / relay contacts
  for (const comp of components) {
    if (comp.kind === 'mcb' && mcbClosed) {
      addEdge(adj, pinKey(comp.id, 'IN'), pinKey(comp.id, 'OUT'))
    } else if (comp.kind === 'elcb' && !elcbTripped) {
      // 2-pole ELCB/RCCB 30mA switches both Phase and Neutral simultaneously
      addEdge(adj, pinKey(comp.id, 'LIN'), pinKey(comp.id, 'LOUT'))
      addEdge(adj, pinKey(comp.id, 'NIN'), pinKey(comp.id, 'NOUT'))
    } else if (comp.kind === 'ldr' && ldrNightMode) {
      // Dusk-to-dawn LDR Photoswitch closes L -> LOAD at Night
      addEdge(adj, pinKey(comp.id, 'L'), pinKey(comp.id, 'LOAD'))
    } else if (
      (comp.kind === 'switch-single' ||
        comp.kind === 'switch-pullcord' ||
        comp.kind === 'switch-bell' ||
        comp.kind === 'switch-dimmer' ||
        comp.kind === 'switch-touch' ||
        comp.kind === 'switch-combo') &&
      switchStates[comp.id]
    ) {
      addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
    } else if (
      (comp.kind === 'switch-pir' ||
        comp.kind === 'switch-timer' ||
        comp.kind === 'switch-remote' ||
        comp.kind === 'switch-smart' ||
        comp.kind === 'switch-keycard') &&
      switchStates[comp.id] &&
      poweredSmartIds.has(comp.id)
    ) {
      addEdge(adj, pinKey(comp.id, 'L'), pinKey(comp.id, 'LOAD'))
    } else if (comp.kind === 'switch-dpst' && switchStates[comp.id]) {
      addEdge(adj, pinKey(comp.id, 'LIN'), pinKey(comp.id, 'LOUT'))
      addEdge(adj, pinKey(comp.id, 'NIN'), pinKey(comp.id, 'NOUT'))
    } else if (comp.kind === 'switch-series') {
      if (switchStates[`${comp.id}:1`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
      }
      if (switchStates[`${comp.id}:2`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L2'))
      }
    } else if (comp.kind === 'switch-triple') {
      if (switchStates[`${comp.id}:1`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
      }
      if (switchStates[`${comp.id}:2`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L2'))
      }
      if (switchStates[`${comp.id}:3`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L3'))
      }
    } else if (comp.kind === 'junction-box') {
      addEdge(adj, pinKey(comp.id, 'L1'), pinKey(comp.id, 'L2'))
      addEdge(adj, pinKey(comp.id, 'N1'), pinKey(comp.id, 'N2'))
    } else if (comp.kind === 'pe-bus') {
      // 4-way Brass PE Earth Busbar: E1 ↔ E2 ↔ E3 ↔ E4 all interconnected
      addEdge(adj, pinKey(comp.id, 'E1'), pinKey(comp.id, 'E2'))
      addEdge(adj, pinKey(comp.id, 'E2'), pinKey(comp.id, 'E3'))
      addEdge(adj, pinKey(comp.id, 'E3'), pinKey(comp.id, 'E4'))
      addEdge(adj, pinKey(comp.id, 'E1'), pinKey(comp.id, 'E3'))
      addEdge(adj, pinKey(comp.id, 'E1'), pinKey(comp.id, 'E4'))
      addEdge(adj, pinKey(comp.id, 'E2'), pinKey(comp.id, 'E4'))
    } else if (comp.kind === 'switch-hotel') {
      const targetPin = switchStates[comp.id] ? 'T2' : 'T1'
      addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, targetPin))
    } else if (comp.kind === 'switch-cross') {
      if (switchStates[comp.id]) {
        addEdge(adj, pinKey(comp.id, 'A1'), pinKey(comp.id, 'B2'))
        addEdge(adj, pinKey(comp.id, 'A2'), pinKey(comp.id, 'B1'))
      } else {
        addEdge(adj, pinKey(comp.id, 'A1'), pinKey(comp.id, 'B1'))
        addEdge(adj, pinKey(comp.id, 'A2'), pinKey(comp.id, 'B2'))
      }
    } else if (comp.kind === 'tor' && !torTripped) {
      // TOR 95-96 is Normally Closed (opens when overload trips)
      addEdge(adj, pinKey(comp.id, '95'), pinKey(comp.id, '96'))
    } else if (comp.kind === 'pb-stop' && !switchStates[comp.id]) {
      // PB Stop 1-2 is Normally Closed (opens when STOP is pressed)
      addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '2'))
    } else if (comp.kind === 'pb-start' && switchStates[comp.id]) {
      // PB Start / PB Rev 3-4 is Normally Open (closes when pressed)
      addEdge(adj, pinKey(comp.id, '3'), pinKey(comp.id, '4'))
    } else if (comp.kind === 'contactor' && latchedContactorIds.has(comp.id)) {
      // Auxiliary NO 13-14 closes when this contactor's coil is energized
      addEdge(adj, pinKey(comp.id, '13'), pinKey(comp.id, '14'))
    }
  }

  return adj
}

function bfsReachable(adj: Map<string, Set<string>>, start: string): Set<string> {
  const visited = new Set<string>([start])
  const queue: string[] = [start]

  while (queue.length > 0) {
    const curr = queue.shift()!
    const neighbors = adj.get(curr)
    if (!neighbors) continue
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next)
        queue.push(next)
      }
    }
  }

  return visited
}

export function solveCircuit(
  components: BoardComponentDef[],
  wires: WireConnection[],
  mcbClosed: boolean,
  switchStates: Record<string, boolean>,
  torTripped = false,
  elcbTripped = false,
  ldrNightMode = true,
): SimulationResult {
  const violations: CircuitViolation[] = []

  // Pass 1: Evaluate base graph before contactor latching
  const adjBase = buildConductiveGraph(
    components,
    wires,
    mcbClosed,
    switchStates,
    torTripped,
    new Set(),
    elcbTripped,
    ldrNightMode,
  )
  let phaseNodes = bfsReachable(adjBase, pinKey('pln', 'L'))
  let neutralNodes = bfsReachable(adjBase, pinKey('pln', 'N'))
  const earthNodes = bfsReachable(adjBase, pinKey('pln', 'PE'))

  // Powered smart/sensor relays (PIR, Timer, RF, Wi-Fi, Keycard) require Neutral (N) wired
  const poweredSmartIds = new Set<string>()
  for (const c of components) {
    if (
      c.kind === 'switch-pir' ||
      c.kind === 'switch-timer' ||
      c.kind === 'switch-remote' ||
      c.kind === 'switch-smart' ||
      c.kind === 'switch-keycard'
    ) {
      if (neutralNodes.has(pinKey(c.id, 'N'))) {
        poweredSmartIds.add(c.id)
      }
    }
  }
  if (poweredSmartIds.size > 0) {
    const adjSmart = buildConductiveGraph(
      components,
      wires,
      mcbClosed,
      switchStates,
      torTripped,
      new Set(),
      elcbTripped,
      ldrNightMode,
      poweredSmartIds,
    )
    phaseNodes = bfsReachable(adjSmart, pinKey('pln', 'L'))
    neutralNodes = bfsReachable(adjSmart, pinKey('pln', 'N'))
  }

  // Check which magnetic contactors (KM1 FWD, KM2 REV) have coil A1-A2 energized
  const contactors = components.filter((c) => c.kind === 'contactor')
  const hasElcb = components.some((c) => c.kind === 'elcb')
  const latchedContactorIds = new Set<string>()
  if (contactors.length > 0 && mcbClosed && !torTripped && !(hasElcb && elcbTripped)) {
    for (const c of contactors) {
      const coilLive =
        (phaseNodes.has(pinKey(c.id, 'A1')) &&
          neutralNodes.has(pinKey(c.id, 'A2'))) ||
        (phaseNodes.has(pinKey(c.id, 'A2')) &&
          neutralNodes.has(pinKey(c.id, 'A1')))
      if (coilLive) latchedContactorIds.add(c.id)
    }
    if (latchedContactorIds.size > 0) {
      const adjLatched = buildConductiveGraph(
        components,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
        latchedContactorIds,
        elcbTripped,
        ldrNightMode,
      )
      phaseNodes = bfsReachable(adjLatched, pinKey('pln', 'L'))
      neutralNodes = bfsReachable(adjLatched, pinKey('pln', 'N'))
    }
  }
  let contactorLatched = latchedContactorIds.size > 0

  // 1. Short-circuit detection (Phase directly reaches Neutral or Earth)
  const shortToNeutral = phaseNodes.has(pinKey('pln', 'N'))
  const shortToEarth = phaseNodes.has(pinKey('pln', 'PE'))
  const shortCircuit = shortToNeutral || shortToEarth
  const mcbTripped = shortCircuit && mcbClosed
  if (shortCircuit) {
    contactorLatched = false
    latchedContactorIds.clear()
    violations.push({
      code: 'SHORT_CIRCUIT',
      severity: 'error',
      titleEn: shortToEarth
        ? 'Ground Fault (Phase → PE Earth) — Breaker Tripped!'
        : 'Direct Short Circuit (Phase L1 ↔ Neutral N)',
      titleId: shortToEarth
        ? 'Gangguan Hubung Tanah (Fase → Ground PE) — MCB Trip!'
        : 'Korsleting Langsung (Fase L1 ↔ Netral N)',
      detailEn: shortToEarth
        ? mcbTripped
          ? 'MCB tripped immediately due to a Phase-to-Earth Ground Fault! Remove the direct connection between live Phase (L) and Protective Earth (PE).'
          : 'Dangerous Ground Fault path (Phase → PE Earth) detected before closing MCB. Remove the direct Phase-to-PE bridge before energizing.'
        : mcbTripped
          ? 'MCB C10 tripped immediately to prevent fire! Remove the direct low-resistance path between Phase and Neutral.'
          : 'Dangerous short-circuit path detected before closing MCB. Do not energize until the direct Phase-to-Neutral bridge is removed.',
      detailId: shortToEarth
        ? mcbTripped
          ? 'MCB langsung TRIP akibat gangguan hubung tanah (Fase → PE)! Lepas sambungan langsung antara kabel Fase dan Ground (PE).'
          : 'Jalur gangguan hubung tanah (Fase → PE) terdeteksi sebelum MCB dinyalakan. Perbaiki sambungan langsung Fase ke Ground terlebih dahulu.'
        : mcbTripped
          ? 'MCB C10 langsung TRIP untuk mencegah kebakaran! Lepas kabel yang menghubungkan Fase langsung ke Netral tanpa beban.'
          : 'Jalur korsleting terdeteksi sebelum MCB dinyalakan. Perbaiki sambungan langsung Fase ke Netral terlebih dahulu.',
      affectedPins: [
        pinKey('pln', 'L'),
        pinKey('pln', shortToEarth ? 'PE' : 'N'),
      ],
    })
  }

  // 1b. Downstream Neutral–Earth Bridge (N ↔ PE) warning
  if (!shortCircuit && neutralNodes.has(pinKey('pln', 'PE'))) {
    violations.push({
      code: 'NEUTRAL_EARTH_BRIDGE',
      severity: 'warning',
      titleEn: 'Neutral–Earth Bridge Detected (N ↔ PE)',
      titleId: 'Terdeteksi Sambungan Netral–Ground (N ↔ PE)',
      detailEn:
        'Neutral (N) and Protective Earth (PE) must stay isolated downstream to prevent ELCB/RCCB nuisance tripping and dangerous chassis voltage rise on metal enclosures.',
      detailId:
        'Netral (N) dan Ground (PE) wajib tetap terpisah pada instalasi hilir untuk mencegah ELCB/RCCB sering trip dan kenaikan tegangan sentuh pada bodi logam peralatan.',
      affectedPins: [pinKey('pln', 'N'), pinKey('pln', 'PE')],
    })
  }

  // TOR Overload Trip violation notice
  if (torTripped && components.some((c) => c.kind === 'tor')) {
    violations.push({
      code: 'TOR_TRIPPED',
      severity: 'warning',
      titleEn: 'Thermal Overload Relay (95–96) Tripped',
      titleId: 'Thermal Overload Relay (95–96) TRIP',
      detailEn:
        'Overload protection opened NC contact 95–96, cutting KM1 coil power to protect the 3-phase motor. Click RESET on TOR to resume.',
      detailId:
        'Proteksi beban lebih membuka kontak NC 95–96 dan memutus koil KM1 agar motor 3-phase tidak terbakar. Klik RESET pada TOR untuk memulai ulang.',
      affectedPins: ['tor1:95', 'tor1:96'],
    })
  }

  // ELCB / RCCB 30mA Earth Leakage Trip notice
  if (elcbTripped && components.some((c) => c.kind === 'elcb')) {
    violations.push({
      code: 'ELCB_TRIPPED',
      severity: 'warning',
      titleEn: 'ELCB / RCCB 30mA Tripped (Earth Leakage Test)',
      titleId: 'ELCB / RCCB 30mA TRIP (Proteksi Arus Bocor)',
      detailEn:
        'ELCB disconnected both Phase and Neutral within 30ms to protect against electric shock. Click RESET on ELCB to re-energize.',
      detailId:
        'ELCB memutus Fase dan Netral sekaligus dalam 30ms untuk mencegah kesetrum. Klik RESET pada ELCB untuk menyalakan kembali.',
      affectedPins: ['elcb1:LOUT', 'elcb1:NOUT'],
    })
  }

  // 2. MCB Bypass check
  const adjMcbOff = buildConductiveGraph(
    components,
    wires,
    false,
    switchStates,
    torTripped,
    new Set(),
    elcbTripped,
    ldrNightMode,
  )
  const phaseMcbOff = bfsReachable(adjMcbOff, pinKey('pln', 'L'))
  const bypassedPins: string[] = []
  for (const comp of components) {
    if (comp.kind === 'supply' || comp.kind === 'mcb' || comp.kind === 'elcb') continue
    for (const p of comp.pins) {
      const k = pinKey(comp.id, p.id)
      if (phaseMcbOff.has(k)) bypassedPins.push(k)
    }
  }
  if (bypassedPins.length > 0 && !shortCircuit) {
    violations.push({
      code: 'MCB_BYPASS',
      severity: 'error',
      titleEn: 'Unprotected Circuit (MCB Bypassed)',
      titleId: 'Rangkaian Tanpa Pengaman (Bypass MCB)',
      detailEn:
        'Phase (L1) reaches downstream components without passing through MCB C10 (1·IN → 2·OUT). Always route supply Phase through the breaker first.',
      detailId:
        'Kabel Fase (L1) langsung menuju saklar/beban tanpa melewati MCB C10 (1·IN → 2·OUT). Fase wajib masuk MCB terlebih dahulu.',
      affectedPins: bypassedPins,
    })
  }

  // 3. PUIL / IEC Neutral-Switch violation check (for lighting modules)
  const allSwitchesOff: Record<string, boolean> = {}
  const adjMcbOnSwitchesOff = buildConductiveGraph(
    components,
    wires,
    true,
    allSwitchesOff,
    false,
    new Set(),
    false,
    false,
  )
  const phaseAllSwOff = bfsReachable(adjMcbOnSwitchesOff, pinKey('pln', 'L'))
  const neutralAllSwOff = bfsReachable(adjMcbOnSwitchesOff, pinKey('pln', 'N'))

  const switchesOnNeutral = components.filter(
    (c) =>
      (c.kind === 'switch-single' ||
        c.kind === 'switch-series' ||
        c.kind === 'switch-hotel' ||
        c.kind === 'switch-cross') &&
      c.pins.some((p) => neutralAllSwOff.has(pinKey(c.id, p.id))),
  )
  const lampsAlwaysLive = components.filter(
    (c) =>
      c.kind === 'lamp' &&
      (phaseAllSwOff.has(pinKey(c.id, 'L')) ||
        phaseAllSwOff.has(pinKey(c.id, 'N'))),
  )

  if (switchesOnNeutral.length > 0 && lampsAlwaysLive.length > 0 && !shortCircuit) {
    violations.push({
      code: 'NEUTRAL_SWITCH_VIOLATION',
      severity: 'error',
      titleEn: 'IEC / PUIL Violation: Switch Interrupts Neutral',
      titleId: 'Pelanggaran PUIL: Saklar Memutus Kabel Netral',
      detailEn:
        'The switch is wired on the Neutral return while live 230V Phase stays permanently connected to the lamp fitting. This creates an electric shock hazard when replacing the bulb!',
      detailId:
        'Saklar terpasang di jalur Netral sedangkan Fase 230V tetap terhubung langsung ke fiting lampu. Sangat berbahaya karena fiting tetap menyetrum walau saklar OFF!',
      affectedPins: [
        pinKey(switchesOnNeutral[0].id, 'COM'),
        pinKey(lampsAlwaysLive[0].id, 'L'),
      ],
    })
  }

  // 4. Module 2 DOL / Forward-Reverse Self-Holding (13-14) check
  if (contactorLatched && !shortCircuit) {
    for (const contactor of contactors) {
      if (!latchedContactorIds.has(contactor.id)) continue
      const has13 = wires.some(
        (w) =>
          (w.fromComponentId === contactor.id && w.fromPinId === '13') ||
          (w.toComponentId === contactor.id && w.toPinId === '13'),
      )
      const has14 = wires.some(
        (w) =>
          (w.fromComponentId === contactor.id && w.fromPinId === '14') ||
          (w.toComponentId === contactor.id && w.toPinId === '14'),
      )
      if (!has13 || !has14) {
        violations.push({
          code: 'MISSING_SELF_HOLDING',
          severity: 'error',
          titleEn: `Missing Self-Holding Contact (${contactor.tag} 13–14)`,
          titleId: `Kontak Pengunci (${contactor.tag} 13–14) Belum Terpasang`,
          detailEn:
            'Without auxiliary NO 13–14 wired in parallel with Start PB (3–4), the motor stops immediately when you release the Start button!',
          detailId:
            'Tanpa kontak bantu NO 13–14 yang diparalel dengan tombol Start (3–4), kontaktor akan langsung lepas saat tombol Start dilepas!',
          affectedPins: [`${contactor.id}:13`, `${contactor.id}:14`],
        })
      }
    }
  }

  // 5. Evaluate energized lamps, sockets, and 3-phase motor
  const energizedLampIds: string[] = []
  const energizedSocketIds: string[] = []
  const groundedSocketIds: string[] = []
  let motorRunning = false

  const LIGHTING_LOAD_KINDS = new Set([
    'lamp',
    'lamp-tl',
    'lamp-downlight',
    'lamp-panel',
    'lamp-spotlight',
    'lamp-sconce',
    'lamp-pendant',
    'lamp-strip',
    'lamp-floodlight',
    'lamp-bollard',
    'lamp-pju',
    'lamp-emergency',
    'bell',
    'exhaust-fan',
  ])
  const METAL_OUTDOOR_LAMPS = new Set([
    'lamp-floodlight',
    'lamp-bollard',
    'lamp-pju',
  ])

  let lightingWatts = 0

  if (mcbClosed && !shortCircuit) {
    for (const comp of components) {
      if (LIGHTING_LOAD_KINDS.has(comp.kind)) {
        const lLive = phaseNodes.has(pinKey(comp.id, 'L'))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const lRev = phaseNodes.has(pinKey(comp.id, 'N'))
        const nRev = neutralNodes.has(pinKey(comp.id, 'L'))
        if ((lLive && nRet) || (lRev && nRev)) {
          energizedLampIds.push(comp.id)
          lightingWatts += comp.watts ?? getDefaultWattsForKind(comp.kind)
          if (METAL_OUTDOOR_LAMPS.has(comp.kind)) {
            const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
            if (!hasPe) {
              violations.push({
                code: 'MISSING_EARTH_PE',
                severity: 'warning',
                titleEn: `${comp.tag} Metal Outdoor Lamp Missing PE Earth`,
                titleId: `Bodi Logam Lampu ${comp.tag} Belum Ter-grounding (PE)`,
                detailEn:
                  'Outdoor metal-body luminaires (Floodlight, Bollard, PJU) must connect PE to PLN Earth to prevent rain/touch shock hazards.',
                detailId:
                  'Lampu outdoor berbodi logam (Floodlight, Bollard, PJU) wajib terhubung Ground PE agar aman dari bahaya kesetrum saat hujan.',
                affectedPins: [pinKey('pln', 'PE'), pinKey(comp.id, 'PE')],
              })
            }
          }
        }
      } else if (comp.kind === 'socket' || comp.kind === 'switch-combo') {
        const lPin = comp.kind === 'switch-combo' ? 'COM' : 'L'
        const lLive = phaseNodes.has(pinKey(comp.id, lPin))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const lRev = phaseNodes.has(pinKey(comp.id, 'N'))
        const nRev = neutralNodes.has(pinKey(comp.id, lPin))
        const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
        if (hasPe) groundedSocketIds.push(comp.id)
        if ((lLive && nRet) || (lRev && nRev)) {
          energizedSocketIds.push(comp.id)
          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: 'warning',
              titleEn: 'Wall Socket Missing Protective Earth (PE)',
              titleId: 'Stop Kontak Belum Terhubung Ground (PE)',
              detailEn:
                'Socket X1 is live (230V) without Protective Earth (PE). Connect PLN PE to X1 PE using a Green-Yellow conductor.',
              detailId:
                'Stop kontak X1 sudah bertegangan 230V tetapi belum terhubung ke pembumian (PE). Sambungkan PLN PE ke X1 PE dengan kabel Hijau-Kuning.',
              affectedPins: [pinKey('pln', 'PE'), pinKey(comp.id, 'PE')],
            })
          }
        }
      } else if (comp.kind === 'motor3p') {
        const uLive =
          phaseNodes.has(pinKey(comp.id, 'U1')) ||
          phaseNodes.has(pinKey(comp.id, 'V1'))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
        if (contactorLatched && !torTripped && uLive && nRet) {
          motorRunning = true
          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: 'warning',
              titleEn: '3-Phase Motor Frame Missing PE Ground',
              titleId: 'Bodi Motor 3-Phase Belum Ter-grounding (PE)',
              detailEn:
                'Connect PLN PE to Motor PE with a Green-Yellow conductor to prevent chassis shock hazard.',
              detailId:
                'Sambungkan PLN PE ke terminal PE Motor dengan kabel Hijau-Kuning untuk mencegah bahaya tegangan sentuh.',
              affectedPins: [pinKey('pln', 'PE'), pinKey(comp.id, 'PE')],
            })
          }
        }
      } else if (comp.kind === 'mcb') {
        if (comp.pins.some((p) => p.id === 'PE')) {
          const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: 'warning',
              titleEn: `Panel DIN-Rail Enclosure (${comp.tag}) Missing PE Bond`,
              titleId: `Rel DIN / Boks Panel (${comp.tag}) Belum Ter-grounding (PE)`,
              detailEn: `Connect PLN PE to the brass DIN-Rail / Panel Enclosure PE lug (⏚) beside ${comp.tag} using a Green-Yellow conductor. Note: a real 1-pole MCB switches Phase only — the PE lug earths the metal panel chassis & DIN rail per IEC 60364 / PUIL.`,
              detailId: `Sambungkan PLN PE ke lug Ground Rel DIN / Boks Panel (⏚) di samping ${comp.tag} dengan kabel Hijau-Kuning. Catatan: MCB 1-kutub asli hanya memutus Fasa — lug PE ini membumikan rel DIN & boks panel logam sesuai PUIL / IEC 60364.`,
              affectedPins: [pinKey('pln', 'PE'), pinKey(comp.id, 'PE')],
            })
          }
        }
      }
    }
  }

  // 6. Wire color standard check
  const badColorWire = wires.find((w) => {
    const isNeutralSource =
      (w.fromComponentId === 'pln' && w.fromPinId === 'N') ||
      (w.toComponentId === 'pln' && w.toPinId === 'N')
    const isPeSource =
      (w.fromComponentId === 'pln' && w.fromPinId === 'PE') ||
      (w.toComponentId === 'pln' && w.toPinId === 'PE')
    return (isNeutralSource && w.wireType !== 'N') || (isPeSource && w.wireType !== 'PE')
  })
  if (badColorWire && !shortCircuit) {
    violations.push({
      code: 'WIRE_COLOR_MISMATCH',
      severity: 'warning',
      titleEn: 'IEC / PUIL Conductor Color Mismatch',
      titleId: 'Warna Kabel Tidak Sesuai Standar PUIL',
      detailEn:
        'Use Blue for Neutral (N), Green-Yellow for Protective Earth (PE), and Brown for Phase (L1) so technicians can safely identify conductors.',
      detailId:
        'Gunakan Biru untuk Netral (N), Hijau-Kuning untuk Ground (PE), dan Cokelat untuk Fase (L1) sesuai standar PUIL/IEC.',
      affectedPins: [
        pinKey(badColorWire.fromComponentId, badColorWire.fromPinId),
        pinKey(badColorWire.toComponentId, badColorWire.toPinId),
      ],
    })
  }

  // 7. Determine wires carrying live current for flow animation
  const hasActiveLoad =
    energizedLampIds.length > 0 || energizedSocketIds.length > 0 || motorRunning
  const activeWireIds: string[] = []
  if (mcbClosed && !shortCircuit && hasActiveLoad) {
    for (const w of wires) {
      const a = pinKey(w.fromComponentId, w.fromPinId)
      const b = pinKey(w.toComponentId, w.toPinId)
      const onPhase = phaseNodes.has(a) && phaseNodes.has(b)
      const onNeutral = neutralNodes.has(a) && neutralNodes.has(b)
      if (onPhase || onNeutral) {
        activeWireIds.push(w.id)
      }
    }
  }

  const loadWatts = lightingWatts + (motorRunning ? 1500 : 0)
  const loadAmps = Number(
    (lightingWatts / 230 + (motorRunning ? 3.8 : 0)).toFixed(2),
  )

  const motorDirection: 'off' | 'cw' | 'ccw' = !motorRunning
    ? 'off'
    : latchedContactorIds.has('km2') && !latchedContactorIds.has('km1')
      ? 'ccw'
      : 'cw'

  const hasErrors = violations.some((v) => v.severity === 'error')
  const isSafePass =
    mcbClosed &&
    !shortCircuit &&
    !torTripped &&
    !elcbTripped &&
    !hasErrors &&
    violations.length === 0 &&
    (energizedLampIds.length > 0 || motorRunning)

  return {
    shortCircuit,
    mcbTripped,
    torTripped,
    elcbTripped,
    contactorLatched,
    motorRunning,
    motorDirection,
    energizedLampIds,
    energizedSocketIds,
    groundedSocketIds,
    activeWireIds,
    livePhaseNodes: Array.from(phaseNodes),
    loadWatts,
    loadAmps,
    violations,
    isSafePass,
  }
}
