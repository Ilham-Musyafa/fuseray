import { describe, expect, it } from 'vitest'
import {
  FLAT_VIEW_3D,
  buildBox3DWalls,
  computeExtrusionProjection,
  getComponentHeightZ,
  getPinLiftOffset,
} from './extrude3d'

describe('extrude3d parametric position-aware projection', () => {
  it('keeps zero lift in 2D flat mode so coordinates stay unchanged', () => {
    const proj = computeExtrusionProjection('mcb', FLAT_VIEW_3D, 320)
    expect(proj.is3D).toBe(false)
    expect(proj.liftX).toBe(0)
    expect(proj.liftY).toBe(0)
    expect(getPinLiftOffset('mcb', FLAT_VIEW_3D, 320)).toEqual({ dx: 0, dy: 0 })
  })

  it('gives tall DIN breakers visibly greater 3D height than wall switches', () => {
    const view3d = { enabled: true, tiltDeg: 22, yawDeg: 0 }
    const mcb = computeExtrusionProjection('mcb', view3d, 320)
    const sw = computeExtrusionProjection('switch-single', view3d, 260)
    expect(getComponentHeightZ('mcb')).toBeGreaterThan(getComponentHeightZ('switch-single'))
    expect(mcb.wallY).toBeGreaterThan(sw.wallY)
    expect(mcb.liftY).toBe(-mcb.wallY)
    expect(getPinLiftOffset('mcb', view3d, 320)).toEqual({ dx: mcb.liftX, dy: mcb.liftY })
  })

  it('adapts visible side wall naturally by horizontal board position (left -> right wall, right -> left wall)', () => {
    const view3d = { enabled: true, tiltDeg: 22, yawDeg: 0 }
    const leftSwitch = computeExtrusionProjection('switch-single', view3d, 240)
    const rightSocket = computeExtrusionProjection('socket', view3d, 960)
    const centerLamp = computeExtrusionProjection('lamp', view3d, 600)

    expect(leftSwitch.sideVisible).toBe('right')
    expect(leftSwitch.wallX).toBeGreaterThan(0)
    expect(rightSocket.sideVisible).toBe('left')
    expect(rightSocket.wallX).toBeLessThan(0)
    expect(Math.abs(centerLamp.wallX)).toBeLessThan(0.5)

    const leftWalls = buildBox3DWalls(116, 116, leftSwitch.liftX, leftSwitch.liftY, 10)
    const rightWalls = buildBox3DWalls(116, 116, rightSocket.liftX, rightSocket.liftY, 10)
    expect(leftWalls.sideVisible).toBe('right')
    expect(leftWalls.sideWallPath.length).toBeGreaterThan(0)
    expect(rightWalls.sideVisible).toBe('left')
    expect(rightWalls.sideWallPath.length).toBeGreaterThan(0)
    expect(leftWalls.shellPath).toContain('Q')
  })

  it('shifts visible side wall cleanly when rotating board clockwise vs counter-clockwise', () => {
    const rotLeft = computeExtrusionProjection('supply', {
      enabled: true,
      tiltDeg: 20,
      yawDeg: -14,
    }, 600)
    const rotRight = computeExtrusionProjection('supply', {
      enabled: true,
      tiltDeg: 20,
      yawDeg: 14,
    }, 600)
    expect(rotLeft.sideVisible).toBe('right')
    expect(rotRight.sideVisible).toBe('left')
  })
})
