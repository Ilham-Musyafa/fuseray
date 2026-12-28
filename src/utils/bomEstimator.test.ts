import { describe, expect, it } from 'vitest'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import { computeCircuitBom, formatBomText } from './bomEstimator'

const baseComponents: BoardComponentDef[] = [
  {
    id: 'pln',
    kind: 'supply',
    tag: 'PLN',
    labelEn: 'PLN Supply',
    labelId: 'Sumber PLN',
    x: 20,
    y: 70,
    width: 120,
    height: 140,
    pins: [
      { id: 'L', label: 'L', dx: 20, dy: 120, role: 'phase' },
      { id: 'N', label: 'N', dx: 60, dy: 120, role: 'neutral' },
      { id: 'PE', label: 'PE', dx: 100, dy: 120, role: 'earth' },
    ],
    coachEn: '',
    coachId: '',
  },
  {
    id: 'lamp1',
    kind: 'lamp',
    tag: 'H1',
    labelEn: 'Lamp',
    labelId: 'Lampu',
    watts: 18,
    x: 420,
    y: 70,
    width: 100,
    height: 130,
    pins: [
      { id: 'L', label: 'L', dx: 30, dy: 120, role: 'switched' },
      { id: 'N', label: 'N', dx: 70, dy: 120, role: 'neutral' },
    ],
    coachEn: '',
    coachId: '',
  },
  {
    id: 'sock1',
    kind: 'socket',
    tag: 'X1',
    labelEn: 'Wall Socket',
    labelId: 'Stop Kontak',
    x: 420,
    y: 330,
    width: 100,
    height: 130,
    pins: [
      { id: 'L', label: 'L', dx: 25, dy: 20, role: 'phase' },
      { id: 'PE', label: 'PE', dx: 50, dy: 20, role: 'earth' },
      { id: 'N', label: 'N', dx: 75, dy: 20, role: 'neutral' },
    ],
    coachEn: '',
    coachId: '',
  },
]

const baseWires: WireConnection[] = [
  { id: 'w1', fromComponentId: 'pln', fromPinId: 'L', toComponentId: 'lamp1', toPinId: 'L', wireType: 'L1' },
  { id: 'w2', fromComponentId: 'pln', fromPinId: 'N', toComponentId: 'lamp1', toPinId: 'N', wireType: 'N' },
  { id: 'w3', fromComponentId: 'pln', fromPinId: 'PE', toComponentId: 'sock1', toPinId: 'PE', wireType: 'PE' },
]

describe('computeCircuitBom', () => {
  it('excludes PLN supply and recommends 2.5 mm² when sockets are present', () => {
    const report = computeCircuitBom(baseComponents, baseWires, 230)
    expect(report.items).toHaveLength(2)
    expect(report.hasSocket).toBe(true)
    expect(report.recommendedWireSizeMm2).toBe('2.5 mm²')
    expect(report.recommendedMcb).toBe('MCB C10 (10A)')
    expect(report.totalWireMeters).toBeGreaterThan(0)
  })

  it('recommends 1.5 mm² for lighting-only circuits', () => {
    const lightingOnly = baseComponents.filter((c) => c.kind !== 'socket')
    const report = computeCircuitBom(lightingOnly, baseWires.slice(0, 2), 230)
    expect(report.hasSocket).toBe(false)
    expect(report.recommendedWireSizeMm2).toBe('1.5 mm²')
    const text = formatBomText(report, false)
    expect(text).toContain('Estimasi Daftar Bahan')
  })
})
