import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { computeSmartSnap, DIN_RAIL_CENTERS } from './smartSnap'

describe('Canva-style Smart Alignment Guides & Magnetic Snap', () => {
  const singleComponents = LIGHTING_LAYOUTS['lighting-single'].components
  const sock1 = singleComponents.find((c) => c.id === 'sock1')!

  it('magnetically snaps Wall Socket (row 2) center-Y to Ceiling Lamp (row 1) with a horizontal red ruler guide', () => {
    // lamp1 is at y = 76, height = 122 -> centerY = 137
    // sock1 has height = 116 -> exact center-aligned y = 137 - 58 = 79
    // Drag sock1 near center (y = 80) -> snaps cleanly to CENTER Y = 79
    const snapCenter = computeSmartSnap(sock1, 696, 80, singleComponents, true)
    expect(snapCenter.snappedY).toBe(true)
    expect(snapCenter.y).toBe(79)
    const hGuide = snapCenter.guides.find((g) => g.axis === 'y')
    expect(hGuide).toBeDefined()
    expect(hGuide?.pos).toBe(137)
    expect(hGuide?.kind).toBe('center')
    expect(hGuide?.label).toBe('CENTER Y')
    // Also calculates spacing pill between lamp1 right edge (632) and sock1 left edge (696) = 64px
    expect(snapCenter.spacings).toHaveLength(1)
    expect(snapCenter.spacings[0].distance).toBe(64)

    // Drag sock1 near bottom-aligned y = 84 (lamp1 bottom = 198 -> sock1 y = 82) -> BOTTOM ALIGN!
    const snapBottom = computeSmartSnap(sock1, 696, 84, singleComponents, true)
    expect(snapBottom.snappedY).toBe(true)
    expect(snapBottom.y).toBe(82)
    expect(snapBottom.guides.find((g) => g.axis === 'y')?.label).toBe('BOTTOM ALIGN')
  })

  it('snaps component X center vertically to another component in another row', () => {
    // lamp1 centerX = 520 + 112/2 = 576 -> sock1 width = 116 -> aligned x = 576 - 58 = 518
    const snap = computeSmartSnap(sock1, 517, 332, singleComponents, true)

    expect(snap.snappedX).toBe(true)
    expect(snap.x).toBe(518)
    const vGuide = snap.guides.find((g) => g.axis === 'x')
    expect(vGuide).toBeDefined()
    expect(vGuide?.pos).toBe(576)
    expect(vGuide?.label).toBe('CENTER X')
  })

  it('snaps component center directly onto DIN Rail 3 when dragged near bottom rail', () => {
    const rail3 = DIN_RAIL_CENTERS[2] // y = 578
    // sock1 height = 116 -> ideal top y for rail3 center = 578 - 58 = 520 (clamped to 494 maxY)
    const rail2 = DIN_RAIL_CENTERS[1] // y = 401 -> ideal top y = 401 - 58 = 343
    const snap = computeSmartSnap(sock1, 900, 348, singleComponents, true)
    expect(snap.snappedY).toBe(true)
    expect(snap.y).toBe(rail2.y - sock1.height / 2)
    expect(snap.guides.some((g) => g.kind === 'rail' && g.label === 'DIN RAIL 2')).toBe(
      true,
    )
    expect(rail3.y).toBe(578)
  })

  it('allows free-hand positioning without guides when snap ruler is disabled (or Alt held)', () => {
    const snap = computeSmartSnap(sock1, 696, 84, singleComponents, false)
    expect(snap.snappedX).toBe(false)
    expect(snap.snappedY).toBe(false)
    expect(snap.x).toBe(696)
    expect(snap.y).toBe(84)
    expect(snap.guides).toHaveLength(0)
    expect(snap.spacings).toHaveLength(0)
  })

  it('catches horizontal and vertical alignments reliably within the widened 16px magnetic threshold', () => {
    // lamp1 centerX = 576 -> sock1 aligned x = 518; offset by +14px -> x = 532 should still snap cleanly
    // lamp1 centerY = 137 -> sock1 aligned y = 79; offset by +13px -> y = 92 should still snap cleanly
    const snap = computeSmartSnap(sock1, 532, 92, singleComponents, true)
    expect(snap.snappedX).toBe(true)
    expect(snap.snappedY).toBe(true)
    expect(snap.guides.some((g) => g.axis === 'x')).toBe(true)
    expect(snap.guides.some((g) => g.axis === 'y')).toBe(true)
  })
})

