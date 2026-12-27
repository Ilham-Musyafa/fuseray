import { afterEach, describe, expect, it, vi } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import {
  askSocraticMentor,
  buildLocalSocraticReply,
  buildQuickPromptChips,
} from './socraticMentor'

function toWires(items: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return items.map((w, idx) => ({ ...w, id: `w-${idx + 1}` }))
}

describe('Circuit-Aware Socratic Mentor ("Ask AI Electrician")', () => {
  const singleLayout = LIGHTING_LAYOUTS['lighting-single']

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('detects open-neutral live back-feed and recommends probing with Testpen', () => {
    const openNeutralWires = toWires(
      singleLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'lamp1' && w.toPinId === 'N'),
      ),
    )
    const sim = solveCircuit(singleLayout.components, openNeutralWires, true, {
      sw1: true,
    })

    const reply = buildLocalSocraticReply({
      question: "Why isn't my lamp turning on?",
      history: [],
      exerciseId: 'lighting-single',
      locale: 'en',
      skillTier: 'beginner',
      supplyVoltage: 230,
      regionalLabel: 'IEC / PUIL (230V)',
      components: singleLayout.components,
      wires: openNeutralWires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: null,
      useLiveApi: false,
    })

    expect(reply.provider).toBe('socratic-local')
    expect(reply.focusPins).toContain('lamp1:N')
    expect(reply.suggestedTool).toBe('testpen')
    expect(reply.socraticQuestion.toLowerCase()).toContain('testpen')
  })

  it('explains Ground (PE) safety in Bahasa Indonesia and highlights ungrounded socket PE pin', () => {
    const noPeWires = toWires(
      singleLayout.presets.correct.filter(
        (w) => !(w.toComponentId === 'sock1' && w.toPinId === 'PE'),
      ),
    )
    const sim = solveCircuit(singleLayout.components, noPeWires, true, { sw1: true })

    const reply = buildLocalSocraticReply({
      question: 'Apa bahayanya jika kabel Ground PE tidak dipasang?',
      history: [],
      exerciseId: 'lighting-single',
      locale: 'id',
      skillTier: 'beginner',
      supplyVoltage: 230,
      regionalLabel: 'IEC / PUIL (230V)',
      components: singleLayout.components,
      wires: noPeWires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: 'sock1',
      useLiveApi: false,
    })

    expect(reply.answer).toContain('Ground (PE)')
    expect(reply.referencedRule).toContain('PUIL 2011')
    expect(reply.focusPins).toContain('sock1:PE')
  })

  it('dynamically builds context-aware quick-prompt chips for faulted vs selected hardware', () => {
    const shortWires = toWires(singleLayout.presets.short)
    const sim = solveCircuit(singleLayout.components, shortWires, true, { sw1: true })

    const chips = buildQuickPromptChips(
      singleLayout.components,
      sim,
      'mcb1',
      shortWires.length,
    )

    expect(chips.some((c) => c.id === 'chip-socratic-hint')).toBe(true)
    expect(chips.some((c) => c.id === 'chip-explain-selected')).toBe(true)
    expect(chips.find((c) => c.id === 'chip-explain-selected')?.labelEn).toContain('MCB C10')
  })

  it('uses live Gemini response from /api/mentor-chat and strips hallucinated focusPins', async () => {
    const wires = toWires(singleLayout.presets.correct)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        provider: 'gemini-live',
        answer: 'Your lighting circuit passes IEC 60364 cleanly.',
        socraticQuestion: 'What happens if you probe lamp1:L while sw1 is OFF?',
        focusPins: ['lamp1:L', 'ghost_hallucinated:99'],
        suggestedTool: 'testpen',
        referencedRule: 'IEC 60364-4-41',
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const reply = await askSocraticMentor({
      question: 'Audit my PUIL safety',
      history: [],
      exerciseId: 'lighting-single',
      locale: 'en',
      skillTier: 'student',
      supplyVoltage: 230,
      regionalLabel: 'IEC / PUIL (230V)',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: null,
      useLiveApi: true,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(reply.provider).toBe('gemini-live')
    expect(reply.focusPins).toEqual(['lamp1:L'])
    expect(reply.suggestedTool).toBe('testpen')
  })

  it('falls back cleanly to socratic-local when /api/mentor-chat returns { fallback: true }', async () => {
    const wires = toWires(singleLayout.presets.short)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ fallback: true, reason: 'No API key' }),
      }),
    )

    const reply = await askSocraticMentor({
      question: 'Why did my MCB trip?',
      history: [],
      exerciseId: 'lighting-single',
      locale: 'en',
      skillTier: 'beginner',
      supplyVoltage: 230,
      regionalLabel: 'IEC / PUIL (230V)',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: null,
      useLiveApi: true,
    })

    expect(reply.provider).toBe('socratic-local')
    expect(reply.answer.toLowerCase()).toContain('zero-resistance')
    expect(reply.referencedRule).toContain('Short-Circuit')
  })

  it('calculates MCB 10A Watt capacity (P = V × I) and surfaces MCB Watt & Scenario prompt chips', () => {
    const wires = toWires(singleLayout.presets.correct)
    const sim = solveCircuit(singleLayout.components, wires, true, { sw1: true })
    const activeScenario = {
      id: 'scn-4-two-rooms',
      number: 4,
      titleId: 'Rumah 2 Kamar',
      titleEn: '2-Room House',
      briefId: 'Pasang 2 kamar.',
      briefEn: 'Wire 2 rooms.',
      hintId: 'Pastikan paralel dan ada PE.',
      hintEn: 'Ensure parallel wiring and PE.',
      passed: false,
      passedCount: 2,
      totalCount: 5,
      remainingChecksId: ['Stop kontak Kamar 2 ber-grounding PE'],
      remainingChecksEn: ['Room 2 socket has PE ground'],
    }

    const chips = buildQuickPromptChips(
      singleLayout.components,
      sim,
      null,
      wires.length,
      activeScenario,
    )
    expect(chips.some((c) => c.id === 'chip-scenario-guide')).toBe(true)
    expect(chips.some((c) => c.id === 'chip-mcb-watt')).toBe(true)

    const wattReply = buildLocalSocraticReply({
      question: 'Hitung batas Watt MCB 10A di papan saya',
      history: [],
      exerciseId: 'lighting-single',
      locale: 'id',
      skillTier: 'beginner',
      supplyVoltage: 230,
      regionalLabel: 'PUIL (230V)',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: null,
      activeScenario,
      useLiveApi: false,
    })
    expect(wattReply.answer).toContain('2300W')
    expect(wattReply.focusPins).toContain('mcb1:IN')

    const scenarioReply = buildLocalSocraticReply({
      question: 'Bimbing saya menyelesaikan syarat berikutnya pada Soal #4',
      history: [],
      exerciseId: 'lighting-sandbox',
      locale: 'id',
      skillTier: 'beginner',
      supplyVoltage: 230,
      regionalLabel: 'PUIL (230V)',
      components: singleLayout.components,
      wires,
      mcbClosed: true,
      switchStates: { sw1: true },
      sim,
      selectedComponentId: null,
      activeScenario,
      useLiveApi: false,
    })
    expect(scenarioReply.answer).toContain('Soal #4')
    expect(scenarioReply.answer).toContain('Stop kontak Kamar 2 ber-grounding PE')
    expect(scenarioReply.referencedRule).toContain('Soal #4')
  })
})

