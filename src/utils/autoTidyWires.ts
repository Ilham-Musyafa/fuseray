import type { BoardComponentDef, WireConnection, WirePoint } from '../types/circuit'

const CONDUIT_TOP = 258
const CONDUIT_BOTTOM = 306
const LANE_GAP = 6.5

function getPinWorldPos(
  compMap: Map<string, BoardComponentDef>,
  compId: string,
  pinId: string,
): WirePoint | null {
  const comp = compMap.get(compId)
  if (!comp) return null
  const pin = comp.pins.find((p) => p.id === pinId)
  if (!pin) return null
  return { x: comp.x + pin.dx, y: comp.y + pin.dy }
}

function wireGroupOrder(wireType: WireConnection['wireType']): number {
  if (wireType === 'N') return 1
  if (wireType === 'PE') return 2
  return 0 // Phase: L, L1, L2, L3, SW
}

/**
 * Automatically routes all wires into clean, non-overlapping orthogonal
 * lanes inside the panel conduit channel (or short row buses for same-row pins),
 * grouped cleanly by wire type (Phase -> Neutral -> Earth).
 */
export function computeAutoTidyWires(
  wires: WireConnection[],
  components: BoardComponentDef[],
): WireConnection[] {
  if (wires.length === 0) return wires

  const compMap = new Map<string, BoardComponentDef>()
  for (const c of components) compMap.set(c.id, c)

  const phaseIds: string[] = []
  const neutralIds: string[] = []
  const earthIds: string[] = []

  // Sort deterministically by wire group then horizontal span so lanes cross minimally
  const indexed = wires.map((w) => {
    const p1 = getPinWorldPos(compMap, w.fromComponentId, w.fromPinId)
    const p2 = getPinWorldPos(compMap, w.toComponentId, w.toPinId)
    const minX = p1 && p2 ? Math.min(p1.x, p2.x) : 0
    return { w, p1, p2, minX, group: wireGroupOrder(w.wireType) }
  })

  indexed.sort((a, b) => a.group - b.group || a.minX - b.minX)

  for (const item of indexed) {
    if (item.group === 0) phaseIds.push(item.w.id)
    else if (item.group === 1) neutralIds.push(item.w.id)
    else earthIds.push(item.w.id)
  }

  const laneYMap = new Map<string, number>()

  // Pack Phase lanes from top of conduit downward
  phaseIds.forEach((id, i) => {
    const rawY = CONDUIT_TOP + (i % 4) * LANE_GAP
    laneYMap.set(id, Math.round(rawY))
  })

  // Pack Neutral lanes in middle of conduit
  const neutralStart = Math.min(CONDUIT_TOP + 22, CONDUIT_BOTTOM - 16)
  neutralIds.forEach((id, i) => {
    const rawY = neutralStart + (i % 3) * 5.5
    laneYMap.set(id, Math.round(Math.min(rawY, CONDUIT_BOTTOM - 8)))
  })

  // Pack PE lanes neatly along bottom edge of conduit
  earthIds.forEach((id, i) => {
    const rawY = CONDUIT_BOTTOM - 4 - (i % 2) * 5
    laneYMap.set(id, Math.round(rawY))
  })

  // Track short same-row offsets so adjacent top-row or bottom-row jumpers don't overlap
  const topRowCount = new Map<number, number>()
  const botRowCount = new Map<number, number>()

  return wires.map((wire) => {
    const p1 = getPinWorldPos(compMap, wire.fromComponentId, wire.fromPinId)
    const p2 = getPinWorldPos(compMap, wire.toComponentId, wire.toPinId)
    if (!p1 || !p2) return wire

    const sameX = Math.abs(p1.x - p2.x) < 6
    if (sameX) {
      return { ...wire, waypoints: undefined }
    }

    // Same-rail horizontal jumpers (works for Rails 1..7)
    if (Math.abs(p1.y - p2.y) < 22) {
      const railIdx = Math.max(0, Math.round((p1.y - 95) / 180))
      const rowMap = railIdx === 0 ? topRowCount : botRowCount
      const key = wireGroupOrder(wire.wireType) + railIdx * 10
      const count = rowMap.get(key) ?? 0
      rowMap.set(key, count + 1)
      const isTopOfRail = p1.y < 140 || ((p1.y - 95) % 180) < 70
      const laneY = Math.round(
        isTopOfRail
          ? Math.max(26, Math.min(p1.y, p2.y) - 22 - (count % 3) * 6)
          : Math.max(p1.y, p2.y) + 22 + (count % 3) * 6,
      )
      return {
        ...wire,
        waypoints: [
          { x: Math.round(p1.x), y: laneY },
          { x: Math.round(p2.x), y: laneY },
        ],
      }
    }

    // Dynamic inter-rail conduit channel for Rails 4..7 (keeps Rail 1-2 wires in classic y=258..306 conduit)
    const minY = Math.min(p1.y, p2.y)
    const maxY = Math.max(p1.y, p2.y)
    let laneY = laneYMap.get(wire.id) ?? 282
    if (minY > 340) {
      // Pick midpoint conduit between the two lower rails, offset neatly by wire group
      const baseOffset = (laneY - 282)
      const midY = (minY + maxY) / 2
      // Snap to nearest horizontal rail gap (~475, 655, 835, 1015, 1195)
      const nearestGap = Math.round((midY - 295) / 180) * 180 + 295
      laneY = Math.round(Math.max(minY + 18, Math.min(maxY - 18, nearestGap + baseOffset)))
    }
    return {
      ...wire,
      waypoints: [
        { x: Math.round(p1.x), y: laneY },
        { x: Math.round(p2.x), y: laneY },
      ],
    }
  })
}
