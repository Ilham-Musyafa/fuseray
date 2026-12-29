import { describe, expect, it } from 'vitest'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import { BEGINNER_SCENARIOS } from './beginnerScenarios'
import { LIGHTING_GLOSSARY, LIGHTING_ROADMAP_STEPS } from './lightingGuidebook'

describe('Beginner Lighting Scenarios, Guidebook & Live Diagnostics', () => {
  it('provides 13 complete beginner scenarios with valid non-overlapping hardware loadouts', () => {
    expect(BEGINNER_SCENARIOS).toHaveLength(13)
    expect(LIGHTING_ROADMAP_STEPS).toHaveLength(6)
    expect(LIGHTING_GLOSSARY.length).toBeGreaterThanOrEqual(20)

    for (const scn of BEGINNER_SCENARIOS) {
      const loadout = scn.buildLoadout()
      const comps = loadout.customComponents ?? []
      expect(comps.length).toBeGreaterThanOrEqual(4)
      expect(comps.some((c) => c.kind === 'supply')).toBe(true)
      expect(comps.some((c) => c.kind === 'mcb')).toBe(true)
      expect(loadout.wires).toHaveLength(0)
      expect(loadout.mcbClosed).toBe(false)

      // Initial unwired state should NOT pass
      const sim = solveCircuit(comps, [], false, {})
      const evalRes = scn.evaluate(comps, [], sim, false)
      expect(evalRes.passed).toBe(false)
    }
  })

  it('Scenario #4 (2-Bedroom Home: 1 Switch + 1 Socket per Room) passes when wired safely in parallel', () => {
    const scn4 = BEGINNER_SCENARIOS.find((s) => s.number === 4)!
    const comps = scn4.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw2', toPinId: 'COM', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sock2', toPinId: 'L', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w7', fromComponentId: 'sw2', fromPinId: 'L1', toComponentId: 'lamp2', toPinId: 'L', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w9', fromComponentId: 'lamp2', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w10', fromComponentId: 'sock1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w11', fromComponentId: 'sock2', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w12', fromComponentId: 'sock1', fromPinId: 'PE', toComponentId: 'supply', toPinId: 'PE', wireType: 'PE' },
      { id: 'w13', fromComponentId: 'sock2', fromPinId: 'PE', toComponentId: 'supply', toPinId: 'PE', wireType: 'PE' },
    ]
    const sim = solveCircuit(comps, wires, true, { sw1: true, sw2: true })
    const evalRes = scn4.evaluate(comps, wires, sim, true)
    expect(sim.isSafePass).toBe(true)
    expect(evalRes.passed).toBe(true)
    expect(sim.diagnostics).toHaveLength(0)
  })

  it('diagnoses OPEN_NEUTRAL when Phase reaches lamp but Neutral wire is missing', () => {
    const scn1 = BEGINNER_SCENARIOS[0]
    const comps = scn1.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      // Neutral intentionally omitted!
    ]
    const sim = solveCircuit(comps, wires, true, { sw1: true })
    expect(sim.energizedLampIds).toHaveLength(0)
    expect(sim.diagnostics.some((d) => d.code === 'OPEN_NEUTRAL')).toBe(true)
  })

  it('diagnoses SWITCH_IS_OFF when lamp is wired properly but switch is still OFF', () => {
    const scn1 = BEGINNER_SCENARIOS[0]
    const comps = scn1.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
    ]
    const sim = solveCircuit(comps, wires, true, { sw1: false })
    expect(sim.energizedLampIds).toHaveLength(0)
    expect(sim.diagnostics.some((d) => d.code === 'SWITCH_IS_OFF')).toBe(true)
  })

  it('diagnoses SAME_POTENTIAL_PHASE when both lamp L and N receive live Phase', () => {
    const scn1 = BEGINNER_SCENARIOS[0]
    const comps = scn1.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'N', wireType: 'L1' },
    ]
    const sim = solveCircuit(comps, wires, true, {})
    expect(sim.energizedLampIds).toHaveLength(0)
    expect(sim.diagnostics.some((d) => d.code === 'SAME_POTENTIAL_PHASE')).toBe(true)
  })

  it('diagnoses MCB_OFF when circuit is wired but breaker has not been turned ON', () => {
    const scn1 = BEGINNER_SCENARIOS[0]
    const comps = scn1.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
    ]
    const sim = solveCircuit(comps, wires, false, {})
    expect(sim.diagnostics.some((d) => d.code === 'MCB_OFF')).toBe(true)
  })
})
