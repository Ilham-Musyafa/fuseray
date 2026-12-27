import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { EXERCISES } from '../i18n/translations'
import type { WireConnection } from '../types/circuit'
import { solveCircuit } from './circuitSolver'

function toWires(raw: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return raw.map((w, idx) => ({ ...w, id: `audit-w-${idx + 1}` }))
}

describe('All 11 FuseRay Exercises — End-to-End Preset & Safety Audit', () => {
  it('ensures every ready exercise has valid layouts and non-empty pins', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(11)
    for (const ex of EXERCISES) {
      if (!ex.ready) continue
      const layout = LIGHTING_LAYOUTS[ex.id]
      expect(layout, `Missing layout for ${ex.id}`).toBeDefined()
      expect(layout.components.length).toBeGreaterThanOrEqual(3)
      for (const comp of layout.components) {
        expect(comp.pins.length).toBeGreaterThan(0)
      }
    }
  })

  it('passes all 11 exercise "correct" presets cleanly with zero safety violations', () => {
    for (const ex of EXERCISES) {
      if (!ex.ready) continue
      const layout = LIGHTING_LAYOUTS[ex.id]
      const wires = toWires(layout.presets.correct)
      const isMotorStart = ex.id === 'motor-dol' || ex.id === 'motor-fwd-rev'

      const switchStates: Record<string, boolean> = {
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'sw-h1': true,
        'sw-h2': true,
        'sw-cross': false,
        'pb-start': isMotorStart,
        'pb-rev': false,
        'pb-stop': false,
      }

      const sim = solveCircuit(
        layout.components,
        wires,
        true,
        switchStates,
        false,
        false,
        true,
      )

      expect(
        sim.shortCircuit,
        `${ex.id} correct preset should not short-circuit`,
      ).toBe(false)
      expect(
        sim.mcbTripped,
        `${ex.id} correct preset should not trip MCB`,
      ).toBe(false)
      expect(
        sim.violations,
        `${ex.id} correct preset should have 0 violations`,
      ).toEqual([])
      expect(
        sim.isSafePass,
        `${ex.id} correct preset should achieve isSafePass=true`,
      ).toBe(true)
    }
  })

  it('triggers immediate short-circuit MCB trip on every exercise "short" preset', () => {
    for (const ex of EXERCISES) {
      if (!ex.ready) continue
      const layout = LIGHTING_LAYOUTS[ex.id]
      const wires = toWires(layout.presets.short)
      const sim = solveCircuit(
        layout.components,
        wires,
        true,
        { sw1: true, 'sw-ser:1': true, 'sw-ser:2': true, 'pb-start': true },
        false,
        false,
        true,
      )
      expect(
        sim.shortCircuit,
        `${ex.id} short preset must trigger shortCircuit`,
      ).toBe(true)
      expect(
        sim.mcbTripped,
        `${ex.id} short preset must trip MCB`,
      ).toBe(true)
    }
  })

  it('flags a real violation on every exercise 3rd fault preset (neutral-switch / fault)', () => {
    for (const ex of EXERCISES) {
      if (!ex.ready) continue
      const layout = LIGHTING_LAYOUTS[ex.id]
      const wires = toWires(layout.presets['neutral-switch'])
      if (wires.length === 0) continue

      const sim = solveCircuit(
        layout.components,
        wires,
        true,
        {
          sw1: true,
          'sw-ser:1': true,
          'sw-ser:2': true,
          'sw-h1': true,
          'sw-h2': true,
          'pb-start': ex.id === 'motor-dol' || ex.id === 'motor-fwd-rev',
          'pb-rev': ex.id === 'motor-fwd-rev',
        },
        false,
        false,
        true,
      )

      expect(
        sim.violations.length > 0 || !sim.isSafePass,
        `${ex.id} 3rd fault preset should flag violation or fail safe pass`,
      ).toBe(true)
    }
  })
})
