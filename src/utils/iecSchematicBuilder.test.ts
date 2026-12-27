import { describe, expect, it } from 'vitest'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { solveCircuit } from '../engine/circuitSolver'
import type { WireConnection } from '../types/circuit'
import {
  buildIecMultiLineLayout,
  buildIecSingleLineLayout,
} from './iecSchematicBuilder'

function toWires(raw: Omit<WireConnection, 'id'>[]): WireConnection[] {
  return raw.map((w, idx) => ({ ...w, id: `sch-w-${idx + 1}` }))
}

describe('IEC 60617 Live Schematic & Single-Line Diagram (SLD) Builder', () => {
  it('maps lighting-single into 3 engineering tiers with orthogonal wires and live active flags', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const wires = toWires(layout.presets.correct)
    const sim = solveCircuit(layout.components, wires, true, { sw1: true })

    const multi = buildIecMultiLineLayout(layout.components, wires, sim)
    expect(multi.nodes).toHaveLength(layout.components.length)
    expect(multi.wires).toHaveLength(wires.length)
    expect(multi.isThreePhase).toBe(false)
    expect(multi.hasFault).toBe(false)
    expect(multi.wires.some((w) => w.isActive)).toBe(true)
    expect(multi.nodes.some((n) => n.tier === 'supply')).toBe(true)
    expect(multi.nodes.some((n) => n.tier === 'control')).toBe(true)
    expect(multi.nodes.some((n) => n.tier === 'load')).toBe(true)
  })

  it('builds Dual-Group 6A/10A Single-Line Diagram with separate MCB branches', () => {
    const layout = LIGHTING_LAYOUTS['lighting-dual-group']
    const wires = toWires(layout.presets.correct)
    const sim = solveCircuit(layout.components, wires, true, { sw1: true })

    const sld = buildIecSingleLineLayout(layout.components, wires, sim, 'id', 230)
    expect(sld.isThreePhase).toBe(false)
    expect(sld.branches.length).toBeGreaterThanOrEqual(2)
    expect(sld.totalWires).toBe(wires.length)
    expect(sld.totalWatts).toBeGreaterThan(0)
  })

  it('builds 3-Phase Motor DOL schematic with 5-conductor 400V feeder metadata', () => {
    const layout = LIGHTING_LAYOUTS['motor-dol']
    const wires = toWires(layout.presets.correct)
    const sim = solveCircuit(layout.components, wires, true, { 'pb-start': true })

    const multi = buildIecMultiLineLayout(layout.components, wires, sim)
    const sld = buildIecSingleLineLayout(layout.components, wires, sim, 'en', 230)
    expect(multi.isThreePhase).toBe(true)
    expect(sld.isThreePhase).toBe(true)
    expect(sld.feederConductorCount).toBe(5)
    expect(sld.feederCableSpec).toContain('400V')
  })

  it('gracefully shows pending branches when board has 0 wires', () => {
    const layout = LIGHTING_LAYOUTS['lighting-single']
    const sim = solveCircuit(layout.components, [], false, {})
    const sld = buildIecSingleLineLayout(layout.components, [], sim, 'id', 230)
    expect(sld.totalWires).toBe(0)
    expect(sld.branches.some((b) => b.id === 'unassigned-loads')).toBe(true)
  })
})
