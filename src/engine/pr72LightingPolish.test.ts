import { describe, expect, it } from 'vitest'
import { BEGINNER_SCENARIOS } from '../data/beginnerScenarios'
import { instantiateCatalogComponent } from '../data/lightingCatalog'
import { solveCircuit } from './circuitSolver'
import type { BoardComponentDef, WireConnection } from '../types/circuit'

describe('PR #72 — New Scenarios (#11–#13) & Replaceable Fuse Box Physics', () => {
  it('Scenario #11 passes when Phase branches via T-Dos before switch, and fails if socket is in series after switch', () => {
    const scn11 = BEGINNER_SCENARIOS.find((s) => s.number === 11)!
    const comps = scn11.buildLoadout().customComponents!

    // Valid parallel branching via T-Dos (L1 <-> L2, N1 <-> N2)
    const goodWires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tdos1', toPinId: 'L1', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'tdos1', fromPinId: 'L2', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'tdos1', fromPinId: 'L2', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'tdos1', toPinId: 'N2', wireType: 'N' },
      { id: 'w7', fromComponentId: 'sock1', fromPinId: 'N', toComponentId: 'tdos1', toPinId: 'N2', wireType: 'N' },
      { id: 'w8', fromComponentId: 'tdos1', fromPinId: 'N1', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w9', fromComponentId: 'sock1', fromPinId: 'PE', toComponentId: 'supply', toPinId: 'PE', wireType: 'PE' },
    ]
    const goodSim = solveCircuit(comps, goodWires, true, { sw1: true })
    const goodEval = scn11.evaluate(comps, goodWires, goodSim, true)
    expect(goodSim.isSafePass).toBe(true)
    expect(goodEval.passed).toBe(true)

    // Invalid series socket after switch
    const badWires: WireConnection[] = [
      { id: 'b1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'b2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'b3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'b4', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'sock1', toPinId: 'L', wireType: 'L1' },
      { id: 'b5', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'b6', fromComponentId: 'sock1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'b7', fromComponentId: 'sock1', fromPinId: 'PE', toComponentId: 'supply', toPinId: 'PE', wireType: 'PE' },
    ]
    const badSim = solveCircuit(comps, badWires, true, { sw1: true })
    const badEval = scn11.evaluate(comps, badWires, badSim, true)
    expect(badSim.violations.some((v) => v.code === 'SOCKET_SWITCHED_SERIES')).toBe(true)
    expect(badEval.passed).toBe(false)
  })

  it('Scenario #12 passes when Magnetic Ballast + TL Starter + 36W Fluorescent TL Tube are wired', () => {
    const scn12 = BEGINNER_SCENARIOS.find((s) => s.number === 12)!
    const comps = scn12.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'bal1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'bal1', fromPinId: 'OUT', toComponentId: 'tl1', toPinId: 'L', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'bal1', fromPinId: 'OUT', toComponentId: 'st1', toPinId: 'S1', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'tl1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w7', fromComponentId: 'st1', fromPinId: 'S2', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
    ]
    const sim = solveCircuit(comps, wires, true, { sw1: true })
    const evalRes = scn12.evaluate(comps, wires, sim, true)
    expect(sim.isSafePass).toBe(true)
    expect(evalRes.passed).toBe(true)
  })

  it('Scenario #13 passes when 8-Pin H3CR Timer energizes the Corridor Lamp', () => {
    const scn13 = BEGINNER_SCENARIOS.find((s) => s.number === 13)!
    const comps = scn13.buildLoadout().customComponents!
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tmr1', toPinId: '2', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'tmr1', toPinId: '1', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'tmr1', fromPinId: '7', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
      { id: 'w5', fromComponentId: 'tmr1', fromPinId: '3', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
    ]
    const sim = solveCircuit(comps, wires, true, { tmr1: true })
    const evalRes = scn13.evaluate(comps, wires, sim, true)
    expect(sim.isSafePass).toBe(true)
    expect(evalRes.passed).toBe(true)
  })

  it('blownFuseIds latches a blown fuse-box open-circuit until replaced', () => {
    const baseComps = BEGINNER_SCENARIOS[0].buildLoadout().customComponents!
    const supply = baseComps.find((c) => c.kind === 'supply')!
    const lamp = baseComps.find((c) => c.id === 'lamp1')!
    const fuse = {
      ...instantiateCatalogComponent('prot-fuse-box', 1, { x: 240, y: 80 })!,
      id: 'fuse1',
    }
    const comps: BoardComponentDef[] = [supply, fuse, lamp]

    const safeWires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'supply', fromPinId: 'L1', toComponentId: 'fuse1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'fuse1', fromPinId: 'OUT', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'lamp1', fromPinId: 'N', toComponentId: 'supply', toPinId: 'N', wireType: 'N' },
    ]

    // When fuse is blown (latched in blownFuseIds), lamp MUST stay OFF even with safe wiring
    const blownSim = solveCircuit(comps, safeWires, true, {}, false, false, true, {
      blownFuseIds: ['fuse1'],
    })
    expect(blownSim.trippedMcbIds).toContain('fuse1')
    expect(blownSim.energizedLampIds).not.toContain('lamp1')

    // After replacing the fuse (removed from blownFuseIds), lamp turns ON cleanly
    const replacedSim = solveCircuit(comps, safeWires, true, {}, false, false, true, {
      blownFuseIds: [],
    })
    expect(replacedSim.trippedMcbIds).not.toContain('fuse1')
    expect(replacedSim.energizedLampIds).toContain('lamp1')
    expect(replacedSim.isSafePass).toBe(true)
  })
})
