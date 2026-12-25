import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import { runMentorPipeline } from './mentorPipeline'

function toWires(items: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return items.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('FuseRay 3-Agent AI Mentor Pipeline', () => {
  const singleLayout = LIGHTING_LAYOUTS['lighting-single']

  it('returns SAFE 100/100 score and 3-stage trace for valid lighting circuit', async () => {
    const wires = toWires(singleLayout.presets.correct)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })
    const result = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'en',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })

    expect(result.inspector.riskLevel).toBe('SAFE')
    expect(result.inspector.complianceScore).toBe(100)
    expect(result.trace).toHaveLength(3)
    expect(result.coach.nextExerciseId).toBe('lighting-series')
  })

  it('produces pin-specific repair steps for short-circuit fault', async () => {
    const wires = toWires(singleLayout.presets.short)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })
    const result = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'id',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: 'mcb1',
      useLiveAdaption: false,
    })

    expect(result.inspector.riskLevel).toBe('CRITICAL')
    expect(result.inspector.complianceScore).toBeLessThan(60)
    expect(result.troubleshooter.steps.length).toBeGreaterThanOrEqual(2)
    expect(result.troubleshooter.steps[0].focusPins).toContain('mcb1:OUT')
    expect(result.trace[0].status).toBe('alert')
  })

  it('generates neutral-switch remediation steps and highlights switch & lamp pins', async () => {
    const wires = toWires(singleLayout.presets['neutral-switch'])
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })
    const result = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'en',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })

    expect(result.inspector.riskLevel).toBe('CRITICAL')
    const allFocusPins = result.troubleshooter.steps.flatMap((s) => s.focusPins)
    expect(allFocusPins).toContain('sw1:COM')
    expect(allFocusPins).toContain('lamp1:L')
    expect(allFocusPins).toContain('sock1:PE')
  })
})
