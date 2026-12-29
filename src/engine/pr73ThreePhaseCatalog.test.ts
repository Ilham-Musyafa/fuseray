import { describe, expect, it } from 'vitest'
import { instantiateCatalogComponent } from '../data/lightingCatalog'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from './circuitSolver'
import type { WireConnection } from '../types/circuit'

describe('PR #73 — 3-Phase Industrial Catalog & Basic Contact Physics', () => {
  it('TOR 97–98 NO energizes Amber Trip Pilot Lamp & Buzzer when TOR trips', () => {
    const base = LIGHTING_LAYOUTS['lighting-single']
    const pln = base.components.find((c) => c.id === 'pln')!
    const mcb = base.components.find((c) => c.id === 'mcb1')!
    const tor = instantiateCatalogComponent('ctrl-tor', 1)!
    const pilotTrip = instantiateCatalogComponent('ind-pilot-trip', 1)!
    const buzzer = instantiateCatalogComponent('ind-buzzer-panel', 1)!

    expect(tor.pins.map((p) => p.id)).toEqual(['95', '96', '97', '98'])

    const comps = [pln, mcb, tor, pilotTrip, buzzer]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: tor.id, toPinId: '97', wireType: 'L1' },
      { id: 'w3', fromComponentId: tor.id, fromPinId: '98', toComponentId: pilotTrip.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w4', fromComponentId: tor.id, fromPinId: '98', toComponentId: buzzer.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w5', fromComponentId: pilotTrip.id, fromPinId: 'X2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: buzzer.id, fromPinId: 'X2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
    ]

    // Normal state (torTripped = false): 97-98 NO is open -> Trip lamp & buzzer OFF
    const normal = solveCircuit(comps, wires, true, {}, false)
    expect(normal.energizedLampIds).not.toContain(pilotTrip.id)
    expect(normal.energizedLampIds).not.toContain(buzzer.id)

    // Tripped state (torTripped = true): 97-98 NO closes -> Trip lamp & buzzer ON!
    const tripped = solveCircuit(comps, wires, true, {}, true)
    expect(tripped.energizedLampIds).toContain(pilotTrip.id)
    expect(tripped.energizedLampIds).toContain(buzzer.id)
  })

  it('Emergency Stop (NC 1–2) cuts control power when pressed/latched', () => {
    const base = LIGHTING_LAYOUTS['lighting-single']
    const pln = base.components.find((c) => c.id === 'pln')!
    const mcb = base.components.find((c) => c.id === 'mcb1')!
    const estop = instantiateCatalogComponent('ctrl-estop', 1)!
    const pilotRun = instantiateCatalogComponent('ind-pilot-run', 1)!

    const comps = [pln, mcb, estop, pilotRun]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: estop.id, toPinId: '1', wireType: 'L1' },
      { id: 'w3', fromComponentId: estop.id, fromPinId: '2', toComponentId: pilotRun.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w4', fromComponentId: pilotRun.id, fromPinId: 'X2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
    ]

    const released = solveCircuit(comps, wires, true, { [estop.id]: false })
    expect(released.energizedLampIds).toContain(pilotRun.id)

    const pressed = solveCircuit(comps, wires, true, { [estop.id]: true })
    expect(pressed.energizedLampIds).not.toContain(pilotRun.id)
  })

  it('Selector Switch (MAN–0–AUTO) routes COM cleanly between MAN, OFF (0), and AUTO', () => {
    const base = LIGHTING_LAYOUTS['lighting-single']
    const pln = base.components.find((c) => c.id === 'pln')!
    const mcb = base.components.find((c) => c.id === 'mcb1')!
    const sel = instantiateCatalogComponent('ctrl-selector-moa', 1)!
    const lampMan = instantiateCatalogComponent('ind-pilot-run', 1)!
    const lampAuto = instantiateCatalogComponent('ind-pilot-stop', 2)!

    const comps = [pln, mcb, sel, lampMan, lampAuto]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: sel.id, toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: sel.id, fromPinId: 'MAN', toComponentId: lampMan.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w4', fromComponentId: sel.id, fromPinId: 'AUTO', toComponentId: lampAuto.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w5', fromComponentId: lampMan.id, fromPinId: 'X2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: lampAuto.id, fromPinId: 'X2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
    ]

    const pos0 = solveCircuit(comps, wires, true, {})
    expect(pos0.energizedLampIds).toEqual([])

    const posMan = solveCircuit(comps, wires, true, { [`${sel.id}:MAN`]: true })
    expect(posMan.energizedLampIds).toEqual([lampMan.id])

    const posAuto = solveCircuit(comps, wires, true, { [`${sel.id}:AUTO`]: true })
    expect(posAuto.energizedLampIds).toEqual([lampAuto.id])
  })

  it('instantiates 6-Terminal Star-Delta Motor with U1-V1-W1, W2-U2-V2, and PE pins', () => {
    const motorYd = instantiateCatalogComponent('load-motor-3p-yd', 1)!
    expect(motorYd.kind).toBe('motor3p-yd')
    expect(motorYd.pins.map((p) => p.id)).toEqual(['U1', 'V1', 'W1', 'PE', 'W2', 'U2', 'V2'])
  })
})
