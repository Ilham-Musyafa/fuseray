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

  // Internal closed switch / breaker contacts (loads do NOT short L to N)
  for (const comp of components) {
    if (comp.kind === 'mcb' && mcbClosed) {
      addEdge(adj, pinKey(comp.id, 'IN'), pinKey(comp.id, 'OUT'))
    } else if (comp.kind === 'switch-single' && switchStates[comp.id]) {
      addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
    } else if (comp.kind === 'switch-series') {
      if (switchStates[`${comp.id}:1`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L1'))
      }
      if (switchStates[`${comp.id}:2`]) {
        addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, 'L2'))
      }
    } else if (comp.kind === 'switch-hotel') {
      const targetPin = switchStates[comp.id] ? 'T2' : 'T1'
      addEdge(adj, pinKey(comp.id, 'COM'), pinKey(comp.id, targetPin))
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
): SimulationResult {
  const violations: CircuitViolation[] = []

  // Build graph for current state
  const adj = buildConductiveGraph(components, wires, mcbClosed, switchStates)
  const phaseNodes = bfsReachable(adj, pinKey('pln', 'L'))
  const neutralNodes = bfsReachable(adj, pinKey('pln', 'N'))
  const earthNodes = bfsReachable(adj, pinKey('pln', 'PE'))

  // 1. Short-circuit detection (Phase directly reaches Neutral or Earth)
  const shortToNeutral = phaseNodes.has(pinKey('pln', 'N'))
  const shortToEarth = phaseNodes.has(pinKey('pln', 'PE'))
  const shortCircuit = shortToNeutral || shortToEarth
  const mcbTripped = shortCircuit && mcbClosed

  if (shortCircuit) {
    violations.push({
      code: 'SHORT_CIRCUIT',
      severity: 'error',
      titleEn: shortToNeutral
        ? 'Direct Short Circuit (Phase L1 ↔ Neutral N)'
        : 'Earth Fault Short Circuit (Phase L1 ↔ PE)',
      titleId: shortToNeutral
        ? 'Korsleting Langsung (Fase L1 ↔ Netral N)'
        : 'Korsleting ke Ground (Fase L1 ↔ PE)',
      detailEn: mcbTripped
        ? 'MCB C10 tripped immediately to prevent fire! Remove the direct low-resistance path between Phase and Neutral/Earth.'
        : 'Dangerous short-circuit path detected before closing MCB. Do not energize until the direct Phase-to-Neutral bridge is removed.',
      detailId: mcbTripped
        ? 'MCB C10 langsung TRIP untuk mencegah kebakaran! Lepas kabel yang menghubungkan Fase langsung ke Netral/PE tanpa beban.'
        : 'Jalur korsleting terdeteksi sebelum MCB dinyalakan. Perbaiki sambungan langsung Fase ke Netral terlebih dahulu.',
      affectedPins: [
        pinKey('pln', 'L'),
        pinKey('pln', shortToNeutral ? 'N' : 'PE'),
      ],
    })
  }

  // 2. MCB Bypass check (Phase reaches any load or switch even when MCB is OFF)
  const adjMcbOff = buildConductiveGraph(components, wires, false, switchStates)
  const phaseMcbOff = bfsReachable(adjMcbOff, pinKey('pln', 'L'))
  const bypassedPins: string[] = []
  for (const comp of components) {
    if (comp.kind === 'supply' || comp.kind === 'mcb') continue
    for (const p of comp.pins) {
      const k = pinKey(comp.id, p.id)
      if (phaseMcbOff.has(k)) {
        bypassedPins.push(k)
      }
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

  // 3. PUIL / IEC Neutral-Switch violation check
  // If any switch terminal is on the Neutral network AND a lamp has Phase even with all switches OFF
  const allSwitchesOff: Record<string, boolean> = {}
  const adjMcbOnSwitchesOff = buildConductiveGraph(
    components,
    wires,
    true,
    allSwitchesOff,
  )
  const phaseAllSwOff = bfsReachable(adjMcbOnSwitchesOff, pinKey('pln', 'L'))
  const neutralAllSwOff = bfsReachable(adjMcbOnSwitchesOff, pinKey('pln', 'N'))

  const switchesOnNeutral = components.filter(
    (c) =>
      (c.kind === 'switch-single' ||
        c.kind === 'switch-series' ||
        c.kind === 'switch-hotel') &&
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

  // 4. Evaluate energized lamps & sockets (only when MCB is closed and not tripped)
  const energizedLampIds: string[] = []
  const energizedSocketIds: string[] = []
  const groundedSocketIds: string[] = []

  if (mcbClosed && !shortCircuit) {
    for (const comp of components) {
      if (comp.kind === 'lamp') {
        const lLive = phaseNodes.has(pinKey(comp.id, 'L'))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const lRev = phaseNodes.has(pinKey(comp.id, 'N'))
        const nRev = neutralNodes.has(pinKey(comp.id, 'L'))
        if ((lLive && nRet) || (lRev && nRev)) {
          energizedLampIds.push(comp.id)
        }
      } else if (comp.kind === 'socket') {
        const lLive = phaseNodes.has(pinKey(comp.id, 'L'))
        const nRet = neutralNodes.has(pinKey(comp.id, 'N'))
        const lRev = phaseNodes.has(pinKey(comp.id, 'N'))
        const nRev = neutralNodes.has(pinKey(comp.id, 'L'))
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
      }
    }
  }

  // 5. Wire color standard check (friendly PUIL warning)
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

  // 6. Determine wires carrying live current for flow animation
  const hasActiveLoad = energizedLampIds.length > 0 || energizedSocketIds.length > 0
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

  // Realistic 60W lamp load @ 230V AC
  const loadWatts = energizedLampIds.length * 60
  const loadAmps = Number((loadWatts / 230).toFixed(2))

  const hasErrors = violations.some((v) => v.severity === 'error')
  const isSafePass =
    mcbClosed &&
    !shortCircuit &&
    !hasErrors &&
    violations.length === 0 &&
    energizedLampIds.length > 0

  return {
    shortCircuit,
    mcbTripped,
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
