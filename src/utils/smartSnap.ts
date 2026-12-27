import type { BoardComponentDef } from '../types/circuit'

export interface AlignmentGuide {
  axis: 'x' | 'y'
  /** Exact SVG coordinate of the red ruler line */
  pos: number
  /** Start coordinate along the perpendicular axis */
  start: number
  /** End coordinate along the perpendicular axis */
  end: number
  kind: 'edge' | 'center' | 'rail'
  label: string
}

export interface SpacingBadge {
  axis: 'x' | 'y'
  from: number
  to: number
  crossPos: number
  distance: number
}

export interface SmartSnapResult {
  x: number
  y: number
  snappedX: boolean
  snappedY: boolean
  guides: AlignmentGuide[]
  spacings: SpacingBadge[]
}

export const DIN_RAIL_CENTERS = [
  { label: 'DIN RAIL 1', y: 148 },
  { label: 'DIN RAIL 2', y: 401 },
  { label: 'DIN RAIL 3', y: 578 },
] as const

export const DEFAULT_SNAP_THRESHOLD = 10

interface SnapCandidate {
  value: number
  guidePos: number
  delta: number
  score: number
  kind: 'edge' | 'center' | 'rail'
  label: string
}

/**
 * Computes Canva/Figma-style magnetic alignment snapping & red ruler guide lines
 * while dragging a component across the 1200×640 FuseRay panel board.
 *
 * Aligns against:
 *  - Horizontal & Vertical centers of every peer component (prioritized for mixed-height parts)
 *  - Top / Bottom / Left / Right edges of every peer component
 *  - The 3 horizontal DIN-Rail centerlines (y = 148, 401, 578)
 * Also computes live Canva-style gap spacing pills between adjacent same-row components.
 */
export function computeSmartSnap(
  dragged: Pick<BoardComponentDef, 'id' | 'width' | 'height'>,
  rawX: number,
  rawY: number,
  peers: BoardComponentDef[],
  enabled = true,
  threshold = DEFAULT_SNAP_THRESHOLD,
): SmartSnapResult {
  const maxX = Math.max(24, 1176 - dragged.width)
  const maxY = Math.max(46, 610 - dragged.height)
  const clampedX = Math.max(24, Math.min(maxX, rawX))
  const clampedY = Math.max(46, Math.min(maxY, rawY))

  if (!enabled) {
    return {
      x: Math.round(clampedX),
      y: Math.round(clampedY),
      snappedX: false,
      snappedY: false,
      guides: [],
      spacings: [],
    }
  }

  const others = peers.filter((c) => c.id !== dragged.id)

  // --- 1. Y-Axis (Horizontal red ruler line: align row center / top / bottom / DIN rail) ---
  let bestY: SnapCandidate | null = null
  const considerY = (cand: SnapCandidate) => {
    if (cand.delta > threshold) return
    if (!bestY || cand.score < bestY.score) {
      bestY = cand
    }
  }

  const rawCenterY = clampedY + dragged.height / 2
  const rawBottom = clampedY + dragged.height

  for (const o of others) {
    const oCenterY = o.y + o.height / 2
    const oBottom = o.y + o.height

    // Center-to-center alignment (1.5px priority boost so different-height components align naturally)
    const centerDelta = Math.abs(rawCenterY - oCenterY)
    considerY({
      value: oCenterY - dragged.height / 2,
      guidePos: oCenterY,
      delta: centerDelta,
      score: centerDelta - 1.5,
      kind: 'center',
      label: 'CENTER Y',
    })

    // Top-to-top alignment
    const topDelta = Math.abs(clampedY - o.y)
    considerY({
      value: o.y,
      guidePos: o.y,
      delta: topDelta,
      score: topDelta,
      kind: 'edge',
      label: 'TOP ALIGN',
    })

    // Bottom-to-bottom alignment
    const bottomDelta = Math.abs(rawBottom - oBottom)
    considerY({
      value: oBottom - dragged.height,
      guidePos: oBottom,
      delta: bottomDelta,
      score: bottomDelta,
      kind: 'edge',
      label: 'BOTTOM ALIGN',
    })
  }

  // Also snap component vertical center cleanly onto the 3 horizontal DIN rails
  for (const rail of DIN_RAIL_CENTERS) {
    const railDelta = Math.abs(rawCenterY - rail.y)
    considerY({
      value: rail.y - dragged.height / 2,
      guidePos: rail.y,
      delta: railDelta,
      score: railDelta - 0.5,
      kind: 'rail',
      label: rail.label,
    })
  }

  // --- 2. X-Axis (Vertical red ruler line: align column center / left / right) ---
  let bestX: SnapCandidate | null = null
  const considerX = (cand: SnapCandidate) => {
    if (cand.delta > threshold) return
    if (!bestX || cand.score < bestX.score) {
      bestX = cand
    }
  }

  const rawCenterX = clampedX + dragged.width / 2
  const rawRight = clampedX + dragged.width

  for (const o of others) {
    const oCenterX = o.x + o.width / 2
    const oRight = o.x + o.width

    // Center-to-center alignment
    const centerDelta = Math.abs(rawCenterX - oCenterX)
    considerX({
      value: oCenterX - dragged.width / 2,
      guidePos: oCenterX,
      delta: centerDelta,
      score: centerDelta - 1.5,
      kind: 'center',
      label: 'CENTER X',
    })

    // Left-to-left alignment
    const leftDelta = Math.abs(clampedX - o.x)
    considerX({
      value: o.x,
      guidePos: o.x,
      delta: leftDelta,
      score: leftDelta,
      kind: 'edge',
      label: 'LEFT ALIGN',
    })

    // Right-to-right alignment
    const rightDelta = Math.abs(rawRight - oRight)
    considerX({
      value: oRight - dragged.width,
      guidePos: oRight,
      delta: rightDelta,
      score: rightDelta,
      kind: 'edge',
      label: 'RIGHT ALIGN',
    })
  }

  const finalY = bestY
    ? Math.max(46, Math.min(maxY, Math.round((bestY as SnapCandidate).value)))
    : Math.round(clampedY)
  const finalX = bestX
    ? Math.max(24, Math.min(maxX, Math.round((bestX as SnapCandidate).value)))
    : Math.round(clampedX)

  const guides: AlignmentGuide[] = []

  if (bestY) {
    const winnerY = bestY as SnapCandidate
    if (winnerY.kind === 'rail') {
      guides.push({
        axis: 'y',
        pos: winnerY.guidePos,
        start: 36,
        end: 1164,
        kind: 'rail',
        label: winnerY.label,
      })
    } else {
      let minLeft = finalX
      let maxRight = finalX + dragged.width
      for (const o of others) {
        const matches =
          (winnerY.kind === 'center' &&
            Math.abs(o.y + o.height / 2 - winnerY.guidePos) <= 1.2) ||
          (winnerY.label === 'TOP ALIGN' &&
            Math.abs(o.y - winnerY.guidePos) <= 1.2) ||
          (winnerY.label === 'BOTTOM ALIGN' &&
            Math.abs(o.y + o.height - winnerY.guidePos) <= 1.2)
        if (matches) {
          minLeft = Math.min(minLeft, o.x)
          maxRight = Math.max(maxRight, o.x + o.width)
        }
      }
      guides.push({
        axis: 'y',
        pos: Math.round(winnerY.guidePos),
        start: Math.max(20, minLeft - 28),
        end: Math.min(1180, maxRight + 28),
        kind: winnerY.kind,
        label: winnerY.label,
      })
    }
  }

  if (bestX) {
    const winnerX = bestX as SnapCandidate
    let minTop = finalY
    let maxBottom = finalY + dragged.height
    for (const o of others) {
      const matches =
        (winnerX.kind === 'center' &&
          Math.abs(o.x + o.width / 2 - winnerX.guidePos) <= 1.2) ||
        (winnerX.label === 'LEFT ALIGN' &&
          Math.abs(o.x - winnerX.guidePos) <= 1.2) ||
        (winnerX.label === 'RIGHT ALIGN' &&
          Math.abs(o.x + o.width - winnerX.guidePos) <= 1.2)
      if (matches) {
        minTop = Math.min(minTop, o.y)
        maxBottom = Math.max(maxBottom, o.y + o.height)
      }
    }
    guides.push({
      axis: 'x',
      pos: Math.round(winnerX.guidePos),
      start: Math.max(24, minTop - 28),
      end: Math.min(620, maxBottom + 28),
      kind: winnerX.kind,
      label: winnerX.label,
    })
  }

  // --- 3. Canva-style Live Horizontal Spacing Pills between adjacent same-row neighbors ---
  const spacings: SpacingBadge[] = []
  const finalBottom = finalY + dragged.height
  const finalRight = finalX + dragged.width
  const finalMidY = Math.round(finalY + dragged.height / 2)

  let nearestLeft: { gap: number; from: number; to: number } | null = null
  let nearestRight: { gap: number; from: number; to: number } | null = null

  for (const o of others) {
    const vOverlap = Math.min(finalBottom, o.y + o.height) - Math.max(finalY, o.y)
    if (vOverlap < 24) continue

    if (o.x + o.width <= finalX) {
      const gap = Math.round(finalX - (o.x + o.width))
      if (gap >= 12 && gap <= 260 && (!nearestLeft || gap < nearestLeft.gap)) {
        nearestLeft = { gap, from: o.x + o.width, to: finalX }
      }
    } else if (o.x >= finalRight) {
      const gap = Math.round(o.x - finalRight)
      if (gap >= 12 && gap <= 260 && (!nearestRight || gap < nearestRight.gap)) {
        nearestRight = { gap, from: finalRight, to: o.x }
      }
    }
  }

  if (nearestLeft) {
    spacings.push({
      axis: 'x',
      from: nearestLeft.from,
      to: nearestLeft.to,
      crossPos: finalMidY,
      distance: nearestLeft.gap,
    })
  }
  if (nearestRight) {
    spacings.push({
      axis: 'x',
      from: nearestRight.from,
      to: nearestRight.to,
      crossPos: finalMidY,
      distance: nearestRight.gap,
    })
  }

  return {
    x: finalX,
    y: finalY,
    snappedX: Boolean(bestX),
    snappedY: Boolean(bestY),
    guides,
    spacings,
  }
}
