import { useMemo, useRef, useState } from 'react'
import {
  Activity,
  Download,
  GitBranch,
  Layers,
  Power,
  X,
} from 'lucide-react'
import type {
  BoardComponentDef,
  Locale,
  SimulationResult,
  WireConnection,
  WireType,
} from '../../types/circuit'
import {
  buildIecMultiLineLayout,
  buildIecSingleLineLayout,
  type SchematicSymbolNode,
} from '../../utils/iecSchematicBuilder'
import { WIRE_GAUGE_METRICS } from '../../utils/wireRouting'

type SchematicViewMode = 'multiline' | 'sld'

interface IecSchematicModalProps {
  open: boolean
  locale: Locale
  exerciseTitle: string
  supplyVoltage: number
  components: BoardComponentDef[]
  wires: WireConnection[]
  sim: SimulationResult
  mcbClosed: boolean
  mcbStates: Record<string, boolean>
  switchStates: Record<string, boolean>
  dimmerLevels: Record<string, number>
  ldrNightMode: boolean
  wireColorOverrides: Record<WireType, string>
  onToggleMcb: () => void
  onToggleSwitch: (switchKey: string) => void
  onToggleLdr: () => void
  onCycleDimmer: (compId: string) => void
  onClose: () => void
}

function renderIecSymbolBody(
  node: SchematicSymbolNode,
  opts: {
    sim: SimulationResult
    mcbClosed: boolean
    mcbStates: Record<string, boolean>
    switchStates: Record<string, boolean>
    dimmerLevels: Record<string, number>
    ldrNightMode: boolean
    supplyVoltage: number
    locale: Locale
    onToggleMcb: () => void
    onToggleSwitch: (key: string) => void
    onToggleLdr: () => void
    onCycleDimmer: (compId: string) => void
  },
) {
  const { component: comp, cx, cy } = node
  const {
    sim,
    mcbClosed,
    mcbStates,
    switchStates,
    dimmerLevels,
    ldrNightMode,
    supplyVoltage,
    onToggleMcb,
    onToggleSwitch,
    onToggleLdr,
    onCycleDimmer,
  } = opts

  const isLampEnergized = sim.energizedLampIds.includes(comp.id)
  const isSocketEnergized = sim.energizedSocketIds.includes(comp.id)
  const isSocketGrounded = sim.groundedSocketIds.includes(comp.id)
  const isTripped = sim.trippedMcbIds.includes(comp.id) || sim.mcbTripped
  const isMcbOn = mcbClosed && mcbStates[comp.id] !== false && !isTripped
  const isSwOn = Boolean(switchStates[comp.id])

  // 1. Supply Feeder (1-Phase or 3-Phase)
  if (comp.kind === 'supply' || comp.kind === 'supply-3p') {
    const w = comp.kind === 'supply-3p' ? 152 : 120
    return (
      <g>
        <rect
          x={cx - w / 2}
          y={cy - 34}
          width={w}
          height={44}
          rx={6}
          fill="#0F172A"
          stroke="#334155"
          strokeWidth={1.8}
        />
        <text
          x={cx}
          y={cy - 15}
          textAnchor="middle"
          fill="#38BDF8"
          fontSize={10}
          fontWeight={800}
          fontFamily="JetBrains Mono, monospace"
        >
          {comp.kind === 'supply-3p' ? '3Φ 400V~ MAINS' : `1Φ ${supplyVoltage}V~ MAINS`}
        </text>
        <text
          x={cx}
          y={cy + 1}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize={8.5}
          fontFamily="JetBrains Mono, monospace"
        >
          {comp.kind === 'supply-3p' ? 'L1 · L2 · L3 · N · PE' : '50Hz · L1 · N · PE'}
        </text>
      </g>
    )
  }

  // 2. MCB 1P / 3P / MCCB 3P / RCBO (IEC 60617 Circuit Breaker symbol)
  if (
    comp.kind === 'mcb' ||
    comp.kind === 'mcb-3p' ||
    comp.kind === 'mccb-3p' ||
    comp.kind === 'rcbo'
  ) {
    const strokeCol = isTripped ? '#DC2626' : isMcbOn ? '#16A34A' : '#334155'
    const ratingBadge = isTripped
      ? 'TRIP!'
      : comp.kind === 'mccb-3p'
        ? `MCCB`
        : comp.ratingAmps
          ? `C${comp.ratingAmps}`
          : 'MCB'
    return (
      <g
        style={{ cursor: 'pointer' }}
        onClick={onToggleMcb}
        role="button"
        aria-label={`Toggle ${comp.labelEn}`}
      >
        <rect
          x={cx - 32}
          y={cy - 30}
          width={64}
          height={60}
          rx={6}
          fill={isTripped ? '#FEF2F2' : '#FFFFFF'}
          stroke={strokeCol}
          strokeWidth={comp.kind === 'mccb-3p' ? 2.2 : 1.6}
          strokeDasharray="3 2"
        />
        {/* Upper contact cross (IEC breaker symbol) */}
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy - 14} stroke={strokeCol} strokeWidth={2.2} />
        <line x1={cx - 5} y1={cy - 19} x2={cx + 5} y2={cy - 9} stroke={strokeCol} strokeWidth={1.8} />
        <line x1={cx + 5} y1={cy - 19} x2={cx - 5} y2={cy - 9} stroke={strokeCol} strokeWidth={1.8} />
        {/* Hinged breaker contact blade */}
        <line
          x1={cx}
          y1={cy + 14}
          x2={isMcbOn ? cx : cx - 14}
          y2={cy - 13}
          stroke={strokeCol}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        {/* Thermal/magnetic trip arc symbol */}
        <rect
          x={cx + 6}
          y={cy - 4}
          width={9}
          height={9}
          fill="none"
          stroke={strokeCol}
          strokeWidth={1.3}
        />
        <line x1={cx} y1={cy + 14} x2={cx} y2={cy + 34} stroke={strokeCol} strokeWidth={2.2} />
        <text
          x={cx + 20}
          y={cy + 25}
          textAnchor="middle"
          fontSize={8}
          fontWeight={800}
          fill={strokeCol}
          fontFamily="JetBrains Mono, monospace"
        >
          {ratingBadge}
        </text>
      </g>
    )
  }

  // 3. ELCB / RCCB 30mA (2-pole or 4-pole 3-Phase linked breaker + toroidal sensing oval)
  if (comp.kind === 'elcb' || comp.kind === 'elcb-4p') {
    const strokeCol = sim.elcbTripped ? '#DC2626' : '#0284C7'
    return (
      <g>
        <rect
          x={cx - 38}
          y={cy - 30}
          width={76}
          height={60}
          rx={6}
          fill={sim.elcbTripped ? '#FEF2F2' : '#FFFFFF'}
          stroke={strokeCol}
          strokeWidth={1.6}
        />
        {/* Left Pole (L) & Right Pole (N) */}
        <line x1={cx - 24} y1={cy - 34} x2={cx - 24} y2={cy - 12} stroke={strokeCol} strokeWidth={2} />
        <line
          x1={cx - 24}
          y1={cy + 14}
          x2={sim.elcbTripped ? cx - 32 : cx - 24}
          y2={cy - 12}
          stroke={strokeCol}
          strokeWidth={2.2}
        />
        <line x1={cx - 24} y1={cy + 14} x2={cx - 24} y2={cy + 34} stroke={strokeCol} strokeWidth={2} />

        <line x1={cx + 24} y1={cy - 34} x2={cx + 24} y2={cy - 12} stroke={strokeCol} strokeWidth={2} />
        <line
          x1={cx + 24}
          y1={cy + 14}
          x2={sim.elcbTripped ? cx + 16 : cx + 24}
          y2={cy - 12}
          stroke={strokeCol}
          strokeWidth={2.2}
        />
        <line x1={cx + 24} y1={cy + 14} x2={cx + 24} y2={cy + 34} stroke={strokeCol} strokeWidth={2} />

        {/* Toroidal Core Oval + Mechanical Link */}
        <ellipse
          cx={cx}
          cy={cy + 2}
          rx={30}
          ry={7}
          fill="none"
          stroke="#0284C7"
          strokeWidth={1.4}
          strokeDasharray="3 2"
        />
        <text
          x={cx}
          y={cy - 16}
          textAnchor="middle"
          fontSize={8}
          fontWeight={800}
          fill={strokeCol}
          fontFamily="JetBrains Mono, monospace"
        >
          {sim.elcbTripped ? 'TRIP 30mA' : comp.kind === 'elcb-4p' ? '3Φ 30mA' : 'IΔn 30mA'}
        </text>
      </g>
    )
  }

  // 4. Lamps & Ceiling/Wall Lighting Loads (Classic IEC 60617 Circle + Cross ⊗)
  if (
    comp.kind.startsWith('lamp') ||
    comp.kind === 'bell' ||
    comp.kind === 'exhaust-fan' ||
    comp.kind === 'ceiling-fan'
  ) {
    const r = 24
    return (
      <g>
        {isLampEnergized && (
          <circle cx={cx} cy={cy} r={33} fill="rgba(250, 204, 21, 0.34)" />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={isLampEnergized ? '#FEF08A' : '#FFFFFF'}
          stroke={isLampEnergized ? '#CA8A04' : '#1E293B'}
          strokeWidth={2.2}
        />
        {comp.kind === 'bell' ? (
          <path
            d={`M ${cx - 12} ${cy + 6} A 12 12 0 0 1 ${cx + 12} ${cy + 6} Z`}
            fill="none"
            stroke="#1E293B"
            strokeWidth={1.8}
          />
        ) : comp.kind === 'exhaust-fan' || comp.kind === 'ceiling-fan' ? (
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fontSize={12}
            fontWeight={800}
            fill="#1E293B"
            fontFamily="JetBrains Mono, monospace"
          >
            M 1~
          </text>
        ) : (
          <>
            <line x1={cx - 16} y1={cy - 16} x2={cx + 16} y2={cy + 16} stroke="#1E293B" strokeWidth={2} />
            <line x1={cx + 16} y1={cy - 16} x2={cx - 16} y2={cy + 16} stroke="#1E293B" strokeWidth={2} />
          </>
        )}
        {/* Top leads to pin coordinates */}
        <line x1={cx - 20} y1={cy - 30} x2={cx - 14} y2={cy - 18} stroke="#1E293B" strokeWidth={1.6} />
        <line x1={cx + 20} y1={cy - 30} x2={cx + 14} y2={cy - 18} stroke="#1E293B" strokeWidth={1.6} />
        {comp.watts && (
          <text
            x={cx}
            y={cy + 38}
            textAnchor="middle"
            fontSize={9}
            fontWeight={700}
            fill={isLampEnergized ? '#A16207' : '#64748B'}
            fontFamily="JetBrains Mono, monospace"
          >
            {comp.watts}W {isLampEnergized ? '· ON' : ''}
          </text>
        )}
      </g>
    )
  }

  // 5. Wall Socket Outlets (IEC 60617 Semi-Circle + Protective Earth ⏚ — supports Single, Double, USB, IP66)
  if (
    comp.kind === 'socket' ||
    comp.kind === 'socket-double' ||
    comp.kind === 'socket-usb' ||
    comp.kind === 'socket-ip66'
  ) {
    const strokeCol = isSocketEnergized ? '#16A34A' : '#1E293B'
    const variantBadge =
      comp.kind === 'socket-double'
        ? '2×'
        : comp.kind === 'socket-usb'
          ? 'USB'
          : comp.kind === 'socket-ip66'
            ? 'IP66'
            : ''
    return (
      <g>
        <rect
          x={cx - 38}
          y={cy - 26}
          width={76}
          height={52}
          rx={8}
          fill={isSocketEnergized ? '#F0FDF4' : '#FFFFFF'}
          stroke={strokeCol}
          strokeWidth={1.8}
        />
        {/* IEC Receptacle Arc */}
        <path
          d={`M ${cx - 14} ${cy + 6} A 14 14 0 0 1 ${cx + 14} ${cy + 6}`}
          fill="none"
          stroke={strokeCol}
          strokeWidth={2.2}
        />
        <line x1={cx} y1={cy - 8} x2={cx} y2={cy - 20} stroke={strokeCol} strokeWidth={2} />
        {/* Earth prong bar */}
        <line
          x1={cx - 8}
          y1={cy + 14}
          x2={cx + 8}
          y2={cy + 14}
          stroke={isSocketGrounded ? '#16A34A' : '#94A3B8'}
          strokeWidth={2}
        />
        <line
          x1={cx - 5}
          y1={cy + 18}
          x2={cx + 5}
          y2={cy + 18}
          stroke={isSocketGrounded ? '#16A34A' : '#94A3B8'}
          strokeWidth={1.6}
        />
        {variantBadge && (
          <text
            x={cx + 22}
            y={cy - 12}
            textAnchor="middle"
            fontSize={7.5}
            fontWeight={800}
            fill="#2563EB"
            fontFamily="JetBrains Mono, monospace"
          >
            {variantBadge}
          </text>
        )}
        <text
          x={cx}
          y={cy + 38}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill={isSocketGrounded ? '#15803D' : '#D97706'}
          fontFamily="JetBrains Mono, monospace"
        >
          {isSocketEnergized ? `${supplyVoltage}V` : '0V'} · {isSocketGrounded ? 'PE ✓' : 'NO PE'}
        </text>
      </g>
    )
  }

  // 5b. Ceramic Fuse Box (IEC 60617 rectangle with continuous through-line fuse link)
  if (comp.kind === 'fuse-box') {
    const strokeCol = isTripped ? '#DC2626' : '#1E293B'
    return (
      <g>
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy + 34} stroke={strokeCol} strokeWidth={2} strokeDasharray={isTripped ? '4 4' : undefined} />
        <rect
          x={cx - 11}
          y={cy - 20}
          width={22}
          height={40}
          rx={2}
          fill={isTripped ? '#FEF2F2' : '#FFFFFF'}
          stroke={strokeCol}
          strokeWidth={2}
        />
        <line x1={cx} y1={cy - 20} x2={cx} y2={cy + 20} stroke={isTripped ? '#DC2626' : '#D97706'} strokeWidth={1.8} strokeDasharray={isTripped ? '3 3' : undefined} />
        <text
          x={cx + 26}
          y={cy + 3}
          textAnchor="middle"
          fontSize={8}
          fontWeight={800}
          fill={strokeCol}
          fontFamily="JetBrains Mono, monospace"
        >
          {isTripped ? 'BLOWN' : '10A'}
        </text>
      </g>
    )
  }

  // 5c. Magnetic Ballast Choke (IEC 60617 3-arc inductor + laminated core bar)
  if (comp.kind === 'ballast') {
    return (
      <g>
        <rect x={cx - 38} y={cy - 22} width={76} height={44} rx={6} fill="#FFFFFF" stroke="#334155" strokeWidth={1.6} />
        <path
          d={`M ${cx - 24} ${cy + 4} A 8 8 0 0 1 ${cx - 8} ${cy + 4} A 8 8 0 0 1 ${cx + 8} ${cy + 4} A 8 8 0 0 1 ${cx + 24} ${cy + 4}`}
          fill="none"
          stroke="#B45309"
          strokeWidth={2.2}
        />
        <line x1={cx - 24} y1={cy - 9} x2={cx + 24} y2={cy - 9} stroke="#334155" strokeWidth={1.8} />
        <text x={cx} y={cy + 17} textAnchor="middle" fontSize={7.5} fontWeight={800} fill="#475569" fontFamily="JetBrains Mono, monospace">
          L · 36W
        </text>
      </g>
    )
  }

  // 5d. Fluorescent Starter S10 (IEC 60617 glow-discharge bimetal bulb)
  if (comp.kind === 'starter-tl') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={20} fill="#FFF7ED" stroke="#EA580C" strokeWidth={1.8} />
        <line x1={cx - 8} y1={cy - 7} x2={cx - 8} y2={cy + 8} stroke="#334155" strokeWidth={2} />
        <path d={`M ${cx + 8} ${cy + 8} L ${cx + 8} ${cy - 4} L ${cx + 2} ${cy - 7}`} fill="none" stroke="#EA580C" strokeWidth={2} />
        <text x={cx} y={cy + 31} textAnchor="middle" fontSize={7.5} fontWeight={800} fill="#C2410C" fontFamily="JetBrains Mono, monospace">
          S10
        </text>
      </g>
    )
  }

  // 5e. Omron H3CR-A8 Time Delay Relay (IEC 60617 ON-delay coil with left cross box)
  if (comp.kind === 'timer-h3cr') {
    const strokeCol = isSwOn ? '#EA580C' : '#334155'
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)}>
        <rect x={cx - 38} y={cy - 24} width={76} height={48} rx={5} fill={isSwOn ? '#FFF7ED' : '#FFFFFF'} stroke={strokeCol} strokeWidth={1.8} />
        {/* IEC 60617 ON-delay cross hatch on left side of coil */}
        <line x1={cx - 18} y1={cy - 24} x2={cx - 18} y2={cy + 24} stroke={strokeCol} strokeWidth={1.5} />
        <line x1={cx - 38} y1={cy - 24} x2={cx - 18} y2={cy + 24} stroke={strokeCol} strokeWidth={1.4} />
        <line x1={cx - 18} y1={cy - 24} x2={cx - 38} y2={cy + 24} stroke={strokeCol} strokeWidth={1.4} />
        <text x={cx + 10} y={cy - 2} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          KT
        </text>
        <text x={cx + 10} y={cy + 12} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#64748B" fontFamily="JetBrains Mono, monospace">
          {isSwOn ? 'OUT ON' : '3s DELAY'}
        </text>
      </g>
    )
  }

  // 6. 3-Phase Induction Motor (IEC Circle M 3~) — supports 3-Term DOL/Fwd-Rev & 6-Term Star-Delta (Y-Δ)
  if (comp.kind === 'motor3p' || comp.kind === 'motor3p-yd') {
    const isYd = comp.kind === 'motor3p-yd'
    const ydMode = sim.motorStarDeltaMode
    const strokeCol =
      isYd && ydMode === 'fault'
        ? '#DC2626'
        : isYd && ydMode === 'star'
          ? '#0284C7'
          : sim.motorRunning
            ? '#16A34A'
            : '#1E293B'
    const fillCol =
      isYd && ydMode === 'fault'
        ? '#FEF2F2'
        : isYd && ydMode === 'star'
          ? '#E0F2FE'
          : sim.motorRunning
            ? '#DCFCE7'
            : '#FFFFFF'
    const statusLabel = isYd
      ? ydMode === 'fault'
        ? 'Y-Δ FAULT!'
        : ydMode === 'star'
          ? 'Y · 33% (960 RPM)'
          : ydMode === 'delta'
            ? 'Δ · 100% (1450 RPM)'
            : 'Y-Δ · STOP'
      : sim.motorRunning
        ? sim.motorDirection === 'ccw'
          ? 'REV ↺'
          : 'FWD ↻'
        : 'STOP'
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={27}
          fill={fillCol}
          stroke={strokeCol}
          strokeWidth={2.4}
        />
        <text
          x={cx}
          y={isYd ? cy : cy + 4}
          textAnchor="middle"
          fontSize={12.5}
          fontWeight={800}
          fill={strokeCol}
          fontFamily="JetBrains Mono, monospace"
        >
          M 3~
        </text>
        {isYd && (
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={800}
            fill={strokeCol}
            fontFamily="JetBrains Mono, monospace"
          >
            Y / Δ
          </text>
        )}
        <text
          x={cx}
          y={cy + 40}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={800}
          fill={strokeCol}
          fontFamily="JetBrains Mono, monospace"
        >
          {statusLabel}
        </text>
      </g>
    )
  }

  // 6b. Phase Failure Relay (PFR) — IEC 60617 3-Phase Voltage Monitor
  if (comp.kind === 'pfr-3p') {
    const pfrL1 = sim.phaseL1Nodes.includes(`${comp.id}:L1`)
    const pfrL2 = sim.phaseL2Nodes.includes(`${comp.id}:L2`)
    const pfrL3 = sim.phaseL3Nodes.includes(`${comp.id}:L3`)
    const pfrOk = pfrL1 && pfrL2 && pfrL3
    const pfrFault = !pfrOk && (pfrL1 || pfrL2 || pfrL3)
    const strokeCol = pfrFault ? '#DC2626' : pfrOk ? '#16A34A' : '#334155'
    return (
      <g>
        <rect
          x={cx - 40}
          y={cy - 26}
          width={80}
          height={52}
          rx={6}
          fill={pfrFault ? '#FEF2F2' : pfrOk ? '#F0FDF4' : '#FFFFFF'}
          stroke={strokeCol}
          strokeWidth={1.8}
        />
        <text x={cx} y={cy - 5} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          U&lt; · 3Φ
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize={7.8} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          {pfrFault ? 'PHASE LOSS' : pfrOk ? 'PFR OK ✓' : 'PFR IDLE'}
        </text>
      </g>
    )
  }

  // 6c. 3-Phase Copper Busbar (R-S-T)
  if (comp.kind === 'busbar-3p') {
    return (
      <g>
        <rect x={cx - 56} y={cy - 20} width={112} height={40} rx={5} fill="#0F172A" stroke="#475569" strokeWidth={1.6} />
        <line x1={cx - 44} y1={cy - 9} x2={cx + 44} y2={cy - 9} stroke="#DC2626" strokeWidth={3} />
        <line x1={cx - 44} y1={cy} x2={cx + 44} y2={cy} stroke="#D97706" strokeWidth={3} />
        <line x1={cx - 44} y1={cy + 9} x2={cx + 44} y2={cy + 9} stroke="#94A3B8" strokeWidth={3} />
      </g>
    )
  }

  // 6d. Digital 3-Phase Panel Meter (Voltmeter / Ammeter)
  if (comp.kind === 'panel-meter-3p') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={24} fill="#0F172A" stroke="#0284C7" strokeWidth={2} />
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize={10} fontWeight={800} fill="#38BDF8" fontFamily="JetBrains Mono, monospace">
          V / A
        </text>
        <text x={cx} y={cy + 11} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#4ADE80" fontFamily="JetBrains Mono, monospace">
          {mcbClosed ? '400V' : '0V'}
        </text>
      </g>
    )
  }

  // 6e. Emergency Stop (Red Mushroom NC Switch — Clickable!)
  if (comp.kind === 'estop') {
    const strokeCol = isSwOn ? '#DC2626' : '#B91C1C'
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)} role="button">
        <rect x={cx - 32} y={cy - 26} width={64} height={52} rx={6} fill={isSwOn ? '#FEE2E2' : '#FFFBEB'} stroke={strokeCol} strokeWidth={1.8} />
        <path d={`M ${cx - 18} ${cy - 6} A 18 14 0 0 1 ${cx + 18} ${cy - 6} Z`} fill="#EF4444" stroke="#991B1B" strokeWidth={1.6} />
        <line x1={cx} y1={cy - 6} x2={cx} y2={cy + 12} stroke="#991B1B" strokeWidth={2.2} />
        <text x={cx} y={cy + 21} textAnchor="middle" fontSize={7.5} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          {isSwOn ? 'STOPPED!' : 'E-STOP NC'}
        </text>
      </g>
    )
  }

  // 6f. Selector Switch Manual-0-Auto (Clickable!)
  if (comp.kind === 'selector-moa') {
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)} role="button">
        <rect x={cx - 34} y={cy - 26} width={68} height={52} rx={6} fill="#FFFFFF" stroke="#2563EB" strokeWidth={1.6} strokeDasharray="3 2" />
        <circle cx={cx} cy={cy - 2} r={14} fill="#F8FAFC" stroke="#334155" strokeWidth={1.6} />
        <line x1={cx} y1={cy - 2} x2={isSwOn ? cx + 9 : cx - 9} y2={cy - 10} stroke="#2563EB" strokeWidth={2.4} strokeLinecap="round" />
        <text x={cx} y={cy + 21} textAnchor="middle" fontSize={7.5} fontWeight={800} fill="#1E40AF" fontFamily="JetBrains Mono, monospace">
          M · 0 · A
        </text>
      </g>
    )
  }

  // 6g. Mechanical Limit Switch (Clickable!)
  if (comp.kind === 'limit-switch') {
    const strokeCol = isSwOn ? '#D97706' : '#334155'
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)} role="button">
        <rect x={cx - 32} y={cy - 26} width={64} height={52} rx={6} fill={isSwOn ? '#FFFBEB' : '#FFFFFF'} stroke={strokeCol} strokeWidth={1.6} />
        <circle cx={cx - 12} cy={cy - 10} r={5} fill="#FEF3C7" stroke={strokeCol} strokeWidth={1.6} />
        <line x1={cx - 8} y1={cy - 7} x2={cx + 12} y2={cy + 8} stroke={strokeCol} strokeWidth={2.2} strokeLinecap="round" />
        <text x={cx} y={cy + 21} textAnchor="middle" fontSize={7.5} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          {isSwOn ? 'LIMIT HIT' : 'LS · NO/NC'}
        </text>
      </g>
    )
  }

  // 6h. Industrial Pilot Lamps & Buzzer Alarm
  if (
    comp.kind === 'pilot-lamp' ||
    comp.kind === 'pilot-rst' ||
    comp.kind === 'buzzer-panel'
  ) {
    const strokeCol = isLampEnergized ? '#16A34A' : '#334155'
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={22}
          fill={isLampEnergized ? (comp.kind === 'buzzer-panel' ? '#FEE2E2' : '#DCFCE7') : '#FFFFFF'}
          stroke={isLampEnergized && comp.kind === 'buzzer-panel' ? '#DC2626' : strokeCol}
          strokeWidth={2}
        />
        {comp.kind === 'buzzer-panel' ? (
          <path d={`M ${cx - 10} ${cy + 6} A 10 10 0 0 1 ${cx + 10} ${cy + 6} Z`} fill="none" stroke={isLampEnergized ? '#DC2626' : '#334155'} strokeWidth={1.8} />
        ) : (
          <>
            <line x1={cx - 14} y1={cy - 14} x2={cx + 14} y2={cy + 14} stroke={strokeCol} strokeWidth={1.8} />
            <line x1={cx + 14} y1={cy - 14} x2={cx - 14} y2={cy + 14} stroke={strokeCol} strokeWidth={1.8} />
          </>
        )}
        <text x={cx} y={cy + 34} textAnchor="middle" fontSize={7.8} fontWeight={800} fill={strokeCol} fontFamily="JetBrains Mono, monospace">
          {comp.kind === 'pilot-rst' ? 'R · S · T' : comp.kind === 'buzzer-panel' ? (isLampEnergized ? 'ALARM!' : 'BUZZER') : isLampEnergized ? 'PILOT ON' : 'PILOT'}
        </text>
      </g>
    )
  }

  // 7. Switches (Single, Series, Hotel, Cross, Dimmer, LDR, PIR, etc.) — Clickable Live Sync!
  if (comp.kind === 'switch-hotel') {
    const toT1 = isSwOn
    return (
      <g
        style={{ cursor: 'pointer' }}
        onClick={() => onToggleSwitch(comp.id)}
        role="button"
      >
        <rect
          x={cx - 34}
          y={cy - 30}
          width={68}
          height={60}
          rx={6}
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
        <circle cx={cx} cy={cy - 18} r={3.5} fill="#2563EB" />
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy - 18} stroke="#1E293B" strokeWidth={2} />
        {/* SPDT wiper arm */}
        <line
          x1={cx}
          y1={cy - 15}
          x2={toT1 ? cx - 26 : cx + 26}
          y2={cy + 18}
          stroke="#2563EB"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle cx={cx - 26} cy={cy + 18} r={3} fill={toT1 ? '#16A34A' : '#94A3B8'} />
        <circle cx={cx + 26} cy={cy + 18} r={3} fill={!toT1 ? '#16A34A' : '#94A3B8'} />
        <line x1={cx - 26} y1={cy + 18} x2={cx - 26} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
        <line x1={cx + 26} y1={cy + 18} x2={cx + 26} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
      </g>
    )
  }

  if (comp.kind === 'switch-series') {
    const g1 = switchStates[`${comp.id}:1`] !== false && (switchStates[`${comp.id}:1`] ?? switchStates[comp.id] ?? false)
    const g2 = switchStates[`${comp.id}:2`] !== false && (switchStates[`${comp.id}:2`] ?? switchStates[comp.id] ?? false)
    return (
      <g>
        <rect
          x={cx - 38}
          y={cy - 30}
          width={76}
          height={60}
          rx={6}
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy - 16} stroke="#1E293B" strokeWidth={2} />
        <line x1={cx - 26} y1={cy - 16} x2={cx + 26} y2={cy - 16} stroke="#1E293B" strokeWidth={1.8} />
        {/* Gang 1 */}
        <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(`${comp.id}:1`)}>
          <circle cx={cx - 26} cy={cy - 16} r={3} fill="#2563EB" />
          <line
            x1={cx - 26}
            y1={cy + 16}
            x2={g1 ? cx - 26 : cx - 35}
            y2={cy - 14}
            stroke={g1 ? '#16A34A' : '#64748B'}
            strokeWidth={2.4}
          />
          <line x1={cx - 26} y1={cy + 16} x2={cx - 26} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
        </g>
        {/* Gang 2 */}
        <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(`${comp.id}:2`)}>
          <circle cx={cx + 26} cy={cy - 16} r={3} fill="#2563EB" />
          <line
            x1={cx + 26}
            y1={cy + 16}
            x2={g2 ? cx + 26 : cx + 17}
            y2={cy - 14}
            stroke={g2 ? '#16A34A' : '#64748B'}
            strokeWidth={2.4}
          />
          <line x1={cx + 26} y1={cy + 16} x2={cx + 26} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
        </g>
      </g>
    )
  }

  if (comp.kind === 'switch-cross') {
    const crossed = isSwOn
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)}>
        <rect
          x={cx - 36}
          y={cy - 30}
          width={72}
          height={60}
          rx={6}
          fill="#FFFFFF"
          stroke="#7C3AED"
          strokeWidth={1.6}
        />
        {crossed ? (
          <>
            <line x1={cx - 24} y1={cy - 34} x2={cx + 24} y2={cy + 34} stroke="#7C3AED" strokeWidth={2.2} />
            <line x1={cx + 24} y1={cy - 34} x2={cx - 24} y2={cy + 34} stroke="#7C3AED" strokeWidth={2.2} />
          </>
        ) : (
          <>
            <line x1={cx - 24} y1={cy - 34} x2={cx - 24} y2={cy + 34} stroke="#16A34A" strokeWidth={2.2} />
            <line x1={cx + 24} y1={cy - 34} x2={cx + 24} y2={cy + 34} stroke="#16A34A" strokeWidth={2.2} />
          </>
        )}
      </g>
    )
  }

  if (comp.kind === 'ldr') {
    return (
      <g style={{ cursor: 'pointer' }} onClick={onToggleLdr}>
        <rect
          x={cx - 38}
          y={cy - 28}
          width={76}
          height={56}
          rx={8}
          fill={ldrNightMode ? '#1E293B' : '#FFFBEB'}
          stroke={ldrNightMode ? '#38BDF8' : '#D97706'}
          strokeWidth={1.8}
        />
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          fontSize={10}
          fontWeight={800}
          fill={ldrNightMode ? '#38BDF8' : '#B45309'}
          fontFamily="JetBrains Mono, monospace"
        >
          LDR · B1
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill={ldrNightMode ? '#F8FAFC' : '#92400E'}
        >
          {ldrNightMode ? '🌙 NIGHT (ON)' : '☀️ DAY (OFF)'}
        </text>
      </g>
    )
  }

  if (comp.kind === 'switch-dimmer') {
    const pct = dimmerLevels[comp.id] ?? 100
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onCycleDimmer(comp.id)}>
        <rect
          x={cx - 32}
          y={cy - 28}
          width={64}
          height={56}
          rx={6}
          fill="#FFFFFF"
          stroke="#D97706"
          strokeWidth={1.8}
        />
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy - 12} stroke="#1E293B" strokeWidth={2} />
        <line x1={cx} y1={cy + 12} x2={cx} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
        <line x1={cx - 12} y1={cy + 10} x2={cx + 12} y2={cy - 10} stroke="#D97706" strokeWidth={2.2} />
        <text
          x={cx}
          y={cy + 22}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={800}
          fill="#B45309"
          fontFamily="JetBrains Mono, monospace"
        >
          DIM {pct}%
        </text>
      </g>
    )
  }

  if (comp.kind.startsWith('switch-')) {
    const strokeCol = isSwOn ? '#16A34A' : '#475569'
    return (
      <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(comp.id)}>
        <rect
          x={cx - 30}
          y={cy - 28}
          width={60}
          height={56}
          rx={6}
          fill="#FFFFFF"
          stroke={strokeCol}
          strokeWidth={1.6}
          strokeDasharray="3 2"
        />
        <line x1={cx} y1={cy - 34} x2={cx} y2={cy - 14} stroke="#1E293B" strokeWidth={2} />
        <circle cx={cx} cy={cy - 14} r={3.2} fill={strokeCol} />
        {/* Classic IEC hinged switch arm */}
        <line
          x1={cx}
          y1={cy + 14}
          x2={isSwOn ? cx : cx - 15}
          y2={cy - 13}
          stroke={strokeCol}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy + 14} r={3.2} fill={strokeCol} />
        <line x1={cx} y1={cy + 14} x2={cx} y2={cy + 34} stroke="#1E293B" strokeWidth={2} />
      </g>
    )
  }

  // 8. Generic IEC Box Symbol (Contactor KM, TOR F1, Pushbutton, Busbar, kWh Meter, etc.)
  const isLatched = sim.latchedContactorIds.includes(comp.id)
  return (
    <g>
      <rect
        x={cx - 48}
        y={cy - 26}
        width={96}
        height={52}
        rx={6}
        fill={isLatched ? '#EFF6FF' : '#FFFFFF'}
        stroke={isLatched ? '#2563EB' : '#334155'}
        strokeWidth={1.8}
      />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize={10.5}
        fontWeight={800}
        fill={isLatched ? '#1D4ED8' : '#0F172A'}
        fontFamily="JetBrains Mono, monospace"
      >
        {comp.tag}
      </text>
    </g>
  )
}

export function IecSchematicModal({
  open,
  locale,
  exerciseTitle,
  supplyVoltage,
  components,
  wires,
  sim,
  mcbClosed,
  mcbStates,
  switchStates,
  dimmerLevels,
  ldrNightMode,
  wireColorOverrides,
  onToggleMcb,
  onToggleSwitch,
  onToggleLdr,
  onCycleDimmer,
  onClose,
}: IecSchematicModalProps) {
  const [viewMode, setViewMode] = useState<SchematicViewMode>('multiline')
  const svgExportRef = useRef<SVGSVGElement | null>(null)

  const isEn = locale === 'en'

  const multiLine = useMemo(
    () => buildIecMultiLineLayout(components, wires, sim, wireColorOverrides),
    [components, wires, sim, wireColorOverrides],
  )

  const singleLine = useMemo(
    () =>
      buildIecSingleLineLayout(
        components,
        wires,
        sim,
        locale,
        supplyVoltage,
      ),
    [components, wires, sim, locale, supplyVoltage],
  )

  if (!open) return null

  const handleExportSvg = () => {
    const svgEl = svgExportRef.current
    if (!svgEl) return
    const serializer = new XMLSerializer()
    const raw = serializer.serializeToString(svgEl)
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fuseray-iec-${viewMode}.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      id="iec-schematic-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="iec-schematic-title"
      onClick={onClose}
    >
      <div
        className="academy-modal-card schematic-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="skill-modal-head">
          <div className="skill-modal-brand">
            <span className="brand-mark schematic-icon-badge" aria-hidden="true">
              <GitBranch size={17} strokeWidth={2.4} />
            </span>
            <div>
              <h2 id="iec-schematic-title" className="skill-modal-title">
                {isEn
                  ? 'Live IEC 60617 Schematic & Single-Line Sync'
                  : 'Skema IEC 60617 & Diagram Satu Garis (Live Sync)'}
              </h2>
              <p className="skill-modal-sub">
                {isEn
                  ? 'Auto-generated engineering schematic synced 1:1 with your live 2.5D panel. Click any MCB or switch symbol to test live!'
                  : 'Diagram teknik standar IEC yang sinkron otomatis 1:1 dengan papan 2.5D Anda. Klik simbol MCB atau saklar untuk simulasi langsung!'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-schematic"
            type="button"
            className="skill-skip-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close IEC schematic' : 'Tutup skema IEC'}
          >
            <span>{isEn ? 'Close' : 'Tutup'}</span>
            <X size={14} />
          </button>
        </div>

        {/* Mode Tabs + Live Interactive Controls */}
        <div className="schematic-toolbar">
          <div className="schematic-tabs" role="tablist">
            <button
              id="schematic-tab-multiline"
              type="button"
              role="tab"
              aria-selected={viewMode === 'multiline'}
              className={
                viewMode === 'multiline'
                  ? 'academy-tab academy-tab-active'
                  : 'academy-tab'
              }
              onClick={() => setViewMode('multiline')}
            >
              <Layers size={14} />
              <span>
                {isEn
                  ? 'Wiring Diagram (Multi-Line IEC)'
                  : 'Diagram Pengawatan (Multi-Garis)'}
              </span>
            </button>
            <button
              id="schematic-tab-sld"
              type="button"
              role="tab"
              aria-selected={viewMode === 'sld'}
              className={
                viewMode === 'sld'
                  ? 'academy-tab academy-tab-active'
                  : 'academy-tab'
              }
              onClick={() => setViewMode('sld')}
            >
              <GitBranch size={14} />
              <span>
                {isEn
                  ? 'Single-Line Diagram (SLD)'
                  : 'Diagram Satu Garis (SLD)'}
              </span>
            </button>
          </div>

          <div className="schematic-actions">
            <button
              id="btn-schematic-toggle-mcb"
              type="button"
              className={
                mcbClosed
                  ? 'board-tool-btn schematic-power-on'
                  : 'board-tool-btn catalog-trigger-btn'
              }
              onClick={onToggleMcb}
            >
              <Power size={13} />
              <span>
                {mcbClosed
                  ? isEn
                    ? 'Power: ON'
                    : 'Simulasi: ON'
                  : isEn
                    ? 'Start Sim'
                    : 'Nyalakan MCB'}
              </span>
            </button>
            <button
              id="btn-schematic-export-svg"
              type="button"
              className="board-tool-btn"
              onClick={handleExportSvg}
            >
              <Download size={13} />
              <span>{isEn ? 'Export .SVG' : 'Unduh .SVG'}</span>
            </button>
          </div>
        </div>

        {/* Live Engineering Blueprint Canvas */}
        <div className="schematic-canvas-wrap">
          {viewMode === 'multiline' ? (
            <svg
              ref={svgExportRef}
              id="iec-multiline-svg"
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`0 0 ${multiLine.width} ${multiLine.height}`}
              className="schematic-svg"
            >
              <defs>
                <pattern
                  id="iec-blueprint-grid"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>

              {/* Paper Blueprint Background + Engineering Border */}
              <rect width={multiLine.width} height={multiLine.height} fill="#FFFFFF" />
              <rect width={multiLine.width} height={multiLine.height} fill="url(#iec-blueprint-grid)" />
              <rect
                x={12}
                y={12}
                width={multiLine.width - 24}
                height={multiLine.height - 24}
                fill="none"
                stroke="#334155"
                strokeWidth={1.8}
              />

              {/* Engineering Tier Labels (Left Margin) */}
              <text x={24} y={42} fontSize={9.5} fontWeight={800} fill="#64748B" fontFamily="JetBrains Mono, monospace">
                IEC 60617 / PUIL · {exerciseTitle.toUpperCase()}
              </text>
              <text x={24} y={114} fontSize={9} fontWeight={700} fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                {locale === 'en' ? 'SUPPLY / PROT' : 'SUMBER / PENGAMAN'}
              </text>
              <text x={24} y={312} fontSize={9} fontWeight={700} fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                {locale === 'en' ? 'CONTROL' : 'KONTROL'}
              </text>
              <text x={24} y={507} fontSize={9} fontWeight={700} fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                {locale === 'en' ? 'LOADS' : 'BEBAN'}
              </text>

              {/* Live Status Stamp (Top-Right) */}
              <g transform={`translate(${multiLine.width - 216}, 22)`}>
                <rect
                  width={194}
                  height={26}
                  rx={5}
                  fill={
                    sim.isSafePass
                      ? '#DCFCE7'
                      : sim.shortCircuit || sim.violations.length > 0
                        ? '#FEE2E2'
                        : '#F1F5F9'
                  }
                  stroke={
                    sim.isSafePass
                      ? '#16A34A'
                      : sim.shortCircuit || sim.violations.length > 0
                        ? '#DC2626'
                        : '#CBD5E1'
                  }
                />
                <text
                  x={97}
                  y={16.5}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontWeight={800}
                  fill={
                    sim.isSafePass
                      ? '#15803D'
                      : sim.shortCircuit || sim.violations.length > 0
                        ? '#B91C1C'
                        : '#475569'
                  }
                  fontFamily="JetBrains Mono, monospace"
                >
                  {sim.isSafePass
                    ? locale === 'en'
                      ? `✓ SAFE PASS · ${sim.loadWatts}W (${sim.loadAmps}A)`
                      : `✓ AMAN · ${sim.loadWatts}W (${sim.loadAmps}A)`
                    : sim.shortCircuit
                      ? locale === 'en'
                        ? '⚡ SHORT CIRCUIT TRIP'
                        : '⚡ MCB TRIP · KORSLETING'
                      : locale === 'en'
                        ? `${wires.length} WIRES · ${sim.loadWatts}W`
                        : `${wires.length} KABEL · ${sim.loadWatts}W`}
                </text>
              </g>

              {/* 3-Phase Power vs Control Cable Thickness Legend */}
              {multiLine.isThreePhase && (
                <g transform={`translate(${multiLine.width - 438}, 16)`}>
                  <rect width={222} height={24} rx={12} fill="#F8FAFC" stroke="#CBD5E1" />
                  <line x1={12} y1={12} x2={30} y2={12} stroke="#DC2626" strokeWidth={3.6} strokeLinecap="round" />
                  <text x={35} y={15.5} fontSize={8.5} fontWeight={800} fill="#334155" fontFamily="JetBrains Mono, monospace">
                    {isEn ? '400V Power' : 'Daya 400V'}
                  </text>
                  <line x1={110} y1={12} x2={128} y2={12} stroke="#0284C7" strokeWidth={1.6} strokeLinecap="round" />
                  <text x={133} y={15.5} fontSize={8.5} fontWeight={700} fill="#475569" fontFamily="JetBrains Mono, monospace">
                    {isEn ? '230V Control' : 'Kontrol 230V'}
                  </text>
                </g>
              )}

              {/* Orthogonal Schematic Wires */}
              {multiLine.wires.map((w) => {
                const gm = WIRE_GAUGE_METRICS[w.wireGauge]
                const sw = w.isActive ? gm.schematicActiveWidth : gm.schematicIdleWidth
                return (
                  <g key={w.id} data-schematic-gauge={w.wireGauge}>
                    <path
                      d={w.pathD}
                      fill="none"
                      stroke={w.isFaulted ? '#EF4444' : w.color}
                      strokeWidth={sw}
                      strokeDasharray={w.isPe ? '7 4' : undefined}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={w.isActive ? 1 : 0.85}
                    />
                    {w.isActive && (
                      <path
                        d={w.pathD}
                        fill="none"
                        stroke="#FEF08A"
                        strokeWidth={w.wireGauge === 'power400' ? 2.2 : 1.5}
                        strokeDasharray="4 14"
                        className="schematic-flow-dash"
                      />
                    )}
                    <circle cx={w.x1} cy={w.y1} r={w.wireGauge === 'power400' ? 3.8 : 2.8} fill={w.color} />
                    <circle cx={w.x2} cy={w.y2} r={w.wireGauge === 'power400' ? 3.8 : 2.8} fill={w.color} />
                  </g>
                )
              })}

              {/* IEC 60617 Symbol Nodes */}
              {multiLine.nodes.map((node) => {
                const isWideSupply =
                  node.component.kind === 'supply' ||
                  node.component.kind === 'supply-3p'
                const nearRightEdge = node.cx > multiLine.width - 230
                const labelOffset = isWideSupply ? 82 : 48
                const labelX = nearRightEdge
                  ? node.cx - labelOffset
                  : node.cx + labelOffset
                const labelAnchor = nearRightEdge ? 'end' : 'start'
                const rawName = isEn
                  ? node.component.labelEn
                  : node.component.labelId
                const shortName =
                  rawName.length > 18 ? `${rawName.slice(0, 17)}…` : rawName

                return (
                <g key={node.component.id}>
                  {renderIecSymbolBody(node, {
                    sim,
                    mcbClosed,
                    mcbStates,
                    switchStates,
                    dimmerLevels,
                    ldrNightMode,
                    supplyVoltage,
                    locale,
                    onToggleMcb,
                    onToggleSwitch,
                    onToggleLdr,
                    onCycleDimmer,
                  })}

                  {/* Reference Designator Tag + Human Name (edge-safe & overlap-free) */}
                  {isWideSupply ? (
                    <text
                      x={node.cx}
                      y={node.cy - 34}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontWeight={800}
                      fill="#0F172A"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.iecTag} · {shortName}
                    </text>
                  ) : (
                    <>
                      <text
                        x={labelX}
                        y={node.cy - 10}
                        textAnchor={labelAnchor}
                        fontSize={10.5}
                        fontWeight={800}
                        fill="#0F172A"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.iecTag}
                      </text>
                      <text
                        x={labelX}
                        y={node.cy + 4}
                        textAnchor={labelAnchor}
                        fontSize={8.5}
                        fontWeight={600}
                        fill="#64748B"
                      >
                        {shortName}
                      </text>
                    </>
                  )}

                  {/* Terminal Pin Dots & Labels */}
                  {Object.values(node.pins).map((pin) => (
                    <g key={`${node.component.id}-${pin.id}`}>
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={3.3}
                        fill="#FFFFFF"
                        stroke="#334155"
                        strokeWidth={1.4}
                      />
                      <text
                        x={pin.x}
                        y={pin.y < node.cy ? pin.y - 6 : pin.y + 11}
                        textAnchor="middle"
                        fontSize={7.5}
                        fontWeight={700}
                        fill="#475569"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pin.label}
                      </text>
                    </g>
                  ))}
                </g>
                )
              })}

              {/* Empty Wiring Watermark Hint */}
              {wires.length === 0 && (
                <g transform={`translate(${multiLine.width / 2}, 225)`}>
                  <rect x={-210} y={-16} width={420} height={32} rx={8} fill="#F8FAFC" stroke="#CBD5E1" />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill="#475569"
                  >
                    {isEn
                      ? 'No wires routed yet — wire on the 2.5D board or load a Preset to see live IEC traces!'
                      : 'Belum ada kabel — tarik kabel di papan 2.5D atau muat Preset untuk melihat garis skema IEC!'}
                  </text>
                </g>
              )}

              {/* Engineering Title Block (Bottom-Right EPLAN / CADe SIMU style) */}
              <g transform={`translate(${multiLine.width - 332}, ${multiLine.height - 60})`}>
                <rect width={320} height={48} fill="#F8FAFC" stroke="#334155" strokeWidth={1.4} />
                <line x1={0} y1={24} x2={320} y2={24} stroke="#94A3B8" strokeWidth={1} />
                <line x1={195} y1={0} x2={195} y2={48} stroke="#94A3B8" strokeWidth={1} />
                <text x={8} y={16} fontSize={9.5} fontWeight={800} fill="#0F172A" fontFamily="JetBrains Mono, monospace">
                  FUSERAY IEC 60617 LIVE SYNC
                </text>
                <text x={8} y={39} fontSize={8.5} fontWeight={600} fill="#475569">
                  {exerciseTitle.length > 27
                    ? `${exerciseTitle.slice(0, 26)}…`
                    : exerciseTitle}
                </text>
                <text x={203} y={16} fontSize={8.5} fontWeight={700} fill="#334155" fontFamily="JetBrains Mono, monospace">
                  COMP: {components.length} · WIRES: {wires.length}
                </text>
                <text x={203} y={39} fontSize={8.5} fontWeight={700} fill="#0284C7" fontFamily="JetBrains Mono, monospace">
                  {multiLine.isThreePhase ? '400V 3Φ' : `${supplyVoltage}V 1Φ`} · 50Hz
                </text>
              </g>
            </svg>
          ) : (
            <svg
              ref={svgExportRef}
              id="iec-sld-svg"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1040 560"
              className="schematic-svg"
            >
              <rect width={1040} height={560} fill="#FFFFFF" />
              <rect
                x={14}
                y={14}
                width={1012}
                height={532}
                fill="none"
                stroke="#334155"
                strokeWidth={1.8}
              />

              {/* SLD Header */}
              <text x={30} y={42} fontSize={12} fontWeight={800} fill="#0F172A" fontFamily="JetBrains Mono, monospace">
                SINGLE-LINE DIAGRAM (SLD · DIAGRAM SATU GARIS PUIL / IEC 60617)
              </text>
              <text x={30} y={58} fontSize={9.5} fontWeight={600} fill="#64748B">
                {singleLine.feederLabel} · {singleLine.totalWatts}W ({singleLine.totalAmps}A)
              </text>

              {/* Main Feeder Block */}
              <rect x={370} y={76} width={300} height={46} rx={8} fill="#0F172A" />
              <text x={520} y={96} textAnchor="middle" fill="#38BDF8" fontSize={11} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {singleLine.isThreePhase ? 'PLN 400V / 230V 3~' : `PLN ${supplyVoltage}V 1~`}
              </text>
              <text x={520} y={113} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily="JetBrains Mono, monospace">
                {singleLine.feederCableSpec}
              </text>

              {/* Main Vertical Trunk + IEC Conductor Slash Ticks (///) */}
              <line x1={520} y1={122} x2={520} y2={182} stroke="#0F172A" strokeWidth={3} />
              {Array.from({ length: Math.min(5, singleLine.feederConductorCount) }).map((_, i) => {
                const ty = 138 + i * 7
                return (
                  <line
                    key={i}
                    x1={511}
                    y1={ty + 4}
                    x2={529}
                    y2={ty - 4}
                    stroke="#DC2626"
                    strokeWidth={1.8}
                  />
                )
              })}
              <text x={538} y={156} fontSize={9.5} fontWeight={700} fill="#334155" fontFamily="JetBrains Mono, monospace">
                {singleLine.feederConductorCount}× ({singleLine.isThreePhase ? 'R,S,T,N,PE' : 'L1,N,PE'})
              </text>

              {/* Main Distribution Busbar (PHB) */}
              <line x1={120} y1={182} x2={920} y2={182} stroke="#0F172A" strokeWidth={4} strokeLinecap="round" />
              <text x={120} y={173} fontSize={9} fontWeight={800} fill="#475569" fontFamily="JetBrains Mono, monospace">
                MAIN PHB BUSBAR
              </text>

              {/* Dynamic SLD Branches */}
              {singleLine.branches.map((br, idx) => {
                const totalBr = singleLine.branches.length
                const bx =
                  totalBr === 1
                    ? 520
                    : Math.round(180 + (idx * 680) / (totalBr - 1))
                const isDirect = br.protectionKind === 'direct'
                const strokeCol = br.tripped
                  ? '#DC2626'
                  : isDirect
                    ? '#94A3B8'
                    : '#0F172A'
                const protSubText =
                  br.protectionLabel.length > 26
                    ? `${br.protectionLabel.slice(0, 25)}…`
                    : br.protectionLabel

                return (
                  <g key={br.id}>
                    <line
                      x1={bx}
                      y1={182}
                      x2={bx}
                      y2={230}
                      stroke={strokeCol}
                      strokeWidth={2.4}
                      strokeDasharray={isDirect ? '5 4' : undefined}
                    />
                    {/* Protection Box (MCB / ELCB) */}
                    <rect
                      x={bx - 92}
                      y={230}
                      width={184}
                      height={46}
                      rx={8}
                      fill={br.tripped ? '#FEF2F2' : isDirect ? '#F8FAFC' : '#EFF6FF'}
                      stroke={br.tripped ? '#DC2626' : isDirect ? '#CBD5E1' : '#2563EB'}
                      strokeWidth={1.8}
                    />
                    <text
                      x={bx}
                      y={249}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={800}
                      fill={br.tripped ? '#B91C1C' : '#0F172A'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {br.protectionTag} · {br.tripped ? 'TRIP' : br.protectionKind.toUpperCase()}
                    </text>
                    <text
                      x={bx}
                      y={266}
                      textAnchor="middle"
                      fontSize={8.5}
                      fontWeight={600}
                      fill="#475569"
                    >
                      {protSubText}
                    </text>

                    {/* Branch Cable Drop with Conductor Slash Ticks (continuous to load box if no control pill) */}
                    <line
                      x1={bx}
                      y1={276}
                      x2={bx}
                      y2={br.controlLabel ? 342 : 394}
                      stroke={strokeCol}
                      strokeWidth={2.2}
                      strokeDasharray={isDirect ? '5 4' : undefined}
                    />
                    {!isDirect &&
                      Array.from({ length: Math.min(4, br.wireCount) }).map((_, si) => (
                        <line
                          key={si}
                          x1={bx - 8}
                          y1={296 + si * 7}
                          x2={bx + 8}
                          y2={290 + si * 7}
                          stroke="#0284C7"
                          strokeWidth={1.6}
                        />
                      ))}
                    <text
                      x={bx + 14}
                      y={310}
                      fontSize={8.5}
                      fontWeight={700}
                      fill="#0284C7"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {br.cableSpec}
                    </text>

                    {/* Optional Control Node Pill */}
                    {br.controlLabel && (
                      <g>
                        <rect
                          x={bx - 84}
                          y={342}
                          width={168}
                          height={28}
                          rx={14}
                          fill="#F8FAFC"
                          stroke="#64748B"
                          strokeWidth={1.3}
                        />
                        <text
                          x={bx}
                          y={360}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={700}
                          fill="#334155"
                        >
                          {br.controlLabel.length > 26
                            ? `${br.controlLabel.slice(0, 25)}…`
                            : br.controlLabel}
                        </text>
                        <line
                          x1={bx}
                          y1={370}
                          x2={bx}
                          y2={394}
                          stroke={strokeCol}
                          strokeWidth={2}
                        />
                      </g>
                    )}

                    {/* Branch Loads Card */}
                    <rect
                      x={bx - 98}
                      y={394}
                      width={196}
                      height={Math.max(66, 26 + br.loads.length * 20)}
                      rx={8}
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                      strokeWidth={1.5}
                    />
                    <text
                      x={bx}
                      y={412}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={800}
                      fill="#0F172A"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {br.loads.length} {isEn ? 'LOAD(S)' : 'BEBAN'} · {br.branchWatts}W
                    </text>
                    {br.loads.slice(0, 4).map((ld, li) => {
                      const shortLoad =
                        ld.label.length > 20 ? `${ld.label.slice(0, 19)}…` : ld.label
                      return (
                        <text
                          key={ld.id}
                          x={bx - 88}
                          y={432 + li * 18}
                          fontSize={8.5}
                          fontWeight={700}
                          fill={ld.energized ? '#15803D' : '#64748B'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {ld.energized ? '●' : '○'} {ld.tag} {shortLoad}
                        </text>
                      )
                    })}
                  </g>
                )
              })}
            </svg>
          )}
        </div>

        {/* IEC 60617 Quick Symbol Legend */}
        <div className="schematic-legend-bar">
          <span className="schematic-legend-title">
            <Activity size={13} />
            <span>{isEn ? 'IEC 60617 Legend:' : 'Legenda IEC 60617:'}</span>
          </span>
          <span className="schematic-legend-chip"><strong>Q</strong> = MCB / ELCB</span>
          <span className="schematic-legend-chip"><strong>S</strong> = {isEn ? 'Switch' : 'Saklar'}</span>
          <span className="schematic-legend-chip"><strong>⊗ / H</strong> = {isEn ? 'Lamp' : 'Lampu'}</span>
          <span className="schematic-legend-chip"><strong>X + ⏚</strong> = {isEn ? 'Socket + PE' : 'Stop Kontak + PE'}</span>
          <span className="schematic-legend-chip"><strong>///</strong> = {isEn ? 'Conductor count (SLD)' : 'Jumlah kabel (SLD)'}</span>
        </div>
      </div>
    </div>
  )
}
