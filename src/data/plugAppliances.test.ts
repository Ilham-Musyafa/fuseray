import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from './lightingExercises'
import { PLUG_APPLIANCES, getPlugApplianceSpec } from './plugAppliances'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'

function toWires(preset: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return preset.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('Interactive Plug-in Socket Appliances Physics', () => {
  it('defines 6 household appliances plus empty state with accurate Wattage and Class I PE flags', () => {
    expect(PLUG_APPLIANCES.length).toBe(7)
    expect(getPlugApplianceSpec('charger').watts).toBe(25)
    expect(getPlugApplianceSpec('fan').watts).toBe(55)
    expect(getPlugApplianceSpec('iron').requiresGround).toBe(true)
    expect(getPlugApplianceSpec('kettle').watts).toBe(2200)
  })

  it('adds plugged appliance Wattage & Amps to live circuit load when socket is energized', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const wires = toWires(layout.presets.correct)

    // With lamp OFF and Standing Fan (55W) plugged into sock1 -> 55W live
    const fanRes = solveCircuit(layout.components, wires, true, { sw1: false }, false, false, true, {
      socketAppliances: { sock1: 'fan' },
    })
    expect(fanRes.shortCircuit).toBe(false)
    expect(fanRes.mcbTripped).toBe(false)
    expect(fanRes.energizedSocketIds).toContain('sock1')
    expect(fanRes.loadWatts).toBe(55)

    // When MCB is OFF, plugged appliance draws 0W
    const offRes = solveCircuit(layout.components, wires, false, { sw1: false }, false, false, true, {
      socketAppliances: { sock1: 'fan' },
    })
    expect(offRes.loadWatts).toBe(0)
  })

  it('trips MCB C10 (10A / 2300W) on Overload when Kettle (2200W) + 200W Lamp run together', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const comps = layout.components.map((c) =>
      c.id === 'lamp1' ? { ...c, watts: 200 } : c,
    )
    const wires = toWires(layout.presets.correct)

    const overloadRes = solveCircuit(comps, wires, true, { sw1: true }, false, false, true, {
      socketAppliances: { sock1: 'kettle' },
    })
    expect(overloadRes.mcbTripped).toBe(true)
    expect(overloadRes.violations.some((v) => v.code === 'MCB_OVERLOAD_TRIP')).toBe(true)
  })

  it('escalates MISSING_EARTH_PE to error when Class I Electric Iron is plugged into ungrounded socket', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const wiresNoPe = toWires(
      layout.presets.correct.filter(
        (w) => !(w.toComponentId === 'sock1' && w.toPinId === 'PE'),
      ),
    )

    const ironNoPe = solveCircuit(layout.components, wiresNoPe, true, { sw1: false }, false, false, true, {
      socketAppliances: { sock1: 'iron' },
    })
    const peViolation = ironNoPe.violations.find(
      (v) => v.code === 'MISSING_EARTH_PE' && v.affectedPins.includes('sock1:PE'),
    )
    expect(peViolation).toBeDefined()
    expect(peViolation?.severity).toBe('error')
    expect(peViolation?.titleId).toContain('Setrika')
  })
})
