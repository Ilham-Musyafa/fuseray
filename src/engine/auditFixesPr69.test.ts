import { describe, expect, it } from 'vitest'
import {
  LIGHTING_HARDWARE_CATALOG,
  instantiateCatalogComponent,
} from '../data/lightingCatalog'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { computeCircuitBom } from '../utils/bomEstimator'
import { createFaultFinderScenario } from '../utils/faultFinder'
import { buildIecSingleLineLayout } from '../utils/iecSchematicBuilder'
import { solveCircuit } from './circuitSolver'
import type { BoardComponentDef, ComponentKind, WireConnection } from '../types/circuit'

function makeSupply(): BoardComponentDef {
  return LIGHTING_LAYOUTS['lighting-single'].components.find(
    (c) => c.kind === 'supply',
  )!
}

function makeByKind(
  kind: ComponentKind,
  counter: number,
  watts?: number,
): BoardComponentDef {
  const item = LIGHTING_HARDWARE_CATALOG.find((i) => i.kind === kind)
  if (!item) throw new Error(`Catalog item not found for kind: ${kind}`)
  const comp = instantiateCatalogComponent(item.id, counter, undefined, watts)
  if (!comp) throw new Error(`Failed to instantiate: ${item.id}`)
  return comp
}

describe('PR #69 Audit Regression Suite', () => {
  it('fuse-box protects 10A circuits without false MCB_BYPASS and blows on >10A overload', () => {
    const supply = makeSupply()
    const fuse = makeByKind('fuse-box', 1)
    const lamp = makeByKind('lamp', 2, 60)
    const sock = makeByKind('socket', 3)
    const comps = [supply, fuse, lamp, sock]

    const safeWires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L', toComponentId: fuse.id, toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: fuse.id, fromPinId: 'OUT', toComponentId: lamp.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: supply.id, fromPinId: 'N', toComponentId: lamp.id, toPinId: 'N', wireType: 'N' },
      { id: 'w4', fromComponentId: fuse.id, fromPinId: 'OUT', toComponentId: sock.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w5', fromComponentId: supply.id, fromPinId: 'N', toComponentId: sock.id, toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: sock.id, toPinId: 'PE', wireType: 'PE' },
    ]

    const safeSim = solveCircuit(comps, safeWires, true, {})
    expect(safeSim.violations.some((v) => v.code === 'MCB_BYPASS')).toBe(false)
    expect(safeSim.energizedLampIds).toContain(lamp.id)
    expect(safeSim.mcbTripped).toBe(false)

    // Overload > 10A @ 230V (2200W kettle + 1200W iron = 3400W -> ~14.8A)
    const sock2 = makeByKind('socket-double', 4)
    const overloadWires: WireConnection[] = [
      ...safeWires,
      { id: 'w7', fromComponentId: fuse.id, fromPinId: 'OUT', toComponentId: sock2.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w8', fromComponentId: supply.id, fromPinId: 'N', toComponentId: sock2.id, toPinId: 'N', wireType: 'N' },
      { id: 'w9', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: sock2.id, toPinId: 'PE', wireType: 'PE' },
    ]
    const overloadSim = solveCircuit(
      [...comps, sock2],
      overloadWires,
      true,
      {},
      false,
      false,
      true,
      { socketAppliances: { [sock.id]: 'kettle', [sock2.id]: 'iron' } },
    )
    expect(overloadSim.mcbTripped).toBe(true)
    expect(overloadSim.trippedMcbIds).toContain(fuse.id)
  })

  it('starter-tl does not cause permanent short circuit when wired in parallel with TL lamp', () => {
    const supply = makeSupply()
    const mcb = makeByKind('mcb', 1)
    const ballast = makeByKind('ballast', 2)
    const starter = makeByKind('starter-tl', 3)
    const tl = makeByKind('lamp-tl', 4)
    const comps = [supply, mcb, ballast, starter, tl]

    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L', toComponentId: mcb.id, toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: mcb.id, fromPinId: 'OUT', toComponentId: ballast.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: ballast.id, fromPinId: 'OUT', toComponentId: tl.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: tl.id, fromPinId: 'L', toComponentId: starter.id, toPinId: 'S1', wireType: 'L1' },
      { id: 'w5', fromComponentId: starter.id, fromPinId: 'S2', toComponentId: tl.id, toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: supply.id, fromPinId: 'N', toComponentId: tl.id, toPinId: 'N', wireType: 'N' },
      { id: 'w7', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: mcb.id, toPinId: 'PE', wireType: 'PE' },
    ]

    const sim = solveCircuit(comps, wires, true, {})
    expect(sim.shortCircuit).toBe(false)
    expect(sim.mcbTripped).toBe(false)
    expect(sim.energizedLampIds).toContain(tl.id)
  })

  it('switch-combo triggers MCB_OVERLOAD_TRIP when a 2200W kettle exceeds 6A MCB', () => {
    const supply = makeSupply()
    const mcb = { ...makeByKind('mcb', 1), ratingAmps: 6 }
    const combo = makeByKind('switch-combo', 2)
    const comps = [supply, mcb, combo]

    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L', toComponentId: mcb.id, toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: mcb.id, fromPinId: 'OUT', toComponentId: combo.id, toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: supply.id, fromPinId: 'N', toComponentId: combo.id, toPinId: 'N', wireType: 'N' },
      { id: 'w4', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: combo.id, toPinId: 'PE', wireType: 'PE' },
      { id: 'w5', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: mcb.id, toPinId: 'PE', wireType: 'PE' },
    ]

    const sim = solveCircuit(
      comps,
      wires,
      true,
      {},
      false,
      false,
      true,
      { socketAppliances: { [combo.id]: 'kettle' } },
    )
    expect(sim.mcbTripped).toBe(true)
    expect(sim.violations.some((v) => v.code === 'MCB_OVERLOAD_TRIP')).toBe(true)
  })

  it('Fault Finder produces distinct, accurate broken-neutral, missing-ground, and switched-neutral missions', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const correct = layout.presets.correct!

    // Seed 0 -> broken-neutral: lamp dark, PE still intact
    const s0 = createFaultFinderScenario(correct, 0)
    expect(s0.mission.id).toBe('broken-neutral')
    expect(s0.wires.some((w) => w.wireType === 'PE')).toBe(true)
    const sim0 = solveCircuit(
      layout.components,
      s0.wires.map((w, i) => ({ ...w, id: `w${i}` })),
      true,
      { sw1: true },
    )
    expect(sim0.energizedLampIds.length).toBe(0)

    // Seed 1 -> missing-ground: PE removed
    const s1 = createFaultFinderScenario(correct, 1)
    expect(s1.mission.id).toBe('missing-ground')
    expect(s1.wires.some((w) => w.wireType === 'PE')).toBe(false)

    // Seed 2 -> switched-neutral: switch is wired on Neutral and triggers SWITCHED_NEUTRAL violation
    const s2 = createFaultFinderScenario(correct, 2)
    expect(s2.mission.id).toBe('switched-neutral')
    const sim2 = solveCircuit(
      layout.components,
      s2.wires.map((w, i) => ({ ...w, id: `w${i}` })),
      true,
      { sw1: false },
    )
    expect(sim2.violations.some((v) => v.code === 'NEUTRAL_SWITCH_VIOLATION')).toBe(true)
  })

  it('BOM/RAB recognizes new socket types, plugged appliances, 3-phase current, and pricing', () => {
    const supply = makeSupply()
    const sockUsb = makeByKind('socket-usb', 1)
    const bom = computeCircuitBom([supply, sockUsb], [], 230, {
      [sockUsb.id]: 'kettle',
    })
    expect(bom.hasSocket).toBe(true)
    expect(bom.recommendedWireSizeMm2).toBe('2.5 mm²')
    expect(bom.totalWatts).toBe(2205)
    expect(bom.estimatedTotalIdr).toBeGreaterThan(0)

    // 3-Phase DOL current formula: I = P / (sqrt(3) * 400 * 0.85)
    const dol = LIGHTING_LAYOUTS['motor-dol']
    const bom3p = computeCircuitBom(dol.components, [], 230)
    expect(bom3p.isThreePhase).toBe(true)
    expect(bom3p.totalWatts).toBeGreaterThanOrEqual(1500)
    expect(bom3p.totalAmps).toBeCloseTo(bom3p.totalWatts / (Math.sqrt(3) * 400 * 0.85), 2)
  })

  it('IEC SLD recognizes socket-usb as grounded/energized socket and fuse-box as protection head', () => {
    const supply = makeSupply()
    const fuse = makeByKind('fuse-box', 1)
    const sockUsb = makeByKind('socket-usb', 2)
    const comps = [supply, fuse, sockUsb]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L', toComponentId: fuse.id, toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: fuse.id, fromPinId: 'OUT', toComponentId: sockUsb.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: supply.id, fromPinId: 'N', toComponentId: sockUsb.id, toPinId: 'N', wireType: 'N' },
      { id: 'w4', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: sockUsb.id, toPinId: 'PE', wireType: 'PE' },
    ]
    const sim = solveCircuit(comps, wires, true, {})
    const sld = buildIecSingleLineLayout(comps, wires, sim, 'en', 230)
    expect(sld.branches.length).toBeGreaterThan(0)
    expect(sld.branches[0].protectionKind).toBe('fuse-box')
    expect(sld.branches[0].cableSpec).toBe('NYA 3×2.5 mm²')
    expect(sld.branches[0].loads[0].energized).toBe(true)
    expect(sld.branches[0].loads[0].grounded).toBe(true)
  })
})
