import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { FLAT_VIEW_3D, type View3DState } from './extrude3d'
import {
  buildWirePath,
  classifyDuctRoute,
  getPinCoords,
  type Row1Box,
} from './wireRouting'

describe('PR #71 — Invariant 2D↔3D Wire Routing Lock & 3D Step-Down Depth', () => {
  const components = LIGHTING_LAYOUTS['lighting-single'].components
  const row1Boxes: Row1Box[] = components
    .filter((c) => c.y < 200)
    .map((c) => ({ left: c.x, right: c.x + c.width }))

  it('locks PLN L1 -> MCB 1·IN to the exact same top-riser conduit trunk from 2D through extreme 34° vertical tilt & yaw', () => {
    const viewAngles: View3DState[] = [
      FLAT_VIEW_3D,
      { enabled: true, tiltDeg: 6, yawDeg: 0 },
      { enabled: true, tiltDeg: 20, yawDeg: -14 },
      { enabled: true, tiltDeg: 34, yawDeg: 0 },
      { enabled: true, tiltDeg: 34, yawDeg: 24 },
    ]

    const p2d1 = getPinCoords(components, 'pln', 'L', FLAT_VIEW_3D)!
    const p2d2 = getPinCoords(components, 'mcb1', 'IN', FLAT_VIEW_3D)!
    expect(classifyDuctRoute({ x: p2d1.baseX, y: p2d1.baseY }, { x: p2d2.baseX, y: p2d2.baseY })).toBe(
      'top-riser',
    )

    // Verify at 34° tilt that the projected 3D y of PLN L1 drops below 175 (which previously caused the route-jump bug!)
    const p3d34 = getPinCoords(components, 'pln', 'L', { enabled: true, tiltDeg: 34, yawDeg: 0 })!
    expect(p3d34.y).toBeLessThan(175)
    expect(p3d34.baseY).toBe(p2d1.baseY)

    // Build paths across all angles and verify every single one still routes through the top bus (y < 70) and starts/ends on exact projected screws
    for (const v of viewAngles) {
      const a = getPinCoords(components, 'pln', 'L', v)!
      const b = getPinCoords(components, 'mcb1', 'IN', v)!
      const d = buildWirePath(
        a.x,
        a.y,
        b.x,
        b.y,
        0,
        'duct90',
        undefined,
        0,
        row1Boxes,
        { x: a.baseX, y: a.baseY },
        { x: b.baseX, y: b.baseY },
      )
      expect(d.startsWith(`M ${a.x} ${a.y}`)).toBe(true)
      expect(d.endsWith(`L ${b.x} ${b.y}`)).toBe(true)
      // Must keep routing via the top horizontal bus (y = 66), NEVER jumping to central laneY = 248
      expect(d).toContain('66')
      expect(d).not.toContain(' 248')
    }
  })

  it('keeps curved wire routing topology stable across 2D and 34° vertical 3D tilt', () => {
    const a2d = getPinCoords(components, 'pln', 'L', FLAT_VIEW_3D)!
    const b2d = getPinCoords(components, 'mcb1', 'IN', FLAT_VIEW_3D)!
    const a3d = getPinCoords(components, 'pln', 'L', { enabled: true, tiltDeg: 34, yawDeg: -14 })!
    const b3d = getPinCoords(components, 'mcb1', 'IN', { enabled: true, tiltDeg: 34, yawDeg: -14 })!

    const d2d = buildWirePath(
      a2d.x,
      a2d.y,
      b2d.x,
      b2d.y,
      0,
      'curved',
      undefined,
      0,
      row1Boxes,
      { x: a2d.baseX, y: a2d.baseY },
      { x: b2d.baseX, y: b2d.baseY },
    )
    const d3d = buildWirePath(
      a3d.x,
      a3d.y,
      b3d.x,
      b3d.y,
      0,
      'curved',
      undefined,
      0,
      row1Boxes,
      { x: a3d.baseX, y: a3d.baseY },
      { x: b3d.baseX, y: b3d.baseY },
    )

    // Both should use the 2-segment cubic S-curve (two 'C' commands), never flipping to single-segment C
    expect((d2d.match(/ C /g) ?? []).length).toBe(2)
    expect((d3d.match(/ C /g) ?? []).length).toBe(2)
  })

  it('keeps manual waypoints anchored on the panel while stepping smoothly to 3D screws', () => {
    const a = getPinCoords(components, 'mcb1', 'OUT', { enabled: true, tiltDeg: 26, yawDeg: -14 })!
    const b = getPinCoords(components, 'sw1', 'COM', { enabled: true, tiltDeg: 26, yawDeg: -14 })!
    const d = buildWirePath(
      a.x,
      a.y,
      b.x,
      b.y,
      0,
      'duct90',
      [{ x: 320, y: 260 }],
      0,
      row1Boxes,
      { x: a.baseX, y: a.baseY },
      { x: b.baseX, y: b.baseY },
    )
    expect(d.startsWith(`M ${a.x} ${a.y}`)).toBe(true)
    expect(d.endsWith(`L ${b.x} ${b.y}`)).toBe(true)
    expect(d).toContain('320 260')
  })
})
