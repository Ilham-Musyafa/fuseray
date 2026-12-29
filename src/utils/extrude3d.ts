import type { ComponentKind } from '../types/circuit'

export interface View3DState {
  enabled: boolean
  tiltDeg: number
  yawDeg: number
}

export interface ExtrusionPalette {
  frontTop: string
  frontBottom: string
  sideLight: string
  sideDark: string
  edgeStroke: string
}

export interface ExtrusionProjection {
  is3D: boolean
  heightZ: number
  /** Offset applied to the elevated top face (negative Y lifts upward toward camera) */
  liftX: number
  liftY: number
  /** Wall depth vector from elevated top face down to board base plane (z = 0) */
  wallX: number
  wallY: number
  /** Cast shadow offset on the board surface */
  shadowX: number
  shadowY: number
  /** Which side wall is visible based on board X position & yaw rotation */
  sideVisible: 'right' | 'left'
}

export const BOARD_PERSPECTIVE_CENTER_X = 600

export const FLAT_VIEW_3D: View3DState = {
  enabled: false,
  tiltDeg: 0,
  yawDeg: 0,
}

/**
 * Real-world proportional Z-height (in SVG units, ~1.4mm per unit)
 * so DIN breakers, PHB enclosures, and bulbs rise visibly higher than wall plates.
 */
export function getComponentHeightZ(kind: ComponentKind): number {
  switch (kind) {
    case 'motor3p':
      return 42
    case 'elcb':
    case 'rcbo':
    case 'kwh-meter':
    case 'contactor':
    case 'tor':
    case 'mcb-3p':
      return 38
    case 'mcb':
    case 'fuse-box':
    case 'impulse-relay':
    case 'spd-1p':
    case 'supply-3p':
    case 'timer-h3cr':
      return 36
    case 'supply':
      return 34
    case 'lamp':
    case 'lamp-pendant':
    case 'lamp-bollard':
    case 'lamp-floodlight':
    case 'lamp-pju':
      return 32
    case 'exhaust-fan':
    case 'ceiling-fan':
    case 'bell':
    case 'junction-box':
    case 'ballast':
    case 'ldr':
    case 'switch-timer':
    case 'switch-pir':
      return 26
    case 'pe-bus':
    case 'n-bus':
    case 'switch-smart':
    case 'switch-remote':
    case 'socket-ip66':
      return 24
    case 'lamp-downlight':
      return 14
    case 'splice-node':
      return 6
    case 'lamp-panel':
    case 'lamp-tl':
    case 'lamp-spotlight':
    case 'lamp-sconce':
    case 'lamp-strip':
    case 'lamp-emergency':
    case 'lamp-exit':
    case 'starter-tl':
      return 22
    case 'switch-single':
    case 'switch-series':
    case 'switch-triple':
    case 'switch-hotel':
    case 'switch-cross':
    case 'switch-dpst':
    case 'switch-pullcord':
    case 'switch-bell':
    case 'switch-combo':
    case 'switch-dimmer':
    case 'switch-touch':
    case 'switch-keycard':
    case 'socket':
    case 'socket-double':
    case 'socket-usb':
    case 'pb-start':
    case 'pb-stop':
    default:
      return 20
  }
}

/**
 * Computes true position-aware 3D perspective extrusion vectors from live Tilt, Yaw,
 * and each component's horizontal placement relative to the board center (x = 600).
 *
 * - Components placed left of center naturally show a subtle RIGHT side wall + full bottom wall.
 * - Components centered near x = 600 show a balanced full bottom wall.
 * - Components placed right of center naturally show a subtle LEFT side wall + full bottom wall.
 * - Rotating the board via yawDeg shifts the vanishing point smoothly across all components.
 */
export function computeExtrusionProjection(
  kind: ComponentKind,
  view3d: View3DState,
  compCenterX?: number,
): ExtrusionProjection {
  const heightZ = getComponentHeightZ(kind)

  if (!view3d.enabled) {
    const baseWallX = kind === 'mcb' || kind === 'mcb-3p' ? 5 : 6
    const baseWallY = kind === 'mcb' || kind === 'mcb-3p' ? 6 : 7
    return {
      is3D: false,
      heightZ,
      liftX: 0,
      liftY: 0,
      wallX: baseWallX,
      wallY: baseWallY,
      shadowX: baseWallX + 3,
      shadowY: baseWallY + 4,
      sideVisible: 'right',
    }
  }

  // Matches Tilt slider min={6} max={34} so every degree produces smooth, honest 3D motion
  const effTilt = Math.max(6, Math.min(34, view3d.tiltDeg))
  const tiltRad = (effTilt * Math.PI) / 180
  const yawRad = (view3d.yawDeg * Math.PI) / 180

  const tiltScale = Math.sin(tiltRad)
  // Full, crisp front/bottom vertical thickness projected onto board space
  const wallY = Math.max(
    7,
    Math.round(heightZ * (0.38 + tiltScale * 1.12) * 10) / 10,
  )

  // Position-aware perspective relative to board center (x = 600):
  // Left side (compCenterX < 600) => positive posBias => slight right wall visible.
  // Right side (compCenterX > 600) => negative posBias => slight left wall visible.
  const posBias =
    compCenterX !== undefined
      ? Math.max(-1, Math.min(1, (BOARD_PERSPECTIVE_CENTER_X - compCenterX) / 560))
      : 0.45

  const posPerspectiveX = heightZ * 0.24 * posBias * (0.45 + tiltScale * 0.9)
  const yawShiftX = -heightZ * Math.sin(yawRad) * 0.52
  const rawWallX = Math.max(-12, Math.min(12, posPerspectiveX + yawShiftX))
  const wallX = Math.round(rawWallX * 10) / 10
  const sideVisible: 'right' | 'left' = wallX >= 0 ? 'right' : 'left'

  return {
    is3D: true,
    heightZ,
    liftX: -wallX,
    liftY: -wallY,
    wallX,
    wallY,
    shadowX: Math.round((wallX * 0.55 + (wallX >= 0 ? 4 : -4)) * 10) / 10,
    shadowY: Math.round((wallY * 0.48 + 7) * 10) / 10,
    sideVisible,
  }
}

/**
 * Exact (dx, dy) pin translation used by BOTH Component25D and WiringBoard25D
 * so every wire endpoint, rubber-band preview, magnetic snap, Testpen probe,
 * AVO meter probe, and hit target remains 100% locked to the elevated 3D screw.
 */
export function getPinLiftOffset(
  kind: ComponentKind,
  view3d: View3DState,
  compCenterX?: number,
): { dx: number; dy: number } {
  const proj = computeExtrusionProjection(kind, view3d, compCenterX)
  return { dx: proj.liftX, dy: proj.liftY }
}

/**
 * Material-accurate 3D chassis side/front wall colors matching real industrial enclosures.
 */
export function getExtrusionPalette(kind: ComponentKind): ExtrusionPalette {
  if (
    kind === 'supply' ||
    kind === 'supply-3p' ||
    kind === 'kwh-meter' ||
    kind === 'motor3p' ||
    kind === 'tor' ||
    kind === 'ldr' ||
    kind === 'switch-touch' ||
    kind === 'lamp-floodlight' ||
    kind === 'lamp-spotlight' ||
    kind === 'lamp-sconce' ||
    kind === 'lamp-pendant' ||
    kind === 'lamp-bollard'
  ) {
    return {
      frontTop: '#1E293B',
      frontBottom: '#0B111C',
      sideLight: '#334155',
      sideDark: '#0F172A',
      edgeStroke: '#475569',
    }
  }

  if (kind === 'pe-bus') {
    return {
      frontTop: '#16A34A',
      frontBottom: '#14532D',
      sideLight: '#22C55E',
      sideDark: '#166534',
      edgeStroke: '#15803D',
    }
  }

  if (kind === 'n-bus') {
    return {
      frontTop: '#0284C7',
      frontBottom: '#075985',
      sideLight: '#38BDF8',
      sideDark: '#0369A1',
      edgeStroke: '#0284C7',
    }
  }

  if (kind === 'junction-box' || kind === 'lamp-pju') {
    return {
      frontTop: '#94A3B8',
      frontBottom: '#64748B',
      sideLight: '#CBD5E1',
      sideDark: '#475569',
      edgeStroke: '#475569',
    }
  }

  // Schneider / ABB / Broco industrial white-grey polycarbonate housings (MCB, ELCB, Switches, Socket, Lamps)
  return {
    frontTop: '#D4DCE7',
    frontBottom: '#94A3B8',
    sideLight: '#CBD5E1',
    sideDark: '#7C8DA3',
    edgeStroke: '#64748B',
  }
}

/**
 * Builds seamless, corner-matched 3D rounded box extrusion SVG paths
 * with ZERO notched corners or double-edge seams between the elevated top face
 * (liftX, liftY) and the base footprint (0, 0).
 */
export function buildBox3DWalls(
  width: number,
  height: number,
  liftX: number,
  liftY: number,
  rx = 8,
): {
  /** Unified rounded outer body shell connecting base to top face */
  shellPath: string
  /** Shaded bottom/front vertical wall strip */
  frontWallPath: string
  /** Shaded left or right side vertical wall strip (empty if nearly head-on) */
  sideWallPath: string
  sideVisible: 'right' | 'left'
  bevelCrease: { x1: number; y1: number; x2: number; y2: number } | null
} {
  const r = Math.min(rx, width / 4, height / 4)
  const sideVisible: 'right' | 'left' = liftX <= 0 ? 'right' : 'left'
  const showSide = Math.abs(liftX) >= 1.2

  const tx = liftX
  const ty = liftY

  // Full seamless outer shell silhouette wrapping the 3D prism cleanly around rounded corners
  const shellPath =
    sideVisible === 'right'
      ? [
          `M ${tx + r} ${ty}`,
          `L ${tx + width - r} ${ty}`,
          `Q ${tx + width} ${ty} ${tx + width} ${ty + r}`,
          // Connect top-right rounded corner down to base right edge
          `L ${width} ${r}`,
          `L ${width} ${height - r}`,
          `Q ${width} ${height} ${width - r} ${height}`,
          `L ${r} ${height}`,
          `Q 0 ${height} 0 ${height - r}`,
          // Connect base bottom-left corner up to top-left face
          `L ${tx} ${ty + height - r}`,
          `L ${tx} ${ty + r}`,
          `Q ${tx} ${ty} ${tx + r} ${ty}`,
          'Z',
        ].join(' ')
      : [
          `M ${tx + r} ${ty}`,
          `L ${tx + width - r} ${ty}`,
          `Q ${tx + width} ${ty} ${tx + width} ${ty + r}`,
          `L ${tx + width} ${ty + height - r}`,
          // Connect top-right bottom corner down to base right corner
          `L ${width} ${height - r}`,
          `Q ${width} ${height} ${width - r} ${height}`,
          `L ${r} ${height}`,
          `Q 0 ${height} 0 ${height - r}`,
          `L 0 ${r}`,
          // Connect base top-left corner up to lifted top-left
          `L ${tx} ${ty + r}`,
          `Q ${tx} ${ty} ${tx + r} ${ty}`,
          'Z',
        ].join(' ')

  // Clean full bottom/front vertical wall matching the exact rounded bottom contour
  const frontWallPath = [
    `M ${tx} ${ty + height - r}`,
    `Q ${tx} ${ty + height} ${tx + r} ${ty + height}`,
    `L ${tx + width - r} ${ty + height}`,
    `Q ${tx + width} ${ty + height} ${tx + width} ${ty + height - r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    'Z',
  ].join(' ')

  if (!showSide) {
    return {
      shellPath,
      frontWallPath,
      sideWallPath: '',
      sideVisible,
      bevelCrease: null,
    }
  }

  if (sideVisible === 'right') {
    const sideWallPath = [
      `M ${tx + width} ${ty + r}`,
      `L ${width} ${r}`,
      `L ${width} ${height - r}`,
      `Q ${width} ${height} ${width - r * 0.45} ${height}`,
      `L ${tx + width - r * 0.45} ${ty + height}`,
      `Q ${tx + width} ${ty + height} ${tx + width} ${ty + height - r}`,
      'Z',
    ].join(' ')

    return {
      shellPath,
      frontWallPath,
      sideWallPath,
      sideVisible,
      bevelCrease: {
        x1: tx + width - r * 0.35,
        y1: ty + height - r * 0.35,
        x2: width - r * 0.35,
        y2: height - r * 0.35,
      },
    }
  }

  const sideWallPath = [
    `M ${tx} ${ty + r}`,
    `L 0 ${r}`,
    `L 0 ${height - r}`,
    `Q 0 ${height} ${r * 0.45} ${height}`,
    `L ${tx + r * 0.45} ${ty + height}`,
    `Q ${tx} ${ty + height} ${tx} ${ty + height - r}`,
    'Z',
  ].join(' ')

  return {
    shellPath,
    frontWallPath,
    sideWallPath,
    sideVisible,
    bevelCrease: {
      x1: tx + r * 0.35,
      y1: ty + height - r * 0.35,
      x2: r * 0.35,
      y2: height - r * 0.35,
    },
  }
}
