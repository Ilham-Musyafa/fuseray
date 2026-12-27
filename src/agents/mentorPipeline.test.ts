import { afterEach, describe, expect, it, vi } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import { runMentorPipeline } from './mentorPipeline'

function toWires(items: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return items.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('FuseRay 3-Agent AI Mentor Pipeline', () => {
  const singleLayout = LIGHTING_LAYOUTS['lighting-single']

  afterEach(() => {
    vi.restoreAllMocks()
  })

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

  it('keeps Inspector summary aligned with WARNING score when an unwired component exists in Sandbox', async () => {
    const sandboxLayout = LIGHTING_LAYOUTS['lighting-sandbox']
    const wires = toWires(sandboxLayout.presets.correct)
    const componentsWithFloating = [
      ...sandboxLayout.components,
      {
        id: 'lamp-extra',
        kind: 'lamp-downlight' as const,
        tag: 'H2',
        labelEn: 'Unwired Downlight',
        labelId: 'Downlight Belum Terpasang',
        x: 740,
        y: 80,
        width: 112,
        height: 122,
        pins: [
          { id: 'L', label: 'L', dx: 34, dy: 108, role: 'switched' as const },
          { id: 'N', label: 'N', dx: 78, dy: 108, role: 'neutral' as const },
        ],
        coachEn: 'Test floating downlight',
        coachId: 'Uji downlight mengambang',
      },
    ]
    const sim = solveCircuit(componentsWithFloating, wires, true, { sw1: true })
    const result = await runMentorPipeline({
      exerciseId: 'lighting-sandbox',
      locale: 'en',
      components: componentsWithFloating,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })

    expect(result.inspector.riskLevel).toBe('WARNING')
    expect(result.inspector.complianceScore).toBe(90)
    expect(result.inspector.floatingComponentIds).toEqual(['lamp-extra'])
    expect(result.inspector.summaryEn).toContain('WARNING:')
    expect(result.inspector.summaryEn).not.toContain('SAFE: 100%')
    expect(result.inspector.summaryId).toContain('PERINGATAN:')
  })

  it('generates dedicated troubleshooting guidance for MCB_OVERLOAD_TRIP and ELCB ΣI ≠ 0 auto-trip', async () => {
    const elcbLayout = LIGHTING_LAYOUTS['lighting-elcb']
    // Bypass ELCB N·OUT by wiring lamp1:N directly to pln:N
    const bypassWires = toWires(
      elcbLayout.presets.correct.map((w) =>
        w.fromComponentId === 'elcb1' &&
        w.fromPinId === 'NOUT' &&
        w.toComponentId === 'lamp1'
          ? { ...w, fromComponentId: 'pln', fromPinId: 'N' }
          : w,
      ),
    )
    const sim = solveCircuit(elcbLayout.components, bypassWires, true, { sw1: true })
    const result = await runMentorPipeline({
      exerciseId: 'lighting-elcb',
      locale: 'en',
      components: elcbLayout.components,
      wires: bypassWires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })

    expect(sim.elcbTripped).toBe(true)
    expect(result.inspector.riskLevel).toBe('CRITICAL')
    expect(result.troubleshooter.steps.some((s) => s.id === 'fix-elcb-balance')).toBe(
      true,
    )
  })

  it('sends full component manifest to /api/adaption-troubleshoot, accepts gemini-live, and strips hallucinated pins', async () => {
    const wires = toWires(singleLayout.presets.short)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    let sentBody: Record<string, unknown> | null = null
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (_url: string, init?: { body?: string }) => {
        sentBody = JSON.parse(init?.body ?? '{}') as Record<string, unknown>
        return {
          ok: true,
          json: async () => ({
            provider: 'gemini-live',
            rootCauseEn: 'Direct phase-to-neutral short on MCB output.',
            rootCauseId: 'Korsleting langsung fasa-ke-netral pada output MCB.',
            steps: [
              {
                id: 'g1',
                actionEn: 'Disconnect the shorting wire.',
                actionId: 'Lepas kabel korslet.',
                focusPins: ['mcb1:OUT', 'fake_part:X99'],
              },
            ],
          }),
        }
      }),
    )

    const result = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'en',
      skillTier: 'beginner',
      supplyVoltage: 120,
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: true,
    })

    expect(sentBody).not.toBeNull()
    expect((sentBody as unknown as { skillTier: string }).skillTier).toBe('beginner')
    expect((sentBody as unknown as { supplyVoltage: number }).supplyVoltage).toBe(120)
    expect(Array.isArray((sentBody as unknown as { components: unknown[] }).components)).toBe(true)
    expect(result.troubleshooter.provider).toBe('gemini-live')
    expect(result.troubleshooter.steps[0].focusPins).toEqual(['mcb1:OUT'])
  })

  it('recommends lighting-elcb after lighting-dual-group and lighting-ldr after lighting-elcb', async () => {
    const dualLayout = LIGHTING_LAYOUTS['lighting-dual-group']
    const dualWires = toWires(dualLayout.presets.correct)
    const dualSim = solveCircuit(dualLayout.components, dualWires, true, { sw1: true })
    const resDual = await runMentorPipeline({
      exerciseId: 'lighting-dual-group',
      locale: 'en',
      components: dualLayout.components,
      wires: dualWires,
      mcbClosed: true,
      sim: dualSim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(resDual.coach.nextExerciseId).toBe('lighting-elcb')

    const elcbLayout = LIGHTING_LAYOUTS['lighting-elcb']
    const elcbWires = toWires(elcbLayout.presets.correct)
    const elcbSim = solveCircuit(elcbLayout.components, elcbWires, true, { sw1: true })
    const resElcb = await runMentorPipeline({
      exerciseId: 'lighting-elcb',
      locale: 'en',
      components: elcbLayout.components,
      wires: elcbWires,
      mcbClosed: true,
      sim: elcbSim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(resElcb.coach.nextExerciseId).toBe('lighting-ldr')
  })

  it('converts live sim.diagnostics (OPEN_NEUTRAL) into pin-accurate repair steps and uses Red L1 default wording', async () => {
    const emptySim = solveCircuit(singleLayout.components, [], false, {})
    const emptyRes = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'id',
      components: singleLayout.components,
      wires: [],
      mcbClosed: false,
      sim: emptySim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(emptyRes.troubleshooter.steps[0].actionId).toContain('Merah')

    const openNeutralWires = toWires(
      singleLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'lamp1' && w.toPinId === 'N'),
      ),
    )
    const sim = solveCircuit(singleLayout.components, openNeutralWires, true, {
      sw1: true,
    })
    const res = await runMentorPipeline({
      exerciseId: 'lighting-single',
      locale: 'id',
      components: singleLayout.components,
      wires: openNeutralWires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })

    expect(sim.diagnostics.some((d) => d.code === 'OPEN_NEUTRAL')).toBe(true)
    const openNeutralStep = res.troubleshooter.steps.find((s) =>
      s.id.includes('open_neutral'),
    )
    expect(openNeutralStep).toBeDefined()
    expect(openNeutralStep?.focusPins).toContain('lamp1:N')
    expect(res.trace[1].status).toBe('warn')
  })

  it('injects active Beginner Lighting Scenario progress into Inspector and Coach reports', async () => {
    const sim = solveCircuit(singleLayout.components, [], false, {})
    const result = await runMentorPipeline({
      exerciseId: 'lighting-sandbox',
      locale: 'id',
      components: singleLayout.components,
      wires: [],
      mcbClosed: false,
      sim,
      selectedComponentId: null,
      activeScenario: {
        id: 'scn-4-two-rooms',
        number: 4,
        titleId: 'Rumah 2 Kamar (1 Saklar + 1 Stop Kontak per Kamar)',
        titleEn: '2-Room House (1 Switch + 1 Socket per Room)',
        briefId: 'Rangkai 2 kamar terpisah.',
        briefEn: 'Wire 2 separate rooms.',
        hintId: 'Paralelkan suplai untuk Kamar 1 dan Kamar 2.',
        hintEn: 'Wire Room 1 and Room 2 in parallel.',
        passed: false,
        passedCount: 1,
        totalCount: 5,
        remainingChecksId: ['Lampu Kamar 1 menyala saat Saklar 1 ON'],
        remainingChecksEn: ['Room 1 lamp lights up when Switch 1 is ON'],
      },
      useLiveAdaption: false,
    })

    expect(result.inspector.summaryId).toContain('Soal #4')
    expect(result.inspector.summaryId).toContain('1/5')
    expect(result.coach.tipId).toContain('Soal Aktif #4')
    expect(result.trace[0].inputSummary).toContain('scenario #4')
  })
})


