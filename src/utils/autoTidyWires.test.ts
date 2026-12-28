import { describe, expect, it } from 'vitest'
import type { BoardComponentDef, WireConnection } from '../types/circuit'
import { computeAutoTidyWires } from './autoTidyWires'

const sampleComponents: BoardComponentDef[] = [
  {
    id: 'mcb1',
    kind: 'mcb',
    tag: 'MCB C10',
    labelEn: 'MCB',
    labelId: 'MCB',
    x: 200,
    y: 72,
    width: 80,
    height: 150,
    pins: [{ id: 'OUT', label: 'OUT', dx: 40, dy: 140, role: 'switched' }],
    coachEn: '',
    coachId: '',
  },
  {
    id: 'sw1',
    kind: 'switch-single',
    tag: 'S1',
    labelEn: 'Switch',
    labelId: 'Saklar',
    x: 260,
    y: 332,
    width: 110,
    height: 116,
    pins: [{ id: 'COM', label: 'IN', dx: 30, dy: 18, role: 'phase' }],
    coachEn: '',
    coachId: '',
  },
  {
    id: 'lamp1',
    kind: 'lamp',
    tag: 'H1',
    labelEn: 'Lamp',
    labelId: 'Lampu',
    x: 520,
    y: 72,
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
    id: 'pln',
    kind: 'supply',
    tag: 'PLN',
    labelEn: 'PLN',
    labelId: 'PLN',
    x: 40,
    y: 72,
    width: 120,
    height: 140,
    pins: [{ id: 'N', label: 'N', dx: 80, dy: 125, role: 'neutral' }],
    coachEn: '',
    coachId: '',
  },
]

describe('computeAutoTidyWires', () => {
  it('returns empty array unchanged', () => {
    expect(computeAutoTidyWires([], sampleComponents)).toEqual([])
  })

  it('assigns orthogonal conduit waypoints separated cleanly by wire type', () => {
    const wires: WireConnection[] = [
      {
        id: 'w1',
        fromComponentId: 'mcb1',
        fromPinId: 'OUT',
        toComponentId: 'sw1',
        toPinId: 'COM',
        wireType: 'L1',
      },
      {
        id: 'w2',
        fromComponentId: 'pln',
        fromPinId: 'N',
        toComponentId: 'lamp1',
        toPinId: 'N',
        wireType: 'N',
      },
    ]

    const result = computeAutoTidyWires(wires, sampleComponents)
    expect(result).toHaveLength(2)

    // Both wires should now have 2 orthogonal bend waypoints
    expect(result[0].waypoints).toHaveLength(2)
    expect(result[1].waypoints).toHaveLength(2)

    // Cross-row phase wire routes inside conduit channel (258..306)
    const phaseLaneY = result[0].waypoints![0].y
    expect(phaseLaneY).toBeGreaterThanOrEqual(258)
    expect(phaseLaneY).toBeLessThanOrEqual(306)
  })
})
