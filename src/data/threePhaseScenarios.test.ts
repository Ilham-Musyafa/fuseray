import { describe, expect, it } from 'vitest'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import { THREE_PHASE_SCENARIOS } from './threePhaseScenarios'

describe('PR #75 — 3-Phase Industrial Academy & 8 Practice Scenarios', () => {
  it('provides 8 complete 3-Phase scenarios with valid unwired 400V loadouts', () => {
    expect(THREE_PHASE_SCENARIOS).toHaveLength(8)

    for (const scn of THREE_PHASE_SCENARIOS) {
      const loadout = scn.buildLoadout()
      const comps = loadout.customComponents ?? []
      expect(loadout.schemaVersion).toBe('fuseray-loadout/v1')
      expect(comps.length).toBeGreaterThanOrEqual(7)
      expect(comps.some((c) => c.kind === 'supply-3p')).toBe(true)
      expect(comps.some((c) => c.kind === 'mcb-3p')).toBe(true)
      expect(loadout.wires).toHaveLength(0)
      expect(loadout.mcbClosed).toBe(false)

      // Initial unwired state must NOT pass
      const sim = solveCircuit(comps, [], false, {})
      const evalRes = scn.evaluate(comps, [], sim, false)
      expect(evalRes.passed).toBe(false)
    }
  })

  it('Scenario 3P #1 (Balanced PHB) passes when R, S, T group lamps are balanced via Busbar', () => {
    const scn1 = THREE_PHASE_SCENARIOS.find((s) => s.number === 1)!
    const comps = scn1.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      { id: 'w5', fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'bb1', toPinId: 'R1', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'bb1', toPinId: 'S1', wireType: 'L2' },
      { id: 'w7', fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'bb1', toPinId: 'T1', wireType: 'L3' },
      { id: 'w8', fromComponentId: 'bb1', fromPinId: 'R2', toComponentId: 'lampR', toPinId: 'L', wireType: 'L1' },
      { id: 'w9', fromComponentId: 'bb1', fromPinId: 'S2', toComponentId: 'lampS', toPinId: 'L', wireType: 'L2' },
      { id: 'w10', fromComponentId: 'bb1', fromPinId: 'T2', toComponentId: 'lampT', toPinId: 'L', wireType: 'L3' },
      { id: 'w11', fromComponentId: 'bb1', fromPinId: 'R2', toComponentId: 'rst1', toPinId: 'R', wireType: 'L1' },
      { id: 'w12', fromComponentId: 'lampR', fromPinId: 'N', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      { id: 'w13', fromComponentId: 'lampS', fromPinId: 'N', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      { id: 'w14', fromComponentId: 'lampT', fromPinId: 'N', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
    ]
    const sim = solveCircuit(comps, wires, true, {})
    const evalRes = scn1.evaluate(comps, wires, sim, true)
    expect(sim.isSafePass).toBe(true)
    expect(sim.phaseImbalancePct).toBe(0)
    expect(evalRes.passed).toBe(true)
  })

  it('Scenario 3P #5 (Star-Delta Y-Δ) passes when 6-Terminal Motor runs in Star or Delta mode via KM1', () => {
    const scn5 = THREE_PHASE_SCENARIOS.find((s) => s.number === 5)!
    const comps = scn5.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'L1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'pln', fromPinId: 'L2', toComponentId: 'mcb1', toPinId: 'L2', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'pln', fromPinId: 'L3', toComponentId: 'mcb1', toPinId: 'L3', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'motorYd', toPinId: 'PE', wireType: 'PE' },
      // Power via KM1 Main
      { id: 'w6', fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'kmMain', toPinId: '1', wireType: 'L1' },
      { id: 'w7', fromComponentId: 'mcb1', fromPinId: 'T2', toComponentId: 'kmMain', toPinId: '3', wireType: 'L2' },
      { id: 'w8', fromComponentId: 'mcb1', fromPinId: 'T3', toComponentId: 'kmMain', toPinId: '5', wireType: 'L3' },
      { id: 'w9', fromComponentId: 'kmMain', fromPinId: '2', toComponentId: 'motorYd', toPinId: 'U1', wireType: 'L1' },
      { id: 'w10', fromComponentId: 'kmMain', fromPinId: '4', toComponentId: 'motorYd', toPinId: 'V1', wireType: 'L2' },
      { id: 'w11', fromComponentId: 'kmMain', fromPinId: '6', toComponentId: 'motorYd', toPinId: 'W1', wireType: 'L3' },
      // Coil KM1 energized + self-holding 13-14
      { id: 'w12', fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'kmMain', toPinId: '13', wireType: 'L1' },
      { id: 'w12b', fromComponentId: 'kmMain', fromPinId: '14', toComponentId: 'kmMain', toPinId: 'A1', wireType: 'L1' },
      { id: 'w12c', fromComponentId: 'mcb1', fromPinId: 'T1', toComponentId: 'kmMain', toPinId: 'A1', wireType: 'L1' },
      { id: 'w13', fromComponentId: 'kmMain', fromPinId: 'A2', toComponentId: 'pln', toPinId: 'N', wireType: 'N' },
      // Star bridge on W2-U2-V2
      { id: 'w14', fromComponentId: 'motorYd', fromPinId: 'W2', toComponentId: 'motorYd', toPinId: 'U2', wireType: 'L1' },
      { id: 'w15', fromComponentId: 'motorYd', fromPinId: 'U2', toComponentId: 'motorYd', toPinId: 'V2', wireType: 'L1' },
    ]
    const sim = solveCircuit(comps, wires, true, {})
    const evalRes = scn5.evaluate(comps, wires, sim, true)
    expect(sim.motorRunning).toBe(true)
    expect(sim.motorStarDeltaMode).toBe('star')
    expect(sim.violations).toEqual([])
    expect(evalRes.checks.filter((c) => !c.passed)).toEqual([])
    expect(evalRes.passed).toBe(true)
  })

  it('renders every component across all 8 3-Phase scenarios without throwing', async () => {
    const React = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { Component25D } = await import('../components/board/Component25D')
    const { REGIONAL_STANDARDS } = await import('./regionalStandards')
    const standardSpec = REGIONAL_STANDARDS['iec-puil']

    for (const scn of THREE_PHASE_SCENARIOS) {
      const comps = scn.buildLoadout().customComponents ?? []
      for (const comp of comps) {
        const html = renderToStaticMarkup(
          React.createElement(Component25D, {
            component: comp,
            locale: 'id',
            theme: 'light',
            standardSpec,
            mcbClosed: false,
            switchStates: {},
            pendingPin: null,
            isSelected: false,
            onPinClick: () => {},
            onToggleMcb: () => {},
            onToggleSwitch: () => {},
            onSelectComponent: () => {},
          }),
        )
        expect(html.length).toBeGreaterThan(20)
      }
    }

    // Also render full App with Soal 3P #5 (Star-Delta + Timer H3CR) loaded in store
    const { useLabStore } = await import('../store/useLabStore')
    const scn5 = THREE_PHASE_SCENARIOS.find((s) => s.number === 5)!
    const loadout = scn5.buildLoadout()
    useLabStore.getState().loadCustomLoadout(
      loadout.exerciseId,
      'lighting',
      loadout.wires,
      false,
      loadout.positionOverrides ?? {},
      loadout.customComponents ?? [],
    )
    useLabStore.getState().setActiveScenario(scn5.id)

    const AppMod = await import('../App')
    const appHtml = renderToStaticMarkup(React.createElement(AppMod.default))
    expect(appHtml.length).toBeGreaterThan(500)
  })
})
