import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from './lightingExercises'
import {
  LIGHTING_HARDWARE_CATALOG,
  instantiateCatalogComponent,
  swapComponentWithCatalog,
} from './lightingCatalog'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'

describe('Master Lighting Hardware Catalog & New Switch Physics', () => {
  it('contains all 17 residential switch types plus protection, T-Dos, and loads', () => {
    const mech = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'switches-mech')
    const smart = LIGHTING_HARDWARE_CATALOG.filter((i) => i.category === 'switches-smart')
    expect(mech.length).toBe(9)
    expect(smart.length).toBe(8)
    expect(LIGHTING_HARDWARE_CATALOG.length).toBe(26)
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
})

