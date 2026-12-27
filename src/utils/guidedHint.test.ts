import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type { WireConnection } from '../types/circuit'
import { describePinRole, getNextGuidedStep } from './guidedHint'

describe('getNextGuidedStep beginner wiring guide', () => {
  const layout = LIGHTING_LAYOUTS['lighting-single']

  it('points to step 1 when board is empty', () => {
    const step = getNextGuidedStep(layout.components, [], layout.presets.correct)
    expect(step.isComplete).toBe(false)
    expect(step.stepNumber).toBe(1)
    expect(step.completedSteps).toBe(0)
    expect(step.totalSteps).toBe(layout.presets.correct.length)
    expect(step.fromPinKey).toBe('pln:L')
    expect(step.toPinKey).toBe('mcb1:IN')
    expect(step.wireType).toBe('L1')
  })

  it('advances step regardless of wire endpoint order', () => {
    const reversedFirstWire: WireConnection = {
      id: 'w1',
      fromComponentId: 'mcb1',
      fromPinId: 'IN',
      toComponentId: 'pln',
      toPinId: 'L',
      wireType: 'L1',
    }
    const step = getNextGuidedStep(
      layout.components,
      [reversedFirstWire],
      layout.presets.correct,
    )
    expect(step.completedSteps).toBe(1)
    expect(step.stepNumber).toBe(2)
    expect(step.fromPinKey).toBe('mcb1:OUT')
  })

  it('marks complete when all preset wires are present', () => {
    const allWires: WireConnection[] = layout.presets.correct.map((w, i) => ({
      ...w,
      id: `w-${i}`,
    }))
    const step = getNextGuidedStep(layout.components, allWires, layout.presets.correct)
    expect(step.isComplete).toBe(true)
    expect(step.nextWire).toBeNull()
    expect(step.completedSteps).toBe(step.totalSteps)
  })

  it('labels 3-phase DOL starter stages & tips clearly for beginners', () => {
    const dol = LIGHTING_LAYOUTS['motor-dol']
    const powerStep = getNextGuidedStep(dol.components, [], dol.presets.correct)
    expect(powerStep.stageEn).toBe('400V 3Φ POWER')
    expect(powerStep.stageId).toBe('DAYA 3Φ 400V')
    expect(powerStep.tipId).toBeTruthy()

    const firstThirteenWires: WireConnection[] = dol.presets.correct
      .slice(0, 13)
      .map((w, i) => ({ ...w, id: `dol-${i}` }))
    const latchStep = getNextGuidedStep(
      dol.components,
      firstThirteenWires,
      dol.presets.correct,
    )
    expect(latchStep.stageEn).toBe('SELF-HOLDING 13–14')
    expect(latchStep.stageId).toBe('PENGUNCI 13–14')
  })

  it('describes 3-phase starter contactor terminals (A1, 13, 21) in beginner language', () => {
    const dol = LIGHTING_LAYOUTS['motor-dol']
    const km1 = dol.components.find((c) => c.id === 'km1')!
    const pin13 = km1.pins.find((p) => p.id === '13')!
    const pin21 = km1.pins.find((p) => p.id === '21')!
    expect(describePinRole(km1, pin13, 'id', 230, true)).toContain('Pengunci')
    expect(describePinRole(km1, pin21, 'en', 230, true)).toContain('Interlock')
  })
})
