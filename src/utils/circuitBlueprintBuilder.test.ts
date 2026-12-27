import { describe, expect, it } from 'vitest'
import { solveCircuit } from '../engine/circuitSolver'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import {
  buildLoadoutFromBlueprint,
  parseCircuitDescription,
  parseVectorDiagramFile,
} from './circuitBlueprintBuilder'

function defaultSwitchStatesFor(comps: BoardComponentDef[]): Record<string, boolean> {
  const states: Record<string, boolean> = {}
  for (const c of comps) {
    if (c.kind === 'switch-series') {
      states[`${c.id}:1`] = true
      states[`${c.id}:2`] = true
    } else if (c.kind === 'switch-triple') {
      states[`${c.id}:1`] = true
      states[`${c.id}:2`] = true
      states[`${c.id}:3`] = true
    } else if (c.kind === 'switch-hotel' || c.kind === 'switch-cross') {
      states[c.id] = false
    } else if (c.kind.startsWith('switch-')) {
      states[c.id] = true
    }
  }
  return states
}

function solveBlueprintLoadout(loadout: ReturnType<typeof buildLoadoutFromBlueprint>) {
  const comps = loadout.customComponents ?? []
  const wires: WireConnection[] = loadout.wires.map((w, i) => ({
    ...w,
    id: `bp-w-${i + 1}`,
  }))
  return solveCircuit(comps, wires, loadout.mcbClosed, defaultSwitchStatesFor(comps))
}

describe('offline circuit blueprint builder (Methods B + D)', () => {
  it('parses Indonesian Text BOM (Series + 2 Downlights 18W + Socket) and auto-wires 100% PUIL SAFE', () => {
    const bp = parseCircuitDescription(
      'MCB 10A, saklar seri 2 gang, 2 lampu downlight 18W, 1 stop kontak',
      'id',
    )
    expect(bp.switchTopology).toBe('sw-series')
    expect(bp.loads[0]).toMatchObject({ catalogId: 'load-downlight', count: 2, watts: 18 })
    expect(bp.socketCount).toBe(1)

    const loadout = buildLoadoutFromBlueprint(bp, 'auto-wire')
    const sim = solveBlueprintLoadout(loadout)
    expect(sim.shortCircuit).toBe(false)
    expect(sim.violations).toHaveLength(0)
    expect(sim.energizedLampIds).toHaveLength(2)
    expect(sim.groundedSocketIds).toHaveLength(1)
    expect(sim.isSafePass).toBe(true)
  })

  it('builds ELCB 30mA + 2-Way Hotel Switch + Lamp + Socket with 0 violations', () => {
    const bp = parseCircuitDescription(
      'ELCB 30mA, MCB 6A, saklar tukar hotel, 1 lampu plafon 24W, 1 stop kontak',
      'id',
    )
    expect(bp.hasElcb).toBe(true)
    expect(bp.switchTopology).toBe('sw-hotel')

    const loadout = buildLoadoutFromBlueprint(bp, 'auto-wire')
    const sim = solveBlueprintLoadout(loadout)
    expect(sim.shortCircuit).toBe(false)
    expect(sim.violations).toHaveLength(0)
    expect(sim.energizedLampIds).toHaveLength(1)
    expect(sim.isSafePass).toBe(true)
  })

  it('builds LDR Dusk Sensor + Outdoor Floodlight (mandatory PE bonded) 100% SAFE', () => {
    const bp = parseCircuitDescription(
      'MCB 10A, sensor cahaya LDR, 1 lampu sorot floodlight 50W',
      'id',
    )
    expect(bp.switchTopology).toBe('sw-ldr')

    const loadout = buildLoadoutFromBlueprint(bp, 'auto-wire')
    const sim = solveBlueprintLoadout(loadout)
    expect(sim.shortCircuit).toBe(false)
    expect(sim.violations).toHaveLength(0)
    expect(sim.energizedLampIds).toHaveLength(1)
    expect(sim.isSafePass).toBe(true)
  })

  it('parses an offline SVG schematic file and auto-wires a valid 3-Way Cross circuit', () => {
    const mockSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
        <title>Hallway 3-Way Cross Schematic</title>
        <g id="mcb-10a"><text>MCB 10A</text></g>
        <g id="switch-cross-hall"><text>Saklar Silang 3 Titik</text></g>
        <g id="lamp-tl-1"><text>Lampu TL 36W</text></g>
      </svg>
    `
    const bp = parseVectorDiagramFile(mockSvg, 'hallway_cross.svg', 'id')
    expect(bp.source).toBe('svg')
    expect(bp.switchTopology).toBe('sw-cross')
    expect(bp.loads[0].catalogId).toBe('load-tl')

    const loadout = buildLoadoutFromBlueprint(bp, 'auto-wire')
    const sim = solveBlueprintLoadout(loadout)
    expect(sim.shortCircuit).toBe(false)
    expect(sim.violations).toHaveLength(0)
    expect(sim.energizedLampIds).toHaveLength(1)
    expect(sim.isSafePass).toBe(true)
  })

  it('parses an offline ASCII DXF CAD file (TEXT/INSERT/LAYER) into a Dual-MCB circuit', () => {
    const mockDxf = [
      '0', 'SECTION',
      '2', 'ENTITIES',
      '0', 'INSERT',
      '8', 'ELECTRICAL_PANEL',
      '2', '2_GRUP_MCB',
      '0', 'TEXT',
      '1', 'Saklar Triple 3 Gang',
      '0', 'TEXT',
      '1', '2 Lampu Panel 24W',
      '0', 'TEXT',
      '1', '1 Lampu TL 18W',
      '0', 'TEXT',
      '1', '2 Stop Kontak',
      '0', 'ENDSEC',
      '0', 'EOF',
    ].join('\n')

    const bp = parseVectorDiagramFile(mockDxf, 'office_lighting.dxf', 'id')
    expect(bp.source).toBe('dxf')
    expect(bp.dualMcb).toBe(true)
    expect(bp.switchTopology).toBe('sw-triple')
    expect(bp.socketCount).toBe(2)

    const loadout = buildLoadoutFromBlueprint(bp, 'auto-wire')
    const sim = solveBlueprintLoadout(loadout)
    expect(sim.shortCircuit).toBe(false)
    expect(sim.violations).toHaveLength(0)
    expect(sim.energizedLampIds).toHaveLength(3)
    expect(sim.groundedSocketIds).toHaveLength(2)
    expect(sim.isSafePass).toBe(true)
  })

  it('supports components-only practice mode with 0 wires and MCB OFF', () => {
    const bp = parseCircuitDescription('MCB 10A, saklar tunggal, 1 lampu plafon, 1 stop kontak', 'id')
    const loadout = buildLoadoutFromBlueprint(bp, 'components-only')
    expect(loadout.wires).toHaveLength(0)
    expect(loadout.mcbClosed).toBe(false)
    expect((loadout.customComponents ?? []).length).toBeGreaterThanOrEqual(4)
  })
})
