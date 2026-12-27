import { describe, expect, it } from 'vitest'
import { computeScenarioGhostWire } from './ghostHint'
import { BEGINNER_SCENARIOS } from '../data/beginnerScenarios'
import type { WireConnection } from '../types/circuit'

describe('computeScenarioGhostWire', () => {
  it('guides Exercise #1 step-by-step from Supply -> MCB -> Switch -> Lamp -> Neutral', () => {
    const loadout = BEGINNER_SCENARIOS[0].buildLoadout()
    const comps = loadout.customComponents ?? []
    const wires: WireConnection[] = []

    // Step 1: Supply L1 -> MCB IN
    const h1 = computeScenarioGhostWire(comps, wires)
    expect(h1?.wireType).toBe('L1')
    expect(h1?.toPinId).toBe('IN')

    wires.push({
      id: 'w1',
      fromComponentId: h1!.fromComponentId,
      fromPinId: h1!.fromPinId,
      toComponentId: h1!.toComponentId,
      toPinId: h1!.toPinId,
      wireType: h1!.wireType,
    })

    // Step 2: MCB OUT -> Switch COM
    const h2 = computeScenarioGhostWire(comps, wires)
    expect(h2?.wireType).toBe('L1')
    expect(h2?.fromPinId).toBe('OUT')

    wires.push({
      id: 'w2',
      fromComponentId: h2!.fromComponentId,
      fromPinId: h2!.fromPinId,
      toComponentId: h2!.toComponentId,
      toPinId: h2!.toPinId,
      wireType: h2!.wireType,
    })

    // Step 3: Switch OUT -> Lamp L
    const h3 = computeScenarioGhostWire(comps, wires)
    expect(h3?.wireType).toBe('L1')
    expect(h3?.toPinId).toBe('L')

    wires.push({
      id: 'w3',
      fromComponentId: h3!.fromComponentId,
      fromPinId: h3!.fromPinId,
      toComponentId: h3!.toComponentId,
      toPinId: h3!.toPinId,
      wireType: h3!.wireType,
    })

    // Step 4: Supply N -> Lamp N
    const h4 = computeScenarioGhostWire(comps, wires)
    expect(h4?.wireType).toBe('N')
    expect(h4?.toPinId).toBe('N')
  })

  it('includes Ground PE step when a wall socket is present', () => {
    const sockScenario = BEGINNER_SCENARIOS.find((s) =>
      (s.buildLoadout().customComponents ?? []).some((c) => c.kind === 'socket'),
    )
    expect(sockScenario).toBeDefined()
    const comps = sockScenario!.buildLoadout().customComponents ?? []
    const wires: WireConnection[] = []

    const types: string[] = []
    for (let i = 0; i < 12; i += 1) {
      const hint = computeScenarioGhostWire(comps, wires)
      if (!hint) break
      types.push(hint.wireType)
      wires.push({
        id: `w-${i}`,
        fromComponentId: hint.fromComponentId,
        fromPinId: hint.fromPinId,
        toComponentId: hint.toComponentId,
        toPinId: hint.toPinId,
        wireType: hint.wireType,
      })
    }

    expect(types).toContain('L1')
    expect(types).toContain('N')
    expect(types).toContain('PE')
  })
})
