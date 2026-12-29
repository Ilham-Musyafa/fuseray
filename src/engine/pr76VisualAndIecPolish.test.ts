import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IecSchematicModal } from '../components/board/IecSchematicModal'
import { THREE_PHASE_SCENARIOS } from '../data/threePhaseScenarios'
import type { BoardComponentDef, WireConnection, WireType } from '../types/circuit'
import {
  buildIecMultiLineLayout,
  buildIecSingleLineLayout,
  getComponentTier,
  getIecReferenceTag,
} from '../utils/iecSchematicBuilder'
import { classifyWireGauge, WIRE_GAUGE_METRICS } from '../utils/wireRouting'
import { solveCircuit } from './circuitSolver'

const TEST_WIRE_COLORS: Record<WireType, string> = {
  L1: '#DC2626',
  L2: '#92400E',
  L3: '#1E293B',
  N: '#0284C7',
  PE: '#16A34A',
}

describe('PR #76 — 3-Phase Visual Polish (400V vs 230V Gauges) & IEC 60617 Sync', () => {
  it('classifies 400V power wires vs 230V control wires on 3-Phase boards and keeps 1-Phase standard', () => {
    const starDelta = THREE_PHASE_SCENARIOS.find((s) => s.number === 5)!
    const comps = starDelta.buildLoadout().customComponents!
    const supply = comps.find((c) => c.kind === 'supply-3p')!
    const mcb = comps.find((c) => c.kind === 'mcb-3p')!
    const km1 = comps.find((c) => c.kind === 'contactor')!
    const motorYd = comps.find((c) => c.kind === 'motor3p-yd')!
    const timer = comps.find((c) => c.kind === 'timer-h3cr')!

    const powerWire: WireConnection = {
      id: 'w-pwr',
      fromComponentId: supply.id,
      fromPinId: 'L1',
      toComponentId: mcb.id,
      toPinId: 'L1',
      wireType: 'L1',
    }
    const controlWire: WireConnection = {
      id: 'w-ctrl',
      fromComponentId: timer.id,
      fromPinId: '8',
      toComponentId: km1.id,
      toPinId: 'A1',
      wireType: 'L1',
    }
    const motorPowerWire: WireConnection = {
      id: 'w-motor',
      fromComponentId: km1.id,
      fromPinId: '2',
      toComponentId: motorYd.id,
      toPinId: 'U1',
      wireType: 'L1',
    }

    expect(classifyWireGauge(powerWire, comps)).toBe('power400')
    expect(classifyWireGauge(motorPowerWire, comps)).toBe('power400')
    expect(classifyWireGauge(controlWire, comps)).toBe('control230')
    expect(WIRE_GAUGE_METRICS.power400.coreWidth).toBeGreaterThan(
      WIRE_GAUGE_METRICS.standard.coreWidth,
    )
    expect(WIRE_GAUGE_METRICS.standard.coreWidth).toBeGreaterThan(
      WIRE_GAUGE_METRICS.control230.coreWidth,
    )

    // 1-Phase board stays standard
    const onePhaseComps: BoardComponentDef[] = [
      {
        id: 'sup1',
        kind: 'supply',
        tag: 'PLN',
        labelEn: 'Supply',
        labelId: 'PLN',
        coachEn: 'Mains supply',
        coachId: 'Sumber PLN',
        x: 0,
        y: 0,
        width: 100,
        height: 80,
        pins: [{ id: 'L1', label: 'L', role: 'phase', dx: 20, dy: 40 }],
      },
      {
        id: 'mcb1',
        kind: 'mcb',
        tag: 'Q1',
        labelEn: 'MCB',
        labelId: 'MCB',
        coachEn: 'Breaker',
        coachId: 'MCB',
        x: 150,
        y: 0,
        width: 80,
        height: 80,
        pins: [{ id: 'IN', label: 'IN', role: 'phase', dx: 40, dy: 10 }],
      },
    ]
    const onePhaseWire: WireConnection = {
      id: 'w-1p',
      fromComponentId: 'sup1',
      fromPinId: 'L1',
      toComponentId: 'mcb1',
      toPinId: 'IN',
      wireType: 'L1',
    }
    expect(classifyWireGauge(onePhaseWire, onePhaseComps)).toBe('standard')
  })

  it('maps new PR #73 3-Phase hardware into proper IEC 60617 tiers, tags, and SLD ratings', () => {
    expect(getComponentTier('mccb-3p')).toBe('supply')
    expect(getComponentTier('elcb-4p')).toBe('supply')
    expect(getComponentTier('pfr-3p')).toBe('supply')
    expect(getComponentTier('busbar-3p')).toBe('supply')
    expect(getComponentTier('panel-meter-3p')).toBe('supply')
    expect(getComponentTier('motor3p-yd')).toBe('load')
    expect(getComponentTier('pilot-lamp')).toBe('load')
    expect(getComponentTier('pilot-rst')).toBe('load')
    expect(getComponentTier('buzzer-panel')).toBe('load')

    const makeDummy = (kind: BoardComponentDef['kind']): BoardComponentDef => ({
      id: kind,
      kind,
      tag: '',
      labelEn: kind,
      labelId: kind,
      coachEn: '',
      coachId: '',
      x: 0,
      y: 0,
      width: 100,
      height: 80,
      pins: [],
    })
    expect(getIecReferenceTag(makeDummy('pfr-3p'), 0)).toBe('KF1')
    expect(getIecReferenceTag(makeDummy('timer-h3cr'), 0)).toBe('KT1')
    expect(getIecReferenceTag(makeDummy('motor3p-yd'), 0)).toBe('M1')
    expect(getIecReferenceTag(makeDummy('mccb-3p'), 0)).toBe('Q1')
    expect(getIecReferenceTag(makeDummy('panel-meter-3p'), 0)).toBe('P1')

    const pfrScenario = THREE_PHASE_SCENARIOS.find((s) => s.number === 8)!
    const pfrComps = pfrScenario.buildLoadout().customComponents!
    const sim = solveCircuit(pfrComps, [], false, {})
    const multi = buildIecMultiLineLayout(pfrComps, [], sim)
    const sld = buildIecSingleLineLayout(pfrComps, [], sim, 'id', 230)

    expect(multi.isThreePhase).toBe(true)
    expect(sld.isThreePhase).toBe(true)
    expect(multi.nodes.length).toBe(pfrComps.length)
  })

  it('renders IecSchematicModal via SSR cleanly for Star-Delta and PFR 3-Phase scenarios', () => {
    const starDelta = THREE_PHASE_SCENARIOS.find((s) => s.number === 5)!
    const comps = starDelta.buildLoadout().customComponents!
    const supply = comps.find((c) => c.kind === 'supply-3p')!
    const mcb = comps.find((c) => c.kind === 'mcb-3p')!
    const km1 = comps.find((c) => c.kind === 'contactor')!
    const timer = comps.find((c) => c.kind === 'timer-h3cr')!

    const wires: WireConnection[] = [
      {
        id: 'w1',
        fromComponentId: supply.id,
        fromPinId: 'L1',
        toComponentId: mcb.id,
        toPinId: 'L1',
        wireType: 'L1',
      },
      {
        id: 'w2',
        fromComponentId: timer.id,
        fromPinId: '8',
        toComponentId: km1.id,
        toPinId: 'A1',
        wireType: 'L1',
      },
    ]
    const sim = solveCircuit(comps, wires, true, {})
    const html = renderToStaticMarkup(
      createElement(IecSchematicModal, {
        open: true,
        locale: 'id',
        exerciseTitle: starDelta.titleId,
        supplyVoltage: 230,
        components: comps,
        wires,
        sim,
        mcbClosed: true,
        mcbStates: {},
        switchStates: {},
        dimmerLevels: {},
        ldrNightMode: false,
        wireColorOverrides: TEST_WIRE_COLORS,
        onToggleMcb: () => {},
        onToggleSwitch: () => {},
        onToggleLdr: () => {},
        onCycleDimmer: () => {},
        onClose: () => {},
      }),
    )

    expect(html).toContain('Daya 400V')
    expect(html).toContain('Kontrol 230V')
    expect(html).toContain('data-schematic-gauge="power400"')
    expect(html).toContain('data-schematic-gauge="control230"')
    expect(html).toContain('Y / Δ')
  })
})
