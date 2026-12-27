import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type { WireConnection } from '../types/circuit'
import { solveCircuit } from './circuitSolver'

function toWires(
  items: Omit<WireConnection, 'id'>[],
): WireConnection[] {
  return items.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('three-phase 400V safety', () => {
  it('detects a 400V R-S-T phase-to-phase short circuit and trips the 3P MCB', () => {
    const layout = LIGHTING_LAYOUTS['motor-dol']
    const res = solveCircuit(layout.components, toWires(layout.presets.short), true, {})

    expect(res.shortCircuit).toBe(true)
    expect(res.mcbTripped).toBe(true)
    expect(res.trippedMcbIds).toEqual(['mcb1'])
    expect(res.isSafePass).toBe(false)
    const sc = res.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    expect(sc?.titleEn).toContain('400V Phase-to-Phase Short Circuit')
  })

  it('blocks REV with the 21-22 NC cross-interlock while KM1 is latched', () => {
    const layout = LIGHTING_LAYOUTS['motor-fwd-rev']
    const res = solveCircuit(
      layout.components,
      toWires(layout.presets.correct),
      true,
      { 'pb-stop': false, 'pb-start': false, 'pb-rev': true },
      false,
      false,
      true,
      { prevLatchedContactorIds: ['km1'] },
    )

    expect(res.shortCircuit).toBe(false)
    expect(res.latchedContactorIds).toEqual(['km1'])
    expect(res.motorRunning).toBe(true)
    expect(res.motorDirection).toBe('cw')
    expect(res.isSafePass).toBe(true)
  })

  it('shorts L1 and L3 when FWD and REV close together without the interlock', () => {
    const layout = LIGHTING_LAYOUTS['motor-fwd-rev']
    const wires = toWires(layout.presets['neutral-switch'])

    const single = solveCircuit(layout.components, wires, true, {
      'pb-stop': false,
      'pb-start': true,
      'pb-rev': false,
    })
    expect(single.violations.some((v) => v.code === 'MISSING_INTERLOCK')).toBe(true)
    expect(single.isSafePass).toBe(false)

    const both = solveCircuit(layout.components, wires, true, {
      'pb-stop': false,
      'pb-start': true,
      'pb-rev': true,
    })
    expect(both.shortCircuit).toBe(true)
    expect(both.mcbTripped).toBe(true)
    expect(both.motorRunning).toBe(false)
  })

  it('stalls the motor and flags SINGLE_PHASING_FAULT when phase W1 is missing', () => {
    const layout = LIGHTING_LAYOUTS['motor-dol']
    const wires = toWires(
      layout.presets.correct.filter(
        (w) => !(w.toComponentId === 'motor1' && w.toPinId === 'W1'),
      ),
    )
    const res = solveCircuit(layout.components, wires, true, {
      'pb-stop': false,
      'pb-start': true,
    })

    expect(res.shortCircuit).toBe(false)
    expect(res.motorRunning).toBe(false)
    expect(res.motorPhaseLoss).toBe(true)
    expect(res.motorDirection).toBe('off')
    const fault = res.violations.find((v) => v.code === 'SINGLE_PHASING_FAULT')
    expect(fault?.severity).toBe('error')
    expect(fault?.affectedPins).toContain('motor1:W1')
    expect(res.isSafePass).toBe(false)
  })

  it('balances R/S/T branch loads cleanly on motor-phb-3p (0% imbalance, SAFE)', () => {
    const layout = LIGHTING_LAYOUTS['motor-phb-3p']
    const res = solveCircuit(layout.components, toWires(layout.presets.correct), true, {})

    expect(res.shortCircuit).toBe(false)
    expect(res.isSafePass).toBe(true)
    expect(res.phaseLoads).toEqual({ L1: 60, L2: 60, L3: 60 })
    expect(res.phaseImbalancePct).toBe(0)
    expect(res.violations).toHaveLength(0)
  })

  it('flags PHASE_IMBALANCE_WARNING when motor-phb-3p stacks all loads onto Phase R', () => {
    const layout = LIGHTING_LAYOUTS['motor-phb-3p']
    const res = solveCircuit(
      layout.components,
      toWires(layout.presets['neutral-switch']),
      true,
      {},
    )

    expect(res.shortCircuit).toBe(false)
    expect(res.phaseLoads).toEqual({ L1: 180, L2: 0, L3: 0 })
    expect(res.phaseImbalancePct).toBe(200)
    expect(
      res.violations.some((v) => v.code === 'PHASE_IMBALANCE_WARNING'),
    ).toBe(true)
    expect(res.isSafePass).toBe(false)
  })

  it('trips MCB 3P on 400V phase-to-phase short in motor-phb-3p', () => {
    const layout = LIGHTING_LAYOUTS['motor-phb-3p']
    const res = solveCircuit(layout.components, toWires(layout.presets.short), true, {})

    expect(res.shortCircuit).toBe(true)
    expect(res.mcbTripped).toBe(true)
    expect(res.isSafePass).toBe(false)
  })
})
