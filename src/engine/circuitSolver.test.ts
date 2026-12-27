import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import { checkBoardContinuity, solveCircuit } from './circuitSolver'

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
    expect(mcbPeWarn?.titleEn).toContain('Panel DIN-Rail Enclosure')
    expect(mcbPeWarn?.titleId).toContain('Belum Ter-grounding (PE)')
    expect(res.isSafePass).toBe(false)
  })

  it('keeps DOL contactor KM1 latched after momentary Start PB release ONLY when 13–14 is wired', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const correctWires = toWires(dolLayout.presets.correct)
    const noLatchWires = toWires(dolLayout.presets['neutral-switch'])

    // 1. Hold Start PB -> KM1 pulls in
    const pressedCorrect = solveCircuit(
      dolLayout.components,
      correctWires,
      true,
      { 'pb-stop': false, 'pb-start': true },
    )
    expect(pressedCorrect.latchedContactorIds).toEqual(['km1'])
    expect(pressedCorrect.motorRunning).toBe(true)

    // 2. Release Start PB -> KM1 STAYS LATCHED via 13–14 self-holding
    const releasedCorrect = solveCircuit(
      dolLayout.components,
      correctWires,
      true,
      { 'pb-stop': false, 'pb-start': false },
      false,
      false,
      true,
      { prevLatchedContactorIds: pressedCorrect.latchedContactorIds },
    )
    expect(releasedCorrect.contactorLatched).toBe(true)
    expect(releasedCorrect.motorRunning).toBe(true)
    expect(releasedCorrect.isSafePass).toBe(true)

    // 3. Press Stop PB -> KM1 drops out and stays OFF after Stop release
    const stopped = solveCircuit(
      dolLayout.components,
      correctWires,
      true,
      { 'pb-stop': true, 'pb-start': false },
      false,
      false,
      true,
      { prevLatchedContactorIds: releasedCorrect.latchedContactorIds },
    )
    expect(stopped.contactorLatched).toBe(false)
    expect(stopped.latchedContactorIds).toEqual([])
    expect(stopped.motorRunning).toBe(false)

    // 4. Without 13–14 wired: holding Start runs motor, releasing Start DROPS OUT immediately!
    const pressedNoLatch = solveCircuit(
      dolLayout.components,
      noLatchWires,
      true,
      { 'pb-stop': false, 'pb-start': true },
    )
    expect(pressedNoLatch.latchedContactorIds).toEqual(['km1'])
    const releasedNoLatch = solveCircuit(
      dolLayout.components,
      noLatchWires,
      true,
      { 'pb-stop': false, 'pb-start': false },
      false,
      false,
      true,
      { prevLatchedContactorIds: pressedNoLatch.latchedContactorIds },
    )
    expect(releasedNoLatch.contactorLatched).toBe(false)
    expect(releasedNoLatch.motorRunning).toBe(false)
    expect(
      releasedNoLatch.violations.some((v) => v.code === 'MISSING_SELF_HOLDING'),
    ).toBe(true)
  })

  it('supports independent per-MCB breaker toggle and trips ONLY overloaded MCB group (I > Rating)', () => {
    const dualLayout = LIGHTING_LAYOUTS['lighting-dual-group']
    const wires = toWires(dualLayout.presets.correct)

    // Turn OFF Q1 (6A Lamp) while keeping Q2 (10A Socket) ON
    const q1Off = solveCircuit(
      dualLayout.components,
      wires,
      true,
      { sw1: true },
      false,
      false,
      true,
      { mcbStates: { mcb1: false, mcb2: true } },
    )
    expect(q1Off.energizedLampIds).toEqual([])
    expect(q1Off.energizedSocketIds).toEqual(['sock1'])
    expect(q1Off.mcbTripped).toBe(false)

    // Overload Q1 (6A) with a 1500W floodlight (1500W / 230V = 6.52A > 6A) -> trips ONLY mcb1!
    const overloadedComponents = dualLayout.components.map((c) =>
      c.id === 'lamp1' ? { ...c, watts: 1500 } : c,
    )
    const overloaded = solveCircuit(
      overloadedComponents,
      wires,
      true,
      { sw1: true },
      false,
      false,
      true,
      { mcbStates: { mcb1: true, mcb2: true }, supplyVoltage: 230 },
    )
    expect(overloaded.mcbTripped).toBe(true)
    expect(overloaded.trippedMcbIds).toEqual(['mcb1'])
    expect(overloaded.energizedLampIds).toEqual([])
    expect(overloaded.energizedSocketIds).toEqual(['sock1'])
    expect(
      overloaded.violations.some((v) => v.code === 'MCB_OVERLOAD_TRIP'),
    ).toBe(true)
    expect(overloaded.isSafePass).toBe(false)
  })

  it('computes realistic regional loadAmps for NEC 120V and JIS 100V supply voltages', () => {
    const wires = toWires(singleLayout.presets.correct)
    const nec120 = solveCircuit(
      singleLayout.components,
      wires,
      true,
      { sw1: true },
      false,
      false,
      true,
      { supplyVoltage: 120 },
    )
    expect(nec120.loadWatts).toBe(60)
    expect(nec120.loadAmps).toBe(0.5)

    const jis100 = solveCircuit(
      singleLayout.components,
      wires,
      true,
      { sw1: true },
      false,
      false,
      true,
      { supplyVoltage: 100 },
    )
    expect(jis100.loadAmps).toBe(0.6)
  })

  it('auto-trips ELCB 30mA when load Neutral bypasses ELCB N·OUT (ΣI ≠ 0) or leaks N↔PE', () => {
    const elcbLayout = LIGHTING_LAYOUTS['lighting-elcb']
    // Bypass ELCB N·OUT by wiring lamp1:N straight to pln:N
    const bypassNeutralWires = toWires(
      elcbLayout.presets.correct.map((w) =>
        w.fromComponentId === 'elcb1' &&
        w.fromPinId === 'NOUT' &&
        w.toComponentId === 'lamp1'
          ? { ...w, fromComponentId: 'pln', fromPinId: 'N' }
          : w,
      ),
    )
    const resBypass = solveCircuit(
      elcbLayout.components,
      bypassNeutralWires,
      true,
      { sw1: true },
    )
    expect(resBypass.elcbTripped).toBe(true)
    expect(resBypass.energizedLampIds).toEqual([])
    expect(resBypass.energizedSocketIds).toEqual([])
    const elcbErr = resBypass.violations.find((v) => v.code === 'ELCB_TRIPPED')
    expect(elcbErr?.severity).toBe('error')
    expect(elcbErr?.titleEn).toContain('ΣI ≠ 0')

    // Bridge downstream N·OUT (sock1:N) to PE while load runs -> earth leakage auto-trip
    const leakWires = toWires([
      ...elcbLayout.presets.correct,
      { fromComponentId: 'sock1', fromPinId: 'N', toComponentId: 'sock1', toPinId: 'PE', wireType: 'N' },
    ])
    const resLeak = solveCircuit(
      elcbLayout.components,
      leakWires,
      true,
      { sw1: true },
    )
    expect(resLeak.elcbTripped).toBe(true)
    expect(resLeak.energizedLampIds).toEqual([])
  })

  it('requires Neutral (N) on LDR photoswitch and scales wattage/brightness on 4-step switch-dimmer', () => {
    const ldrLayout = LIGHTING_LAYOUTS['lighting-ldr']
    const unwiredNeutralLdr = toWires(
      ldrLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'ldr1' && w.toPinId === 'N'),
      ),
    )
    const resLdrNoN = solveCircuit(
      ldrLayout.components,
      unwiredNeutralLdr,
      true,
      {},
      false,
      false,
      true,
    )
    expect(resLdrNoN.energizedLampIds).toEqual([])

    const dimmerComponents: BoardComponentDef[] = singleLayout.components.map((c) =>
      c.id === 'sw1' ? { ...c, kind: 'switch-dimmer' } : c,
    )
    const wires = toWires(singleLayout.presets.correct)
    const dimmed35 = solveCircuit(
      dimmerComponents,
      wires,
      true,
      { sw1: true },
      false,
      false,
      true,
      { dimmerLevels: { sw1: 35 } },
    )
    expect(dimmed35.energizedLampIds).toEqual(['lamp1'])
    expect(dimmed35.dimmerBrightnessMap.lamp1).toBe(0.35)
    expect(dimmed35.loadWatts).toBe(21)
  })

  it('detects open-neutral live back-feed for Testpen and 2-lamp series dim loads (SERIES_LOAD_WARNING)', () => {
    // Open neutral: disconnect lamp1:N while switch is ON -> lamp1:N is back-fed live!
    const openNeutralWires = toWires(
      singleLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'lamp1' && w.toPinId === 'N'),
      ),
    )
    const resOpenN = solveCircuit(
      singleLayout.components,
      openNeutralWires,
      true,
      { sw1: true },
    )
    expect(resOpenN.energizedLampIds).toEqual([])
    expect(resOpenN.openNeutralLiveNodes).toContain('lamp1:N')

    // 2 lamps wired in SERIES: sw-ser:L1 -> lamp1:L, lamp1:N -> lamp2:L, lamp2:N -> pln:N
    const seriesLayout = LIGHTING_LAYOUTS['lighting-series']
    const seriesLampWires = toWires([
      { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw-ser', toPinId: 'COM', wireType: 'L1' },
      { fromComponentId: 'sw-ser', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'lamp2', toPinId: 'L', wireType: 'L1' },
      { fromComponentId: 'lamp2', fromPinId: 'N', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
    ])
    const resSeries = solveCircuit(seriesLayout.components, seriesLampWires, true, {
      'sw-ser:1': true,
    })
    expect(resSeries.dimLampIds).toEqual(['lamp1', 'lamp2'])
    expect(resSeries.dimmerBrightnessMap.lamp1).toBe(0.28)
    expect(
      resSeries.violations.some((v) => v.code === 'SERIES_LOAD_WARNING'),
    ).toBe(true)
  })

  it('flags Green-Yellow PE wire misused on live Phase/Neutral and checks universal AVO continuity on ELCB/T-Dos/PE-Bus', () => {
    // Misuse PE wire on switched phase sw1:L1 -> lamp1:L
    const badPeWires = toWires(
      singleLayout.presets.correct.map((w) =>
        w.fromComponentId === 'sw1' && w.toComponentId === 'lamp1'
          ? { ...w, wireType: 'PE' as const }
          : w,
      ),
    )
    const resPe = solveCircuit(singleLayout.components, badPeWires, true, { sw1: true })
    expect(
      resPe.violations.some((v) => v.code === 'WIRE_COLOR_MISMATCH'),
    ).toBe(true)

    // Universal continuity check across ELCB when power is OFF
    const elcbLayout = LIGHTING_LAYOUTS['lighting-elcb']
    const elcbWires = toWires(elcbLayout.presets.correct)
    expect(
      checkBoardContinuity(
        elcbLayout.components,
        elcbWires,
        false,
        { sw1: true },
        false,
        false,
        true,
        'pln:N',
        'lamp1:N',
      ),
    ).toBe(true)
    expect(
      checkBoardContinuity(
        elcbLayout.components,
        elcbWires,
        false,
        { sw1: true },
        false,
        true,
        true,
        'pln:N',
        'lamp1:N',
      ),
    ).toBe(false)
  })

  it('simulates Neutral Busbar (n-bus), Digital kWh Meter pass-through + N-PE PERIKSA tamper, and SPD PE requirement', () => {
    const pln = singleLayout.components.find((c) => c.id === 'pln')!
    const mcb = singleLayout.components.find((c) => c.id === 'mcb1')!
    const lamp = singleLayout.components.find((c) => c.id === 'lamp1')!
    const kwh: BoardComponentDef = {
      id: 'kwh1',
      kind: 'kwh-meter',
      tag: 'kWh1',
      labelEn: 'kWh Meter',
      labelId: 'kWh Meter',
      coachEn: '',
      coachId: '',
      x: 240,
      y: 72,
      width: 148,
      height: 162,
      pins: [
        { id: 'LIN', label: 'L·IN', dx: 24, dy: 146, role: 'phase' },
        { id: 'LOUT', label: 'L·OUT', dx: 56, dy: 146, role: 'phase' },
        { id: 'NIN', label: 'N·IN', dx: 88, dy: 146, role: 'neutral' },
        { id: 'NOUT', label: 'N·OUT', dx: 118, dy: 146, role: 'neutral' },
        { id: 'PE', label: 'PE', dx: 136, dy: 18, role: 'earth' },
      ],
    }
    const nbus: BoardComponentDef = {
      id: 'nbus1',
      kind: 'n-bus',
      tag: 'N1',
      labelEn: 'Neutral Bus',
      labelId: 'Busbar Netral',
      coachEn: '',
      coachId: '',
      x: 480,
      y: 112,
      width: 156,
      height: 76,
      pins: [
        { id: 'N1', label: 'N1', dx: 24, dy: 58, role: 'neutral' },
        { id: 'N2', label: 'N2', dx: 60, dy: 58, role: 'neutral' },
        { id: 'N3', label: 'N3', dx: 96, dy: 58, role: 'neutral' },
        { id: 'N4', label: 'N4', dx: 132, dy: 58, role: 'neutral' },
      ],
    }
    const spd: BoardComponentDef = {
      id: 'spd1',
      kind: 'spd-1p',
      tag: 'SPD1',
      labelEn: 'SPD 20kA',
      labelId: 'SPD 20kA',
      coachEn: '',
      coachId: '',
      x: 560,
      y: 72,
      width: 120,
      height: 154,
      pins: [
        { id: 'L', label: 'L', dx: 34, dy: 16, role: 'phase' },
        { id: 'N', label: 'N', dx: 86, dy: 16, role: 'neutral' },
        { id: 'PE', label: 'PE', dx: 60, dy: 138, role: 'earth' },
      ],
    }

    const baseWires = toWires([
      { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'kwh1', toPinId: 'LIN', wireType: 'L1' },
      { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'kwh1', toPinId: 'NIN', wireType: 'N' },
      { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'kwh1', toPinId: 'PE', wireType: 'PE' },
      { fromComponentId: 'kwh1', fromPinId: 'LOUT', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { fromComponentId: 'kwh1', fromPinId: 'NOUT', toComponentId: 'nbus1', toPinId: 'N1', wireType: 'N' },
      { fromComponentId: 'nbus1', fromPinId: 'N2', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      { fromComponentId: 'kwh1', fromPinId: 'LOUT', toComponentId: 'spd1', toPinId: 'L', wireType: 'L1' },
      { fromComponentId: 'nbus1', fromPinId: 'N3', toComponentId: 'spd1', toPinId: 'N', wireType: 'N' },
    ])

    const resUnEarthedSpd = solveCircuit([pln, kwh, mcb, nbus, spd, lamp], baseWires, true, {})
    expect(resUnEarthedSpd.energizedLampIds).toEqual(['lamp1'])
    expect(resUnEarthedSpd.kwhTamperAlert).toBe(false)
    expect(
      resUnEarthedSpd.violations.some((v) => v.code === 'MISSING_EARTH_PE' && v.affectedPins.includes('spd1:PE')),
    ).toBe(true)

    // Illegal downstream N-PE bridge triggers kWh PERIKSA tamper alert
    const tamperWires = toWires([
      ...baseWires.map(({ fromComponentId, fromPinId, toComponentId, toPinId, wireType }) => ({
        fromComponentId,
        fromPinId,
        toComponentId,
        toPinId,
        wireType,
      })),
      { fromComponentId: 'nbus1', fromPinId: 'N4', toComponentId: 'pln', toPinId: 'PE', wireType: 'N' },
    ])
    const resTamper = solveCircuit([pln, kwh, mcb, nbus, spd, lamp], tamperWires, true, {})
    expect(resTamper.kwhTamperAlert).toBe(true)
  })

  it('simulates RCBO 1P+N combined overload + 30mA leakage trip, Impulse Relay latching, and Ceiling Fan dimmer RPM', () => {
    const pln = singleLayout.components.find((c) => c.id === 'pln')!
    const rcbo: BoardComponentDef = {
      id: 'rcbo1',
      kind: 'rcbo',
      tag: 'RCBO1',
      labelEn: 'RCBO 10A 30mA',
      labelId: 'RCBO 10A 30mA',
      coachEn: '',
      coachId: '',
      x: 330,
      y: 72,
      width: 132,
      height: 158,
      ratingAmps: 10,
      pins: [
        { id: 'LIN', label: 'L·IN', dx: 36, dy: 16, role: 'phase' },
        { id: 'NIN', label: 'N·IN', dx: 96, dy: 16, role: 'neutral' },
        { id: 'LOUT', label: 'L·OUT', dx: 36, dy: 142, role: 'phase' },
        { id: 'NOUT', label: 'N·OUT', dx: 96, dy: 142, role: 'neutral' },
      ],
    }
    const fan: BoardComponentDef = {
      id: 'cf1',
      kind: 'ceiling-fan',
      tag: 'CF1',
      labelEn: 'Ceiling Fan',
      labelId: 'Kipas Plafon',
      coachEn: '',
      coachId: '',
      x: 684,
      y: 76,
      width: 152,
      height: 136,
      watts: 60,
      pins: [
        { id: 'L', label: 'L', dx: 34, dy: 120, role: 'switched' },
        { id: 'PE', label: 'PE', dx: 76, dy: 120, role: 'earth' },
        { id: 'N', label: 'N', dx: 118, dy: 120, role: 'neutral' },
      ],
    }
    const impulse: BoardComponentDef = {
      id: 'imp1',
      kind: 'impulse-relay',
      tag: 'K1',
      labelEn: 'Impulse Relay',
      labelId: 'Saklar Impuls',
      coachEn: '',
      coachId: '',
      x: 490,
      y: 72,
      width: 112,
      height: 158,
      pins: [
        { id: 'A1', label: 'A1', dx: 30, dy: 16, role: 'switched' },
        { id: '1', label: '1 · IN', dx: 82, dy: 16, role: 'phase' },
        { id: 'A2', label: 'A2', dx: 30, dy: 142, role: 'neutral' },
        { id: '2', label: '2 · OUT', dx: 82, dy: 142, role: 'switched' },
      ],
    }
    const bellBtn: BoardComponentDef = {
      id: 'btn1',
      kind: 'switch-bell',
      tag: 'PB1',
      labelEn: 'Bell Push',
      labelId: 'Tombol Bel',
      coachEn: '',
      coachId: '',
      x: 420,
      y: 350,
      width: 108,
      height: 134,
      pins: [
        { id: 'COM', label: 'COM', dx: 30, dy: 16, role: 'common' },
        { id: 'L1', label: 'OUT', dx: 78, dy: 16, role: 'switched' },
      ],
    }

    const impulseWires = toWires([
      { fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'rcbo1', toPinId: 'LIN', wireType: 'L1' },
      { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'rcbo1', toPinId: 'NIN', wireType: 'N' },
      { fromComponentId: 'rcbo1', fromPinId: 'LOUT', toComponentId: 'btn1', toPinId: 'COM', wireType: 'L1' },
      { fromComponentId: 'btn1', fromPinId: 'L1', toComponentId: 'imp1', toPinId: 'A1', wireType: 'L1' },
      { fromComponentId: 'rcbo1', fromPinId: 'NOUT', toComponentId: 'imp1', toPinId: 'A2', wireType: 'N' },
      { fromComponentId: 'rcbo1', fromPinId: 'LOUT', toComponentId: 'imp1', toPinId: '1', wireType: 'L1' },
      { fromComponentId: 'imp1', fromPinId: '2', toComponentId: 'cf1', toPinId: 'L', wireType: 'L1' },
      { fromComponentId: 'rcbo1', fromPinId: 'NOUT', toComponentId: 'cf1', toPinId: 'N', wireType: 'N' },
      { fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'cf1', toPinId: 'PE', wireType: 'PE' },
    ])

    // Holding bell push energizes impulse coil A1-A2
    const resPulse = solveCircuit([pln, rcbo, impulse, bellBtn, fan], impulseWires, true, { btn1: true })
    expect(resPulse.impulseCoilEnergizedIds).toEqual(['imp1'])
    expect(resPulse.energizedLampIds).toEqual([])

    // Once latched via impulseStates, fan runs cleanly even after bell push is released
    const resLatched = solveCircuit([pln, rcbo, impulse, bellBtn, fan], impulseWires, true, { btn1: false }, false, false, true, {
      impulseStates: { imp1: true },
    })
    expect(resLatched.elcbTripped).toBe(false)
    expect(resLatched.energizedLampIds).toEqual(['cf1'])
    expect(resLatched.loadWatts).toBe(60)

    // Neutral bypassing RCBO (cf1:N -> pln:N directly) trips RCBO 30mA residual detector
    const bypassWires = toWires(
      impulseWires.map((w) =>
        w.toComponentId === 'cf1' && w.toPinId === 'N'
          ? { fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'cf1', toPinId: 'N', wireType: 'N' as const }
          : {
              fromComponentId: w.fromComponentId,
              fromPinId: w.fromPinId,
              toComponentId: w.toComponentId,
              toPinId: w.toPinId,
              wireType: w.wireType,
            },
      ),
    )
    const resLeak = solveCircuit([pln, rcbo, impulse, bellBtn, fan], bypassWires, true, { btn1: false }, false, false, true, {
      impulseStates: { imp1: true },
    })
    expect(resLeak.elcbTripped).toBe(true)
    expect(resLeak.energizedLampIds).toEqual([])
  })

  it('runs authentic 3-phase 400V R-S-T motor without Neutral pin and tracks distinct L1/L2/L3 phase reachability', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const motor = dolLayout.components.find((c) => c.id === 'motor1')
    expect(motor?.pins.map((p) => p.id)).toEqual(['U1', 'V1', 'W1', 'PE'])
    expect(motor?.pins.some((p) => p.id === 'N')).toBe(false)

    const wires = toWires(dolLayout.presets.correct)
    const res = solveCircuit(
      dolLayout.components,
      wires,
      true,
      { 'pb-stop': false, 'pb-start': true },
      false,
    )

    expect(res.shortCircuit).toBe(false)
    expect(res.motorRunning).toBe(true)
    expect(res.motorDirection).toBe('cw')
    expect(res.motorPhaseLoss).toBe(false)
    expect(res.phaseL1Nodes).toContain('motor1:U1')
    expect(res.phaseL2Nodes).toContain('motor1:V1')
    expect(res.phaseL3Nodes).toContain('motor1:W1')
    expect(res.isSafePass).toBe(true)
  })

  it('detects SINGLE_PHASING_FAULT when one of the 3 stator phases (W1) is disconnected', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const missingW1Wires = toWires(
      dolLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'motor1' && w.toPinId === 'W1'),
      ),
    )
    const res = solveCircuit(
      dolLayout.components,
      missingW1Wires,
      true,
      { 'pb-stop': false, 'pb-start': true },
      false,
    )

    expect(res.shortCircuit).toBe(false)
    expect(res.motorRunning).toBe(false)
    expect(res.motorPhaseLoss).toBe(true)
    expect(res.motorDirection).toBe('off')
    const spFault = res.violations.find((v) => v.code === 'SINGLE_PHASING_FAULT')
    expect(spFault).toBeDefined()
    expect(spFault?.severity).toBe('error')
    expect(spFault?.affectedPins).toContain('motor1:W1')
    expect(res.isSafePass).toBe(false)
  })

  it('enforces 21-22 NC electrical cross-interlock on Fwd-Rev and trips 400V phase-to-phase short if interlock is omitted', () => {
    const fwdRevLayout = LIGHTING_LAYOUTS['motor-fwd-rev']
    const interlockedWires = toWires(fwdRevLayout.presets.correct)
    const noInterlockWires = toWires(fwdRevLayout.presets['neutral-switch'])

    // 1. With 21-22 NC cross-interlock: KM1 is latched CW -> pressing S2 REV is BLOCKED safely!
    const pressedRevWhileKm1Latched = solveCircuit(
      fwdRevLayout.components,
      interlockedWires,
      true,
      { 'pb-stop': false, 'pb-start': false, 'pb-rev': true },
      false,
      false,
      true,
      { prevLatchedContactorIds: ['km1'] },
    )
    expect(pressedRevWhileKm1Latched.shortCircuit).toBe(false)
    expect(pressedRevWhileKm1Latched.latchedContactorIds).toEqual(['km1'])
    expect(pressedRevWhileKm1Latched.motorRunning).toBe(true)
    expect(pressedRevWhileKm1Latched.motorDirection).toBe('cw')
    expect(pressedRevWhileKm1Latched.isSafePass).toBe(true)

    // 2. Without 21-22 NC cross-interlock: flags MISSING_INTERLOCK even when only KM1 runs
    const unInterlockedSingle = solveCircuit(
      fwdRevLayout.components,
      noInterlockWires,
      true,
      { 'pb-stop': false, 'pb-start': true, 'pb-rev': false },
      false,
    )
    expect(
      unInterlockedSingle.violations.some((v) => v.code === 'MISSING_INTERLOCK'),
    ).toBe(true)
    expect(unInterlockedSingle.isSafePass).toBe(false)

    // 3. Without 21-22 NC cross-interlock: pressing BOTH FWD + REV simultaneously causes real 400V L1 <-> L3 SHORT CIRCUIT!
    const bothClosedExplosion = solveCircuit(
      fwdRevLayout.components,
      noInterlockWires,
      true,
      { 'pb-stop': false, 'pb-start': true, 'pb-rev': true },
      false,
    )
    expect(bothClosedExplosion.shortCircuit).toBe(true)
    expect(bothClosedExplosion.mcbTripped).toBe(true)
    expect(bothClosedExplosion.motorRunning).toBe(false)
    const scFault = bothClosedExplosion.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    expect(scFault?.titleEn).toContain('400V Phase-to-Phase Short Circuit')
  })

  it('trips MCB 3P instantaneously on 400V Phase-to-Phase short preset', () => {
    const dolLayout = LIGHTING_LAYOUTS['motor-dol']
    const shortWires = toWires(dolLayout.presets.short)
    const res = solveCircuit(dolLayout.components, shortWires, true, {})

    expect(res.shortCircuit).toBe(true)
    expect(res.mcbTripped).toBe(true)
    expect(res.trippedMcbIds).toEqual(['mcb1'])
    const sc = res.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    expect(sc?.titleEn).toContain('400V Phase-to-Phase Short Circuit (L1 ↔ L2)')
  })
})





