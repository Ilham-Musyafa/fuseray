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
  /** Offset applied to the elevated top face (negative = lifted up-left toward camera) */
  liftX: number
  liftY: number
  /** Wall depth vector from elevated top face down to board base plane (z = 0) */
  wallX: number
  wallY: number
  /** Cast shadow offset on the board surface */
  shadowX: number
  shadowY: number
  /** Which side wall is visible based on yaw rotation */
  sideVisible: 'right' | 'left'
}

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
    case 'contactor':
    case 'tor':
      return 38
    case 'mcb':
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
    case 'bell':
    case 'junction-box':
    case 'ldr':
    case 'switch-timer':
    case 'switch-pir':
      return 26
    case 'pe-bus':
    case 'switch-smart':
    case 'switch-remote':
      return 24
    case 'lamp-downlight':
      return 14
    case 'lamp-panel':
    case 'lamp-tl':
    case 'lamp-spotlight':
    case 'lamp-sconce':
    case 'lamp-strip':
    case 'lamp-emergency':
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
    case 'pb-start':
    case 'pb-stop':
    default:
      return 20
  }
}

/**
 * Computes 3D oblique-perspective extrusion vectors from live Tilt & Yaw angles.
 * In 2D flat mode, returns zero lift so standard 2.5D coordinates stay untouched.
 */
export function computeExtrusionProjection(
  kind: ComponentKind,
  view3d: View3DState,
): ExtrusionProjection {
  const heightZ = getComponentHeightZ(kind)

  if (!view3d.enabled) {
    const baseWallX = kind === 'mcb' ? 5 : 6
    const baseWallY = kind === 'mcb' ? 6 : 7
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
  // Front vertical height projected onto board space
  const wallY = Math.max(7, Math.round(heightZ * (0.42 + tiltScale * 1.18) * 10) / 10)
  // Isometric 3/4 horizontal side depth that smoothly flips sides when rotating board left/right
  const baseIsoX = heightZ * 0.24 * (0.55 + tiltScale)
  const yawShiftX = -heightZ * Math.sin(yawRad) * 0.78
  const rawWallX = baseIsoX + yawShiftX
  const wallX = Math.round(rawWallX * 10) / 10
  const sideVisible: 'right' | 'left' = wallX >= 0 ? 'right' : 'left'

  return {
    is3D: true,
    heightZ,
    liftX: -wallX,
    liftY: -wallY,
    wallX,
    wallY,
    shadowX: Math.round((wallX * 0.65 + 6) * 10) / 10,
    shadowY: Math.round((wallY * 0.55 + 8) * 10) / 10,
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
): { dx: number; dy: number } {
  const proj = computeExtrusionProjection(kind, view3d)
  return { dx: proj.liftX, dy: proj.liftY }
}

/**
 * Material-accurate 3D chassis side/front wall colors matching real industrial enclosures.
 */
export function getExtrusionPalette(kind: ComponentKind): ExtrusionPalette {
  if (
    kind === 'supply' ||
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
    frontTop: '#CBD5E1',
    frontBottom: '#94A3B8',
    sideLight: '#E2E8F0',
    sideDark: '#64748B',
    edgeStroke: '#64748B',
  }
}

/**
 * Builds crisp SVG polygon point strings for an extruded 3D rectangular prism
 * rising from base footprint (0, 0, w, h) up to lifted top face (liftX, liftY, w, h).
 */
export function buildBox3DWalls(
  width: number,
  height: number,
  liftX: number,
  liftY: number,
  rx = 6,
): {
  frontWallPoints: string
  sideWallPoints: string
  sideVisible: 'right' | 'left'
  bevelCrease: { x1: number; y1: number; x2: number; y2: number }
} {
  const inset = Math.min(rx * 0.45, 4)
  const sideVisible: 'right' | 'left' = liftX <= 0 ? 'right' : 'left'

  // Bottom/Front vertical wall connecting bottom edge of lifted top face to bottom edge of base footprint
  const frontWallPoints = [
    `${liftX + inset},${liftY + height}`,
    `${liftX + width - inset},${liftY + height}`,
    `${width - inset},${height}`,
    `${inset},${height}`,
  ].join(' ')

  if (sideVisible === 'right') {
    // Right vertical wall visible when lifted top face shifts left (liftX <= 0)
    const sideWallPoints = [
      `${liftX + width},${liftY + inset}`,
      `${width},${inset}`,
      `${width},${height - inset}`,
      `${liftX + width},${liftY + height - inset}`,
    ].join(' ')
    return {
      frontWallPoints,
      sideWallPoints,
      sideVisible,
      bevelCrease: {
        x1: liftX + width - inset * 0.5,
        y1: liftY + height - inset * 0.5,
        x2: width - inset * 0.5,
        y2: height - inset * 0.5,
      },
    }
  }

  // Left vertical wall visible when board rotates clockwise (liftX > 0)
  const sideWallPoints = [
    `${liftX},${liftY + inset}`,
    `0,${inset}`,
    `0,${height - inset}`,
    `${liftX},${liftY + height - inset}`,
  ].join(' ')
  return {
    frontWallPoints,
    sideWallPoints,
    sideVisible,
    bevelCrease: {
      x1: liftX + inset * 0.5,
      y1: liftY + height - inset * 0.5,
      x2: inset * 0.5,
      y2: height - inset * 0.5,
    },
  }
}
