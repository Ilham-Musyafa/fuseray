import type {
  BoardComponentDef,
  ComponentKind,
  SimulationResult,
  WireConnection,
  WireType,
} from '../types/circuit'
import { classifyWireGauge, type WireGaugeClass } from './wireRouting'

export type SchematicTier = 'supply' | 'control' | 'load'

export interface SchematicPinPos {
  id: string
  label: string
  x: number
  y: number
}

export interface SchematicSymbolNode {
  component: BoardComponentDef
  tier: SchematicTier
  cx: number
  cy: number
  iecTag: string
  pins: Record<string, SchematicPinPos>
}

export interface SchematicWirePath {
  id: string
  wireType: WireType
  wireGauge: WireGaugeClass
  color: string
  pathD: string
  x1: number
  y1: number
  x2: number
  y2: number
  isActive: boolean
  isFaulted: boolean
  isPe: boolean
}

export interface IecMultiLineLayout {
  width: number
  height: number
  nodes: SchematicSymbolNode[]
  wires: SchematicWirePath[]
  isThreePhase: boolean
  hasFault: boolean
}

export interface SldBranch {
  id: string
  protectionTag: string
  protectionLabel: string
  protectionKind: ComponentKind | 'direct'
  controlLabel: string | null
  loads: {
    id: string
    tag: string
    label: string
    kind: ComponentKind
    watts: number
    energized: boolean
    grounded: boolean
  }[]
  wireCount: number
  cableSpec: string
  branchWatts: number
  tripped: boolean
}

export interface IecSingleLineLayout {
  isThreePhase: boolean
  feederLabel: string
  feederCableSpec: string
  feederConductorCount: number
  branches: SldBranch[]
  totalComponents: number
  totalWires: number
  totalWatts: number
  totalAmps: number
}

const SUPPLY_PROTECTION_KINDS = new Set<ComponentKind>([
  'supply',
  'supply-3p',
  'kwh-meter',
  'spd-1p',
  'mcb',
  'fuse-box',
  'mcb-3p',
  'mccb-3p',
  'elcb',
  'elcb-4p',
  'rcbo',
  'pfr-3p',
  'busbar-3p',
  'panel-meter-3p',
  'tor',
  'n-bus',
  'pe-bus',
  'junction-box',
  'splice-node',
])

const LOAD_KINDS = new Set<ComponentKind>([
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
  'socket',
  'socket-double',
  'socket-usb',
  'socket-ip66',
  'motor3p',
  'motor3p-yd',
  'pilot-lamp',
  'pilot-rst',
  'buzzer-panel',
])

export function getComponentTier(kind: ComponentKind): SchematicTier {
  if (SUPPLY_PROTECTION_KINDS.has(kind)) return 'supply'
  if (LOAD_KINDS.has(kind)) return 'load'
  return 'control'
}

export function getIecReferenceTag(comp: BoardComponentDef, index: number): string {
  if (comp.tag && comp.tag.trim().length > 0) return comp.tag
  if (comp.kind === 'supply' || comp.kind === 'supply-3p') return 'G1'
  if (
    comp.kind === 'mcb' ||
    comp.kind === 'mcb-3p' ||
    comp.kind === 'mccb-3p' ||
    comp.kind === 'elcb' ||
    comp.kind === 'elcb-4p' ||
    comp.kind === 'rcbo'
  ) {
    return `Q${index + 1}`
  }
  if (comp.kind === 'tor' || comp.kind === 'fuse-box') return `F${index + 1}`
  if (comp.kind === 'pfr-3p') return `KF${index + 1}`
  if (comp.kind === 'timer-h3cr') return `KT${index + 1}`
  if (comp.kind === 'busbar-3p') return `W${index + 1}`
  if (comp.kind === 'panel-meter-3p') return `P${index + 1}`
  if (comp.kind === 'contactor') return `KM${index + 1}`
  if (comp.kind === 'motor3p' || comp.kind === 'motor3p-yd') return `M${index + 1}`
  if (
    comp.kind === 'socket' ||
    comp.kind === 'socket-double' ||
    comp.kind === 'socket-usb' ||
    comp.kind === 'socket-ip66'
  ) {
    return `X${index + 1}`
  }
  if (comp.kind === 'ldr' || comp.kind === 'switch-pir') return `B${index + 1}`
  if (LOAD_KINDS.has(comp.kind)) return `H${index + 1}`
  return `S${index + 1}`
}

function buildPinsForNode(
  comp: BoardComponentDef,
  cx: number,
  cy: number,
): Record<string, SchematicPinPos> {
  const result: Record<string, SchematicPinPos> = {}
  const pins = comp.pins
  if (pins.length === 0) return result

  // Supply & Busbars: distribute pins cleanly along the bottom edge
  if (
    comp.kind === 'supply' ||
    comp.kind === 'supply-3p' ||
    comp.kind === 'busbar-3p' ||
    comp.kind === 'pe-bus' ||
    comp.kind === 'n-bus'
  ) {
    const span = Math.min(130, Math.max(52, (pins.length - 1) * 28))
    const startX = cx - span / 2
    pins.forEach((p, idx) => {
      const px =
        pins.length === 1 ? cx : startX + (idx * span) / (pins.length - 1)
      result[p.id] = { id: p.id, label: p.label, x: Math.round(px), y: cy + 32 }
    })
    return result
  }

  // Loads (lamps, sockets, motors): pins cleanly along top edge so wires drop straight down
  if (LOAD_KINDS.has(comp.kind)) {
    const span = Math.min(84, Math.max(40, (pins.length - 1) * 34))
    const startX = cx - span / 2
    pins.forEach((p, idx) => {
      const px =
        pins.length === 1 ? cx : startX + (idx * span) / (pins.length - 1)
      result[p.id] = { id: p.id, label: p.label, x: Math.round(px), y: cy - 30 }
    })
    return result
  }

  // Vertical 2-pin inline devices (MCB, single switch, bell push, dimmer, touch, pullcord)
  if (pins.length === 2) {
    result[pins[0].id] = { id: pins[0].id, label: pins[0].label, x: cx, y: cy - 34 }
    result[pins[1].id] = { id: pins[1].id, label: pins[1].label, x: cx, y: cy + 34 }
    return result
  }

  // 3-pin devices (Series switch, Hotel 2-way, LDR, PIR, Timer, Smart)
  if (pins.length === 3) {
    result[pins[0].id] = { id: pins[0].id, label: pins[0].label, x: cx, y: cy - 34 }
    result[pins[1].id] = { id: pins[1].id, label: pins[1].label, x: cx - 26, y: cy + 34 }
    result[pins[2].id] = { id: pins[2].id, label: pins[2].label, x: cx + 26, y: cy + 34 }
    return result
  }

  // 4-pin devices (ELCB, RCBO, DPST, Cross switch, kWh, Junction box)
  if (pins.length === 4) {
    result[pins[0].id] = { id: pins[0].id, label: pins[0].label, x: cx - 24, y: cy - 34 }
    result[pins[1].id] = { id: pins[1].id, label: pins[1].label, x: cx + 24, y: cy - 34 }
    result[pins[2].id] = { id: pins[2].id, label: pins[2].label, x: cx - 24, y: cy + 34 }
    result[pins[3].id] = { id: pins[3].id, label: pins[3].label, x: cx + 24, y: cy + 34 }
    return result
  }

  // Multi-pin 3-phase hardware (MCB 3P, Contactor, TOR): split top half & bottom half
  const half = Math.ceil(pins.length / 2)
  const topPins = pins.slice(0, half)
  const botPins = pins.slice(half)
  const topSpan = Math.min(130, Math.max(48, (topPins.length - 1) * 26))
  const botSpan = Math.min(130, Math.max(48, (botPins.length - 1) * 26))

  topPins.forEach((p, idx) => {
    const px =
      topPins.length === 1
        ? cx
        : cx - topSpan / 2 + (idx * topSpan) / (topPins.length - 1)
    result[p.id] = { id: p.id, label: p.label, x: Math.round(px), y: cy - 34 }
  })
  botPins.forEach((p, idx) => {
    const px =
      botPins.length === 1
        ? cx
        : cx - botSpan / 2 + (idx * botSpan) / (botPins.length - 1)
    result[p.id] = { id: p.id, label: p.label, x: Math.round(px), y: cy + 34 }
  })
  return result
}

const DEFAULT_SCHEMATIC_COLORS: Record<WireType, string> = {
  L1: '#DC2626',
  L2: '#92400E',
  L3: '#1E293B',
  N: '#0284C7',
  PE: '#16A34A',
}

const SOCKET_SLD_KINDS = new Set<ComponentKind>([
  'socket',
  'socket-double',
  'socket-usb',
  'socket-ip66',
  'switch-combo',
])

export function buildIecMultiLineLayout(
  components: BoardComponentDef[],
  wires: WireConnection[],
  sim: SimulationResult,
  wireColorOverrides?: Partial<Record<WireType, string>>,
): IecMultiLineLayout {
  const buckets: Record<SchematicTier, BoardComponentDef[]> = {
    supply: [],
    control: [],
    load: [],
  }

  // Preserve visual left-to-right board order within each engineering tier
  const sorted = [...components].sort((a, b) => a.x - b.x || a.y - b.y)
  for (const comp of sorted) {
    buckets[getComponentTier(comp.kind)].push(comp)
  }

  const maxPerTier = Math.max(
    buckets.supply.length,
    buckets.control.length,
    buckets.load.length,
    1,
  )
  const width = Math.max(1120, maxPerTier * 195 + 180)
  const height = 620

  const tierY: Record<SchematicTier, number> = {
    supply: 112,
    control: 310,
    load: 505,
  }

  const nodes: SchematicSymbolNode[] = []
  const nodeById = new Map<string, SchematicSymbolNode>()

  for (const tier of ['supply', 'control', 'load'] as SchematicTier[]) {
    const list = buckets[tier]
    if (list.length === 0) continue
    const padX = 140
    const usableW = width - padX * 2
    list.forEach((comp, idx) => {
      const cx =
        list.length === 1
          ? Math.round(width / 2)
          : Math.round(padX + (idx * usableW) / (list.length - 1))
      const cy = tierY[tier]
      const node: SchematicSymbolNode = {
        component: comp,
        tier,
        cx,
        cy,
        iecTag: getIecReferenceTag(comp, idx),
        pins: buildPinsForNode(comp, cx, cy),
      }
      nodes.push(node)
      nodeById.set(comp.id, node)
    })
  }

  const activeSet = new Set(sim.activeWireIds)
  const faultPinSet = new Set<string>()
  for (const v of sim.violations) {
    for (const p of v.affectedPins) faultPinSet.add(p)
  }

  const schematicWires: SchematicWirePath[] = []
  wires.forEach((w, idx) => {
    const n1 = nodeById.get(w.fromComponentId)
    const n2 = nodeById.get(w.toComponentId)
    if (!n1 || !n2) return
    const p1 = n1.pins[w.fromPinId]
    const p2 = n2.pins[w.toPinId]
    if (!p1 || !p2) return

    // Pick a clean orthogonal channel lane between tiers to minimize line crossings
    const minY = Math.min(p1.y, p2.y)
    const maxY = Math.max(p1.y, p2.y)
    const laneOffset = ((idx % 7) - 3) * 8
    let midY: number
    if (maxY <= 180) {
      // Supply-to-protection jumper in upper channel
      midY = 186 + laneOffset
    } else if (minY >= 320) {
      // Control-to-load channel
      midY = 408 + laneOffset
    } else if (minY >= 140 && maxY <= 360) {
      // Protection-to-control channel
      midY = 212 + laneOffset
    } else if (w.wireType === 'N') {
      // Dedicated lower Neutral return highway
      midY = 426 + ((idx % 5) - 2) * 6
    } else if (w.wireType === 'PE') {
      // Dedicated PE earth bus highway
      midY = 446 + ((idx % 4) - 1) * 5
    } else {
      midY = 224 + laneOffset
    }

    const pathD = `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`
    const k1 = `${w.fromComponentId}:${w.fromPinId}`
    const k2 = `${w.toComponentId}:${w.toPinId}`
    const color =
      w.customColor ??
      wireColorOverrides?.[w.wireType] ??
      DEFAULT_SCHEMATIC_COLORS[w.wireType]

    schematicWires.push({
      id: w.id,
      wireType: w.wireType,
      wireGauge: classifyWireGauge(w, components),
      color,
      pathD,
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      isActive: activeSet.has(w.id),
      isFaulted: faultPinSet.has(k1) && faultPinSet.has(k2),
      isPe: w.wireType === 'PE',
    })
  })

  const isThreePhase = components.some(
    (c) =>
      c.kind === 'supply-3p' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'motor3p' ||
      c.kind === 'motor3p-yd',
  )

  return {
    width,
    height,
    nodes,
    wires: schematicWires,
    isThreePhase,
    hasFault: sim.violations.some((v) => v.severity === 'error'),
  }
}

export function buildIecSingleLineLayout(
  components: BoardComponentDef[],
  wires: WireConnection[],
  sim: SimulationResult,
  locale: 'en' | 'id',
  supplyVoltage = 230,
): IecSingleLineLayout {
  const isThreePhase = components.some(
    (c) =>
      c.kind === 'supply-3p' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'motor3p' ||
      c.kind === 'motor3p-yd',
  )
  const hasPe = components.some(
    (c) =>
      SOCKET_SLD_KINDS.has(c.kind) ||
      c.kind === 'pe-bus' ||
      c.kind === 'supply' ||
      c.kind === 'supply-3p',
  )

  const feederConductorCount = isThreePhase ? 5 : hasPe ? 3 : 2
  const feederCableSpec = isThreePhase
    ? `NYM 5×4 mm² (3Φ 400V~)`
    : `NYM ${feederConductorCount}×2.5 mm² (${supplyVoltage}V~)`

  // Build component-level adjacency to trace downstream loads per protection breaker
  const compAdj = new Map<string, Set<string>>()
  for (const w of wires) {
    if (!compAdj.has(w.fromComponentId)) compAdj.set(w.fromComponentId, new Set())
    if (!compAdj.has(w.toComponentId)) compAdj.set(w.toComponentId, new Set())
    compAdj.get(w.fromComponentId)!.add(w.toComponentId)
    compAdj.get(w.toComponentId)!.add(w.fromComponentId)
  }

  const protectionComps = components.filter(
    (c) =>
      c.kind === 'mcb' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'elcb' ||
      c.kind === 'elcb-4p' ||
      c.kind === 'rcbo' ||
      c.kind === 'fuse-box',
  )
  const controlComps = components.filter(
    (c) => getComponentTier(c.kind) === 'control',
  )
  const loadComps = components.filter((c) => LOAD_KINDS.has(c.kind))

  const energizedLamps = new Set(sim.energizedLampIds)
  const energizedSockets = new Set(sim.energizedSocketIds)
  const groundedSockets = new Set(sim.groundedSocketIds)
  const trippedMcbs = new Set(sim.trippedMcbIds)

  const assignedLoadIds = new Set<string>()
  const branches: SldBranch[] = []

  // Prefer MCB/MCCB/RCBO/Fuse feeders as branch heads (if multiple MCBs exist, e.g. 6A Lighting + 10A Socket)
  const mcbHeads = protectionComps.filter(
    (c) =>
      c.kind === 'mcb' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'rcbo' ||
      c.kind === 'fuse-box',
  )
  const heads = mcbHeads.length > 0 ? mcbHeads : protectionComps

  for (const head of heads) {
    // BFS downstream from this breaker without crossing back through supply or other MCB heads
    const blocked = new Set<string>(
      components
        .filter(
          (c) =>
            c.kind === 'supply' ||
            c.kind === 'supply-3p' ||
            (heads.length > 1 && c.id !== head.id && heads.some((h) => h.id === c.id)),
        )
        .map((c) => c.id),
    )

    const visited = new Set<string>([head.id])
    const queue = [head.id]
    while (queue.length > 0) {
      const cur = queue.shift()!
      for (const nxt of compAdj.get(cur) ?? []) {
        if (visited.has(nxt) || blocked.has(nxt)) continue
        visited.add(nxt)
        queue.push(nxt)
      }
    }

    const branchLoads = loadComps.filter((l) => visited.has(l.id))
    const branchControls = controlComps.filter((c) => visited.has(c.id))
    for (const l of branchLoads) assignedLoadIds.add(l.id)

    const mappedLoads = branchLoads.map((l) => {
      const isMotor = l.kind === 'motor3p' || l.kind === 'motor3p-yd'
      const isSocket = SOCKET_SLD_KINDS.has(l.kind)
      const energized = isMotor
        ? sim.motorRunning
        : isSocket
          ? energizedSockets.has(l.id)
          : energizedLamps.has(l.id)
      const watts =
        l.kind === 'motor3p-yd'
          ? 5500
          : l.kind === 'motor3p'
            ? 1500
            : isSocket
              ? l.kind === 'socket-usb'
                ? 5
                : 0
              : (l.watts ?? 18)
      return {
        id: l.id,
        tag: l.tag,
        label: locale === 'en' ? l.labelEn : l.labelId,
        kind: l.kind,
        watts,
        energized,
        grounded: isSocket ? groundedSockets.has(l.id) : false,
      }
    })

    const hasGroundLoad = mappedLoads.some(
      (l) => SOCKET_SLD_KINDS.has(l.kind) || l.kind === 'motor3p' || l.kind === 'motor3p-yd',
    )
    const isThreePhaseHead =
      head.kind === 'mcb-3p' || head.kind === 'mccb-3p' || head.kind === 'elcb-4p'
    const wireCount = isThreePhaseHead ? 5 : hasGroundLoad ? 3 : 2
    const branchWatts = mappedLoads.reduce(
      (sum, l) => sum + (l.energized ? l.watts : 0),
      0,
    )

    const rawProtLabel = locale === 'en' ? head.labelEn : head.labelId
    const protectionLabel =
      head.ratingAmps !== undefined && !rawProtLabel.includes(`${head.ratingAmps}A`)
        ? `${rawProtLabel} (${head.ratingAmps}A)`
        : rawProtLabel

    branches.push({
      id: head.id,
      protectionTag: head.tag,
      protectionLabel,
      protectionKind: head.kind,
      controlLabel:
        branchControls.length > 0
          ? branchControls
              .map((c) => (locale === 'en' ? c.labelEn : c.labelId))
              .join(' + ')
          : null,
      loads: mappedLoads,
      wireCount,
      cableSpec: isThreePhaseHead
        ? head.kind === 'mccb-3p'
          ? 'NYY 4×6 mm² + PE'
          : 'NYM 5×2.5 mm²'
        : `NYA ${wireCount}×${hasGroundLoad ? '2.5' : '1.5'} mm²`,
      branchWatts,
      tripped:
        trippedMcbs.has(head.id) ||
        ((head.kind === 'elcb' || head.kind === 'elcb-4p') && sim.elcbTripped) ||
        sim.mcbTripped,
    })
  }

  // Any loads not yet wired to a breaker (e.g. initial unwired board)
  const unassignedLoads = loadComps.filter((l) => !assignedLoadIds.has(l.id))
  if (unassignedLoads.length > 0) {
    branches.push({
      id: 'unassigned-loads',
      protectionTag: '—',
      protectionLabel:
        locale === 'en' ? 'Unassigned / Unwired Loads' : 'Beban Belum Terhubung ke MCB',
      protectionKind: 'direct',
      controlLabel:
        controlComps.length > 0 && wires.length === 0
          ? controlComps
              .map((c) => (locale === 'en' ? c.labelEn : c.labelId))
              .join(' · ')
          : null,
      loads: unassignedLoads.map((l) => {
        const isSocket = SOCKET_SLD_KINDS.has(l.kind)
        const isMotor = l.kind === 'motor3p' || l.kind === 'motor3p-yd'
        return {
          id: l.id,
          tag: l.tag,
          label: locale === 'en' ? l.labelEn : l.labelId,
          kind: l.kind,
          watts:
            l.kind === 'motor3p-yd'
              ? 5500
              : l.kind === 'motor3p'
                ? 1500
                : isSocket
                  ? l.kind === 'socket-usb'
                    ? 5
                    : 0
                  : (l.watts ?? 18),
          energized: isMotor
            ? sim.motorRunning
            : isSocket
              ? energizedSockets.has(l.id)
              : energizedLamps.has(l.id),
          grounded: isSocket ? groundedSockets.has(l.id) : false,
        }
      }),
      wireCount: 2,
      cableSpec: locale === 'en' ? 'Pending wiring' : 'Menunggu kabel',
      branchWatts: 0,
      tripped: false,
    })
  }

  return {
    isThreePhase,
    feederLabel: isThreePhase
      ? locale === 'en'
        ? '3-Phase Mains Feeder (400V / 230V · 50Hz)'
        : 'Sumber PLN 3-Phase (400V / 230V · 50Hz)'
      : locale === 'en'
        ? `1-Phase Mains Feeder (${supplyVoltage}V~ · 50Hz)`
        : `Sumber PLN 1-Phase (${supplyVoltage}V~ · 50Hz)`,
    feederCableSpec,
    feederConductorCount,
    branches,
    totalComponents: components.length,
    totalWires: wires.length,
    totalWatts: sim.loadWatts,
    totalAmps: sim.loadAmps,
  }
}
