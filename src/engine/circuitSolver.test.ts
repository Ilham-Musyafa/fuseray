import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import { solveCircuit } from './circuitSolver'

function toWires(
  items: Omit<WireConnection, 'id'>[],
): WireConnection[] {
  return items.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('FuseRay deterministic circuitSolver', () => {
  const singleLayout = LIGHTING_LAYOUTS['lighting-single']

  it('energizes lamp and grounded socket safely when correct preset is ON', () => {
    const wires = toWires(singleLayout.presets.correct)
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    expect(res.shortCircuit).toBe(false)
    expect(res.mcbTripped).toBe(false)
    expect(res.energizedLampIds).toEqual(['lamp1'])
    expect(res.energizedSocketIds).toEqual(['sock1'])
    expect(res.groundedSocketIds).toEqual(['sock1'])
    expect(res.violations).toHaveLength(0)
    expect(res.isSafePass).toBe(true)
    expect(res.loadWatts).toBe(60)
    expect(res.loadAmps).toBe(0.26)
  })

  it('turns lamp OFF while keeping socket live when switch S1 is OFF', () => {
    const wires = toWires(singleLayout.presets.correct)
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: false })

    expect(res.shortCircuit).toBe(false)
    expect(res.energizedLampIds).toEqual([])
    expect(res.energizedSocketIds).toEqual(['sock1'])
    expect(res.livePhaseNodes).not.toContain('lamp1:L')
    expect(res.violations).toHaveLength(0)
  })

  it('triggers instant MCB TRIP on direct Phase-to-Neutral short circuit', () => {
    const wires = toWires(singleLayout.presets.short)
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: false })

    expect(res.shortCircuit).toBe(true)
    expect(res.mcbTripped).toBe(true)
    expect(res.energizedLampIds).toEqual([])
    expect(res.isSafePass).toBe(false)
    expect(res.violations.some((v) => v.code === 'SHORT_CIRCUIT')).toBe(true)
  })

  it('detects PUIL/IEC Neutral-Switch shock hazard violation', () => {
    const wires = toWires(singleLayout.presets['neutral-switch'])
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    expect(res.shortCircuit).toBe(false)
    expect(res.energizedLampIds).toEqual(['lamp1'])
    expect(
      res.violations.some((v) => v.code === 'NEUTRAL_SWITCH_VIOLATION'),
    ).toBe(true)
    expect(res.violations.some((v) => v.code === 'MISSING_EARTH_PE')).toBe(true)
    expect(res.isSafePass).toBe(false)
  })

  it('toggles corridor lamp from either SPDT switch in Two-Way Hotel circuit', () => {
    const hotelLayout = LIGHTING_LAYOUTS['lighting-hotel']
    const wires = toWires(hotelLayout.presets.correct)

    // Both on T1 -> lamp ON
    const bothT1 = solveCircuit(hotelLayout.components, wires, true, {
      'sw-h1': false,
      'sw-h2': false,
    })
    expect(bothT1.energizedLampIds).toEqual(['lamp1'])

    // Flip S1 to T2 while S2 stays T1 -> lamp OFF
    const mismatch = solveCircuit(hotelLayout.components, wires, true, {
      'sw-h1': true,
      'sw-h2': false,
    })
    expect(mismatch.energizedLampIds).toEqual([])

    // Flip S2 to T2 as well -> lamp ON again
    const bothT2 = solveCircuit(hotelLayout.components, wires, true, {
      'sw-h1': true,
      'sw-h2': true,
    })
    expect(bothT2.energizedLampIds).toEqual(['lamp1'])
  })

  it('latches contactor KM1 and spins 3-phase motor on Module 2 DOL correct preset', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const wires = toWires(dolLayout.presets.correct)
    const res = solveCircuit(
      dolLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': true },
      false,
    )

    expect(res.shortCircuit).toBe(false)
    expect(res.contactorLatched).toBe(true)
    expect(res.motorRunning).toBe(true)
    expect(res.torTripped).toBe(false)
    expect(res.violations).toHaveLength(0)
    expect(res.isSafePass).toBe(true)
    expect(res.loadWatts).toBe(1500)
    expect(res.loadAmps).toBe(3.8)
  })

  it('flags MISSING_SELF_HOLDING when KM1 13-14 auxiliary latch is omitted', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const wires = toWires(dolLayout.presets['neutral-switch'])
    const res = solveCircuit(
      dolLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': true },
      false,
    )

    expect(res.shortCircuit).toBe(false)
    expect(
      res.violations.some((v) => v.code === 'MISSING_SELF_HOLDING'),
    ).toBe(true)
    expect(res.isSafePass).toBe(false)
  })

  it('cuts contactor KM1 and stops 3-phase motor when TOR 95-96 trips', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const wires = toWires(dolLayout.presets.correct)
    const res = solveCircuit(
      dolLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': true },
      true,
    )

    expect(res.torTripped).toBe(true)
    expect(res.contactorLatched).toBe(false)
    expect(res.motorRunning).toBe(false)
    expect(res.violations.some((v) => v.code === 'TOR_TRIPPED')).toBe(true)
    expect(res.isSafePass).toBe(false)
  })

  it('toggles hallway lamp from any of the 3 switches in Level 4 Cross Switch circuit', () => {
    const crossLayout = LIGHTING_LAYOUTS['lighting-intermediate']
    const wires = toWires(crossLayout.presets.correct)

    // Initial straight path -> lamp ON
    const s0 = solveCircuit(crossLayout.components, wires, true, {
      'sw-h1': false,
      'sw-cross': false,
      'sw-h2': false,
    })
    expect(s0.energizedLampIds).toEqual(['lamp1'])
    expect(s0.isSafePass).toBe(true)

    // Flip middle Cross Switch S2 -> lamp OFF
    const s1 = solveCircuit(crossLayout.components, wires, true, {
      'sw-h1': false,
      'sw-cross': true,
      'sw-h2': false,
    })
    expect(s1.energizedLampIds).toEqual([])

    // Flip S3 -> lamp ON again
    const s2 = solveCircuit(crossLayout.components, wires, true, {
      'sw-h1': false,
      'sw-cross': true,
      'sw-h2': true,
    })
    expect(s2.energizedLampIds).toEqual(['lamp1'])
  })

  it('energizes both 6A Lighting Group and 10A Grounded Socket Group in Level 5 Dual-Group Panel', () => {
    const dualLayout = LIGHTING_LAYOUTS['lighting-dual-group']
    const wires = toWires(dualLayout.presets.correct)

    const res = solveCircuit(dualLayout.components, wires, true, { sw1: true })
    expect(res.shortCircuit).toBe(false)
    expect(res.energizedLampIds).toEqual(['lamp1'])
    expect(res.energizedSocketIds).toEqual(['sock1'])
    expect(res.groundedSocketIds).toEqual(['sock1'])
    expect(res.violations).toHaveLength(0)
    expect(res.isSafePass).toBe(true)
  })

  it('protects bathroom lamp and socket with 30mA ELCB and cuts power when tripped', () => {
    const elcbLayout = LIGHTING_LAYOUTS['lighting-elcb']
    const wires = toWires(elcbLayout.presets.correct)

    const safe = solveCircuit(elcbLayout.components, wires, true, { sw1: true }, false, false)
    expect(safe.shortCircuit).toBe(false)
    expect(safe.elcbTripped).toBe(false)
    expect(safe.energizedLampIds).toEqual(['lamp1'])
    expect(safe.energizedSocketIds).toEqual(['sock1'])
    expect(safe.isSafePass).toBe(true)

    const tripped = solveCircuit(elcbLayout.components, wires, true, { sw1: true }, false, true)
    expect(tripped.elcbTripped).toBe(true)
    expect(tripped.energizedLampIds).toEqual([])
    expect(tripped.energizedSocketIds).toEqual([])
    expect(tripped.violations.some((v) => v.code === 'ELCB_TRIPPED')).toBe(true)
    expect(tripped.isSafePass).toBe(false)
  })

  it('energizes garden lamp at Night and turns OFF during Day via LDR photocell', () => {
    const ldrLayout = LIGHTING_LAYOUTS['lighting-ldr']
    const wires = toWires(ldrLayout.presets.correct)

    const night = solveCircuit(ldrLayout.components, wires, true, {}, false, false, true)
    expect(night.shortCircuit).toBe(false)
    expect(night.energizedLampIds).toEqual(['lamp1'])
    expect(night.isSafePass).toBe(true)

    const day = solveCircuit(ldrLayout.components, wires, true, {}, false, false, false)
    expect(day.shortCircuit).toBe(false)
    expect(day.energizedLampIds).toEqual([])
  })

  it('spins 3-phase motor CW on Forward (KM1) and CCW on Reverse (KM2)', () => {
    const fwdRevLayout = LIGHTING_LAYOUTS['motor-fwd-rev']
    const wires = toWires(fwdRevLayout.presets.correct)

    const cw = solveCircuit(
      fwdRevLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': true, 'pb-rev': false },
      false,
    )
    expect(cw.shortCircuit).toBe(false)
    expect(cw.contactorLatched).toBe(true)
    expect(cw.motorRunning).toBe(true)
    expect(cw.motorDirection).toBe('cw')
    expect(cw.isSafePass).toBe(true)

    const ccw = solveCircuit(
      fwdRevLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': false, 'pb-rev': true },
      false,
    )
    expect(ccw.shortCircuit).toBe(false)
    expect(ccw.contactorLatched).toBe(true)
    expect(ccw.motorRunning).toBe(true)
    expect(ccw.motorDirection).toBe('ccw')
    expect(ccw.isSafePass).toBe(true)
  })

  it('trips MCB immediately on Phase-to-PE Ground Fault with Ground Fault title', () => {
    const wires = toWires([
      { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'pln', toPinId: 'PE', wireType: 'L1' },
    ])
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: false })

    expect(res.shortCircuit).toBe(true)
    expect(res.mcbTripped).toBe(true)
    expect(res.isSafePass).toBe(false)
    const fault = res.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    expect(fault).toBeDefined()
    expect(fault?.titleEn).toBe('Ground Fault (Phase → PE Earth) — Breaker Tripped!')
    expect(fault?.titleId).toBe('Gangguan Hubung Tanah (Fase → Ground PE) — MCB Trip!')
    expect(fault?.affectedPins).toEqual(['pln:L', 'pln:PE'])
  })

  it('raises NEUTRAL_EARTH_BRIDGE warning when Neutral is bridged to PE downstream', () => {
    const wires = toWires([
      ...singleLayout.presets.correct,
      { fromComponentId: 'sock1', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'PE', wireType: 'N' },
    ])
    const res = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    expect(res.shortCircuit).toBe(false)
    expect(res.mcbTripped).toBe(false)
    const bridge = res.violations.find((v) => v.code === 'NEUTRAL_EARTH_BRIDGE')
    expect(bridge).toBeDefined()
    expect(bridge?.severity).toBe('warning')
    expect(res.isSafePass).toBe(false)
  })

  it('distributes Ground cleanly via 4-terminal Brass pe-bus to mcb1:PE and sock1:PE with 0 violations', () => {
    const componentsWithPeBus: BoardComponentDef[] = [
      ...singleLayout.components.map((comp) =>
        comp.id === 'mcb1' && !comp.pins.some((p) => p.id === 'PE')
          ? {
              ...comp,
              pins: [
                ...comp.pins,
                { id: 'PE', label: 'PE', dx: 92, dy: 142, role: 'earth' as const },
              ],
            }
          : comp,
      ),
      {
        id: 'pebus1',
        kind: 'pe-bus',
        tag: 'PE-BUS',
        labelEn: 'PE Earth Busbar (4-Way)',
        labelId: 'Terminal Busbar Ground PE',
        x: 430,
        y: 230,
        width: 140,
        height: 54,
        pins: [
          { id: 'E1', label: 'E1', dx: 20, dy: 27, role: 'earth' },
          { id: 'E2', label: 'E2', dx: 53, dy: 27, role: 'earth' },
          { id: 'E3', label: 'E3', dx: 86, dy: 27, role: 'earth' },
          { id: 'E4', label: 'E4', dx: 120, dy: 27, role: 'earth' },
        ],
        coachEn: '4-way brass earth busbar bonding all PE conductors together.',
        coachId: 'Terminal kuningan 4-pin untuk membagi jalur grounding PE.',
      },
    ]

    const wires = toWires([
      ...singleLayout.presets.correct.filter((w) => w.wireType !== 'PE'),
      { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'pebus1', toPinId: 'E1', wireType: 'PE' },
      { fromComponentId: 'pebus1', fromPinId: 'E2', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      { fromComponentId: 'pebus1', fromPinId: 'E4', toComponentId: 'sock1', toPinId: 'PE', wireType: 'PE' },
    ])

    const res = solveCircuit(componentsWithPeBus, wires, true, { sw1: true })

    expect(res.shortCircuit).toBe(false)
    expect(res.energizedLampIds).toEqual(['lamp1'])
    expect(res.groundedSocketIds).toEqual(['sock1'])
    expect(res.violations).toHaveLength(0)
    expect(res.isSafePass).toBe(true)
  })

  it('raises MISSING_EARTH_PE when an MCB panel enclosure has an unwired PE terminal', () => {
    const componentsWithMcbPe: BoardComponentDef[] = singleLayout.components.map((comp) =>
      comp.id === 'mcb1' && !comp.pins.some((p) => p.id === 'PE')
        ? {
            ...comp,
            pins: [
              ...comp.pins,
              { id: 'PE', label: 'PE', dx: 92, dy: 142, role: 'earth' as const },
            ],
          }
        : comp,
    )

    // Keep socket grounded, omit mcb1:PE connection
    const wires = toWires(
      singleLayout.presets.correct.filter(
        (w) =>
          !(
            (w.fromComponentId === 'mcb1' && w.fromPinId === 'PE') ||
            (w.toComponentId === 'mcb1' && w.toPinId === 'PE')
          ),
      ),
    )

    const res = solveCircuit(componentsWithMcbPe, wires, true, { sw1: true })

    expect(res.shortCircuit).toBe(false)
    const mcbPeWarn = res.violations.find(
      (v) => v.code === 'MISSING_EARTH_PE' && v.affectedPins.includes('mcb1:PE'),
    )
    expect(mcbPeWarn).toBeDefined()
    expect(mcbPeWarn?.titleEn).toContain('Panel Enclosure Missing PE Ground')
    expect(mcbPeWarn?.titleId).toContain('Belum Terhubung Ground (PE)')
    expect(res.isSafePass).toBe(false)
  })
})



