import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type { WireConnection } from '../types/circuit'
import { getNextGuidedStep } from './guidedHint'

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
})
