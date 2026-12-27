import { describe, expect, it } from 'vitest'
import circuitBank from '../../public/fuseray-lighting-bank.json'
import { LIGHTING_LAYOUTS } from './lightingExercises'
import {
  LIGHTING_HARDWARE_CATALOG,
  instantiateCatalogComponent,
  swapComponentWithCatalog,
} from './lightingCatalog'
import { solveCircuit } from '../engine/circuitSolver'
import type { ExerciseId, WireConnection } from '../types/circuit'

describe('Master Lighting Hardware Catalog & New Switch Physics', () => {
  it('contains all 17 residential switch types, 16 loads/sockets, and 13 protection/control items (46 total)', () => {
    const mech = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'switches-mech')
    const smart = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'switches-smart')
    const prot = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'protection-junction')
    const loads = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'loads-sockets')
    expect(mech.length).toBe(9)
    expect(smart.length).toBe(8)
    expect(prot.length).toBe(13)
    expect(loads.length).toBe(16)
    expect(LIGHTING_HARDWARE_CATALOG.length).toBe(46)
  })

  it('swaps an existing single-pole switch in-place to a PIR Motion Sensor cleanly', () => {
    const baseSw = LIGHTING_LAYOUTS['lighting-single'].components.find((c) => c.id === 'sw1')!
    const swapped = swapComponentWithCatalog(baseSw, 'sw-pir')
    expect(swapped).not.toBeNull()
    expect(swapped?.id).toBe('sw1')
    expect(swapped?.kind).toBe('switch-pir')
    expect(swapped?.x).toBe(baseSw.x)
    expect(swapped?.y).toBe(baseSw.y)
    expect(swapped?.pins.map((p) => p.id)).toEqual(['L', 'N', 'LOAD'])
  })

  it('simulates T-Dos Junction Box branching and 2-Pole DPST switch isolation deterministically', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const pln = layout.components.find((c) => c.id === 'pln')!
    const mcb = layout.components.find((c) => c.id === 'mcb1')!
    const lamp = layout.components.find((c) => c.id === 'lamp1')!
    const dpst = instantiateCatalogComponent('sw-dpst', 1)!
    const tdos = instantiateCatalogComponent('dist-tdos', 2)!

    const components = [pln, mcb, dpst, tdos, lamp]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: dpst.id, toPinId: 'LIN', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'pln', fromPinId: 'N', toComponentId: dpst.id, toPinId: 'NIN', wireType: 'N' },
      { id: 'w4', fromComponentId: dpst.id, fromPinId: 'LOUT', toComponentId: tdos.id, toPinId: 'L1', wireType: 'L1' },
      { id: 'w5', fromComponentId: tdos.id, fromPinId: 'L2', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w6', fromComponentId: dpst.id, fromPinId: 'NOUT', toComponentId: tdos.id, toPinId: 'N1', wireType: 'N' },
      { id: 'w7', fromComponentId: tdos.id, fromPinId: 'N2', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
    ]

    const offRes = solveCircuit(components, wires, true, { [dpst.id]: false })
    expect(offRes.energizedLampIds).toEqual([])

    const onRes = solveCircuit(components, wires, true, { [dpst.id]: true })
    expect(onRes.shortCircuit).toBe(false)
    expect(onRes.energizedLampIds).toEqual(['lamp1'])
  })

  it('requires Neutral (N) wired on Smart Wi-Fi Switch before closing L -> LOAD', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const pln = layout.components.find((c) => c.id === 'pln')!
    const mcb = layout.components.find((c) => c.id === 'mcb1')!
    const lamp = layout.components.find((c) => c.id === 'lamp1')!
    const smart = instantiateCatalogComponent('sw-smart', 3)!
    const components = [pln, mcb, smart, lamp]

    const withoutNeutral: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: smart.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: smart.id, fromPinId: 'LOAD', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
    ]
    const noNeutralRes = solveCircuit(components, withoutNeutral, true, { [smart.id]: true })
    expect(noNeutralRes.energizedLampIds).toEqual([])

    const withNeutral: WireConnection[] = [
      ...withoutNeutral,
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'N', toComponentId: smart.id, toPinId: 'N', wireType: 'N' },
    ]
    const poweredRes = solveCircuit(components, withNeutral, true, { [smart.id]: true })
    expect(poweredRes.shortCircuit).toBe(false)
    expect(poweredRes.energizedLampIds).toEqual(['lamp1'])
  })

  it('calculates chosen lamp wattage (100W Floodlight) and flags missing PE on metal outdoor lamps', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const pln = layout.components.find((c) => c.id === 'pln')!
    const mcb = layout.components.find((c) => c.id === 'mcb1')!
    const flood = instantiateCatalogComponent('load-floodlight', 4, undefined, 100)!
    const components = [pln, mcb, flood]

    const withoutPe: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: flood.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'pln', fromPinId: 'N', toComponentId: flood.id, toPinId: 'N', wireType: 'N' },
    ]
    const ungrounded = solveCircuit(components, withoutPe, true, {})
    expect(ungrounded.energizedLampIds).toEqual([flood.id])
    expect(ungrounded.loadWatts).toBe(100)
    expect(ungrounded.loadAmps).toBe(0.43)
    expect(ungrounded.violations.some((v) => v.code === 'MISSING_EARTH_PE')).toBe(true)

    const withPe: WireConnection[] = [
      ...withoutPe,
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: flood.id, toPinId: 'PE', wireType: 'PE' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
    ]
    const grounded = solveCircuit(components, withPe, true, {})
    expect(grounded.loadWatts).toBe(100)
    expect(grounded.violations).toHaveLength(0)
    expect(grounded.isSafePass).toBe(true)
  })

  it('keeps every downloadable fuseray-lighting-bank.json exercise 100/100 SAFE under current PE rules', () => {
    for (const ex of circuitBank.exercises) {
      const layout = LIGHTING_LAYOUTS[ex.id as ExerciseId]
      expect(layout).toBeDefined()
      const wires: WireConnection[] = ex.wires.map((w, idx) => ({
        id: `bank-${ex.id}-${idx}`,
        fromComponentId: w.fromComponentId,
        fromPinId: w.fromPinId,
        toComponentId: w.toComponentId,
        toPinId: w.toPinId,
        wireType: w.wireType as WireConnection['wireType'],
      }))
      const switchStates: Record<string, boolean> = {
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'sw-h1': false,
        'sw-h2': false,
        'sw-cross': false,
        'pb-start': true,
        'pb-stop': false,
      }
      const res = solveCircuit(layout.components, wires, ex.mcbClosed, switchStates)
      expect(res.violations, `Exercise ${ex.id} had violations`).toEqual([])
      expect(res.shortCircuit, `Exercise ${ex.id} should not short`).toBe(false)
      expect(res.isSafePass, `Exercise ${ex.id} should pass safe`).toBe(true)
    }
  })

  it('uses beginner-friendly IN / OUT terminal labels instead of COM across lighting switches while keeping COM pin IDs', () => {
    for (const item of LIGHTING_HARDWARE_CATALOG) {
      for (const pin of item.pins) {
        expect(pin.label).not.toBe('COM')
      }
    }
    const singleSw = LIGHTING_LAYOUTS['lighting-single'].components.find(
      (c) => c.id === 'sw1',
    )!
    expect(singleSw.pins.find((p) => p.id === 'COM')?.label).toBe('IN')
    expect(singleSw.pins.find((p) => p.id === 'L1')?.label).toBe('OUT')

    const hotelB = LIGHTING_LAYOUTS['lighting-hotel'].components.find(
      (c) => c.id === 'sw-h2',
    )!
    expect(hotelB.pins.find((p) => p.id === 'COM')?.label).toBe('OUT')
  })

  it('supports deleting Phase-only and Neutral-only wires cleanly with Undo support', async () => {
    const { useLabStore } = await import('../store/useLabStore')
    useLabStore.getState().setActiveExercise('lighting-single', 'lighting')
    useLabStore.getState().loadPreset('correct')

    const initialWires = useLabStore.getState().wires
    const initialPhase = initialWires.filter((w) => w.wireType === 'L1').length
    const initialNeutral = initialWires.filter((w) => w.wireType === 'N').length
    const initialPe = initialWires.filter((w) => w.wireType === 'PE').length
    expect(initialPhase).toBeGreaterThan(0)
    expect(initialNeutral).toBeGreaterThan(0)

    useLabStore.getState().clearWiresByGroup('phase')
    const afterPhase = useLabStore.getState().wires
    expect(afterPhase.filter((w) => w.wireType === 'L1').length).toBe(0)
    expect(afterPhase.filter((w) => w.wireType === 'N').length).toBe(initialNeutral)
    expect(afterPhase.filter((w) => w.wireType === 'PE').length).toBe(initialPe)

    useLabStore.getState().clearWiresByGroup('neutral')
    const afterNeutral = useLabStore.getState().wires
    expect(afterNeutral.filter((w) => w.wireType === 'N').length).toBe(0)
    expect(afterNeutral.filter((w) => w.wireType === 'PE').length).toBe(initialPe)

    useLabStore.getState().undo()
    expect(useLabStore.getState().wires.filter((w) => w.wireType === 'N').length).toBe(
      initialNeutral,
    )
  })
})



