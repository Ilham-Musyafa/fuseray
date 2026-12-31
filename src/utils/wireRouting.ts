import type {
  BoardComponentDef,
  ComponentKind,
  WireConnection,
  WirePoint,
  WireRoutingStyle,
} from '../types/circuit'
import { FLAT_VIEW_3D, getPinLiftOffset, type View3DState } from './extrude3d'

export interface Row1Box {
  left: number
  right: number
}

export interface PinCoordsPair {
  /** Projected 3D (or 2D when flat) visual screw coordinate */
  x: number
  y: number
  /** Invariant flat 2D board coordinate (z = 0) used to lock wire routing decisions */
  baseX: number
  baseY: number
}

export const PANEL_DOOR_PIVOT_X = 10
export const PANEL_DOOR_SHEAR_DEG = -5.12
const PANEL_DOOR_SHEAR_TAN = Math.tan((PANEL_DOOR_SHEAR_DEG * Math.PI) / 180)

export function getPinCoords(
  components: BoardComponentDef[],
  componentId: string,
  pinId: string,
  view3d: View3DState = FLAT_VIEW_3D,
): PinCoordsPair | null {
  const comp = components.find((c) => c.id === componentId)
  if (!comp) return null
  const pin = comp.pins.find((p) => p.id === pinId)
  if (!pin) return null
  const baseX = comp.x + pin.dx
  const rawBaseY = comp.y + pin.dy
  // Door-mounted components (comp.x < 0) are rendered with SVG skewY(-5.12) around x = 10
  // so they sit flush on the swung-open parallelogram steel door.
  const doorShearDy =
    comp.x < 0 ? (baseX - PANEL_DOOR_PIVOT_X) * PANEL_DOOR_SHEAR_TAN : 0
  const baseY = rawBaseY + doorShearDy
  const lift = getPinLiftOffset(comp.kind, view3d, comp.x + comp.width / 2)
  return {
    x: baseX + lift.dx,
    y: baseY + lift.dy,
    baseX,
    baseY,
  }
}

/**
 * Converts a list of bend points into an SVG path with clean rounded 90-degree corners.
 */
export function buildRoundedPolyline(points: WirePoint[], radius = 10): string {
  if (points.length < 2) return ''
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
  }

  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    const v1x = curr.x - prev.x
    const v1y = curr.y - prev.y
    const len1 = Math.hypot(v1x, v1y)

    const v2x = next.x - curr.x
    const v2y = next.y - curr.y
    const len2 = Math.hypot(v2x, v2y)

    if (len1 < 1 || len2 < 1) {
      d += ` L ${curr.x} ${curr.y}`
      continue
    }

    const r = Math.min(radius, len1 / 2, len2 / 2)
    const p1x = curr.x - (v1x / len1) * r
    const p1y = curr.y - (v1y / len1) * r
    const p2x = curr.x + (v2x / len2) * r
    const p2y = curr.y + (v2y / len2) * r

    d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${curr.x} ${curr.y}, ${p2x.toFixed(1)} ${p2y.toFixed(1)}`
  }

  const last = points[points.length - 1]
  d += ` L ${last.x} ${last.y}`
  return d
}

function buildCurvedWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  indexOffset = 0,
  base1?: WirePoint,
  base2?: WirePoint,
): string {
  // Always classify curve topology from invariant 2D board coordinates so 3D tilt/yaw never flips curve direction
  const bx1 = base1?.x ?? x1
  const by1 = base1?.y ?? y1
  const bx2 = base2?.x ?? x2
  const by2 = base2?.y ?? y2

  const dx = Math.abs(bx2 - bx1)
  const dy = Math.abs(by2 - by1)
  const bow = Math.min(92, Math.max(40, (dx + dy) * 0.22)) + (indexOffset % 4) * 11

  if (by1 > 180 && by1 < 250 && by2 < 120) {
    const midX = (bx1 + bx2) / 2 + 14 + (indexOffset % 3) * 8
    const midY = (by1 + by2) / 2
    return `M ${x1} ${y1} C ${x1} ${by1 + 42}, ${midX} ${by1 + 42}, ${midX} ${midY} C ${midX} ${by2 - 36}, ${x2} ${by2 - 36}, ${x2} ${y2}`
  }

  if (dy < 35) {
    const arcY = by1 > 260 ? by1 - bow * 0.85 : by1 + bow * 0.85
    return `M ${x1} ${y1} C ${x1} ${arcY}, ${x2} ${arcY}, ${x2} ${y2}`
  }

  const c1y = by1 < by2 ? by1 + bow : by1 - bow
  const c2y = by2 > by1 ? by2 - bow : by2 + bow
  return `M ${x1} ${y1} C ${x1} ${c1y}, ${x2} ${c2y}, ${x2} ${y2}`
}

export function findClearRiserX(
  preferredX: number,
  row1Boxes: Row1Box[],
  indexOffset: number,
): number {
  if (row1Boxes.length === 0) return preferredX
  const sorted = [...row1Boxes].sort((a, b) => a.left - b.left)
  const candidates: { center: number; halfWidth: number }[] = [
    { center: Math.max(12, sorted[0].left - 16), halfWidth: 10 },
  ]
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1].left - sorted[i].right
    if (gap >= 14) {
      candidates.push({
        center: (sorted[i].right + sorted[i + 1].left) / 2,
        halfWidth: Math.max(4, gap / 2 - 5),
      })
    }
  }
  candidates.push({
    center: Math.min(1184, sorted[sorted.length - 1].right + 18),
    halfWidth: 12,
  })

  let best = candidates[0]
  let bestDist = Math.abs(preferredX - best.center)
  for (const c of candidates) {
    const d = Math.abs(preferredX - c.center)
    if (d < bestDist) {
      best = c
      bestDist = d
    }
  }

  const spread = ((indexOffset % 5) - 2) * 4.5
  const clampedSpread = Math.max(-best.halfWidth, Math.min(best.halfWidth, spread))
  return Math.round(best.center + clampedSpread)
}

/**
 * Classifies which routing topology a duct90 wire takes strictly from invariant 2D coordinates.
 * Exported for regression testing to prove 2D <-> 3D transitions NEVER switch wire routes.
 */
export function classifyDuctRoute(
  base1: WirePoint,
  base2: WirePoint,
): 'top-riser' | 'both-top' | 'central-duct' {
  const p1IsTop = base1.y < 120 && base2.y > 175
  const p2IsTop = base2.y < 120 && base1.y > 175
  if (p1IsTop || p2IsTop) return 'top-riser'
  if (base1.y < 120 && base2.y < 120) return 'both-top'
  return 'central-duct'
}

export interface PanelDuctRoutingConfig {
  /** Horizontal PVC inter-rail duct centers (e.g. [304, 504]) */
  horizontalCentersY: number[]
  /** Left vertical PVC feeder duct center X inside main cabinet */
  leftDuctX: number
  /** Door hinge vertical slotted duct center X on the swung-open door */
  doorHingeDuctX: number
  /** Hinge flexible spiral cable sleeve Y levels connecting door <-> cabinet */
  hingeBridgeYs: number[]
}

/**
 * Builds the 2D/3D wire path.
 * All routing branch decisions (top riser vs central conduit, lane Y, riser X, fan-out)
 * are locked to invariant 2D board coordinates (base1/base2).
 * In 3D mode, when a terminal screw is lifted off the panel plane (p1 !== base1),
 * the wire physically steps down from the elevated 3D screw to the flat board plane (z = 0),
 * runs along the exact same conduit trunk, and rises back up to the target 3D screw.
 */
export function buildWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  indexOffset = 0,
  routingStyle: WireRoutingStyle = 'duct90',
  waypoints?: WirePoint[],
  pinFanX = 0,
  row1Boxes: Row1Box[] = [],
  base1?: WirePoint,
  base2?: WirePoint,
  panelDuctConfig?: PanelDuctRoutingConfig,
): string {
  const bx1 = base1?.x ?? x1
  const by1 = base1?.y ?? y1
  const bx2 = base2?.x ?? x2
  const by2 = base2?.y ?? y2

  const hasLift1 = Math.hypot(x1 - bx1, y1 - by1) > 1.5
  const hasLift2 = Math.hypot(x2 - bx2, y2 - by2) > 1.5

  const wrapWith3DStepDown = (flatPts: WirePoint[], radius: number): string => {
    const out: WirePoint[] = []
    if (hasLift1) {
      out.push({ x: x1, y: y1 }, ...flatPts)
    } else {
      out.push(...flatPts)
    }
    if (hasLift2) {
      out.push({ x: x2, y: y2 })
    }
    return buildRoundedPolyline(out, radius)
  }

  if (waypoints && waypoints.length > 0) {
    const flatPts: WirePoint[] = [{ x: bx1, y: by1 }, ...waypoints, { x: bx2, y: by2 }]
    return wrapWith3DStepDown(flatPts, 10)
  }

  if (routingStyle === 'curved') {
    return buildCurvedWirePath(x1, y1, x2, y2, indexOffset, { x: bx1, y: by1 }, { x: bx2, y: by2 })
  }

  // ── Industrial 3P Panel PHB Duct-Channel Routing (clean parallel lanes + door-hinge bridge) ──
  if (panelDuctConfig) {
    const laneSlot = (indexOffset % 5) - 2 // -2, -1, 0, +1, +2 (5 visibly separated parallel lanes)
    const hLaneOffset = laneSlot * 5.2
    const vLaneOffset = laneSlot * 3.8
    const p1OnDoor = bx1 < 0
    const p2OnDoor = bx2 < 0

    const pickHorizDuctY = (ya: number, yb: number): number => {
      const centers = panelDuctConfig.horizontalCentersY
      if (centers.length === 0) return 304 + hLaneOffset
      const midY = (ya + yb) / 2
      let best = centers[0]
      let bestDist = Math.abs(midY - best)
      for (let i = 1; i < centers.length; i++) {
        const d = Math.abs(midY - centers[i])
        if (d < bestDist) {
          bestDist = d
          best = centers[i]
        }
      }
      return Math.round(best + hLaneOffset)
    }

    const pickBridgeY = (doorY: number): number => {
      const ys = panelDuctConfig.hingeBridgeYs
      if (ys.length === 0) return 220 + vLaneOffset
      let best = ys[0]
      let bestDist = Math.abs(doorY - best)
      for (let i = 1; i < ys.length; i++) {
        const d = Math.abs(doorY - ys[i])
        if (d < bestDist) {
          bestDist = d
          best = ys[i]
        }
      }
      return Math.round(best + vLaneOffset * 0.8)
    }

    // Case A: Door <-> Door wire (routes neatly inside vertical slotted door-hinge duct)
    if (p1OnDoor && p2OnDoor) {
      const ductX = Math.round(panelDuctConfig.doorHingeDuctX + vLaneOffset)
      const flatPts: WirePoint[] = [
        { x: bx1, y: by1 },
        { x: bx1, y: by1 - 12 },
        { x: ductX, y: by1 - 12 },
        { x: ductX, y: by2 - 12 },
        { x: bx2, y: by2 - 12 },
        { x: bx2, y: by2 },
      ]
      return wrapWith3DStepDown(flatPts, 7)
    }

    // Case B: Door <-> Main Panel wire (Door Terminal -> Door Hinge Duct -> Spiral Bridge -> Cabinet Left Duct -> Horiz Duct -> Target)
    if (p1OnDoor !== p2OnDoor) {
      const dX = p1OnDoor ? bx1 : bx2
      const dY = p1OnDoor ? by1 : by2
      const mX = p1OnDoor ? bx2 : bx1
      const mY = p1OnDoor ? by2 : by1

      const doorDuctX = Math.round(panelDuctConfig.doorHingeDuctX + vLaneOffset)
      const cabDuctX = Math.round(panelDuctConfig.leftDuctX + vLaneOffset)
      const bridgeY = pickBridgeY(dY)
      const targetIsRow1Top = mY < 120
      const targetDuctY = targetIsRow1Top
        ? Math.round(Math.max(50, mY - 22 - (indexOffset % 4) * 4.5))
        : pickHorizDuctY(mY, mY)

      const orderedFlat: WirePoint[] = [
        { x: dX, y: dY },
        { x: dX, y: dY - 12 },
        { x: doorDuctX, y: dY - 12 },
        { x: doorDuctX, y: bridgeY },
        { x: cabDuctX, y: bridgeY },
        { x: cabDuctX, y: targetDuctY },
        { x: mX, y: targetDuctY },
        { x: mX, y: mY },
      ]
      const finalFlat = p1OnDoor ? orderedFlat : orderedFlat.reverse()
      return wrapWith3DStepDown(finalFlat, 8)
    }

    // Case C: Both endpoints inside Main Panel — route cleanly inside nearest horizontal PVC duct with parallel spacing!
    const p1IsTop = by1 < 120 && by2 > 175
    const p2IsTop = by2 < 120 && by1 > 175
    if (p1IsTop || p2IsTop) {
      const botX = p2IsTop ? bx1 : bx2
      const botY = p2IsTop ? by1 : by2
      const topX = p2IsTop ? bx2 : bx1
      const topY = p2IsTop ? by2 : by1

      const preferredX =
        row1Boxes.length > 0
          ? topX * 0.72 + botX * 0.28
          : Math.min(botX, topX) + Math.abs(topX - botX) * 0.6
      const riserX =
        row1Boxes.length > 0
          ? findClearRiserX(preferredX, row1Boxes, indexOffset)
          : Math.round(preferredX + (indexOffset % 3) * 8)

      const ductY = pickHorizDuctY(botY, 240)
      const topBusY = Math.round(Math.max(49, topY - 22 - (indexOffset % 4) * 4.5))

      const orderedFlat: WirePoint[] = [
        { x: botX, y: botY },
        { x: botX, y: ductY },
        { x: riserX, y: ductY },
        { x: riserX, y: topBusY },
        { x: topX, y: topBusY },
        { x: topX, y: topY },
      ]
      const finalFlat = p1IsTop ? orderedFlat.reverse() : orderedFlat
      return wrapWith3DStepDown(finalFlat, 8)
    }

    if (by1 < 120 && by2 < 120) {
      const busY = Math.min(by1, by2) - 22 - (indexOffset % 4) * 5.5
      const flatPts: WirePoint[] = [
        { x: bx1, y: by1 },
        { x: bx1, y: busY },
        { x: bx2, y: busY },
        { x: bx2, y: by2 },
      ]
      return wrapWith3DStepDown(flatPts, 7)
    }

    const ductLaneY = pickHorizDuctY(by1, by2)
    const stemX1 = bx1 + pinFanX * 0.7
    const stemX2 = bx2 - pinFanX * 0.35
    const flatPts: WirePoint[] = [{ x: bx1, y: by1 }]
    if (Math.abs(pinFanX) > 1 && Math.abs(by1 - ductLaneY) > 26) {
      const fanY1 = by1 < ductLaneY ? by1 + 14 : by1 - 14
      flatPts.push({ x: bx1, y: fanY1 }, { x: stemX1, y: fanY1 })
    }
    flatPts.push({ x: stemX1, y: ductLaneY }, { x: stemX2, y: ductLaneY })
    if (Math.abs(pinFanX) > 1 && Math.abs(by2 - ductLaneY) > 26) {
      const fanY2 = by2 < ductLaneY ? by2 + 14 : by2 - 14
      flatPts.push({ x: stemX2, y: fanY2 }, { x: bx2, y: fanY2 })
    }
    flatPts.push({ x: bx2, y: by2 })
    return wrapWith3DStepDown(flatPts, 8)
  }

  // 90-degree Industrial Panel Duct routing with clean wire separation lanes (locked to 2D board plane)
  const laneY = 248 + (indexOffset % 7) * 9.5
  const stemX1 = bx1 + pinFanX
  const stemX2 = bx2 - pinFanX * 0.45

  // One pin is on the TOP edge of Row 1 (y < 120) and the other pin is BELOW Row 1 (y > 175)
  const p1IsTop = by1 < 120 && by2 > 175
  const p2IsTop = by2 < 120 && by1 > 175
  if (p1IsTop || p2IsTop) {
    const botX = p2IsTop ? bx1 : bx2
    const botY = p2IsTop ? by1 : by2
    const topX = p2IsTop ? bx2 : bx1
    const topY = p2IsTop ? by2 : by1

    const preferredX =
      row1Boxes.length > 0
        ? topX * 0.72 + botX * 0.28
        : Math.min(botX, topX) + Math.abs(topX - botX) * 0.6
    const riserX =
      row1Boxes.length > 0
        ? findClearRiserX(preferredX, row1Boxes, indexOffset)
        : Math.round(preferredX + (indexOffset % 3) * 8)

    const ductY =
      botY < 255
        ? Math.round(botY + 20 + (indexOffset % 5) * 6.5)
        : Math.round(248 + (indexOffset % 7) * 8.5)
    // Keep top horizontal bus neatly between Row-1 captions (y≈44) and Row-1 top edge (y=72)
    const topBusY = Math.round(Math.max(49, topY - 24 - (indexOffset % 4) * 4.5))

    const orderedFlat: WirePoint[] = [
      { x: botX, y: botY },
      { x: botX, y: ductY },
      { x: riserX, y: ductY },
      { x: riserX, y: topBusY },
      { x: topX, y: topBusY },
      { x: topX, y: topY },
    ]
    const finalFlat = p1IsTop ? orderedFlat.reverse() : orderedFlat
    return wrapWith3DStepDown(finalFlat, 9)
  }

  // Both pins near top of Row 1 (e.g. Q1 IN -> Q2 IN busbar jumper)
  if (by1 < 120 && by2 < 120) {
    const busY = Math.min(by1, by2) - 24 - (indexOffset % 4) * 6
    const flatPts: WirePoint[] = [
      { x: bx1, y: by1 },
      { x: bx1, y: busY },
      { x: bx2, y: busY },
      { x: bx2, y: by2 },
    ]
    return wrapWith3DStepDown(flatPts, 8)
  }

  // Standard 90-degree route through the central IEC/PUIL conduit channel with subtle stem fan-out
  const flatPts: WirePoint[] = [{ x: bx1, y: by1 }]
  if (Math.abs(pinFanX) > 1 && Math.abs(by1 - laneY) > 30) {
    const fanY1 = by1 < laneY ? by1 + 16 : by1 - 16
    flatPts.push({ x: bx1, y: fanY1 }, { x: stemX1, y: fanY1 })
  }
  flatPts.push({ x: stemX1, y: laneY }, { x: stemX2, y: laneY })
  if (Math.abs(pinFanX) > 1 && Math.abs(by2 - laneY) > 30) {
    const fanY2 = by2 < laneY ? by2 + 16 : by2 - 16
    flatPts.push({ x: stemX2, y: fanY2 }, { x: bx2, y: fanY2 })
  }
  flatPts.push({ x: bx2, y: by2 })
  return wrapWith3DStepDown(flatPts, 9)
}

export type WireGaugeClass = 'power400' | 'control230' | 'standard'

export interface WireGaugeMetrics {
  shadowWidth: number
  selectedHaloWidth: number
  hoverHaloWidth: number
  edgeRimWidth: number
  coreWidth: number
  specularWidth: number
  thermalHaloWidth: number
  schematicActiveWidth: number
  schematicIdleWidth: number
  labelEn: string
  labelId: string
}

export const WIRE_GAUGE_METRICS: Record<WireGaugeClass, WireGaugeMetrics> = {
  power400: {
    shadowWidth: 8.2,
    selectedHaloWidth: 14.0,
    hoverHaloWidth: 11.4,
    edgeRimWidth: 7.4,
    coreWidth: 6.0,
    specularWidth: 1.45,
    thermalHaloWidth: 12.2,
    schematicActiveWidth: 3.7,
    schematicIdleWidth: 2.9,
    labelEn: '400V Power · 4mm²',
    labelId: 'Daya 400V · 4mm²',
  },
  control230: {
    shadowWidth: 5.3,
    selectedHaloWidth: 10.2,
    hoverHaloWidth: 8.2,
    edgeRimWidth: 4.7,
    coreWidth: 3.6,
    specularWidth: 0.85,
    thermalHaloWidth: 8.6,
    schematicActiveWidth: 2.2,
    schematicIdleWidth: 1.5,
    labelEn: '230V Control · 1.5mm²',
    labelId: 'Kontrol 230V · 1.5mm²',
  },
  standard: {
    shadowWidth: 6.6,
    selectedHaloWidth: 12.0,
    hoverHaloWidth: 9.6,
    edgeRimWidth: 6.0,
    coreWidth: 4.8,
    specularWidth: 1.1,
    thermalHaloWidth: 10.0,
    schematicActiveWidth: 3.0,
    schematicIdleWidth: 2.1,
    labelEn: '230V · 2.5mm²',
    labelId: '230V · 2.5mm²',
  },
}

const THREE_PHASE_POWER_KINDS = new Set<ComponentKind>([
  'supply-3p',
  'mcb-3p',
  'mccb-3p',
  'elcb-4p',
  'busbar-3p',
  'contactor',
  'tor',
  'motor3p',
  'motor3p-yd',
  'panel-meter-3p',
])

const CONTROL_ONLY_KINDS = new Set<ComponentKind>([
  'pb-start',
  'pb-stop',
  'estop',
  'selector-moa',
  'limit-switch',
  'timer-h3cr',
  'pilot-lamp',
  'pilot-rst',
  'buzzer-panel',
])

const THREE_PHASE_POWER_PIN_IDS = new Set([
  'L1',
  'L2',
  'L3',
  'L1_IN',
  'L2_IN',
  'L3_IN',
  'L1_OUT',
  'L2_OUT',
  'L3_OUT',
  '1',
  '3',
  '5',
  '2',
  '4',
  '6',
  'U',
  'V',
  'W',
  'U1',
  'V1',
  'W1',
  'U2',
  'V2',
  'W2',
  'T1',
  'T2',
  'T3',
  'R',
  'S',
  'T',
])

const CONTROL_PIN_IDS = new Set([
  'A1',
  'A2',
  '13',
  '14',
  '21',
  '22',
  '95',
  '96',
  '97',
  '98',
  'COM',
  'NO',
  'NC',
  '11',
  '12',
  'P1',
  'P2',
])

/**
 * Classifies a wire into heavy 400V 3-phase power (`power400`), sleek 230V control (`control230`),
 * or standard 1-phase installation (`standard`) for authentic industrial readability in 2D, 3D, and IEC schematics.
 */
export function classifyWireGauge(
  wire: WireConnection,
  components: BoardComponentDef[],
): WireGaugeClass {
  const isThreePhaseBoard = components.some(
    (c) =>
      c.kind === 'supply-3p' ||
      c.kind === 'mcb-3p' ||
      c.kind === 'mccb-3p' ||
      c.kind === 'motor3p' ||
      c.kind === 'motor3p-yd',
  )
  if (!isThreePhaseBoard) return 'standard'

  const fromComp = components.find((c) => c.id === wire.fromComponentId)
  const toComp = components.find((c) => c.id === wire.toComponentId)
  if (!fromComp || !toComp) return 'standard'

  // Control devices or control auxiliary/coil pins always use finer 1.5mm² control wire
  if (
    CONTROL_ONLY_KINDS.has(fromComp.kind) ||
    CONTROL_ONLY_KINDS.has(toComp.kind) ||
    CONTROL_PIN_IDS.has(wire.fromPinId) ||
    CONTROL_PIN_IDS.has(wire.toPinId)
  ) {
    return 'control230'
  }

  // PFR relay contacts (11/12/14 or COM/NO/NC) are control; L1/L2/L3 sensing is thin control/metering
  if (fromComp.kind === 'pfr-3p' || toComp.kind === 'pfr-3p') {
    return 'control230'
  }

  // PE grounding wires stay standard gauge
  if (wire.wireType === 'PE') {
    return 'standard'
  }

  // Power circuit: both endpoints on 3-phase power devices & power terminals (L1/L2/L3, 1-6, U/V/W, T1-T3)
  if (
    THREE_PHASE_POWER_KINDS.has(fromComp.kind) &&
    THREE_PHASE_POWER_KINDS.has(toComp.kind) &&
    THREE_PHASE_POWER_PIN_IDS.has(wire.fromPinId) &&
    THREE_PHASE_POWER_PIN_IDS.has(wire.toPinId)
  ) {
    return 'power400'
  }

  // L2 / L3 phase conductors between 3-phase power devices are power cables
  if (
    (wire.wireType === 'L2' || wire.wireType === 'L3') &&
    (THREE_PHASE_POWER_KINDS.has(fromComp.kind) || THREE_PHASE_POWER_KINDS.has(toComp.kind))
  ) {
    return 'power400'
  }

  // Neutral return to contactor coils / pilot lamps in a 3-phase board is control
  if (wire.wireType === 'N') {
    return 'control230'
  }

  return 'standard'
}

