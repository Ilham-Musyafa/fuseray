import { describe, expect, it } from 'vitest'
import { LIGHTING_HARDWARE_CATALOG, instantiateCatalogComponent } from '../data/lightingCatalog'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import { useLabStore } from '../store/useLabStore'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import { solveCircuit } from './circuitSolver'

function buildSingleSwitchWithSocket(): {
  components: BoardComponentDef[]
  socket: BoardComponentDef
} {
  const base = LIGHTING_LAYOUTS['lighting-single'].components
  const socketItem = LIGHTING_HARDWARE_CATALOG.find((i) => i.kind === 'socket')
  expect(socketItem).toBeDefined()
  const socket = instantiateCatalogComponent(socketItem!.id, 99, { x: 640, y: 316 })!
  return { components: [...base, socket], socket }
}

describe('PR #70 — Hybrid A + C Cable Splices & Socket-After-Switch Logic', () => {
  it('detects SOCKET_SWITCHED_SERIES when a wall socket takes Phase from light switch OUT', () => {
    const { components, socket } = buildSingleSwitchWithSocket()
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      // Mistake: Wall socket Phase taken from sw1:L1 (OUT)!
      { id: 'w4', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: socket.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: 'pln', fromPinId: 'N', toComponentId: socket.id, toPinId: 'N', wireType: 'N' },
      { id: 'w7', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      { id: 'w8', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: socket.id, toPinId: 'PE', wireType: 'PE' },
    ]

    // When sw1 is OFF, BOTH lamp and socket lose power
    const simOff = solveCircuit(components, wires, true, { sw1: false }, false)
    expect(simOff.energizedLampIds).not.toContain('lamp1')
    expect(simOff.energizedSocketIds).not.toContain(socket.id)
    const seriesViolation = simOff.violations.find((v) => v.code === 'SOCKET_SWITCHED_SERIES')
    expect(seriesViolation).toBeDefined()
    expect(seriesViolation?.affectedPins).toContain('mcb1:OUT')
    expect(seriesViolation?.affectedPins).toContain('sw1:COM')

    // Even when sw1 is ON, SOCKET_SWITCHED_SERIES warning stays active so beginner learns to branch before switch
    const simOn = solveCircuit(components, wires, true, { sw1: true }, false)
    expect(simOn.energizedSocketIds).toContain(socket.id)
    expect(simOn.violations.some((v) => v.code === 'SOCKET_SWITCHED_SERIES')).toBe(true)
  })

  it('keeps wall socket live when light switch is OFF after branching via a T-Joint splice node', () => {
    const { components, socket } = buildSingleSwitchWithSocket()
    const spliceNode: BoardComponentDef = {
      id: 'splice-test-1',
      kind: 'splice-node',
      tag: 'SP1',
      labelEn: 'T-Joint Splice',
      labelId: 'Sambungan T (Cabang)',
      x: 340,
      y: 230,
      width: 48,
      height: 48,
      pins: [{ id: 'J', label: 'J', dx: 24, dy: 24, role: 'phase' }],
      coachEn: '',
      coachId: '',
      spliceType: 't-joint',
      spliceCover: 'tape',
      spliceWireType: 'L1',
    }
    const allComps = [...components, spliceNode]
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2a', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: spliceNode.id, toPinId: 'J', wireType: 'L1' },
      { id: 'w2b', fromComponentId: spliceNode.id, fromPinId: 'J', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w2c', fromComponentId: spliceNode.id, fromPinId: 'J', toComponentId: socket.id, toPinId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      { id: 'w6', fromComponentId: 'pln', fromPinId: 'N', toComponentId: socket.id, toPinId: 'N', wireType: 'N' },
      { id: 'w7', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
      { id: 'w8', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: socket.id, toPinId: 'PE', wireType: 'PE' },
    ]

    // Switch OFF: Lamp is OFF, Wall Socket stays 230V LIVE, and ZERO violations!
    const simOff = solveCircuit(allComps, wires, true, { sw1: false }, false)
    expect(simOff.energizedLampIds).not.toContain('lamp1')
    expect(simOff.energizedSocketIds).toContain(socket.id)
    expect(simOff.violations.some((v) => v.code === 'SOCKET_SWITCHED_SERIES')).toBe(false)
    expect(simOff.violations).toHaveLength(0)

    // Switch ON: Both Lamp and Socket are energized and circuit passes 100% safely!
    const simOn = solveCircuit(allComps, wires, true, { sw1: true }, false)
    expect(simOn.energizedLampIds).toContain('lamp1')
    expect(simOn.energizedSocketIds).toContain(socket.id)
    expect(simOn.isSafePass).toBe(true)
  })

  it('flags UNINSULATED_SPLICE on live bare copper and clears when taped, lasdopped, or switched to Wago', () => {
    const base = LIGHTING_LAYOUTS['lighting-single'].components
    const bareSplice: BoardComponentDef = {
      id: 'splice-bare',
      kind: 'splice-node',
      tag: 'SP1',
      labelEn: 'Pig Tail Splice',
      labelId: 'Sambungan Ekor Babi',
      x: 340,
      y: 230,
      width: 48,
      height: 48,
      pins: [{ id: 'J', label: 'J', dx: 24, dy: 24, role: 'phase' }],
      coachEn: '',
      coachId: '',
      spliceType: 'pig-tail',
      spliceCover: 'bare',
      spliceWireType: 'L1',
    }
    const wires: WireConnection[] = [
      { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2a', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: bareSplice.id, toPinId: 'J', wireType: 'L1' },
      { id: 'w2b', fromComponentId: bareSplice.id, fromPinId: 'J', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
    ]

    const simBare = solveCircuit([...base, bareSplice], wires, true, { sw1: true }, false)
    expect(simBare.violations.some((v) => v.code === 'UNINSULATED_SPLICE')).toBe(true)

    const lasdopSplice = { ...bareSplice, spliceCover: 'lasdop' as const }
    const simLasdop = solveCircuit([...base, lasdopSplice], wires, true, { sw1: true }, false)
    expect(simLasdop.violations.some((v) => v.code === 'UNINSULATED_SPLICE')).toBe(false)
    expect(simLasdop.isSafePass).toBe(true)

    const wagoSplice = { ...bareSplice, spliceType: 'wago' as const, spliceCover: 'bare' as const }
    const simWago = solveCircuit([...base, wagoSplice], wires, true, { sw1: true }, false)
    expect(simWago.violations.some((v) => v.code === 'UNINSULATED_SPLICE')).toBe(false)
    expect(simWago.isSafePass).toBe(true)
  })

  it('store spliceWire, updateSpliceConfig, removeSpliceNode smart-heal, and undo/redo work seamlessly', () => {
    const store = useLabStore.getState()
    store.setActiveExercise('lighting-single', 'lighting')
    store.loadPreset('correct')

    const initialWires = useLabStore.getState().wires
    const phaseWire = initialWires.find(
      (w) =>
        (w.fromComponentId === 'mcb1' && w.toComponentId === 'sw1') ||
        (w.fromComponentId === 'sw1' && w.toComponentId === 'mcb1'),
    )
    expect(phaseWire).toBeDefined()

    const spliceId = useLabStore.getState().spliceWire(phaseWire!.id, { x: 350, y: 240 })
    expect(spliceId).toBeTruthy()
    expect(useLabStore.getState().wires).toHaveLength(initialWires.length + 1)
    expect(
      useLabStore.getState().customComponents.some((c) => c.id === spliceId && c.kind === 'splice-node'),
    ).toBe(true)

    // Switch style to Wago & verify metadata update
    useLabStore.getState().updateSpliceConfig(spliceId!, { spliceType: 'wago' })
    const updatedSplice = useLabStore.getState().customComponents.find((c) => c.id === spliceId)
    expect(updatedSplice?.spliceType).toBe('wago')

    // Remove 2-segment splice -> smart heals back to original wire count!
    useLabStore.getState().removeSpliceNode(spliceId!)
    expect(useLabStore.getState().wires).toHaveLength(initialWires.length)
    expect(useLabStore.getState().customComponents.some((c) => c.id === spliceId)).toBe(false)

    // Undo restores the splice node!
    useLabStore.getState().undo()
    expect(useLabStore.getState().customComponents.some((c) => c.id === spliceId)).toBe(true)
  })

  it('does not falsely flag MCB_BYPASS when splicing the upstream feeder wire before MCB', () => {
    const base = LIGHTING_LAYOUTS['lighting-single'].components
    const feederSplice: BoardComponentDef = {
      id: 'splice-feeder',
      kind: 'splice-node',
      tag: 'SP1',
      labelEn: 'Western Union Splice',
      labelId: 'Sambungan Puntir Lurus',
      x: 200,
      y: 120,
      width: 48,
      height: 48,
      pins: [{ id: 'J', label: 'J', dx: 24, dy: 24, role: 'phase' }],
      coachEn: '',
      coachId: '',
      spliceType: 'western-union',
      spliceCover: 'tape',
      spliceWireType: 'L1',
    }
    const wires: WireConnection[] = [
      { id: 'w1a', fromComponentId: 'pln', fromPinId: 'L', toComponentId: feederSplice.id, toPinId: 'J', wireType: 'L1' },
      { id: 'w1b', fromComponentId: feederSplice.id, fromPinId: 'J', toComponentId: 'mcb1', toPinId: 'IN', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'mcb1', fromPinId: 'OUT', toComponentId: 'sw1', toPinId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sw1', fromPinId: 'L1', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
      { id: 'w5', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'mcb1', toPinId: 'PE', wireType: 'PE' },
    ]
    const sim = solveCircuit([...base, feederSplice], wires, true, { sw1: true }, false)
    expect(sim.violations.some((v) => v.code === 'MCB_BYPASS')).toBe(false)
    expect(sim.isSafePass).toBe(true)
  })

  it('persists T-Dos X-Ray and internal splice style updates via updateTdosConfig', () => {
    const store = useLabStore.getState()
    store.setActiveExercise('lighting-single', 'lighting')
    store.addCatalogComponent('dist-tdos')
    const tdos = useLabStore.getState().customComponents.find((c) => c.kind === 'junction-box')
    expect(tdos).toBeDefined()

    useLabStore.getState().updateTdosConfig(tdos!.id, { tdosStyle: 'wago', tdosXray: false })
    const after = useLabStore.getState()
    expect(after.tdosOverrides[tdos!.id]).toEqual({ tdosStyle: 'wago', tdosXray: false })
    const updatedTdos = after.customComponents.find((c) => c.id === tdos!.id)
    expect(updatedTdos?.tdosStyle).toBe('wago')
    expect(updatedTdos?.tdosXray).toBe(false)
  })
})
