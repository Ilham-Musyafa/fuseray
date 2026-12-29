import { getDefaultWattsForKind } from '../data/lightingCatalog'
import {
  getPlugApplianceSpec,
  type PlugApplianceId,
} from '../data/plugAppliances'
import type {
  BoardComponentDef,
  CircuitViolation,
  SimulationDiagnostic,
  SimulationResult,
  SolveCircuitOptions,
  WireConnection,
} from '../types/circuit'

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
  'lamp-exit',
  'bell',
  'exhaust-fan',
  'ceiling-fan',
  'pilot-lamp',
  'buzzer-panel',
])

function isSocketKind(kind: string): boolean {
  return (
    kind === 'socket' ||
    kind === 'socket-double' ||
    kind === 'socket-usb' ||
    kind === 'socket-ip66'
  )
}

const METAL_OUTDOOR_LAMPS = new Set([
  'lamp-floodlight',
  'lamp-bollard',
  'lamp-pju',
  'ceiling-fan',
])

const SINGLE_POLE_SWITCH_KINDS = new Set([
  'switch-single',
  'switch-series',
  'switch-triple',
  'switch-hotel',
  'switch-cross',
  'switch-pullcord',
  'switch-bell',
  'switch-dimmer',
  'switch-touch',
  'switch-combo',
])

const SMART_NEUTRAL_RELAY_KINDS = new Set([
  'ldr',
  'switch-pir',
  'switch-timer',
  'timer-h3cr',
  'switch-remote',
  'switch-smart',
  'switch-keycard',
])

function pinKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`
}

function addEdge(adj: Map<string, Set<string>>, a: string, b: string): void {
  if (!adj.has(a)) adj.set(a, new Set())
  if (!adj.has(b)) adj.set(b, new Set())
  adj.get(a)!.add(b)
  adj.get(b)!.add(a)
}

export function getMcbRatingAmps(comp: BoardComponentDef): number {
  if (typeof comp.ratingAmps === 'number' && comp.ratingAmps > 0) {
    return comp.ratingAmps
  }
  const text = `${comp.tag} ${comp.labelEn}`
  const ampMatch = text.match(/\b(\d+)\s*A\b/i)
  if (ampMatch) {
    const parsed = Number.parseInt(ampMatch[1], 10)
    if (parsed > 0) return parsed
  }
  const curveMatch = text.match(/\b[BCD](\d+)\b/i)
  if (curveMatch) {
    const parsed = Number.parseInt(curveMatch[1], 10)
    if (parsed > 0) return parsed
  }
  return 10
}

function isMcbBreakerClosed(
  compId: string,
  mcbClosed: boolean,
  mcbStates?: Record<string, boolean>,
  excludedMcbIds?: Set<string>,
): boolean {
  if (excludedMcbIds?.has(compId)) return false
  if (mcbStates && typeof mcbStates[compId] === 'boolean') {
    return mcbStates[compId]
  }
  return mcbClosed
}

function getDimmerPercent(
  compId: string,
  switchStates: Record<string, boolean>,
  dimmerLevels?: Record<string, number>,
): number {
  if (dimmerLevels && typeof dimmerLevels[compId] === 'number') {
    return Math.max(0, Math.min(100, dimmerLevels[compId]))
  }
  return switchStates[compId] ? 100 : 0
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
  mcbStates?: Record<string, boolean>,
  excludedMcbIds?: Set<string>,
  dimmerLevels?: Record<string, number>,
  excludedDimmerId?: string,
  impulseStates?: Record<string, boolean>,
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
    if (
      comp.kind === 'mcb' &&
      isMcbBreakerClosed(comp.id, mcbClosed, mcbStates, excludedMcbIds)
    ) {
      addEdge(adj, pinKey(comp.id, 'IN'), pinKey(comp.id, 'OUT'))
    } else if (
      (comp.kind === 'mcb-3p' || comp.kind === 'mccb-3p') &&
      isMcbBreakerClosed(comp.id, mcbClosed, mcbStates, excludedMcbIds)
    ) {
      // 3-Pole Ganged 400V Breaker switches L1↔T1, L2↔T2, and L3↔T3 simultaneously
      const hasAltPins = comp.pins.some((p) => p.id === 'L1_IN')
      if (hasAltPins) {
        addEdge(adj, pinKey(comp.id, 'L1_IN'), pinKey(comp.id, 'L1_OUT'))
        addEdge(adj, pinKey(comp.id, 'L2_IN'), pinKey(comp.id, 'L2_OUT'))
        addEdge(adj, pinKey(comp.id, 'L3_IN'), pinKey(comp.id, 'L3_OUT'))
      } else {
        addEdge(adj, pinKey(comp.id, 'L1'), pinKey(comp.id, 'T1'))
        addEdge(adj, pinKey(comp.id, 'L2'), pinKey(comp.id, 'T2'))
        addEdge(adj, pinKey(comp.id, 'L3'), pinKey(comp.id, 'T3'))
      }
    } else if (comp.kind === 'elcb' && !elcbTripped) {
      // 2-pole ELCB/RCCB 30mA switches both Phase and Neutral simultaneously
      addEdge(adj, pinKey(comp.id, 'LIN'), pinKey(comp.id, 'LOUT'))
      addEdge(adj, pinKey(comp.id, 'NIN'), pinKey(comp.id, 'NOUT'))
    } else if (
      comp.kind === 'elcb-4p' &&
      !elcbTripped &&
      isMcbBreakerClosed(comp.id, mcbClosed, mcbStates, excludedMcbIds)
    ) {
      // 4-pole ELCB/RCCB 30mA switches R, S, T, and N simultaneously
      addEdge(adj, pinKey(comp.id, 'L1_IN'), pinKey(comp.id, 'L1_OUT'))
      addEdge(adj, pinKey(comp.id, 'L2_IN'), pinKey(comp.id, 'L2_OUT'))
      addEdge(adj, pinKey(comp.id, 'L3_IN'), pinKey(comp.id, 'L3_OUT'))
      addEdge(adj, pinKey(comp.id, 'N_IN'), pinKey(comp.id, 'N_OUT'))
    } else if (comp.kind === 'busbar-3p') {
      // 3-Phase Copper Busbar bridges R, S, T independently
      addEdge(adj, pinKey(comp.id, 'R1'), pinKey(comp.id, 'R2'))
      addEdge(adj, pinKey(comp.id, 'S1'), pinKey(comp.id, 'S2'))
      addEdge(adj, pinKey(comp.id, 'T1'), pinKey(comp.id, 'T2'))
    } else if (
      comp.kind === 'rcbo' &&
      !elcbTripped &&
      isMcbBreakerClosed(comp.id, mcbClosed, mcbStates, excludedMcbIds)
    ) {
      // RCBO 1P+N combines MCB overcurrent + 30mA residual current protection
      addEdge(adj, pinKey(comp.id, 'LIN'), pinKey(comp.id, 'LOUT'))
      addEdge(adj, pinKey(comp.id, 'NIN'), pinKey(comp.id, 'NOUT'))
    } else if (comp.kind === 'kwh-meter') {
      // 1-Phase utility kWh meter passes L and N straight through metering shunts
      addEdge(adj, pinKey(comp.id, 'LIN'), pinKey(comp.id, 'LOUT'))
      addEdge(adj, pinKey(comp.id, 'NIN'), pinKey(comp.id, 'NOUT'))
    } else if (
      comp.kind === 'fuse-box' &&
      isMcbBreakerClosed(comp.id, mcbClosed, mcbStates, excludedMcbIds)
    ) {
      // Legacy ceramic/glass fuse carrier conducts until tripped/blown (>10A or short circuit)
      addEdge(adj, pinKey(comp.id, 'IN'), pinKey(comp.id, 'OUT'))
    } else if (comp.kind === 'ballast') {
      // Magnetic fluorescent ballast choke coil conducts line through inductive winding
      addEdge(adj, pinKey(comp.id, 'L'), pinKey(comp.id, 'OUT'))
    } else if (comp.kind === 'starter-tl') {
      // Fluorescent glow starter opens after preheat strike — stays open-circuit in steady state so parallel TL wiring never shorts
    } else if (comp.kind === 'impulse-relay' && impulseStates?.[comp.id]) {
      // Mechanical latching impulse relay closes main contact 1–2 when latched ON
      addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '2'))
    } else if (
      comp.kind === 'ldr' &&
      ldrNightMode &&
      poweredSmartIds.has(comp.id)
    ) {
      // Dusk-to-dawn LDR Photoswitch requires Neutral (N) + Night mode to close L -> LOAD
      addEdge(adj, pinKey(comp.id, 'L'), pinKey(comp.id, 'LOAD'))
    } else if (comp.kind === 'switch-dimmer') {
      const pct = getDimmerPercent(comp.id, switchStates, dimmerLevels)
      if (pct > 0 && comp.id !== excludedDimmerId) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
      }
    } else if (
      (comp.kind === 'switch-single' ||
        comp.kind === 'switch-pullcord' ||
        comp.kind === 'switch-bell' ||
        comp.kind === 'switch-touch' ||
        comp.kind === 'switch-combo') &&
      switchStates[comp.id]
    ) {
      addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
    } else if (comp.kind === 'switch-timer') {
      // IEC 61812 DIN-Rail Digital Time Switch (A1/A2 coil + dry-contact 15 COM, 16 NC, 18 NO)
      const isEnergizedOut = Boolean(switchStates[comp.id] && poweredSmartIds.has(comp.id))
      const hasIecPins = comp.pins.some((p) => p.id === '15')
      if (hasIecPins) {
        if (isEnergizedOut) {
          addEdge(adj, pinKey(comp.id, '15'), pinKey(comp.id, '18')) // NO closes
        } else {
          addEdge(adj, pinKey(comp.id, '15'), pinKey(comp.id, '16')) // NC closed at rest
        }
      } else if (isEnergizedOut) {
        // Legacy 3-pin saved project compatibility (L -> LOAD)
        addEdge(adj, pinKey(comp.id, 'L'), pinKey(comp.id, 'LOAD'))
      }
    } else if (comp.kind === 'timer-h3cr') {
      // IEC Octal 8-Pin Industrial Time Delay Relay (Omron H3CR-A8 + PF083A Socket)
      // Coil: pins 2 & 7 | Group 1: 1 (COM1) -> 4 (NC1) / 3 (NO1) | Group 2: 8 (COM2) -> 5 (NC2) / 6 (NO2)
      const isTimedOut = Boolean(switchStates[comp.id] && poweredSmartIds.has(comp.id))
      if (isTimedOut) {
        addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '3')) // NO1 closes
        addEdge(adj, pinKey(comp.id, '8'), pinKey(comp.id, '6')) // NO2 closes
      } else {
        addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '4')) // NC1 closed at rest
        addEdge(adj, pinKey(comp.id, '8'), pinKey(comp.id, '5')) // NC2 closed at rest
      }
    } else if (
      (comp.kind === 'switch-pir' ||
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
    } else if (comp.kind === 'n-bus') {
      // 4-way Insulated Blue Neutral Busbar: N1 ↔ N2 ↔ N3 ↔ N4 all interconnected
      addEdge(adj, pinKey(comp.id, 'N1'), pinKey(comp.id, 'N2'))
      addEdge(adj, pinKey(comp.id, 'N2'), pinKey(comp.id, 'N3'))
      addEdge(adj, pinKey(comp.id, 'N3'), pinKey(comp.id, 'N4'))
      addEdge(adj, pinKey(comp.id, 'N1'), pinKey(comp.id, 'N3'))
      addEdge(adj, pinKey(comp.id, 'N1'), pinKey(comp.id, 'N4'))
      addEdge(adj, pinKey(comp.id, 'N2'), pinKey(comp.id, 'N4'))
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
    } else if (comp.kind === 'tor') {
      // TOR 95-96 is Normally Closed (opens on overload trip)
      // TOR 97-98 is Normally Open (closes on overload trip to power Trip Pilot Lamp / Buzzer)
      if (!torTripped) {
        addEdge(adj, pinKey(comp.id, '95'), pinKey(comp.id, '96'))
      } else if (comp.pins.some((p) => p.id === '97')) {
        addEdge(adj, pinKey(comp.id, '97'), pinKey(comp.id, '98'))
      }
    } else if (comp.kind === 'estop' && !switchStates[comp.id]) {
      // Latching Emergency Stop Mushroom (1-2 NC; stays open once pressed until reset)
      addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '2'))
    } else if (comp.kind === 'selector-moa') {
      // 3-Position Rotary Selector: MAN (COM<->MAN), 0 (OPEN), AUTO (COM<->AUTO)
      if (switchStates[`${comp.id}:MAN`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'MAN'))
      } else if (switchStates[`${comp.id}:AUTO`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'AUTO'))
      }
    } else if (comp.kind === 'limit-switch') {
      // Industrial Limit Switch: 11-12 NC when idle, 13-14 NO when actuated
      if (switchStates[comp.id]) {
        addEdge(adj, pinKey(comp.id, '13'), pinKey(comp.id, '14'))
      } else {
        addEdge(adj, pinKey(comp.id, '11'), pinKey(comp.id, '12'))
      }
    } else if (comp.kind === 'pfr-3p') {
      // Phase Failure Relay: 15-18 NO closes ONLY when all 3 distinct phases R-S-T are present; otherwise 15-16 NC closes for fault alarm
      if (poweredSmartIds.has(comp.id)) {
        addEdge(adj, pinKey(comp.id, '15'), pinKey(comp.id, '18'))
      } else {
        addEdge(adj, pinKey(comp.id, '15'), pinKey(comp.id, '16'))
      }
    } else if (comp.kind === 'pb-stop' && !switchStates[comp.id]) {
      // PB Stop 1-2 is Normally Closed (opens when STOP is pressed)
      addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '2'))
    } else if (comp.kind === 'pb-start' && switchStates[comp.id]) {
      // PB Start / PB Rev 3-4 is Normally Open (closes when pressed)
      addEdge(adj, pinKey(comp.id, '3'), pinKey(comp.id, '4'))
    } else if (comp.kind === 'contactor') {
      const pinIds = new Set(comp.pins.map((p) => p.id))
      if (latchedContactorIds.has(comp.id)) {
        // Auxiliary NO 13-14 self-holding closes when coil is energized
        if (pinIds.has('13') && pinIds.has('14')) {
          addEdge(adj, pinKey(comp.id, '13'), pinKey(comp.id, '14'))
        }
        // Main 3-phase power poles (1-2, 3-4, 5-6) close simultaneously when pulled in
        if (pinIds.has('1') && pinIds.has('2')) {
          addEdge(adj, pinKey(comp.id, '1'), pinKey(comp.id, '2'))
        }
        if (pinIds.has('3') && pinIds.has('4')) {
          addEdge(adj, pinKey(comp.id, '3'), pinKey(comp.id, '4'))
        }
        if (pinIds.has('5') && pinIds.has('6')) {
          addEdge(adj, pinKey(comp.id, '5'), pinKey(comp.id, '6'))
        }
      } else if (pinIds.has('21') && pinIds.has('22')) {
        // Auxiliary NC 21-22 electrical interlock is CLOSED when de-energized & OPENS when latched
        addEdge(adj, pinKey(comp.id, '21'), pinKey(comp.id, '22'))
      }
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

/**
 * Universal Ohm / Continuity tester reusing the exact same conductive graph as solveCircuit,
 * supporting all 36 catalog components (ELCB, T-Dos, PE-Bus, triple switch, DPST, dimmers, etc.).
 */
export function checkBoardContinuity(
  components: BoardComponentDef[],
  wires: WireConnection[],
  mcbClosed: boolean,
  switchStates: Record<string, boolean>,
  torTripped = false,
  elcbTripped = false,
  ldrNightMode = true,
  startKey = '',
  targetKey = '',
  options?: SolveCircuitOptions,
): boolean {
  if (!startKey || !targetKey) return false
  if (startKey === targetKey) return true
  const adj = buildConductiveGraph(
    components,
    wires,
    mcbClosed,
    switchStates,
    torTripped,
    new Set(options?.prevLatchedContactorIds ?? []),
    elcbTripped,
    ldrNightMode,
    new Set(),
    options?.mcbStates,
    undefined,
    options?.dimmerLevels,
    undefined,
    options?.impulseStates,
  )
  return bfsReachable(adj, startKey).has(targetKey)
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false
  for (const item of a) {
    if (!b.has(item)) return false
  }
  return true
}

export function solveCircuit(
  components: BoardComponentDef[],
  wires: WireConnection[],
  mcbClosed: boolean,
  switchStates: Record<string, boolean>,
  torTripped = false,
  elcbTripped = false,
  ldrNightMode = true,
  options?: SolveCircuitOptions,
): SimulationResult {
  const violations: CircuitViolation[] = []
  const mcbStates = options?.mcbStates
  const dimmerLevels = options?.dimmerLevels
  const impulseStates = options?.impulseStates
  const socketAppliances = options?.socketAppliances
  const supplyVoltage =
    typeof options?.supplyVoltage === 'number' && options.supplyVoltage > 0
      ? options.supplyVoltage
      : 230

  const supplyComp = components.find(
    (c) => c.id === 'pln' || c.kind === 'supply-3p' || c.kind === 'supply',
  )
  const supplyId = supplyComp?.id ?? 'pln'
  const isThreePhaseSupply =
    supplyComp?.kind === 'supply-3p' ||
    Boolean(supplyComp?.pins.some((p) => p.id === 'L2'))
  const l1PinId = supplyComp?.pins.some((p) => p.id === 'L1') ? 'L1' : 'L'
  const l1SeedKey = pinKey(supplyId, l1PinId)
  const l2SeedKey = pinKey(supplyId, 'L2')
  const l3SeedKey = pinKey(supplyId, 'L3')
  const neutralSeedKey = pinKey(supplyId, 'N')
  const earthSeedKey = pinKey(supplyId, 'PE')

  const computePhaseSets = (graphAdj: Map<string, Set<string>>) => {
    const phaseL1Nodes = bfsReachable(graphAdj, l1SeedKey)
    const phaseL2Nodes = isThreePhaseSupply
      ? bfsReachable(graphAdj, l2SeedKey)
      : new Set<string>()
    const phaseL3Nodes = isThreePhaseSupply
      ? bfsReachable(graphAdj, l3SeedKey)
      : new Set<string>()
    const phaseNodes = new Set<string>(phaseL1Nodes)
    for (const n of phaseL2Nodes) phaseNodes.add(n)
    for (const n of phaseL3Nodes) phaseNodes.add(n)
    return { phaseL1Nodes, phaseL2Nodes, phaseL3Nodes, phaseNodes }
  }

  const mcbs = components.filter(
    (c) =>
      c.kind === 'mcb' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'elcb-4p' ||
      c.kind === 'rcbo' ||
      c.kind === 'fuse-box',
  )
  const contactors = components.filter((c) => c.kind === 'contactor')
  const elcbs = components.filter(
    (c) => c.kind === 'elcb' || c.kind === 'elcb-4p' || c.kind === 'rcbo',
  )
  const hasElcb = elcbs.length > 0
  const contactorIdSet = new Set(contactors.map((c) => c.id))

  const hasAnyClosedMcb = (excluded?: Set<string>) =>
    mcbs.length > 0
      ? mcbs.some((m) => isMcbBreakerClosed(m.id, mcbClosed, mcbStates, excluded))
      : mcbClosed

  const evaluateGraphState = (
    excludedMcbIds: Set<string>,
    effectiveElcbTripped: boolean,
    activeLatches: Set<string>,
  ) => {
    let adj = buildConductiveGraph(
      components,
      wires,
      mcbClosed,
      switchStates,
      torTripped,
      activeLatches,
      effectiveElcbTripped,
      ldrNightMode,
      new Set(),
      mcbStates,
      excludedMcbIds,
      dimmerLevels,
      undefined,
      impulseStates,
    )
    let { phaseL1Nodes, phaseL2Nodes, phaseL3Nodes, phaseNodes } =
      computePhaseSets(adj)
    let neutralNodes = bfsReachable(adj, neutralSeedKey)
    const earthNodes = bfsReachable(adj, earthSeedKey)

    // Powered smart/sensor relays, IEC timers & 3-phase PFR relays
    const poweredSmartIds = new Set<string>()
    for (const c of components) {
      if (c.kind === 'pfr-3p') {
        const getP = (pinId: string): 'L1' | 'L2' | 'L3' | null => {
          const k = pinKey(c.id, pinId)
          if (phaseL1Nodes.has(k)) return 'L1'
          if (phaseL2Nodes.has(k)) return 'L2'
          if (phaseL3Nodes.has(k)) return 'L3'
          return null
        }
        const p1 = getP('L1')
        const p2 = getP('L2')
        const p3 = getP('L3')
        if (p1 && p2 && p3 && new Set([p1, p2, p3]).size === 3) {
          poweredSmartIds.add(c.id)
        }
      } else if (c.kind === 'timer-h3cr') {
        const p2 = pinKey(c.id, '2')
        const p7 = pinKey(c.id, '7')
        if (
          (phaseNodes.has(p2) && neutralNodes.has(p7)) ||
          (phaseNodes.has(p7) && neutralNodes.has(p2))
        ) {
          poweredSmartIds.add(c.id)
        }
      } else if (c.kind === 'switch-timer') {
        const hasIecCoil = c.pins.some((p) => p.id === 'A1')
        if (hasIecCoil) {
          const a1 = pinKey(c.id, 'A1')
          const a2 = pinKey(c.id, 'A2')
          if (
            (phaseNodes.has(a1) && neutralNodes.has(a2)) ||
            (phaseNodes.has(a2) && neutralNodes.has(a1))
          ) {
            poweredSmartIds.add(c.id)
          }
        } else if (neutralNodes.has(pinKey(c.id, 'N'))) {
          poweredSmartIds.add(c.id)
        }
      } else if (SMART_NEUTRAL_RELAY_KINDS.has(c.kind)) {
        if (neutralNodes.has(pinKey(c.id, 'N'))) {
          poweredSmartIds.add(c.id)
        }
      }
    }
    if (poweredSmartIds.size > 0) {
      adj = buildConductiveGraph(
        components,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
        activeLatches,
        effectiveElcbTripped,
        ldrNightMode,
        poweredSmartIds,
        mcbStates,
        excludedMcbIds,
        dimmerLevels,
        undefined,
        impulseStates,
      )
      const nextPhases = computePhaseSets(adj)
      phaseL1Nodes = nextPhases.phaseL1Nodes
      phaseL2Nodes = nextPhases.phaseL2Nodes
      phaseL3Nodes = nextPhases.phaseL3Nodes
      phaseNodes = nextPhases.phaseNodes
      neutralNodes = bfsReachable(adj, neutralSeedKey)
    }

    return {
      adj,
      phaseL1Nodes,
      phaseL2Nodes,
      phaseL3Nodes,
      phaseNodes,
      neutralNodes,
      earthNodes,
      poweredSmartIds,
    }
  }

  const solveLatchedState = (
    excludedMcbIds: Set<string>,
    effectiveElcbTripped: boolean,
    seedLatches: Set<string>,
  ) => {
    const anyClosed = hasAnyClosedMcb(excludedMcbIds)
    let currentLatches = new Set<string>(
      Array.from(seedLatches).filter((id) => contactorIdSet.has(id)),
    )
    let graphState = evaluateGraphState(
      excludedMcbIds,
      effectiveElcbTripped,
      currentLatches,
    )

    if (contactors.length > 0) {
      for (let iter = 0; iter < 5; iter++) {
        const nextLatches = new Set<string>()
        if (anyClosed && !torTripped && !(hasElcb && effectiveElcbTripped)) {
          for (const c of contactors) {
            const coilLive =
              (graphState.phaseNodes.has(pinKey(c.id, 'A1')) &&
                graphState.neutralNodes.has(pinKey(c.id, 'A2'))) ||
              (graphState.phaseNodes.has(pinKey(c.id, 'A2')) &&
                graphState.neutralNodes.has(pinKey(c.id, 'A1')))
            if (coilLive) nextLatches.add(c.id)
          }
        }
        if (setsEqual(nextLatches, currentLatches)) break
        currentLatches = nextLatches
        graphState = evaluateGraphState(
          excludedMcbIds,
          effectiveElcbTripped,
          currentLatches,
        )
      }
    } else {
      currentLatches = new Set()
    }

    return { ...graphState, latchedContactorIds: currentLatches }
  }

  const initialSeedLatches = new Set<string>(options?.prevLatchedContactorIds ?? [])
  const blownFuseSet = new Set<string>(options?.blownFuseIds ?? [])
  const trippedMcbSet = new Set<string>(blownFuseSet)
  let effectiveElcbTripped = elcbTripped
  let elcbAutoTripReason: 'neutral-bypass' | 'earth-leakage' | null = null
  let elcbImbalancePins: string[] = ['elcb1:LOUT', 'elcb1:NOUT']

  // Pass 1: Solve conductive graph + real electromagnetic contactor latch fixed-point
  let solved = solveLatchedState(
    trippedMcbSet,
    effectiveElcbTripped,
    initialSeedLatches,
  )
  let {
    adj,
    phaseL1Nodes,
    phaseL2Nodes,
    phaseL3Nodes,
    phaseNodes,
    neutralNodes,
    earthNodes,
    poweredSmartIds,
    latchedContactorIds,
  } = solved
  let contactorLatched = latchedContactorIds.size > 0
  const anyMcbClosedInitial = hasAnyClosedMcb()

  // 1. Short-circuit detection (400V Phase-to-Phase, Phase-to-Neutral, or Phase-to-Earth)
  const shortL1L2 = isThreePhaseSupply && phaseL1Nodes.has(l2SeedKey)
  const shortL1L3 = isThreePhaseSupply && phaseL1Nodes.has(l3SeedKey)
  const shortL2L3 = isThreePhaseSupply && phaseL2Nodes.has(l3SeedKey)
  const shortPhaseToPhase = shortL1L2 || shortL1L3 || shortL2L3
  const shortToNeutral = phaseNodes.has(neutralSeedKey)
  const shortToEarth = phaseNodes.has(earthSeedKey)
  const shortCircuit = shortPhaseToPhase || shortToNeutral || shortToEarth

  if (shortCircuit) {
    if (anyMcbClosedInitial) {
      // Identify which closed MCB(s) carry the short-circuit fault
      for (const m of mcbs) {
        if (!isMcbBreakerClosed(m.id, mcbClosed, mcbStates)) continue
        const withoutM = evaluateGraphState(
          new Set([m.id]),
          effectiveElcbTripped,
          latchedContactorIds,
        )
        const stillShort =
          (isThreePhaseSupply &&
            (withoutM.phaseL1Nodes.has(l2SeedKey) ||
              withoutM.phaseL1Nodes.has(l3SeedKey) ||
              withoutM.phaseL2Nodes.has(l3SeedKey))) ||
          withoutM.phaseNodes.has(neutralSeedKey) ||
          withoutM.phaseNodes.has(earthSeedKey)
        if (!stillShort) {
          trippedMcbSet.add(m.id)
        }
      }
      // If parallel or upstream short couldn't isolate a single breaker, trip all closed MCBs
      if (trippedMcbSet.size === 0) {
        for (const m of mcbs) {
          if (isMcbBreakerClosed(m.id, mcbClosed, mcbStates)) {
            trippedMcbSet.add(m.id)
          }
        }
      }
    }
    contactorLatched = false
    latchedContactorIds.clear()
    const trippedNow = trippedMcbSet.size > 0 || anyMcbClosedInitial
    const collidedPair: [string, string] = shortL1L3
      ? [l1SeedKey, l3SeedKey]
      : shortL2L3
        ? [l2SeedKey, l3SeedKey]
        : [l1SeedKey, l2SeedKey]
    const collidedLabel = shortL1L3
      ? 'L1 ↔ L3'
      : shortL2L3
        ? 'L2 ↔ L3'
        : 'L1 ↔ L2'

    violations.push({
      code: 'SHORT_CIRCUIT',
      severity: 'error',
      titleEn: shortPhaseToPhase
        ? `400V Phase-to-Phase Short Circuit (${collidedLabel}) — Breaker Tripped!`
        : shortToEarth
          ? 'Ground Fault (Phase › PE Earth) — Breaker Tripped!'
          : 'Direct Short Circuit (Phase L1 ↔ Neutral N)',
      titleId: shortPhaseToPhase
        ? `Korsleting Antar-Fasa 400V (${collidedLabel}) — MCB 3P Trip!`
        : shortToEarth
          ? 'Gangguan Hubung Tanah (Fase › Ground PE) — MCB Trip!'
          : 'Korsleting Langsung (Fase L1 ↔ Netral N)',
      detailEn: shortPhaseToPhase
        ? trippedNow
          ? `MCB 3P tripped instantaneously due to a 400V Line-to-Line fault (${collidedLabel})! Separate the collided phases or ensure KM1/KM2 electrical interlock (21–22 NC) prevents simultaneous closure.`
          : `Dangerous 400V Phase-to-Phase bridge (${collidedLabel}) detected before closing MCB 3P. Separate the live phases before energizing.`
        : shortToEarth
          ? trippedNow
            ? 'MCB tripped immediately due to a Phase-to-Earth Ground Fault! Remove the direct connection between live Phase (L) and Protective Earth (PE).'
            : 'Dangerous Ground Fault path (Phase › PE Earth) detected before closing MCB. Remove the direct Phase-to-PE bridge before energizing.'
          : trippedNow
            ? 'MCB tripped immediately to prevent fire! Remove the direct low-resistance path between Phase and Neutral.'
            : 'Dangerous short-circuit path detected before closing MCB. Do not energize until the direct Phase-to-Neutral bridge is removed.',
      detailId: shortPhaseToPhase
        ? trippedNow
          ? `MCB 3-Phase langsung TRIP akibat hubung singkat antar-fasa 400V (${collidedLabel})! Pisahkan fasa yang bertemu langsung atau pastikan interlock elektrik KM1/KM2 (21–22 NC) aktif.`
          : `Jalur korsleting antar-fasa 400V (${collidedLabel}) terdeteksi sebelum MCB 3P dinyalakan. Pisahkan kedua fasa terlebih dahulu.`
        : shortToEarth
          ? trippedNow
            ? 'MCB langsung TRIP akibat gangguan hubung tanah (Fase › PE)! Lepas sambungan langsung antara kabel Fase dan Ground (PE).'
            : 'Jalur gangguan hubung tanah (Fase › PE) terdeteksi sebelum MCB dinyalakan. Perbaiki sambungan langsung Fase ke Ground terlebih dahulu.'
          : trippedNow
            ? 'MCB langsung TRIP untuk mencegah kebakaran! Lepas kabel yang menghubungkan Fase langsung ke Netral tanpa beban.'
            : 'Jalur korsleting terdeteksi sebelum MCB dinyalakan. Perbaiki sambungan langsung Fase ke Netral terlebih dahulu.',
      affectedPins: shortPhaseToPhase
        ? collidedPair
        : [l1SeedKey, shortToEarth ? earthSeedKey : neutralSeedKey],
    })
  }

  // 1b. ELCB / RCCB 30mA Current-Balance Physics (ΣI ≠ 0 Auto-Trip!)
  if (!shortCircuit && !effectiveElcbTripped && hasElcb && anyMcbClosedInitial) {
    const adjWithoutElcb = buildConductiveGraph(
      components,
      wires,
      mcbClosed,
      switchStates,
      torTripped,
      latchedContactorIds,
      true,
      ldrNightMode,
      poweredSmartIds,
      mcbStates,
      trippedMcbSet,
      dimmerLevels,
      undefined,
      impulseStates,
    )
    const phaseUpstream = computePhaseSets(adjWithoutElcb).phaseNodes
    const neutralUpstream = bfsReachable(adjWithoutElcb, neutralSeedKey)

    for (const elcb of elcbs) {
      const linHasPhase = phaseUpstream.has(pinKey(elcb.id, 'LIN'))
      const ninHasNeutral = neutralUpstream.has(pinKey(elcb.id, 'NIN'))
      if (!linHasPhase && !ninHasNeutral) continue

      const phaseDownstream = linHasPhase
        ? bfsReachable(adjWithoutElcb, pinKey(elcb.id, 'LOUT'))
        : new Set<string>()
      const neutralDownstream = ninHasNeutral
        ? bfsReachable(adjWithoutElcb, pinKey(elcb.id, 'NOUT'))
        : new Set<string>()

      let anyLoadThroughElcb = false
      for (const comp of components) {
        let pPin: string | null = null
        let nPin: string | null = null

        if (LIGHTING_LOAD_KINDS.has(comp.kind)) {
          const l1 = pinKey(comp.id, 'L')
          const n1 = pinKey(comp.id, 'N')
          if (phaseNodes.has(l1) && neutralNodes.has(n1)) {
            pPin = l1
            nPin = n1
          } else if (phaseNodes.has(n1) && neutralNodes.has(l1)) {
            pPin = n1
            nPin = l1
          }
        } else if (isSocketKind(comp.kind) || comp.kind === 'switch-combo') {
          const l1 = pinKey(comp.id, comp.kind === 'switch-combo' ? 'COM' : 'L')
          const n1 = pinKey(comp.id, 'N')
          if (phaseNodes.has(l1) && neutralNodes.has(n1)) {
            pPin = l1
            nPin = n1
          } else if (phaseNodes.has(n1) && neutralNodes.has(l1)) {
            pPin = n1
            nPin = l1
          }
        } else if (comp.kind === 'contactor' && latchedContactorIds.has(comp.id)) {
          const a1 = pinKey(comp.id, 'A1')
          const a2 = pinKey(comp.id, 'A2')
          if (phaseNodes.has(a1) && neutralNodes.has(a2)) {
            pPin = a1
            nPin = a2
          } else if (phaseNodes.has(a2) && neutralNodes.has(a1)) {
            pPin = a2
            nPin = a1
          }
        }

        if (!pPin || !nPin) continue

        const phaseViaElcb = phaseDownstream.has(pPin) && !phaseUpstream.has(pPin)
        const phaseDirect = phaseUpstream.has(pPin)
        const neutralViaElcb = neutralDownstream.has(nPin) && !neutralUpstream.has(nPin)
        const neutralDirect = neutralUpstream.has(nPin)

        if (phaseViaElcb || neutralViaElcb) {
          anyLoadThroughElcb = true
        }

        // Imbalance: Phase goes through ELCB but Neutral returns upstream directly to PLN N (or vice versa)
        if ((phaseViaElcb && neutralDirect) || (neutralViaElcb && phaseDirect)) {
          effectiveElcbTripped = true
          elcbAutoTripReason = 'neutral-bypass'
          elcbImbalancePins = [pinKey(elcb.id, 'NOUT'), nPin]
          break
        }
      }

      // Downstream Neutral–Earth bridge (NOUT ↔ PE) leaks return current to Earth while load runs
      if (
        !effectiveElcbTripped &&
        anyLoadThroughElcb &&
        neutralDownstream.has(earthSeedKey)
      ) {
        effectiveElcbTripped = true
        elcbAutoTripReason = 'earth-leakage'
        elcbImbalancePins = [pinKey(elcb.id, 'NOUT'), earthSeedKey]
      }

      if (effectiveElcbTripped) break
    }

    // Re-evaluate conductive graph with ELCB opened so downstream power cuts off cleanly
    if (effectiveElcbTripped) {
      solved = solveLatchedState(trippedMcbSet, true, new Set())
      adj = solved.adj
      phaseL1Nodes = solved.phaseL1Nodes
      phaseL2Nodes = solved.phaseL2Nodes
      phaseL3Nodes = solved.phaseL3Nodes
      phaseNodes = solved.phaseNodes
      neutralNodes = solved.neutralNodes
      earthNodes = solved.earthNodes
      poweredSmartIds = solved.poweredSmartIds
      latchedContactorIds = solved.latchedContactorIds
      contactorLatched = latchedContactorIds.size > 0
    }
  }

  // Compute dimmer brightness multiplier for lamps fed through a partially dimmed switch-dimmer
  const computeDimmerBrightnessMap = (
    currentPhaseNodes: Set<string>,
    excludedMcbs: Set<string>,
  ): Record<string, number> => {
    const map: Record<string, number> = {}
    const partialDimmers = components.filter((c) => {
      if (c.kind !== 'switch-dimmer') return false
      const pct = getDimmerPercent(c.id, switchStates, dimmerLevels)
      return pct > 0 && pct < 100
    })
    if (partialDimmers.length === 0) return map

    for (const dim of partialDimmers) {
      const pct = getDimmerPercent(dim.id, switchStates, dimmerLevels)
      const factor = Number((pct / 100).toFixed(2))
      const adjNoDim = buildConductiveGraph(
        components,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
        latchedContactorIds,
        effectiveElcbTripped,
        ldrNightMode,
        poweredSmartIds,
        mcbStates,
        excludedMcbs,
        dimmerLevels,
        dim.id,
        impulseStates,
      )
      const phaseNoDim = computePhaseSets(adjNoDim).phaseNodes
      for (const comp of components) {
        if (!LIGHTING_LOAD_KINDS.has(comp.kind)) continue
        const lPin = pinKey(comp.id, 'L')
        const nPin = pinKey(comp.id, 'N')
        const fedByDim =
          (currentPhaseNodes.has(lPin) && !phaseNoDim.has(lPin)) ||
          (currentPhaseNodes.has(nPin) && !phaseNoDim.has(nPin))
        if (fedByDim) {
          map[comp.id] = Math.min(map[comp.id] ?? 1, factor)
        }
      }
    }
    return map
  }

  // 1c. Per-MCB Branch Overload Protection (I = P / V > Breaker Rating -> MCB_OVERLOAD_TRIP!)
  if (!shortCircuit && anyMcbClosedInitial && mcbs.length > 0) {
    const preBrightnessMap = computeDimmerBrightnessMap(phaseNodes, trippedMcbSet)
    const newlyOverloaded = new Set<string>()

    for (const m of mcbs) {
      if (!isMcbBreakerClosed(m.id, mcbClosed, mcbStates, trippedMcbSet)) continue
      const rating = getMcbRatingAmps(m)
      const adjWithoutM = buildConductiveGraph(
        components,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
        latchedContactorIds,
        effectiveElcbTripped,
        ldrNightMode,
        poweredSmartIds,
        mcbStates,
        new Set([...trippedMcbSet, m.id]),
        dimmerLevels,
        undefined,
        impulseStates,
      )
      const phaseWithoutM = computePhaseSets(adjWithoutM).phaseNodes

      let branchWatts = 0
      let branchHasMotor = false

      for (const comp of components) {
        if (LIGHTING_LOAD_KINDS.has(comp.kind)) {
          const lKey = pinKey(comp.id, 'L')
          const nKey = pinKey(comp.id, 'N')
          const energized =
            (phaseNodes.has(lKey) && neutralNodes.has(nKey)) ||
            (phaseNodes.has(nKey) && neutralNodes.has(lKey))
          if (!energized) continue
          const hotKey = phaseNodes.has(lKey) ? lKey : nKey
          if (mcbs.length === 1 || !phaseWithoutM.has(hotKey)) {
            const baseW = comp.watts ?? getDefaultWattsForKind(comp.kind)
            const factor = preBrightnessMap[comp.id] ?? 1
            branchWatts += baseW * factor
          }
        } else if (isSocketKind(comp.kind) || comp.kind === 'switch-combo') {
          const lPin = comp.kind === 'switch-combo' ? 'COM' : 'L'
          const lKey = pinKey(comp.id, lPin)
          const nKey = pinKey(comp.id, 'N')
          const energized =
            (phaseNodes.has(lKey) && neutralNodes.has(nKey)) ||
            (phaseNodes.has(nKey) && neutralNodes.has(lKey))
          if (!energized) continue
          const hotKey = phaseNodes.has(lKey) ? lKey : nKey
          if (mcbs.length === 1 || !phaseWithoutM.has(hotKey)) {
            const appId = socketAppliances?.[comp.id] as PlugApplianceId | undefined
            const appW = (comp.watts ?? 0) + getPlugApplianceSpec(appId).watts
            if (appW > 0) branchWatts += appW
          }
        } else if (comp.kind === 'motor3p') {
          const u1 = pinKey(comp.id, 'U1')
          const v1 = pinKey(comp.id, 'V1')
          const w1 = pinKey(comp.id, 'W1')
          const hasAuthenticStator = comp.pins.some((p) => p.id === 'W1')
          if (hasAuthenticStator) {
            const has3Phases =
              phaseNodes.has(u1) && phaseNodes.has(v1) && phaseNodes.has(w1)
            if (!torTripped && has3Phases) {
              if (
                mcbs.length === 1 ||
                !phaseWithoutM.has(u1) ||
                !phaseWithoutM.has(v1) ||
                !phaseWithoutM.has(w1)
              ) {
                branchHasMotor = true
              }
            }
          } else {
            const nKey = pinKey(comp.id, 'N')
            const uLive = phaseNodes.has(u1) || phaseNodes.has(v1)
            if (contactorLatched && !torTripped && uLive && neutralNodes.has(nKey)) {
              const hotMotor = phaseNodes.has(u1) ? u1 : v1
              if (mcbs.length === 1 || !phaseWithoutM.has(hotMotor)) {
                branchHasMotor = true
              }
            }
          }
        }
      }

      const branchAmps = Number(
        (branchWatts / supplyVoltage + (branchHasMotor ? 3.8 : 0)).toFixed(2),
      )

      if (branchAmps > rating) {
        newlyOverloaded.add(m.id)
        trippedMcbSet.add(m.id)
        violations.push({
          code: 'MCB_OVERLOAD_TRIP',
          severity: 'error',
          titleEn: `${m.tag} (${rating}A) Overload Trip — ${branchAmps}A > ${rating}A`,
          titleId: `${m.tag} (${rating}A) TRIP Beban Lebih — ${branchAmps}A > ${rating}A`,
          detailEn: `Downstream load on ${m.tag} draws ${branchAmps}A (${Math.round(branchWatts)}W ÷ ${supplyVoltage}V${branchHasMotor ? ' + 3.8A motor' : ''}), exceeding its ${rating}A thermal-magnetic limit. Lower lamp wattage or split loads onto a second MCB group.`,
          detailId: `Beban di hilir ${m.tag} menarik arus ${branchAmps}A (${Math.round(branchWatts)}W ÷ ${supplyVoltage}V${branchHasMotor ? ' + 3.8A motor' : ''}), melampaui batas ${rating}A. Turunkan daya lampu atau bagi beban ke grup MCB terpisah.`,
          affectedPins:
            m.kind === 'mcb-3p'
              ? [pinKey(m.id, 'L1'), pinKey(m.id, 'T1')]
              : [pinKey(m.id, 'IN'), pinKey(m.id, 'OUT')],
        })
      }
    }

    // Re-solve with ONLY overloaded MCB(s) tripped so healthy parallel MCB groups remain energized!
    if (newlyOverloaded.size > 0) {
      solved = solveLatchedState(trippedMcbSet, effectiveElcbTripped, latchedContactorIds)
      adj = solved.adj
      phaseL1Nodes = solved.phaseL1Nodes
      phaseL2Nodes = solved.phaseL2Nodes
      phaseL3Nodes = solved.phaseL3Nodes
      phaseNodes = solved.phaseNodes
      neutralNodes = solved.neutralNodes
      earthNodes = solved.earthNodes
      poweredSmartIds = solved.poweredSmartIds
      latchedContactorIds = solved.latchedContactorIds
      contactorLatched = latchedContactorIds.size > 0
    }
  }

  const mcbTripped = trippedMcbSet.size > 0 || (shortCircuit && anyMcbClosedInitial)
  const anyMcbStillClosed = hasAnyClosedMcb(trippedMcbSet)

  // 1d. Downstream Neutral–Earth Bridge (N ↔ PE) warning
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

  // ELCB / RCCB 30mA Earth Leakage Trip notice (manual test OR automatic ΣI ≠ 0 imbalance!)
  if (effectiveElcbTripped && hasElcb) {
    violations.push({
      code: 'ELCB_TRIPPED',
      severity: elcbAutoTripReason ? 'error' : 'warning',
      titleEn:
        elcbAutoTripReason === 'neutral-bypass'
          ? 'ELCB 30mA Auto-Tripped: Neutral Return Bypassed (ΣI ≠ 0)'
          : elcbAutoTripReason === 'earth-leakage'
            ? 'ELCB 30mA Auto-Tripped: Downstream N–PE Leakage (IΔ > 30mA)'
            : 'ELCB / RCCB 30mA Tripped (Earth Leakage Test)',
      titleId:
        elcbAutoTripReason === 'neutral-bypass'
          ? 'ELCB 30mA TRIP Otomatis: Netral Beban Bypass (ΣI ≠ 0)'
          : elcbAutoTripReason === 'earth-leakage'
            ? 'ELCB 30mA TRIP Otomatis: Kebocoran Netral–PE (IΔ > 30mA)'
            : 'ELCB / RCCB 30mA TRIP (Proteksi Arus Bocor)',
      detailEn:
        elcbAutoTripReason === 'neutral-bypass'
          ? 'Current leaves through ELCB L·OUT but returns directly to PLN N without passing through ELCB N·OUT (ΣI ≠ 0). Re-route the load Neutral return to ELCB N·OUT!'
          : elcbAutoTripReason === 'earth-leakage'
            ? 'Downstream Neutral is bridged to Protective Earth (PE), splitting return current away from ELCB N·OUT and triggering a 30mA trip. Isolate Neutral from PE!'
            : 'ELCB disconnected both Phase and Neutral within 30ms to protect against electric shock. Click RESET on ELCB to re-energize.',
      detailId:
        elcbAutoTripReason === 'neutral-bypass'
          ? 'Arus Fase keluar dari ELCB L·OUT namun arus kembali langsung ke PLN N tanpa melewati ELCB N·OUT (ΣI ≠ 0). Pindahkan kabel Netral beban agar masuk ke ELCB N·OUT!'
          : elcbAutoTripReason === 'earth-leakage'
            ? 'Kabel Netral hilir terhubung dengan Ground (PE) sehingga arus kembali bocor ke tanah (>30mA) dan memicu trip ELCB. Pisahkan Netral dari PE!'
            : 'ELCB memutus Fase dan Netral sekaligus dalam 30ms untuk mencegah kesetrum. Klik RESET pada ELCB untuk menyalakan kembali.',
      affectedPins: elcbImbalancePins,
    })
  }

  // 2. MCB Bypass check (evaluate with ALL MCBs forced open)
  const adjMcbOff = buildConductiveGraph(
    components,
    wires,
    false,
    switchStates,
    torTripped,
    new Set(),
    effectiveElcbTripped,
    ldrNightMode,
    new Set(),
    {},
    new Set(mcbs.map((m) => m.id)),
    dimmerLevels,
    undefined,
    impulseStates,
  )
  const phaseMcbOff = computePhaseSets(adjMcbOff).phaseNodes
  const bypassedPins: string[] = []
  for (const comp of components) {
    if (
      comp.kind === 'supply' ||
      comp.kind === 'supply-3p' ||
      comp.kind === 'mcb' ||
      comp.kind === 'mcb-3p' ||
      comp.kind === 'elcb' ||
      comp.kind === 'rcbo' ||
      comp.kind === 'fuse-box' ||
      comp.kind === 'kwh-meter' ||
      comp.kind === 'spd-1p' ||
      comp.kind === 'splice-node'
    ) {
      continue
    }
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
      detailEn: isThreePhaseSupply
        ? 'Live Phase (L1/L2/L3) reaches downstream components without passing through MCB 3P. Always route all incoming phases through the 3-pole breaker first.'
        : 'Phase (L1) reaches downstream components without passing through MCB (1·IN › 2·OUT). Always route supply Phase through the breaker first.',
      detailId: isThreePhaseSupply
        ? 'Kabel Fasa (R/S/T) langsung menuju beban/kontrol tanpa melewati MCB 3P. Wajib lewatkan seluruh fasa masuk MCB 3-kutub terlebih dahulu.'
        : 'Kabel Fase (L1) langsung menuju saklar/beban tanpa melewati MCB (1·IN › 2·OUT). Fase wajib masuk MCB terlebih dahulu.',
      affectedPins: bypassedPins,
    })
  }

  // 3. Expanded PUIL / IEC Neutral-Switch violation check (covers ALL 14 lamps & ALL single-pole switches)
  const allSwitchesOff: Record<string, boolean> = {}
  const zeroDimmers: Record<string, number> = {}
  const adjMcbOnSwitchesOff = buildConductiveGraph(
    components,
    wires,
    true,
    allSwitchesOff,
    false,
    new Set(),
    false,
    false,
    new Set(),
    undefined,
    undefined,
    zeroDimmers,
  )
  const phaseAllSwOff = computePhaseSets(adjMcbOnSwitchesOff).phaseNodes
  const neutralAllSwOff = bfsReachable(adjMcbOnSwitchesOff, neutralSeedKey)

  const switchesOnNeutral = components.filter(
    (c) =>
      SINGLE_POLE_SWITCH_KINDS.has(c.kind) &&
      c.pins.some((p) => {
        if (c.kind === 'switch-combo' && p.id === 'N') return false
        return neutralAllSwOff.has(pinKey(c.id, p.id))
      }),
  )
  const lampsAlwaysLive = components.filter(
    (c) =>
      LIGHTING_LOAD_KINDS.has(c.kind) &&
      (phaseAllSwOff.has(pinKey(c.id, 'L')) ||
        phaseAllSwOff.has(pinKey(c.id, 'N'))),
  )

  if (switchesOnNeutral.length > 0 && lampsAlwaysLive.length > 0 && !shortCircuit) {
    const firstSw = switchesOnNeutral[0]
    const swPin = firstSw.pins[0]?.id ?? 'COM'
    violations.push({
      code: 'NEUTRAL_SWITCH_VIOLATION',
      severity: 'error',
      titleEn: 'IEC / PUIL Violation: Switch Interrupts Neutral',
      titleId: 'Pelanggaran PUIL: Saklar Memutus Kabel Netral',
      detailEn: `The switch (${firstSw.tag}) is wired on the Neutral return while live ${supplyVoltage}V Phase stays permanently connected to ${lampsAlwaysLive[0].tag}. This creates an electric shock hazard when replacing the bulb!`,
      detailId: `Saklar (${firstSw.tag}) terpasang di jalur Netral sedangkan Fase ${supplyVoltage}V tetap terhubung langsung ke fiting ${lampsAlwaysLive[0].tag}. Sangat berbahaya karena fiting tetap menyetrum walau saklar OFF!`,
      affectedPins: [
        pinKey(firstSw.id, swPin),
        pinKey(lampsAlwaysLive[0].id, 'L'),
      ],
    })
  }

  // 3b. Socket Wired in Series After Light Switch Detection (PUIL / IEC: wall sockets must branch Phase BEFORE light switches)
  if (!shortCircuit) {
    const wallSockets = components.filter((c) => isSocketKind(c.kind))
    if (wallSockets.length > 0) {
      const allSwitchesOn: Record<string, boolean> = {}
      const fullDimmers: Record<string, number> = {}
      const allSmartPowered = new Set<string>()
      for (const comp of components) {
        if (comp.kind === 'switch-series') {
          allSwitchesOn[`${comp.id}:1`] = true
          allSwitchesOn[`${comp.id}:2`] = true
        } else if (comp.kind === 'switch-triple') {
          allSwitchesOn[`${comp.id}:1`] = true
          allSwitchesOn[`${comp.id}:2`] = true
          allSwitchesOn[`${comp.id}:3`] = true
        } else if (comp.kind === 'switch-dimmer') {
          allSwitchesOn[comp.id] = true
          fullDimmers[comp.id] = 100
        } else if (
          comp.kind.startsWith('switch-') ||
          comp.kind === 'timer-h3cr'
        ) {
          allSwitchesOn[comp.id] = true
          allSmartPowered.add(comp.id)
        }
      }
      const adjMcbOnSwitchesOn = buildConductiveGraph(
        components,
        wires,
        true,
        allSwitchesOn,
        false,
        new Set(),
        false,
        true,
        allSmartPowered,
        undefined,
        undefined,
        fullDimmers,
      )
      const phaseAllSwOn = computePhaseSets(adjMcbOnSwitchesOn).phaseNodes

      const controllingSwitch = components.find(
        (c) =>
          (c.kind.startsWith('switch-') || c.kind === 'timer-h3cr') &&
          c.pins.some((p) => phaseAllSwOff.has(pinKey(c.id, p.id))) &&
          c.pins.some(
            (p) =>
              phaseAllSwOn.has(pinKey(c.id, p.id)) &&
              !phaseAllSwOff.has(pinKey(c.id, p.id)),
          ),
      )
      const firstMcb = mcbs[0]
      const mcbOutPinId = firstMcb ? (firstMcb.kind === 'mcb-3p' ? 'T1' : 'OUT') : 'OUT'
      const branchPinKey =
        controllingSwitch
          ? pinKey(
              controllingSwitch.id,
              controllingSwitch.pins.find((p) =>
                phaseAllSwOff.has(pinKey(controllingSwitch.id, p.id)),
              )?.id ?? controllingSwitch.pins[0]?.id ?? 'IN',
            )
          : firstMcb
            ? pinKey(firstMcb.id, mcbOutPinId)
            : pinKey(supplyId, 'L')

      for (const sock of wallSockets) {
        const sockL = pinKey(sock.id, 'L')
        const sockN = pinKey(sock.id, 'N')
        const switchedOnL = phaseAllSwOn.has(sockL) !== phaseAllSwOff.has(sockL)
        const switchedOnN = phaseAllSwOn.has(sockN) !== phaseAllSwOff.has(sockN)
        if (!switchedOnL && !switchedOnN) continue

        const sockHotPin = switchedOnL ? sockL : sockN
        const swLabel = controllingSwitch ? controllingSwitch.tag : 'Switch'
        const affected = [branchPinKey, sockHotPin]
        if (firstMcb && branchPinKey !== pinKey(firstMcb.id, mcbOutPinId)) {
          affected.unshift(pinKey(firstMcb.id, mcbOutPinId))
        }
        violations.push({
          code: 'SOCKET_SWITCHED_SERIES',
          severity: 'warning',
          titleEn: `Wall Socket Wired in Series After Switch (${sock.tag})`,
          titleId: `Stop Kontak Seri di Output Saklar (${sock.tag})`,
          detailEn: `${sock.tag} takes Phase from the switched output of ${swLabel}, so turning off the light switch also cuts power to your wall socket! Branch Phase BEFORE the switch using a T-Joint cable splice (click the Phase wire) or a T-Dos junction box so ${sock.tag} stays live at ${supplyVoltage}V.`,
          detailId: `Stop kontak ${sock.tag} mengambil Fasa dari keluaran saklar ${swLabel}, sehingga saat lampu dimatikan stop kontak ikut mati! Cabangkan Fasa SEBELUM saklar memakai Sambungan T (klik kabel Fasa) atau Kotak Sambung T-Dos agar ${sock.tag} tetap hidup ${supplyVoltage}V.`,
          affectedPins: Array.from(new Set(affected)),
        })
      }
    }
  }

  // 3c. Uninsulated / Bare Copper Live Splice Safety Notice (PUIL / IEC insulation rule)
  if (anyMcbStillClosed && !shortCircuit) {
    for (const comp of components) {
      if (comp.kind !== 'splice-node') continue
      if (comp.spliceType === 'wago') continue
      if (comp.spliceCover !== 'bare') continue
      const jKey = pinKey(comp.id, 'J')
      if (!phaseNodes.has(jKey)) continue
      violations.push({
        code: 'UNINSULATED_SPLICE',
        severity: 'warning',
        titleEn: `Exposed Live Copper Splice (${comp.tag})`,
        titleId: `Sambungan Tembaga Bertegangan Terbuka (${comp.tag})`,
        detailEn: `Live cable splice ${comp.tag} (${supplyVoltage}V) is uncovered (bare copper). Click ${comp.tag} and wrap it with Electrical Tape or a Lasdop twist cap to prevent electric shock and short circuits.`,
        detailId: `Sambungan kabel ${comp.tag} (${supplyVoltage}V) masih terbuka tanpa isolasi. Klik ${comp.tag} lalu tutup dengan Isolasi Lakban atau Lasdop agar aman dari sentuhan & korsleting.`,
        affectedPins: [jKey],
      })
    }
  }

  const hasWireOnPin = (compId: string, pinId: string) =>
    wires.some(
      (w) =>
        (w.fromComponentId === compId && w.fromPinId === pinId) ||
        (w.toComponentId === compId && w.toPinId === pinId),
    )

  // 4. Module 2 DOL / Forward-Reverse Self-Holding (13-14) check
  if (anyMcbStillClosed && !shortCircuit) {
    for (const contactor of contactors) {
      const hasA1Wire = hasWireOnPin(contactor.id, 'A1')
      const hasA2Neutral =
        neutralNodes.has(pinKey(contactor.id, 'A2')) ||
        neutralNodes.has(pinKey(contactor.id, 'A1'))
      const isCoilWiredOrLatched =
        latchedContactorIds.has(contactor.id) || (hasA1Wire && hasA2Neutral)
      if (!isCoilWiredOrLatched) continue
      const has13 = hasWireOnPin(contactor.id, '13')
      const has14 = hasWireOnPin(contactor.id, '14')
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

    // 4b. Forward–Reverse Electrical Cross-Interlock (21–22 NC) Safety Check
    // Only applies to opposing FWD/REV motor starters (not sequential 2-conveyor panels without a reversing motor)
    const hasReversingMotor = components.some((c) => c.kind === 'motor3p')
    const wiredInterlockContactors = hasReversingMotor
      ? contactors.filter((c) => {
          const hasNcPins =
            c.pins.some((p) => p.id === '21') && c.pins.some((p) => p.id === '22')
          const hasA1 = hasWireOnPin(c.id, 'A1')
          const hasA2N =
            neutralNodes.has(pinKey(c.id, 'A2')) ||
            neutralNodes.has(pinKey(c.id, 'A1'))
          return hasNcPins && (latchedContactorIds.has(c.id) || (hasA1 && hasA2N))
        })
      : []

    if (wiredInterlockContactors.length >= 2) {
      const [c1, c2] = wiredInterlockContactors
      let interlockValid =
        hasWireOnPin(c1.id, '21') &&
        hasWireOnPin(c1.id, '22') &&
        hasWireOnPin(c2.id, '21') &&
        hasWireOnPin(c2.id, '22')

      if (interlockValid) {
        // Dynamic verification: while c1 is latched (c1:21-22 OPEN), pressing all Start/Rev PBs MUST NOT energize c2 coil (and vice versa)
        const allStartsPressed: Record<string, boolean> = { ...switchStates }
        for (const comp of components) {
          if (comp.kind === 'pb-stop') allStartsPressed[comp.id] = false
          if (comp.kind === 'pb-start') allStartsPressed[comp.id] = true
        }
        const adjC1Latched = buildConductiveGraph(
          components,
          wires,
          true,
          allStartsPressed,
          false,
          new Set([c1.id]),
          effectiveElcbTripped,
          ldrNightMode,
          poweredSmartIds,
          mcbStates,
          trippedMcbSet,
          dimmerLevels,
          undefined,
          impulseStates,
        )
        const pC1 = computePhaseSets(adjC1Latched).phaseNodes
        const nC1 = bfsReachable(adjC1Latched, neutralSeedKey)
        const c2CanEnergizeWhileC1Latched =
          (pC1.has(pinKey(c2.id, 'A1')) && nC1.has(pinKey(c2.id, 'A2'))) ||
          (pC1.has(pinKey(c2.id, 'A2')) && nC1.has(pinKey(c2.id, 'A1')))

        const adjC2Latched = buildConductiveGraph(
          components,
          wires,
          true,
          allStartsPressed,
          false,
          new Set([c2.id]),
          effectiveElcbTripped,
          ldrNightMode,
          poweredSmartIds,
          mcbStates,
          trippedMcbSet,
          dimmerLevels,
          undefined,
          impulseStates,
        )
        const pC2 = computePhaseSets(adjC2Latched).phaseNodes
        const nC2 = bfsReachable(adjC2Latched, neutralSeedKey)
        const c1CanEnergizeWhileC2Latched =
          (pC2.has(pinKey(c1.id, 'A1')) && nC2.has(pinKey(c1.id, 'A2'))) ||
          (pC2.has(pinKey(c1.id, 'A2')) && nC2.has(pinKey(c1.id, 'A1')))

        if (c2CanEnergizeWhileC1Latched || c1CanEnergizeWhileC2Latched) {
          interlockValid = false
        }
      }

      if (!interlockValid) {
        violations.push({
          code: 'MISSING_INTERLOCK',
          severity: 'error',
          titleEn: `Missing Electrical Interlock (${c1.tag} / ${c2.tag} 21–22 NC)`,
          titleId: `Interlock Elektrik (${c1.tag} / ${c2.tag} 21–22 NC) Belum Terpasang`,
          detailEn: `Forward (${c1.tag}) and Reverse (${c2.tag}) coils MUST pass through each other's NC auxiliary contacts (21–22). Without cross-interlock, pressing FWD & REV together causes a violent 400V Phase-to-Phase short circuit!`,
          detailId: `Koil Maju (${c1.tag}) dan Mundur (${c2.tag}) WAJIB disilang melewati kontak bantu NC (21–22) lawannya. Tanpa interlock elektrik, menekan FWD & REV bersamaan memicu korsleting antar-fasa 400V!`,
          affectedPins: [
            pinKey(c1.id, '21'),
            pinKey(c1.id, '22'),
            pinKey(c2.id, '21'),
            pinKey(c2.id, '22'),
          ],
        })
      }
    }
  }

  // 5. Evaluate final energized lamps, sockets, dimmer scaling, series lamps, open-neutral live, & motor
  const energizedLampIds: string[] = []
  const dimLampIds: string[] = []
  const dimmerBrightnessMap = computeDimmerBrightnessMap(phaseNodes, trippedMcbSet)
  const energizedSocketIds: string[] = []
  const groundedSocketIds: string[] = []
  const seriesMidNodes = new Set<string>()
  const openNeutralLiveSet = new Set<string>()
  let motorRunning = false
  let motorPhaseLoss = false
  let motorStarDeltaMode: 'off' | 'star' | 'delta' | 'fault' = 'off'
  let motorYdWatts = 0
  let computedMotorDirection: 'off' | 'cw' | 'ccw' = 'off'
  let lightingWatts = 0
  const phaseLoads: { L1: number; L2: number; L3: number } = {
    L1: 0,
    L2: 0,
    L3: 0,
  }

  const getPhaseAtNode = (node: string): 'L1' | 'L2' | 'L3' | null => {
    if (phaseL1Nodes.has(node)) return 'L1'
    if (phaseL2Nodes.has(node)) return 'L2'
    if (phaseL3Nodes.has(node)) return 'L3'
    return null
  }

  if (anyMcbStillClosed && !shortCircuit) {
    for (const comp of components) {
      if (LIGHTING_LOAD_KINDS.has(comp.kind)) {
        const isPilotTerm = comp.kind === 'pilot-lamp' || comp.kind === 'buzzer-panel'
        const pinA = isPilotTerm ? 'X1' : 'L'
        const pinB = isPilotTerm ? 'X2' : 'N'
        const lLive = phaseNodes.has(pinKey(comp.id, pinA))
        const nRet = neutralNodes.has(pinKey(comp.id, pinB))
        const lRev = phaseNodes.has(pinKey(comp.id, pinB))
        const nRev = neutralNodes.has(pinKey(comp.id, pinA))
        if ((lLive && nRet) || (lRev && nRev)) {
          energizedLampIds.push(comp.id)
          const factor = dimmerBrightnessMap[comp.id] ?? 1
          dimmerBrightnessMap[comp.id] = factor
          const watts = (comp.watts ?? getDefaultWattsForKind(comp.kind)) * factor
          lightingWatts += watts
          const feedPhase =
            (lLive
              ? getPhaseAtNode(pinKey(comp.id, pinA))
              : getPhaseAtNode(pinKey(comp.id, pinB))) ?? 'L1'
          phaseLoads[feedPhase] += Math.round(watts)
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
                affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
              })
            }
          }
        }
      } else if (isSocketKind(comp.kind) || comp.kind === 'switch-combo') {
        const lPin = comp.kind === 'switch-combo' ? 'COM' : 'L'
        const lLive = phaseNodes.has(pinKey(comp.id, lPin))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const lRev = phaseNodes.has(pinKey(comp.id, 'N'))
        const nRev = neutralNodes.has(pinKey(comp.id, lPin))
        const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
        if (hasPe) groundedSocketIds.push(comp.id)
        if ((lLive && nRet) || (lRev && nRev)) {
          energizedSocketIds.push(comp.id)
          const feedPhase =
            (lLive
              ? getPhaseAtNode(pinKey(comp.id, lPin))
              : getPhaseAtNode(pinKey(comp.id, 'N'))) ?? 'L1'
          const appId = socketAppliances?.[comp.id] as PlugApplianceId | undefined
          const appSpec = getPlugApplianceSpec(appId)
          const socketWatts = (comp.watts ?? 0) + appSpec.watts
          if (socketWatts > 0) {
            lightingWatts += socketWatts
            phaseLoads[feedPhase] += Math.round(socketWatts)
          }
          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: appSpec.requiresGround ? 'error' : 'warning',
              titleEn: appSpec.requiresGround
                ? `Shock Hazard: ${appSpec.shortLabelEn} (${appSpec.watts}W) Without Ground (PE)`
                : 'Wall Socket Missing Protective Earth (PE)',
              titleId: appSpec.requiresGround
                ? `Bahaya Setrum: ${appSpec.shortLabelId} (${appSpec.watts}W) Tanpa Ground (PE)`
                : 'Stop Kontak Belum Terhubung Ground (PE)',
              detailEn: appSpec.requiresGround
                ? `${appSpec.nameEn} has a metal/heating chassis plugged into ungrounded socket ${comp.tag}. Connect PLN PE to ${comp.tag} PE with a Green-Yellow wire immediately!`
                : `Socket ${comp.tag} is live (${supplyVoltage}V) without Protective Earth (PE). Connect PLN PE to ${comp.tag} PE using a Green-Yellow conductor.`,
              detailId: appSpec.requiresGround
                ? `${appSpec.nameId} berbodi logam/pemanas dicolok ke stop kontak ${comp.tag} yang belum ber-ground! Wajib sambungkan PLN PE ke ${comp.tag} PE dengan kabel Hijau-Kuning.`
                : `Stop kontak ${comp.tag} sudah bertegangan ${supplyVoltage}V tetapi belum terhubung ke pembumian (PE). Sambungkan PLN PE ke ${comp.tag} PE dengan kabel Hijau-Kuning.`,
              affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
            })
          }
        }
      } else if (comp.kind === 'motor3p') {
        const hasAuthenticStator = comp.pins.some((p) => p.id === 'W1')
        const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
        if (hasAuthenticStator) {
          const u1Key = pinKey(comp.id, 'U1')
          const v1Key = pinKey(comp.id, 'V1')
          const w1Key = pinKey(comp.id, 'W1')
          const pU = getPhaseAtNode(u1Key)
          const pV = getPhaseAtNode(v1Key)
          const pW = getPhaseAtNode(w1Key)
          const present = [pU, pV, pW].filter(Boolean)
          const distinct = new Set(present)

          if (!torTripped && pU && pV && pW && distinct.size === 3) {
            motorRunning = true
            const seq = `${pU}-${pV}-${pW}`
            computedMotorDirection =
              seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2'
                ? 'cw'
                : 'ccw'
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
                affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
              })
            }
          } else if (!torTripped && present.length > 0) {
            // Single-Phasing / Phase Loss Fault (1 or 2 phases present, or duplicate phase)
            motorPhaseLoss = true
            const missingPins: string[] = []
            if (!pU) missingPins.push(u1Key)
            if (!pV) missingPins.push(v1Key)
            if (!pW) missingPins.push(w1Key)
            if (missingPins.length === 0) missingPins.push(u1Key, v1Key, w1Key)
            violations.push({
              code: 'SINGLE_PHASING_FAULT',
              severity: 'error',
              titleEn: `Single-Phasing Fault (Phase Loss on ${comp.tag})`,
              titleId: `Gangguan Hilang Fasa (Single-Phasing ${comp.tag})`,
              detailEn: `Only ${distinct.size} of 3 distinct phases (${Array.from(distinct).join(', ')}) reached ${comp.tag} stator terminals (U1/V1/W1). A 3-phase motor stalls, hums, and overheats under phase loss! Verify MCB 3P, contactor poles 1–2 / 3–4 / 5–6, and all R–S–T wires.`,
              detailId: `Hanya ${distinct.size} dari 3 fasa berbeda (${Array.from(distinct).join(', ')}) yang masuk ke terminal stator ${comp.tag} (U1/V1/W1). Motor 3-phase akan mendengung, macet, dan cepat terbakar saat hilang fasa! Periksa MCB 3P, kontak daya 1–2 / 3–4 / 5–6, dan kabel R–S–T.`,
              affectedPins: missingPins,
            })
          }
        } else {
          // Legacy backward-compatibility fallback for saved projects using older U1/V1+N motor3p schema
          const uLive =
            phaseNodes.has(pinKey(comp.id, 'U1')) ||
            phaseNodes.has(pinKey(comp.id, 'V1'))
          const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
          if (contactorLatched && !torTripped && uLive && nRet) {
            motorRunning = true
            computedMotorDirection =
              latchedContactorIds.has('km2') && !latchedContactorIds.has('km1')
                ? 'ccw'
                : 'cw'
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
                affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
              })
            }
          }
        }
      } else if (comp.kind === 'motor3p-yd') {
        // 6-Terminal Star-Delta (Y-Δ) 3-Phase Induction Motor Physics
        const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
        const u1Key = pinKey(comp.id, 'U1')
        const v1Key = pinKey(comp.id, 'V1')
        const w1Key = pinKey(comp.id, 'W1')
        const w2Key = pinKey(comp.id, 'W2')
        const u2Key = pinKey(comp.id, 'U2')
        const v2Key = pinKey(comp.id, 'V2')

        const pU1 = getPhaseAtNode(u1Key)
        const pV1 = getPhaseAtNode(v1Key)
        const pW1 = getPhaseAtNode(w1Key)
        const primaryPresent = [pU1, pV1, pW1].filter(Boolean) as ('L1' | 'L2' | 'L3')[]
        const primaryDistinct = new Set(primaryPresent)

        if (!torTripped && primaryPresent.length === 3 && primaryDistinct.size === 3) {
          const fromW2 = bfsReachable(adj, w2Key)
          const tailsBridged = fromW2.has(u2Key) && fromW2.has(v2Key)
          const pW2 = getPhaseAtNode(w2Key)
          const pU2 = getPhaseAtNode(u2Key)
          const pV2 = getPhaseAtNode(v2Key)
          const anyTailLive = Boolean(pW2 || pU2 || pV2)
          const ratedWatts = comp.watts ?? 5500
          const seq = `${pU1}-${pV1}-${pW1}`
          const dir: 'cw' | 'ccw' =
            seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2'
              ? 'cw'
              : 'ccw'

          if (tailsBridged && anyTailLive) {
            // KM-Star + KM-Delta closed simultaneously without interlock -> Star-Delta Fault!
            motorStarDeltaMode = 'fault'
            violations.push({
              code: 'STAR_DELTA_WIRING_ERROR',
              severity: 'error',
              titleEn: `Star-Delta Interlock Fault (${comp.tag}: Y + Δ Closed Together)`,
              titleId: `Kesalahan Interlock Star-Delta (${comp.tag}: Y + Δ Aktif Bersamaan)`,
              detailEn:
                'Terminal W2–U2–V2 are shorted in Star while also fed by live Phase! Add NC 21–22 cross-interlock between KM-Star and KM-Delta.',
              detailId:
                'Terminal W2–U2–V2 terhubung bintang (Star) sekaligus tersuplai fasa aktif (Delta)! Pasang interlock silang NC 21–22 antara KM-Star dan KM-Delta.',
              affectedPins: [w2Key, u2Key, v2Key],
            })
          } else if (tailsBridged && !anyTailLive) {
            // Valid STAR (Y) configuration -> 33% reduced starting power & current!
            motorRunning = true
            motorStarDeltaMode = 'star'
            motorYdWatts += Math.round(ratedWatts / 3)
            computedMotorDirection = dir
          } else if (pW2 && pU2 && pV2 && new Set([pW2, pU2, pV2]).size === 3) {
            // Check Delta (Δ) winding pairing: U1≠U2, V1≠V2, W1≠W2
            if (pU1 !== pU2 && pV1 !== pV2 && pW1 !== pW2) {
              motorRunning = true
              motorStarDeltaMode = 'delta'
              motorYdWatts += ratedWatts
              computedMotorDirection = dir
            } else {
              motorStarDeltaMode = 'fault'
              violations.push({
                code: 'STAR_DELTA_WIRING_ERROR',
                severity: 'error',
                titleEn: `Delta (Δ) Winding Pairing Error on ${comp.tag}`,
                titleId: `Salah Pasangan Kumparan Delta (Δ) pada ${comp.tag}`,
                detailEn:
                  'In Delta mode, each stator coil (U1–U2, V1–V2, W1–W2) must receive two DIFFERENT phases (400V across each winding). Check KM-Delta outputs to W2–U2–V2.',
                detailId:
                  'Pada mode Delta (Δ), ujung kumparan yang sama (U1–U2, V1–V2, W1–W2) wajib mendapat 2 fasa BERBEDA (400V). Periksa sambungan KM-Delta ke W2–U2–V2.',
                affectedPins: [w2Key, u2Key, v2Key],
              })
            }
          }

          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: 'warning',
              titleEn: `Star-Delta Motor (${comp.tag}) Missing PE Ground`,
              titleId: `Motor Star-Delta (${comp.tag}) Belum Ter-grounding (PE)`,
              detailEn:
                'Connect PLN PE to the 6-terminal Motor PE lug with a Green-Yellow conductor.',
              detailId:
                'Sambungkan PLN PE ke terminal PE Motor 6-Terminal dengan kabel Hijau-Kuning.',
              affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
            })
          }
        } else if (!torTripped && primaryPresent.length > 0) {
          motorPhaseLoss = true
          motorStarDeltaMode = 'fault'
          violations.push({
            code: 'SINGLE_PHASING_FAULT',
            severity: 'error',
            titleEn: `Single-Phasing Fault (Phase Loss on ${comp.tag})`,
            titleId: `Gangguan Hilang Fasa (Single-Phasing ${comp.tag})`,
            detailEn: `Only ${primaryDistinct.size} of 3 distinct phases reached ${comp.tag} primary terminals (U1/V1/W1).`,
            detailId: `Hanya ${primaryDistinct.size} dari 3 fasa berbeda yang mencapai terminal primer ${comp.tag} (U1/V1/W1).`,
            affectedPins: [u1Key, v1Key, w1Key],
          })
        }
      } else if (comp.kind === 'pfr-3p') {
        // Flag PFR Phase Loss when wired to at least 1 live phase but missing full R-S-T
        const l1K = pinKey(comp.id, 'L1')
        const l2K = pinKey(comp.id, 'L2')
        const l3K = pinKey(comp.id, 'L3')
        const p1 = getPhaseAtNode(l1K)
        const p2 = getPhaseAtNode(l2K)
        const p3 = getPhaseAtNode(l3K)
        const present = [p1, p2, p3].filter(Boolean)
        const distinct = new Set(present)
        if (present.length > 0 && distinct.size < 3) {
          violations.push({
            code: 'PFR_PHASE_LOSS',
            severity: 'warning',
            titleEn: `Phase Failure Relay (${comp.tag}) Detected Phase Loss (${distinct.size}/3)`,
            titleId: `Phase Failure Relay (${comp.tag}) Mendeteksi Hilang Fasa (${distinct.size}/3)`,
            detailEn: `${comp.tag} opened control contact 15–18 NO and closed alarm contact 15–16 NC because only ${distinct.size} of 3 distinct phases (R–S–T) reached L1/L2/L3.`,
            detailId: `${comp.tag} memutus kontak kontrol 15–18 NO dan menutup kontak alarm 15–16 NC karena hanya ${distinct.size} dari 3 fasa berbeda (R–S–T) yang masuk ke L1/L2/L3.`,
            affectedPins: [l1K, l2K, l3K].filter((k) => !getPhaseAtNode(k)),
          })
        }
      } else if (comp.kind === 'mcb' || comp.kind === 'mcb-3p') {
        if (comp.pins.some((p) => p.id === 'PE')) {
          const hasPe = earthNodes.has(pinKey(comp.id, 'PE'))
          if (!hasPe) {
            violations.push({
              code: 'MISSING_EARTH_PE',
              severity: 'warning',
              titleEn: `Panel DIN-Rail Enclosure (${comp.tag}) Missing PE Bond`,
              titleId: `Rel DIN / Boks Panel (${comp.tag}) Belum Ter-grounding (PE)`,
              detailEn: `Connect PLN PE to the brass DIN-Rail / Panel Enclosure PE lug (⏚) beside ${comp.tag} using a Green-Yellow conductor. Note: a real MCB switches live Phase poles only — the PE lug earths the metal panel chassis & DIN rail per IEC 60364 / PUIL.`,
              detailId: `Sambungkan PLN PE ke lug Ground Rel DIN / Boks Panel (⏚) di samping ${comp.tag} dengan kabel Hijau-Kuning. Catatan: MCB asli hanya memutus kutub Fasa — lug PE ini membumikan rel DIN & boks panel logam sesuai PUIL / IEC 60364.`,
              affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
            })
          }
        }
      } else if (comp.kind === 'spd-1p') {
        if (phaseNodes.has(pinKey(comp.id, 'L')) && !earthNodes.has(pinKey(comp.id, 'PE'))) {
          violations.push({
            code: 'MISSING_EARTH_PE',
            severity: 'warning',
            titleEn: `Surge Arrester (${comp.tag}) Missing PE Earth Discharge Path`,
            titleId: `Arrester Petir (${comp.tag}) Belum Terhubung Ground (PE)`,
            detailEn: `An SPD (${comp.tag}) cannot divert lightning surges without a direct Green-Yellow PE earth connection to PLN PE / PE-Bus.`,
            detailId: `Arrester petir (${comp.tag}) tidak bisa membuang lonjakan surja tanpa kabel Ground PE (Hijau-Kuning) menuju PLN PE / PE-Bus.`,
            affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
          })
        }
      } else if (comp.kind === 'kwh-meter') {
        if (phaseNodes.has(pinKey(comp.id, 'LIN')) && !earthNodes.has(pinKey(comp.id, 'PE'))) {
          violations.push({
            code: 'MISSING_EARTH_PE',
            severity: 'warning',
            titleEn: `kWh Meter (${comp.tag}) Missing Earth Reference (PE)`,
            titleId: `kWh Meter (${comp.tag}) Belum Terhubung Ground (PE)`,
            detailEn: `Connect PLN PE to ${comp.tag} PE so the utility meter's ground-fault & tamper detector operates per PUIL.`,
            detailId: `Sambungkan PLN PE ke terminal PE ${comp.tag} agar sensor kebocoran & proteksi meteran bekerja sesuai PUIL.`,
            affectedPins: [earthSeedKey, pinKey(comp.id, 'PE')],
          })
        }
      }
    }

    // 5b. 2-Lamp Series Load Detection (divides supply voltage -> ~25% dim output + SERIES_LOAD_WARNING)
    const unenergizedLamps = components.filter(
      (c) => LIGHTING_LOAD_KINDS.has(c.kind) && !energizedLampIds.includes(c.id),
    )
    const seriesSeen = new Set<string>()
    for (const lampA of unenergizedLamps) {
      if (seriesSeen.has(lampA.id)) continue
      const aL = pinKey(lampA.id, 'L')
      const aN = pinKey(lampA.id, 'N')
      const aHot = phaseNodes.has(aL) ? aL : phaseNodes.has(aN) ? aN : null
      if (!aHot) continue
      const aMid = aHot === aL ? aN : aL
      if (phaseNodes.has(aMid) || neutralNodes.has(aMid)) continue

      const midCluster = bfsReachable(adj, aMid)
      for (const lampB of unenergizedLamps) {
        if (lampB.id === lampA.id || seriesSeen.has(lampB.id)) continue
        const bL = pinKey(lampB.id, 'L')
        const bN = pinKey(lampB.id, 'N')
        const bPair =
          midCluster.has(bL) && neutralNodes.has(bN)
            ? { mid: bL, ret: bN }
            : midCluster.has(bN) && neutralNodes.has(bL)
              ? { mid: bN, ret: bL }
              : null
        if (!bPair) continue

        seriesSeen.add(lampA.id)
        seriesSeen.add(lampB.id)
        dimLampIds.push(lampA.id, lampB.id)
        energizedLampIds.push(lampA.id, lampB.id)
        dimmerBrightnessMap[lampA.id] = 0.28
        dimmerBrightnessMap[lampB.id] = 0.28
        const wA = lampA.watts ?? getDefaultWattsForKind(lampA.kind)
        const wB = lampB.watts ?? getDefaultWattsForKind(lampB.kind)
        lightingWatts += (wA + wB) * 0.25
        for (const node of midCluster) seriesMidNodes.add(node)

        const halfV = Math.round(supplyVoltage / 2)
        violations.push({
          code: 'SERIES_LOAD_WARNING',
          severity: 'warning',
          titleEn: `Series Load Detected (${lampA.tag} + ${lampB.tag}) — Dim Output`,
          titleId: `Beban Terpasang Seri (${lampA.tag} + ${lampB.tag}) — Lampu Redup`,
          detailEn: `${lampA.tag} and ${lampB.tag} are wired in series, splitting ${supplyVoltage}V into ~${halfV}V per lamp and producing dim ~25% light. Wire each lamp in PARALLEL between switched Phase and Neutral.`,
          detailId: `${lampA.tag} dan ${lampB.tag} tersambung seri sehingga tegangan ${supplyVoltage}V terbagi menjadi ~${halfV}V per lampu (nyala redup). Sambungkan setiap lampu secara PARALEL ke Fase saklar dan Netral.`,
          affectedPins: [aMid, bPair.mid],
        })
        break
      }
    }

    // 5c. Open-Neutral Live Detection (Phase back-feeds through filament to floating Neutral pin!)
    for (const comp of components) {
      if (!LIGHTING_LOAD_KINDS.has(comp.kind)) continue
      if (energizedLampIds.includes(comp.id)) continue
      const lKey = pinKey(comp.id, 'L')
      const nKey = pinKey(comp.id, 'N')
      const floatingPin =
        phaseNodes.has(lKey) && !neutralNodes.has(nKey)
          ? nKey
          : phaseNodes.has(nKey) && !neutralNodes.has(lKey)
            ? lKey
            : null
      if (!floatingPin) continue
      const backfeedCluster = bfsReachable(adj, floatingPin)
      for (const node of backfeedCluster) {
        if (!phaseNodes.has(node)) {
          openNeutralLiveSet.add(node)
        }
      }
    }
  }

  // 6. Wire color standard check (Neutral / PE source mismatch + STRICT prohibition on PE wire carrying live L/N!)
  const liveSupplyKeys = new Set([
    l1SeedKey,
    l2SeedKey,
    l3SeedKey,
    neutralSeedKey,
  ])
  const peOnLiveWire = wires.find((w) => {
    if (w.wireType !== 'PE') return false
    const a = pinKey(w.fromComponentId, w.fromPinId)
    const b = pinKey(w.toComponentId, w.toPinId)
    if (liveSupplyKeys.has(a) || liveSupplyKeys.has(b)) return true
    if (earthNodes.has(a) || earthNodes.has(b)) return false
    const onLivePhase = phaseNodes.has(a) && phaseNodes.has(b)
    const onLiveNeutral = neutralNodes.has(a) && neutralNodes.has(b)
    return onLivePhase || onLiveNeutral
  })

  const badColorWire =
    peOnLiveWire ??
    wires.find((w) => {
      const isNeutralSource =
        (w.fromComponentId === supplyId && w.fromPinId === 'N') ||
        (w.toComponentId === supplyId && w.toPinId === 'N')
      const isPeSource =
        (w.fromComponentId === supplyId && w.fromPinId === 'PE') ||
        (w.toComponentId === supplyId && w.toPinId === 'PE')
      return (isNeutralSource && w.wireType !== 'N') || (isPeSource && w.wireType !== 'PE')
    })

  if (badColorWire && !shortCircuit) {
    violations.push({
      code: 'WIRE_COLOR_MISMATCH',
      severity: 'warning',
      titleEn: peOnLiveWire
        ? 'IEC / PUIL Violation: Green-Yellow PE Conductor Used on Live/Neutral'
        : 'IEC / PUIL Conductor Color Mismatch',
      titleId: peOnLiveWire
        ? 'Pelanggaran PUIL: Kabel Hijau-Kuning (PE) Dipakai di Jalur Fase/Netral'
        : 'Warna Kabel Tidak Sesuai Standar PUIL',
      detailEn: peOnLiveWire
        ? 'Green-Yellow (PE) insulation is strictly reserved for Protective Earth only per IEC 60446 / PUIL! Never use PE wire for Phase or Neutral paths.'
        : 'Use Blue for Neutral (N), Green-Yellow for Protective Earth (PE), and Red/Brown/Black for Phase (L1/L2/L3) so technicians can safely identify conductors.',
      detailId: peOnLiveWire
        ? 'Kabel Hijau-Kuning (PE) dilarang keras dipakai untuk jalur Fase atau Netral menurut PUIL / IEC 60446! Khusus pembumian (Ground) saja.'
        : 'Gunakan Biru untuk Netral (N), Hijau-Kuning untuk Ground (PE), dan Merah/Cokelat/Hitam untuk Fasa (L1/L2/L3) sesuai standar PUIL/IEC.',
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
  if (anyMcbStillClosed && !shortCircuit && hasActiveLoad) {
    for (const w of wires) {
      const a = pinKey(w.fromComponentId, w.fromPinId)
      const b = pinKey(w.toComponentId, w.toPinId)
      const onPhase = phaseNodes.has(a) && phaseNodes.has(b)
      const onNeutral = neutralNodes.has(a) && neutralNodes.has(b)
      const onSeriesMid = seriesMidNodes.has(a) && seriesMidNodes.has(b)
      if (onPhase || onNeutral || onSeriesMid) {
        activeWireIds.push(w.id)
      }
    }
  }

  const effectiveMotorWatts = motorRunning
    ? motorYdWatts > 0
      ? motorYdWatts
      : 1500
    : 0
  if (motorRunning) {
    const perPhaseW = Math.round(effectiveMotorWatts / 3)
    phaseLoads.L1 += perPhaseW
    phaseLoads.L2 += perPhaseW
    phaseLoads.L3 += perPhaseW
  }

  const hasThreePhaseSupply = components.some((c) => c.kind === 'supply-3p')
  const totalPhaseWatts = phaseLoads.L1 + phaseLoads.L2 + phaseLoads.L3
  let phaseImbalancePct = 0
  if (hasThreePhaseSupply && totalPhaseWatts > 0) {
    const avgPhaseWatts = totalPhaseWatts / 3
    const maxPhaseWatts = Math.max(phaseLoads.L1, phaseLoads.L2, phaseLoads.L3)
    phaseImbalancePct = Math.round(
      ((maxPhaseWatts - avgPhaseWatts) / avgPhaseWatts) * 100,
    )
    const activePhaseCount = [phaseLoads.L1, phaseLoads.L2, phaseLoads.L3].filter(
      (w) => w > 0,
    ).length
    const energizedSinglePhaseCount =
      energizedLampIds.length + energizedSocketIds.length
    if (
      anyMcbStillClosed &&
      !shortCircuit &&
      !motorRunning &&
      energizedSinglePhaseCount >= 2 &&
      activePhaseCount === 1
    ) {
      violations.push({
        code: 'PHASE_IMBALANCE_WARNING',
        severity: 'warning',
        titleEn: 'Unbalanced 3-Phase Load (All Loads on 1 Phase)',
        titleId: 'Beban 3-Phase Tidak Seimbang (Semua di 1 Fasa)',
        detailEn: `All ${energizedSinglePhaseCount} active loads are stacked onto a single phase (R: ${phaseLoads.L1}W · S: ${phaseLoads.L2}W · T: ${phaseLoads.L3}W). Per PUIL/IEC 60364, split residential/panel circuits across L1 (R), L2 (S), and L3 (T) to avoid neutral overload.`,
        detailId: `Seluruh ${energizedSinglePhaseCount} beban aktif menumpuk di satu fasa saja (R: ${phaseLoads.L1}W · S: ${phaseLoads.L2}W · T: ${phaseLoads.L3}W). Sesuai PUIL/IEC 60364, bagi beban ke fasa L1 (R), L2 (S), dan L3 (T) agar kabel Netral tidak kelebihan arus.`,
        affectedPins: [
          pinKey(supplyId, 'L1'),
          pinKey(supplyId, 'L2'),
          pinKey(supplyId, 'L3'),
        ],
      })
    }
  }

  const roundedLightingWatts = Math.round(lightingWatts)
  const loadWatts = roundedLightingWatts + effectiveMotorWatts
  const motorAmps =
    motorRunning
      ? motorYdWatts > 0
        ? motorYdWatts / (Math.sqrt(3) * 400 * 0.85)
        : 3.8
      : 0
  const loadAmps = Number(
    (lightingWatts / supplyVoltage + motorAmps).toFixed(2),
  )

  const motorDirection: 'off' | 'cw' | 'ccw' = motorRunning
    ? computedMotorDirection
    : 'off'

  // Evaluate energized coils on Latching Impulse Relays (A1–A2) for rising-edge toggling
  const impulseCoilEnergizedIds: string[] = []
  if (anyMcbStillClosed && !shortCircuit) {
    for (const comp of components) {
      if (comp.kind !== 'impulse-relay') continue
      const coilLive =
        (phaseNodes.has(pinKey(comp.id, 'A1')) &&
          neutralNodes.has(pinKey(comp.id, 'A2'))) ||
        (phaseNodes.has(pinKey(comp.id, 'A2')) &&
          neutralNodes.has(pinKey(comp.id, 'A1')))
      if (coilLive) impulseCoilEnergizedIds.push(comp.id)
    }
  }

  // PLN Prepaid kWh Meter displays PERIKSA tamper/leakage warning on N↔PE bridge or ELCB trip
  const kwhTamperAlert =
    components.some((c) => c.kind === 'kwh-meter') &&
    !shortCircuit &&
    (neutralNodes.has(earthSeedKey) || effectiveElcbTripped)

  // 8. Real-World Electrical Diagnostics ("Why is the lamp/socket not working?")
  const diagnostics: SimulationDiagnostic[] = []
  const wiredPinSet = new Set<string>()
  for (const w of wires) {
    wiredPinSet.add(pinKey(w.fromComponentId, w.fromPinId))
    wiredPinSet.add(pinKey(w.toComponentId, w.toPinId))
  }

  if (!shortCircuit && !mcbTripped && !effectiveElcbTripped && !torTripped) {
    if (wires.length > 0 && !anyMcbStillClosed) {
      diagnostics.push({
        code: 'MCB_OFF',
        severity: 'info',
        componentId: 'mcb',
        titleEn: 'Breaker (MCB) Is Currently OFF',
        titleId: 'MCB Masih Posisi OFF (Simulasi Belum Aktif)',
        detailEn:
          'Your wires are placed, but the MCB is still open (OFF). Flip the MCB lever ON or press "Start Simulation" to test live power.',
        detailId:
          'Kabel sudah terpasang, tetapi tuas MCB masih dalam posisi OFF. Klik tombol "Mulai Simulasi" atau naikkan tuas MCB ke posisi ON (I) untuk menguji aliran listrik.',
      })
    } else if (anyMcbStillClosed) {
      // Check individual branch MCBs that are still switched OFF despite having incoming phase
      for (const comp of components) {
        if (comp.kind !== 'mcb') continue
        const isBranchOff = mcbStates?.[comp.id] === false
        if (
          isBranchOff &&
          phaseNodes.has(pinKey(comp.id, 'IN')) &&
          wiredPinSet.has(pinKey(comp.id, 'OUT'))
        ) {
          diagnostics.push({
            code: 'MCB_OFF',
            severity: 'info',
            componentId: comp.id,
            titleEn: `${comp.labelEn} Is Turned OFF`,
            titleId: `${comp.labelId} Masih Posisi OFF`,
            detailEn: `${comp.labelEn} has live Phase at its IN terminal, but its breaker lever is OFF. Click the breaker to turn it ON (I).`,
            detailId: `Terminal IN pada ${comp.labelId} sudah mendapat Fasa, tetapi tuas MCB masih OFF. Klik tuas ${comp.labelId} ke posisi ON (I) agar beban grup ini menyala.`,
          })
        }
      }

      // Build hypothetical graph with all switches/sensors closed to tell apart "Switch is OFF" vs "Phase wire missing"
      const allOnSwitchStates: Record<string, boolean> = { ...switchStates }
      const allOnDimmerLevels: Record<string, number> = { ...(dimmerLevels ?? {}) }
      const allOnImpulseStates: Record<string, boolean> = { ...(impulseStates ?? {}) }
      const sensorKinds = new Set(['ldr', 'switch-pir', 'switch-timer', 'timer-h3cr'])
      let hasStandbySensor = false

      for (const comp of components) {
        if (comp.kind === 'switch-series' || comp.kind === 'switch-triple') {
          allOnSwitchStates[comp.id] = true
          allOnSwitchStates[`${comp.id}:1`] = true
          allOnSwitchStates[`${comp.id}:2`] = true
          allOnSwitchStates[`${comp.id}:3`] = true
        } else if (
          (comp.kind.startsWith('switch-') &&
            comp.kind !== 'switch-hotel' &&
            comp.kind !== 'switch-cross') ||
          comp.kind === 'timer-h3cr'
        ) {
          allOnSwitchStates[comp.id] = true
        }
        if (comp.kind === 'switch-dimmer') {
          allOnDimmerLevels[comp.id] = Math.max(allOnDimmerLevels[comp.id] ?? 0, 100)
        }
        if (comp.kind === 'impulse-relay') {
          allOnImpulseStates[comp.id] = true
        }
        if (comp.kind === 'ldr' && !ldrNightMode) {
          hasStandbySensor = true
        }
        if (
          (comp.kind === 'switch-pir' ||
            comp.kind === 'switch-timer' ||
            comp.kind === 'timer-h3cr') &&
          !switchStates[comp.id]
        ) {
          hasStandbySensor = true
        }
      }

      const closedSwitchAdj = buildConductiveGraph(
        components,
        wires,
        true,
        allOnSwitchStates,
        false,
        latchedContactorIds,
        false,
        true,
        poweredSmartIds,
        mcbStates,
        trippedMcbSet,
        allOnDimmerLevels,
        undefined,
        allOnImpulseStates,
      )
      const closedSwitchPhaseNodes = computePhaseSets(closedSwitchAdj).phaseNodes

      const energizedLampSet = new Set(energizedLampIds)
      const energizedSocketSet = new Set(energizedSocketIds)
      const groundedSocketSet = new Set(groundedSocketIds)

      for (const comp of components) {
        const isLamp = LIGHTING_LOAD_KINDS.has(comp.kind)
        const isSocket = isSocketKind(comp.kind)
        if (!isLamp && !isSocket) continue

        if (isLamp && energizedLampSet.has(comp.id)) continue
        if (isSocket && energizedSocketSet.has(comp.id)) {
          if (!groundedSocketSet.has(comp.id)) {
            diagnostics.push({
              code: 'SOCKET_UNGROUNDED',
              severity: 'warning',
              componentId: comp.id,
              titleEn: `${comp.labelEn}: Powered Without Earth (PE)`,
              titleId: `${comp.labelId}: Aktif Tanpa Kabel Ground (PE)`,
              detailEn: `${comp.labelEn} has 230V live power, but its PE earth pin is unconnected. Connect a Green-Yellow PE wire to the PE busbar to protect against electric shock.`,
              detailId: `${comp.labelId} sudah bertegangan 230V tetapi pin Ground (PE) belum tersambung. Hubungkan kabel Hijau-Kuning (PE) ke busbar Ground agar aman dari kebocoran arus.`,
            })
          }
          continue
        }

        const lKey = pinKey(comp.id, 'L')
        const nKey = pinKey(comp.id, 'N')
        const lPhase = phaseNodes.has(lKey)
        const nPhase = phaseNodes.has(nKey)
        const lNeutral = neutralNodes.has(lKey)
        const nNeutral = neutralNodes.has(nKey)
        const lWired = wiredPinSet.has(lKey)
        const nWired = wiredPinSet.has(nKey)

        if (lPhase && nPhase) {
          diagnostics.push({
            code: 'SAME_POTENTIAL_PHASE',
            severity: 'warning',
            componentId: comp.id,
            titleEn: `${comp.labelEn}: Both Pins Connected to Phase (0V Diff)`,
            titleId: `${comp.labelId}: Kedua Pin Terhubung Fasa (Beda Potensial 0V)`,
            detailEn: `Both L and N on ${comp.labelEn} carry live Phase (${supplyVoltage}V − ${supplyVoltage}V = 0V), so no current flows. Move the N wire to the Neutral (blue) busbar.`,
            detailId: `Kedua pin L dan N pada ${comp.labelId} sama-sama mendapat tegangan Fasa (${supplyVoltage}V − ${supplyVoltage}V = 0V), sehingga arus tidak mengalir. Pindahkan kabel pin N ke jalur Netral (biru).`,
          })
        } else if (lNeutral && nNeutral) {
          diagnostics.push({
            code: 'SAME_POTENTIAL_NEUTRAL',
            severity: 'warning',
            componentId: comp.id,
            titleEn: `${comp.labelEn}: Both Pins Connected to Neutral (0V)`,
            titleId: `${comp.labelId}: Kedua Pin Terhubung ke Netral (0V)`,
            detailEn: `Both terminals of ${comp.labelEn} only connect to Neutral (0V) with no live Phase feed. Route pin L from your Switch OUT or MCB OUT.`,
            detailId: `Kedua terminal ${comp.labelId} hanya tersambung ke Netral (0V) tanpa suplai Fasa. Hubungkan pin L dari terminal OUT Saklar atau MCB.`,
          })
        } else if ((lPhase || nPhase) && !(lNeutral || nNeutral)) {
          diagnostics.push({
            code: 'OPEN_NEUTRAL',
            severity: 'warning',
            componentId: comp.id,
            titleEn: `${comp.labelEn}: Phase Present, Neutral (N) Open!`,
            titleId: `${comp.labelId}: Fasa Masuk, Kabel Netral (N) Belum Tersambung!`,
            detailEn: `Live Phase (${supplyVoltage}V) reaches ${comp.labelEn}, but the Neutral (N) return path back to the supply is open. Connect a blue Neutral wire from pin N to the Neutral bus to complete the circuit.`,
            detailId: `Tegangan Fasa (${supplyVoltage}V) sudah masuk ke ${comp.labelId}, tetapi kabel Netral (N) belum tersambung balik ke sumber PLN sehingga rangkaian masih terbuka. Pasang kabel biru (N) dari pin N ke jalur Netral!`,
          })
        } else if (!(lPhase || nPhase) && (lNeutral || nNeutral)) {
          const wouldPowerIfSwitchesClosed =
            closedSwitchPhaseNodes.has(lKey) || closedSwitchPhaseNodes.has(nKey)
          if (wouldPowerIfSwitchesClosed) {
            const sensorComp = components.find(
              (c) =>
                sensorKinds.has(c.kind) &&
                ((c.kind === 'ldr' && !ldrNightMode) ||
                  (c.kind !== 'ldr' && !switchStates[c.id])),
            )
            if (hasStandbySensor && sensorComp) {
              diagnostics.push({
                code: 'SENSOR_STANDBY',
                severity: 'info',
                componentId: comp.id,
                titleEn: `${comp.labelEn}: Waiting for ${sensorComp.labelEn} Trigger`,
                titleId: `${comp.labelId}: Menunggu Sensor ${sensorComp.labelId} Aktif`,
                detailEn: `Wiring is complete! ${sensorComp.labelEn} is currently in Daylight / Standby mode. Click the sensor on the board to trigger Night / Motion detection.`,
                detailId: `Kabel sudah tersambung dengan benar! ${sensorComp.labelId} sedang dalam mode Siang / Standby. Klik sensor di papan untuk menguji deteksi Malam / Gerakan.`,
              })
            } else {
              diagnostics.push({
                code: 'SWITCH_IS_OFF',
                severity: 'info',
                componentId: comp.id,
                titleEn: `${comp.labelEn}: Controlling Switch Is OFF`,
                titleId: `${comp.labelId}: Saklar Pengendali Masih Posisi OFF`,
                detailEn: `Neutral and switch wiring reach ${comp.labelEn}, but the controlling switch is currently OFF. Click the switch on the board to close the circuit and light it up!`,
                detailId: `Kabel Netral dan jalur saklar ke ${comp.labelId} sudah terhubung, tetapi saklarnya masih dalam posisi OFF. Klik saklar pada papan untuk menyalakannya!`,
              })
            }
          } else {
            diagnostics.push({
              code: 'OPEN_PHASE',
              severity: 'warning',
              componentId: comp.id,
              titleEn: `${comp.labelEn}: Neutral OK, Live Phase (L) Missing`,
              titleId: `${comp.labelId}: Netral Sudah Masuk, Jalur Fasa (L) Terputus`,
              detailEn: `${comp.labelEn} is connected to Neutral (N), but no live Phase reaches pin L. Check your Phase wire path: Supply L1 › MCB › Switch › pin L.`,
              detailId: `Kabel Netral (N) pada ${comp.labelId} sudah tersambung, tetapi pin Fasa (L) belum menerima aliran Fasa. Periksa jalur kabel Fasa: Sumber L1 › MCB › Saklar › pin L.`,
            })
          }
        } else if (!lWired && !nWired) {
          diagnostics.push({
            code: 'UNWIRED_LOAD',
            severity: 'info',
            componentId: comp.id,
            titleEn: `${comp.labelEn}: Not Wired Yet`,
            titleId: `${comp.labelId}: Belum Terhubung Kabel`,
            detailEn: `Neither L nor N on ${comp.labelEn} is wired yet. Connect pin L to switched/MCB Phase and pin N to Neutral.`,
            detailId: `Pin L dan N pada ${comp.labelId} masih kosong. Sambungkan pin L ke keluaran Saklar/MCB dan pin N ke jalur Netral (biru).`,
          })
        } else if (lWired || nWired) {
          diagnostics.push({
            code: 'OPEN_PHASE',
            severity: 'warning',
            componentId: comp.id,
            titleEn: `${comp.labelEn}: Incomplete Supply Path (L & N)`,
            titleId: `${comp.labelId}: Jalur Sumber (Fasa & Netral) Belum Tersambung Penuh`,
            detailEn: `${comp.labelEn} has local wires attached, but neither live Phase nor Neutral reaches it from the main supply/MCB. Trace the circuit back to PLN L1/N.`,
            detailId: `${comp.labelId} sudah dipasangi kabel, tetapi baik Fasa maupun Netral belum tersambung sampai ke Sumber PLN / MCB. Telusuri kembali jalur dari sumber L1 dan N.`,
          })
        }
      }
      // PR #74: 3-Phase E-Stop Latched & Star-Delta Open Secondary Diagnostics
      for (const comp of components) {
        if (comp.kind === 'estop' && switchStates[comp.id]) {
          diagnostics.push({
            code: 'ESTOP_LATCHED',
            severity: 'warning',
            componentId: comp.id,
            titleEn: `Emergency Stop (${comp.tag}) Is Latched OPEN`,
            titleId: `Emergency Stop (${comp.tag}) Masih Terkunci (LOCKED)`,
            detailEn:
              'Click the red mushroom E-Stop button to twist-release it before pressing START.',
            detailId:
              'Klik tombol jamur merah E-Stop untuk melepas kunci (Reset) sebelum menekan tombol START.',
          })
        } else if (comp.kind === 'motor3p-yd' && !motorRunning && motorStarDeltaMode === 'off') {
          const u1 = getPhaseAtNode(pinKey(comp.id, 'U1'))
          const v1 = getPhaseAtNode(pinKey(comp.id, 'V1'))
          const w1 = getPhaseAtNode(pinKey(comp.id, 'W1'))
          if (u1 && v1 && w1 && new Set([u1, v1, w1]).size === 3) {
            diagnostics.push({
              code: 'STAR_DELTA_OPEN_WINDING',
              severity: 'warning',
              componentId: comp.id,
              titleEn: `Star-Delta Motor (${comp.tag}): W2–U2–V2 Still Open`,
              titleId: `Motor Star-Delta (${comp.tag}): Terminal W2–U2–V2 Belum Tersambung`,
              detailEn:
                'U1–V1–W1 have 400V, but W2–U2–V2 are open! Bridge W2–U2–V2 via KM-Star for Star (Y) start, or feed shifted phases via KM-Delta for Delta (Δ) run.',
              detailId:
                'U1–V1–W1 sudah mendapat 400V, tetapi W2–U2–V2 masih terbuka! Hubung singkat W2–U2–V2 via KM-Star untuk mode Bintang (Y), atau suplai fasa silang via KM-Delta untuk mode Segitiga (Δ).',
            })
          }
        }
      }
    }
  }

  const trimmedDiagnostics = diagnostics.slice(0, 4)

  const hasErrors = violations.some((v) => v.severity === 'error')
  const isSafePass =
    anyMcbStillClosed &&
    !shortCircuit &&
    !mcbTripped &&
    !torTripped &&
    !effectiveElcbTripped &&
    !hasErrors &&
    violations.length === 0 &&
    (energizedLampIds.length > 0 || motorRunning)

  return {
    shortCircuit,
    mcbTripped,
    trippedMcbIds: Array.from(trippedMcbSet),
    torTripped,
    elcbTripped: effectiveElcbTripped,
    contactorLatched,
    latchedContactorIds: Array.from(latchedContactorIds),
    impulseCoilEnergizedIds,
    kwhTamperAlert,
    motorRunning,
    motorDirection,
    motorPhaseLoss,
    motorStarDeltaMode,
    energizedLampIds,
    dimLampIds,
    dimmerBrightnessMap,
    energizedSocketIds,
    groundedSocketIds,
    activeWireIds,
    livePhaseNodes: Array.from(phaseNodes),
    phaseL1Nodes: Array.from(phaseL1Nodes),
    phaseL2Nodes: Array.from(phaseL2Nodes),
    phaseL3Nodes: Array.from(phaseL3Nodes),
    liveNeutralNodes: Array.from(neutralNodes),
    liveEarthNodes: Array.from(earthNodes),
    openNeutralLiveNodes: Array.from(openNeutralLiveSet),
    loadWatts,
    loadAmps,
    phaseLoads,
    phaseImbalancePct,
    violations,
    diagnostics: trimmedDiagnostics,
    isSafePass,
  }
}
