import { describe, expect, it } from 'vitest'
import { instantiateCatalogComponent } from '../data/lightingCatalog'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from './circuitSolver'
import { runMentorPipeline } from '../agents/mentorPipeline'
import type { WireConnection } from '../types/circuit'

describe('PR #74 — 3-Phase Physics Engine (Star-Delta Y-Δ, PFR, E-Stop & AI Mentor)', () => {
  it('runs 6-Terminal Motor in Star (Y · 33% power) when W2-U2-V2 are bridged, and Delta (Δ · 100% power) when cross-fed', async () => {
    const base = LIGHTING_LAYOUTS['motor-dol']
    const supply = base.components.find((c) => c.kind === 'supply-3p')!
    const mcb = base.components.find((c) => c.kind === 'mcb-3p')!
    const motorYd = instantiateCatalogComponent('load-motor-3p-yd', 1)!
    const comps = [supply, mcb, motorYd]

    const basePrimaryWires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L1', toComponentId: mcb.id, toPinId: 'L1', wireType: 'L1' },
      { id: 'w2', fromComponentId: supply.id, fromPinId: 'L2', toComponentId: mcb.id, toPinId: 'L2', wireType: 'L2' },
      { id: 'w3', fromComponentId: supply.id, fromPinId: 'L3', toComponentId: mcb.id, toPinId: 'L3', wireType: 'L3' },
      { id: 'w4', fromComponentId: mcb.id, fromPinId: 'T1', toComponentId: motorYd.id, toPinId: 'U1', wireType: 'L1' },
      { id: 'w5', fromComponentId: mcb.id, fromPinId: 'T2', toComponentId: motorYd.id, toPinId: 'V1', wireType: 'L2' },
      { id: 'w6', fromComponentId: mcb.id, fromPinId: 'T3', toComponentId: motorYd.id, toPinId: 'W1', wireType: 'L3' },
      { id: 'w7', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: motorYd.id, toPinId: 'PE', wireType: 'PE' },
      { id: 'w8', fromComponentId: supply.id, fromPinId: 'PE', toComponentId: mcb.id, toPinId: 'PE', wireType: 'PE' },
    ]

    // 1. Open secondary (W2-U2-V2 floating) -> diagnostic STAR_DELTA_OPEN_WINDING
    const openSim = solveCircuit(comps, basePrimaryWires, true, {})
    expect(openSim.motorRunning).toBe(false)
    expect(openSim.motorStarDeltaMode).toBe('off')
    expect(openSim.diagnostics.some((d) => d.code === 'STAR_DELTA_OPEN_WINDING')).toBe(true)

    // 2. STAR (Y) mode: bridge W2 <-> U2 <-> V2 (isolated from live supply)
    const starWires: WireConnection[] = [
      ...basePrimaryWires,
      { id: 'sy1', fromComponentId: motorYd.id, fromPinId: 'W2', toComponentId: motorYd.id, toPinId: 'U2', wireType: 'L1' },
      { id: 'sy2', fromComponentId: motorYd.id, fromPinId: 'U2', toComponentId: motorYd.id, toPinId: 'V2', wireType: 'L1' },
    ]
    const starSim = solveCircuit(comps, starWires, true, {})
    expect(starSim.motorRunning).toBe(true)
    expect(starSim.motorStarDeltaMode).toBe('star')
    expect(starSim.loadWatts).toBe(Math.round(5500 / 3))
    expect(starSim.isSafePass).toBe(true)

    // 3. DELTA (Δ) mode: U1(L1)-W2(L1), V1(L2)-U2(L2), W1(L3)-V2(L3) => 400V across every coil, 100% power!
    const deltaWires: WireConnection[] = [
      ...basePrimaryWires,
      { id: 'sd1', fromComponentId: mcb.id, fromPinId: 'T1', toComponentId: motorYd.id, toPinId: 'W2', wireType: 'L1' },
      { id: 'sd2', fromComponentId: mcb.id, fromPinId: 'T2', toComponentId: motorYd.id, toPinId: 'U2', wireType: 'L2' },
      { id: 'sd3', fromComponentId: mcb.id, fromPinId: 'T3', toComponentId: motorYd.id, toPinId: 'V2', wireType: 'L3' },
    ]
    const deltaSim = solveCircuit(comps, deltaWires, true, {})
    expect(deltaSim.motorRunning).toBe(true)
    expect(deltaSim.motorStarDeltaMode).toBe('delta')
    expect(deltaSim.loadWatts).toBe(5500)
    expect(deltaSim.loadAmps).toBeGreaterThan(starSim.loadAmps * 2.5)
    expect(deltaSim.isSafePass).toBe(true)

    // 4. Invalid Delta pairing (U1 & U2 both on L1) -> STAR_DELTA_WIRING_ERROR + AI Mentor guidance!
    const badDeltaWires: WireConnection[] = [
      ...basePrimaryWires,
      { id: 'bd1', fromComponentId: mcb.id, fromPinId: 'T1', toComponentId: motorYd.id, toPinId: 'U2', wireType: 'L1' },
      { id: 'bd2', fromComponentId: mcb.id, fromPinId: 'T2', toComponentId: motorYd.id, toPinId: 'V2', wireType: 'L2' },
      { id: 'bd3', fromComponentId: mcb.id, fromPinId: 'T3', toComponentId: motorYd.id, toPinId: 'W2', wireType: 'L3' },
    ]
    const badSim = solveCircuit(comps, badDeltaWires, true, {})
    expect(badSim.motorRunning).toBe(false)
    expect(badSim.motorStarDeltaMode).toBe('fault')
    expect(badSim.violations.some((v) => v.code === 'STAR_DELTA_WIRING_ERROR')).toBe(true)

    const mentor = await runMentorPipeline({
      exerciseId: 'motor-dol',
      locale: 'id',
      components: comps,
      wires: badDeltaWires,
      mcbClosed: true,
      sim: badSim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(mentor.troubleshooter.steps.some((s) => s.id === 'fix-star-delta')).toBe(true)
  })

  it('Phase Failure Relay (PFR) closes 15-18 NO only when R, S, T are all present and trips 15-16 NC on phase loss', async () => {
    const base = LIGHTING_LAYOUTS['motor-dol']
    const supply = base.components.find((c) => c.kind === 'supply-3p')!
    const mcb = base.components.find((c) => c.kind === 'mcb-3p')!
    const pfr = instantiateCatalogComponent('prot-pfr-3p', 1)!
    const okLamp = instantiateCatalogComponent('ind-pilot-run', 1)!
    const faultBuzzer = instantiateCatalogComponent('ind-buzzer-panel', 1)!
    const comps = [supply, mcb, pfr, okLamp, faultBuzzer]

    const fullWires: WireConnection[] = [
      { id: 'w1', fromComponentId: supply.id, fromPinId: 'L1', toComponentId: mcb.id, toPinId: 'L1', wireType: 'L1' },
      { id: 'w2', fromComponentId: supply.id, fromPinId: 'L2', toComponentId: mcb.id, toPinId: 'L2', wireType: 'L2' },
      { id: 'w3', fromComponentId: supply.id, fromPinId: 'L3', toComponentId: mcb.id, toPinId: 'L3', wireType: 'L3' },
      { id: 'w4', fromComponentId: mcb.id, fromPinId: 'T1', toComponentId: pfr.id, toPinId: 'L1', wireType: 'L1' },
      { id: 'w5', fromComponentId: mcb.id, fromPinId: 'T2', toComponentId: pfr.id, toPinId: 'L2', wireType: 'L2' },
      { id: 'w6', fromComponentId: mcb.id, fromPinId: 'T3', toComponentId: pfr.id, toPinId: 'L3', wireType: 'L3' },
      { id: 'w7', fromComponentId: mcb.id, fromPinId: 'T1', toComponentId: pfr.id, toPinId: '15', wireType: 'L1' },
      { id: 'w8', fromComponentId: pfr.id, fromPinId: '18', toComponentId: okLamp.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w9', fromComponentId: pfr.id, fromPinId: '16', toComponentId: faultBuzzer.id, toPinId: 'X1', wireType: 'L1' },
      { id: 'w10', fromComponentId: okLamp.id, fromPinId: 'X2', toComponentId: supply.id, toPinId: 'N', wireType: 'N' },
      { id: 'w11', fromComponentId: faultBuzzer.id, fromPinId: 'X2', toComponentId: supply.id, toPinId: 'N', wireType: 'N' },
    ]

    // Healthy 3-Phase R-S-T -> 15-18 NO closed (okLamp ON), 15-16 NC open (buzzer OFF)
    const healthy = solveCircuit(comps, fullWires, true, {})
    expect(healthy.energizedLampIds).toContain(okLamp.id)
    expect(healthy.energizedLampIds).not.toContain(faultBuzzer.id)
    expect(healthy.violations.some((v) => v.code === 'PFR_PHASE_LOSS')).toBe(false)

    // Missing Phase S (L2 wire disconnected) -> 15-18 opens (okLamp OFF), 15-16 closes (buzzer ON) + PFR_PHASE_LOSS!
    const missingL2 = fullWires.filter((w) => w.id !== 'w5')
    const phaseLoss = solveCircuit(comps, missingL2, true, {})
    expect(phaseLoss.energizedLampIds).not.toContain(okLamp.id)
    expect(phaseLoss.energizedLampIds).toContain(faultBuzzer.id)
    expect(phaseLoss.violations.some((v) => v.code === 'PFR_PHASE_LOSS')).toBe(true)

    const mentor = await runMentorPipeline({
      exerciseId: 'motor-dol',
      locale: 'id',
      components: comps,
      wires: missingL2,
      mcbClosed: true,
      sim: phaseLoss,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(mentor.troubleshooter.steps.some((s) => s.id === 'fix-pfr-phase-loss')).toBe(true)
  })

  it('emits ESTOP_LATCHED diagnostic and AI Mentor reset guidance when Emergency Stop is locked', async () => {
    const base = LIGHTING_LAYOUTS['lighting-single']
    const pln = base.components.find((c) => c.id === 'pln')!
    const mcb = base.components.find((c) => c.id === 'mcb1')!
    const estop = instantiateCatalogComponent('ctrl-estop', 1)!
    const comps = [pln, mcb, estop]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: estop.id, toPinId: '1', wireType: 'L1' },
    ]
    const sim = solveCircuit(comps, wires, true, { [estop.id]: true })
    expect(sim.diagnostics.some((d) => d.code === 'ESTOP_LATCHED')).toBe(true)

    const mentor = await runMentorPipeline({
      exerciseId: 'motor-dol',
      locale: 'id',
      components: comps,
      wires,
      mcbClosed: true,
      sim,
      selectedComponentId: null,
      useLiveAdaption: false,
    })
    expect(mentor.troubleshooter.steps.some((s) => s.id === 'fix-estop-reset')).toBe(true)
  })
})
