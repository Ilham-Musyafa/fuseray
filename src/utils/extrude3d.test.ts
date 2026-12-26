import { describe, expect, it } from 'vitest'
import {
  FLAT_VIEW_3D,
  buildBox3DWalls,
  computeExtrusionProjection,
  getComponentHeightZ,
  getPinLiftOffset,
} from './extrude3d'

describe('extrude3d parametric projection', () => {
  it('keeps zero lift in 2D flat mode so coordinates stay unchanged', () => {
    const proj = computeExtrusionProjection('mcb', FLAT_VIEW_3D)
    expect(proj.is3D).toBe(false)
    expect(proj.liftX).toBe(0)
    expect(proj.liftY).toBe(0)
    expect(getPinLiftOffset('mcb', FLAT_VIEW_3D)).toEqual({ dx: 0, dy: 0 })
  })

  it('gives tall DIN breakers visibly greater 3D height than wall switches', () => {
    const view3d = { enabled: true, tiltDeg: 22, yawDeg: 0 }
    const mcb = computeExtrusionProjection('mcb', view3d)
    const sw = computeExtrusionProjection('switch-single', view3d)
    expect(getComponentHeightZ('mcb')).toBeGreaterThan(getComponentHeightZ('switch-single'))
    expect(mcb.wallY).toBeGreaterThan(sw.wallY)
    expect(mcb.liftY).toBe(-mcb.wallY)
    expect(getPinLiftOffset('mcb', view3d)).toEqual({ dx: mcb.liftX, dy: mcb.liftY })
  })

  it('flips visible side wall cleanly when rotating board clockwise vs counter-clockwise', () => {
    const rightSide = computeExtrusionProjection('supply', {
      enabled: true,
      tiltDeg: 20,
      yawDeg: -12,
    })
    const leftSide = computeExtrusionProjection('supply', {
      enabled: true,
      tiltDeg: 20,
      yawDeg: 18,
    })
    expect(rightSide.sideVisible).toBe('right')
    expect(leftSide.sideVisible).toBe('left')

    const wallsRight = buildBox3DWalls(120, 120, rightSide.liftX, rightSide.liftY)
    const wallsLeft = buildBox3DWalls(120, 120, leftSide.liftX, leftSide.liftY)
    expect(wallsRight.sideVisible).toBe('right')
    expect(wallsLeft.sideVisible).toBe('left')
    expect(wallsRight.frontWallPoints.split(' ')).toHaveLength(4)
  })
})
