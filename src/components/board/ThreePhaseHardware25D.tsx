import type { BoardComponentDef, Locale, PilotLampColor } from '../../types/circuit'

interface ThreePhaseHardware25DProps {
  component: BoardComponentDef
  locale: Locale
  isSelected: boolean
  isEnergized: boolean
  isMcbClosed: boolean
  isMcbTripped: boolean
  isSwitchOn: boolean
  selectorPos: 'MAN' | '0' | 'AUTO'
  motorRunning: boolean
  motorDirection: 'cw' | 'ccw' | 'off'
  motorStarDeltaMode?: 'off' | 'star' | 'delta' | 'fault'
  phaseLive: { L1: boolean; L2: boolean; L3: boolean; N: boolean }
  onToggleMcb?: () => void
  onToggleSwitch?: (switchKey: string) => void
  onCycleSelector?: (componentId: string) => void
}

const PILOT_PALETTE: Record<
  PilotLampColor,
  { offFill: string; onFill: string; glow: string; ring: string; label: string }
> = {
  green: {
    offFill: '#14532D',
    onFill: '#22C55E',
    glow: '#4ADE80',
    ring: '#86EFAC',
    label: 'RUN',
  },
  red: {
    offFill: '#7F1D1D',
    onFill: '#EF4444',
    glow: '#F87171',
    ring: '#FCA5A5',
    label: 'STOP',
  },
  amber: {
    offFill: '#78350F',
    onFill: '#F59E0B',
    glow: '#FBBF24',
    ring: '#FDE68A',
    label: 'TRIP',
  },
}

export function ThreePhaseHardware25D({
  component,
  locale,
  isSelected,
  isEnergized,
  isMcbClosed,
  isMcbTripped,
  isSwitchOn,
  selectorPos,
  motorRunning,
  motorDirection,
  motorStarDeltaMode,
  phaseLive,
  onToggleMcb,
  onToggleSwitch,
  onCycleSelector,
}: ThreePhaseHardware25DProps) {
  const { id, kind, tag, width, height, pilotColor = 'green' } = component

  if (kind === 'mccb-3p') {
    const isClosed = isMcbClosed && !isMcbTripped
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="#1E293B"
          stroke={isMcbTripped ? '#EF4444' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isMcbTripped || isSelected ? 2.2 : 1.4}
        />
        <rect x={6} y={6} width={width - 12} height={height - 12} rx={7} fill="#0F172A" stroke="#334155" strokeWidth={0.9} />
        {/* Top & bottom 3-pole lugs */}
        <rect x={10} y={8} width={width - 20} height={22} rx={4} fill="#1E293B" />
        <rect x={10} y={height - 30} width={width - 20} height={22} rx={4} fill="#1E293B" />
        {[63, 121].map((rx) => (
          <g key={`mccb-rib-${rx}`}>
            <line x1={rx} y1={8} x2={rx} y2={30} stroke="#475569" strokeWidth={1.3} />
            <line x1={rx} y1={height - 30} x2={rx} y2={height - 8} stroke="#475569" strokeWidth={1.3} />
          </g>
        ))}

        {/* Industrial nameplate */}
        <rect x={14} y={36} width={width - 28} height={22} rx={4} fill="#334155" />
        <text x={width / 2} y={50} textAnchor="middle" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={800}>
          {tag} · MCCB 100A · 400V
        </text>

        {/* Heavy molded-case toggle lever */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleMcb?.()
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect x={width / 2 - 28} y={64} width={56} height={54} rx={8} fill="#1E293B" stroke="#475569" strokeWidth={1.1} />
          <rect
            x={width / 2 - 18}
            y={isClosed ? 70 : isMcbTripped ? 84 : 96}
            width={36}
            height={16}
            rx={4}
            fill={isMcbTripped ? '#F59E0B' : isClosed ? '#DC2626' : '#64748B'}
            stroke="#F8FAFC"
            strokeWidth={0.9}
          />
          <text x={width / 2} y={isClosed ? 81 : isMcbTripped ? 95 : 107} textAnchor="middle" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800}>
            {isMcbTripped ? 'TRIP' : isClosed ? 'I · ON' : 'O · OFF'}
          </text>
        </g>

        {/* Side thermal trip calibration dial */}
        <circle cx={34} cy={92} r={11} fill="#0F172A" stroke="#64748B" strokeWidth={1.1} />
        <line x1={34} y1={92} x2={40} y2={86} stroke="#F59E0B" strokeWidth={2} strokeLinecap="round" />
        <text x={34} y={113} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize={6} fontWeight={700}>
          100A
        </text>

        {/* Push-to-trip button */}
        <circle cx={width - 34} cy={92} r={8.5} fill="#DC2626" stroke="#FCA5A5" strokeWidth={1} />
        <text x={width - 34} y={113} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize={5.8} fontWeight={700}>
          TEST
        </text>
      </>
    )
  }

  if (kind === 'elcb-4p') {
    const isClosed = isMcbClosed && !isMcbTripped
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#breakerBody)"
          stroke={isMcbTripped ? '#EF4444' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isMcbTripped || isSelected ? 2.2 : 1.3}
        />
        <rect x={8} y={6} width={width - 16} height={24} rx={4} fill="#1E293B" opacity={0.92} />
        <rect x={8} y={height - 30} width={width - 16} height={24} rx={4} fill="#1E293B" opacity={0.92} />
        {[50, 98, 146].map((rx) => (
          <g key={`elcb4-rib-${rx}`}>
            <line x1={rx} y1={7} x2={rx} y2={29} stroke="#475569" strokeWidth={1.1} />
            <line x1={rx} y1={height - 29} x2={rx} y2={height - 7} stroke="#475569" strokeWidth={1.1} />
          </g>
        ))}
        {/* Header badge */}
        <rect x={12} y={36} width={width - 24} height={18} rx={4} fill="#0F172A" />
        <text x={width / 2} y={48} textAnchor="middle" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize={7.8} fontWeight={700}>
          {tag} · RCCB 4P · 30mA
        </text>

        {/* Blue TEST button (left) */}
        <rect x={18} y={62} width={38} height={24} rx={5} fill="#2563EB" stroke="#93C5FD" strokeWidth={1} />
        <text x={37} y={77} textAnchor="middle" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800}>
          TEST
        </text>
        <text x={37} y={98} textAnchor="middle" fill="#64748B" fontFamily="JetBrains Mono, monospace" fontSize={6.2} fontWeight={700}>
          IΔn 30mA
        </text>

        {/* Coupled 4-Pole Toggle */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleMcb?.()
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect x={68} y={60} width={110} height={48} rx={7} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.1} />
          <rect
            x={76}
            y={isClosed ? 66 : 84}
            width={94}
            height={17}
            rx={4}
            fill={isClosed ? '#16A34A' : '#DC2626'}
            stroke="#FFFFFF"
            strokeWidth={0.8}
          />
          <text x={123} y={isClosed ? 77.5 : 95.5} textAnchor="middle" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize={7.8} fontWeight={800}>
            {isClosed ? 'I · ON (3F+N)' : '0 · OFF'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'pfr-3p') {
    const allThreeOk = phaseLive.L1 && phaseLive.L2 && phaseLive.L3
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="#1E293B"
          stroke={allThreeOk ? '#22C55E' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={allThreeOk || isSelected ? 2 : 1.3}
        />
        <rect x={8} y={6} width={width - 16} height={24} rx={4} fill="#0F172A" />
        <rect x={8} y={height - 30} width={width - 16} height={24} rx={4} fill="#0F172A" />

        {/* Header */}
        <rect x={12} y={36} width={width - 24} height={18} rx={4} fill="#0F172A" stroke="#334155" strokeWidth={0.8} />
        <text x={width / 2} y={48} textAnchor="middle" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize={7.6} fontWeight={800}>
          {tag} · PFR 400V
        </text>

        {/* R-S-T Live LEDs */}
        {[
          { lbl: 'R', ok: phaseLive.L1, x: 34, col: '#EF4444' },
          { lbl: 'S', ok: phaseLive.L2, x: 74, col: '#FACC15' },
          { lbl: 'T', ok: phaseLive.L3, x: 114, col: '#38BDF8' },
        ].map((led) => (
          <g key={`pfr-${led.lbl}`}>
            <circle cx={led.x} cy={70} r={8} fill={led.ok ? led.col : '#334155'} stroke="#0F172A" strokeWidth={1.3} />
            <text x={led.x} y={87} textAnchor="middle" fill="#CBD5E1" fontFamily="JetBrains Mono, monospace" fontSize={6.8} fontWeight={700}>
              {led.lbl}
            </text>
          </g>
        ))}

        {/* Status Pill */}
        <rect
          x={18}
          y={95}
          width={width - 36}
          height={22}
          rx={5}
          fill={allThreeOk ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}
          stroke={allThreeOk ? '#22C55E' : '#EF4444'}
          strokeWidth={1}
        />
        <text
          x={width / 2}
          y={109.5}
          textAnchor="middle"
          fill={allThreeOk ? '#86EFAC' : '#FCA5A5'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.4}
          fontWeight={800}
        >
          {allThreeOk ? 'RST OK · 15–18' : 'PHASE LOSS'}
        </text>
      </>
    )
  }

  if (kind === 'busbar-3p') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={9}
          fill="#0F172A"
          stroke={isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        {/* Insulated polycarbonate inner deck */}
        <rect x={8} y={10} width={width - 16} height={height - 20} rx={6} fill="#1E293B" stroke="#334155" strokeWidth={0.9} />
        {/* 3 vertical copper bars (R, S, T) */}
        {[
          { x: 30, col: '#DC2626', lbl: 'R / L1', live: phaseLive.L1 },
          { x: 98, col: '#EAB308', lbl: 'S / L2', live: phaseLive.L2 },
          { x: 166, col: '#475569', lbl: 'T / L3', live: phaseLive.L3 },
        ].map((bar) => (
          <g key={`bb-${bar.lbl}`}>
            <rect
              x={bar.x - 14}
              y={14}
              width={28}
              height={height - 28}
              rx={5}
              fill="#B45309"
              stroke={bar.live ? '#FDE047' : '#78350F'}
              strokeWidth={bar.live ? 1.8 : 1}
            />
            <rect x={bar.x - 10} y={42} width={20} height={28} rx={3} fill={bar.col} />
            <text x={bar.x} y={59} textAnchor="middle" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize={7.2} fontWeight={800}>
              {bar.lbl.charAt(0)}
            </text>
          </g>
        ))}
      </>
    )
  }

  if (kind === 'estop') {
    const isPressed = isSwitchOn
    return (
      <>
        {/* Iconic Industrial Yellow Safety Enclosure */}
        <rect
          width={width}
          height={height}
          rx={12}
          fill="#FACC15"
          stroke={isPressed ? '#DC2626' : isSelected ? '#2563EB' : '#A16207'}
          strokeWidth={isPressed || isSelected ? 2.4 : 1.5}
        />
        <rect x={8} y={6} width={width - 16} height={24} rx={5} fill="#1E293B" />
        <rect x={10} y={34} width={width - 20} height={height - 44} rx={8} fill="#FEF08A" stroke="#CA8A04" strokeWidth={1} />

        {/* Interactive Red Mushroom Head */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch?.(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          {/* Outer protective collar */}
          <circle cx={width / 2} cy={78} r={32} fill="#1E293B" stroke="#475569" strokeWidth={1.5} />
          {/* Mushroom dome */}
          <circle
            cx={width / 2}
            cy={isPressed ? 80 : 76}
            r={isPressed ? 24 : 27}
            fill={isPressed ? '#991B1B' : '#DC2626'}
            stroke="#FCA5A5"
            strokeWidth={1.8}
          />
          <circle cx={width / 2 - 7} cy={isPressed ? 73 : 68} r={7} fill="#FFFFFF" opacity={0.22} />
          <text
            x={width / 2}
            y={isPressed ? 83 : 79}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={7.8}
            fontWeight={800}
          >
            {isPressed ? 'LOCKED' : 'E-STOP'}
          </text>
        </g>

        <text x={width / 2} y={height - 14} textAnchor="middle" fill="#7F1D1D" fontFamily="JetBrains Mono, monospace" fontSize={6.8} fontWeight={800}>
          {isPressed
            ? locale === 'en'
              ? '↺ CLICK RESET'
              : '↺ KLIK RESET'
            : 'NC 1–2 · OK'}
        </text>
      </>
    )
  }

  if (kind === 'selector-moa') {
    const angle = selectorPos === 'MAN' ? -42 : selectorPos === 'AUTO' ? 42 : 0
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="#F1F5F9"
          stroke={isSelected ? '#2563EB' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.4}
        />
        <rect x={8} y={6} width={width - 16} height={24} rx={5} fill="#1E293B" />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={5} fill="#1E293B" />

        {/* Position labels */}
        <text x={28} y={48} textAnchor="middle" fill={selectorPos === 'MAN' ? '#2563EB' : '#64748B'} fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800}>
          MAN
        </text>
        <text x={width / 2} y={42} textAnchor="middle" fill={selectorPos === '0' ? '#DC2626' : '#64748B'} fontFamily="JetBrains Mono, monospace" fontSize={8} fontWeight={800}>
          0
        </text>
        <text x={width - 28} y={48} textAnchor="middle" fill={selectorPos === 'AUTO' ? '#16A34A' : '#64748B'} fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800}>
          AUTO
        </text>

        {/* Interactive Rotary Knob */}
        <g
          transform={`translate(${width / 2}, 76)`}
          onClick={(e) => {
            e.stopPropagation()
            onCycleSelector?.(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <circle r={27} fill="#CBD5E1" stroke="#475569" strokeWidth={1.6} />
          <circle r={21} fill="#0F172A" stroke="#334155" strokeWidth={1.2} />
          <g transform={`rotate(${angle})`}>
            <rect x={-5} y={-20} width={10} height={36} rx={4} fill="#334155" stroke="#94A3B8" strokeWidth={1} />
            <rect x={-2} y={-18} width={4} height={10} rx={1.5} fill="#FACC15" />
          </g>
        </g>
      </>
    )
  }

  if (kind === 'limit-switch') {
    const actuated = isSwitchOn
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="#334155"
          stroke={actuated ? '#F59E0B' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={actuated || isSelected ? 2.2 : 1.4}
        />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={4} fill="#0F172A" />

        {/* Roller lever mechanism (clickable) */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch?.(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect x={14} y={12} width={width - 28} height={88} rx={7} fill="#1E293B" stroke="#475569" strokeWidth={1} />
          <g transform={`translate(${width / 2}, 62) rotate(${actuated ? 28 : -28})`}>
            <rect x={-4} y={-36} width={8} height={38} rx={3} fill="#CBD5E1" stroke="#64748B" strokeWidth={1} />
            <circle cx={0} cy={-36} r={9} fill="#0F172A" stroke="#F59E0B" strokeWidth={2.2} />
            <circle cx={0} cy={-36} r={3.5} fill="#FDE68A" />
          </g>
          <circle cx={width / 2} cy={62} r={8} fill="#475569" stroke="#CBD5E1" strokeWidth={1.2} />
          <text
            x={width / 2}
            y={91}
            textAnchor="middle"
            fill={actuated ? '#FDE047' : '#94A3B8'}
            fontFamily="JetBrains Mono, monospace"
            fontSize={7.2}
            fontWeight={800}
          >
            {actuated ? 'TRIGGERED (NO)' : 'IDLE (NC 11–12)'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'pilot-lamp') {
    const pal = PILOT_PALETTE[pilotColor]
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="#1E293B"
          stroke={isEnergized ? pal.onFill : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isEnergized || isSelected ? 2.2 : 1.3}
        />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={4} fill="#0F172A" />

        {/* 22mm Chrome Bezel + Radiant Dome */}
        {isEnergized && (
          <circle cx={width / 2} cy={46} r={34} fill={pal.glow} opacity={0.28} />
        )}
        <circle cx={width / 2} cy={46} r={27} fill="#94A3B8" stroke="#475569" strokeWidth={1.5} />
        <circle
          cx={width / 2}
          cy={46}
          r={22}
          fill={isEnergized ? pal.onFill : pal.offFill}
          stroke={isEnergized ? pal.ring : '#0F172A'}
          strokeWidth={1.6}
        />
        {/* Specular dome highlight */}
        <ellipse cx={width / 2 - 6} cy={38} rx={7} ry={4.5} fill="#FFFFFF" opacity={isEnergized ? 0.55 : 0.18} transform={`rotate(-24 ${width / 2 - 6} 38)`} />
        <text x={width / 2} y={84} textAnchor="middle" fill={isEnergized ? pal.ring : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={7.8} fontWeight={800}>
          {tag} · {pal.label}
        </text>
      </>
    )
  }

  if (kind === 'pilot-rst') {
    const neutralReady = phaseLive.N
    const lamps = [
      { id: 'R', x: 32, on: phaseLive.L1 && neutralReady, onCol: '#EF4444', offCol: '#7F1D1D' },
      { id: 'S', x: 79, on: phaseLive.L2 && neutralReady, onCol: '#FACC15', offCol: '#713F12' },
      { id: 'T', x: 126, on: phaseLive.L3 && neutralReady, onCol: '#22C55E', offCol: '#14532D' },
    ]
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={11}
          fill="#1E293B"
          stroke={isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={4} fill="#0F172A" />
        <text x={width / 2} y={19} textAnchor="middle" fill="#CBD5E1" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800}>
          {tag} · PHASE INDICATOR
        </text>
        {lamps.map((l) => (
          <g key={`rst-lamp-${l.id}`}>
            {l.on && <circle cx={l.x} cy={52} r={21} fill={l.onCol} opacity={0.28} />}
            <circle cx={l.x} cy={52} r={16} fill="#94A3B8" stroke="#475569" strokeWidth={1.2} />
            <circle cx={l.x} cy={52} r={12.5} fill={l.on ? l.onCol : l.offCol} stroke="#0F172A" strokeWidth={1} />
            <text x={l.x} y={55.5} textAnchor="middle" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize={8} fontWeight={800}>
              {l.id}
            </text>
          </g>
        ))}
      </>
    )
  }

  if (kind === 'buzzer-panel') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="#1E293B"
          stroke={isEnergized ? '#EF4444' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isEnergized || isSelected ? 2.2 : 1.3}
        />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={4} fill="#0F172A" />

        {isEnergized && (
          <>
            <circle cx={width / 2} cy={46} r={34} fill="none" stroke="#EF4444" strokeWidth={2} strokeDasharray="5 4" opacity={0.75} />
            <circle cx={width / 2} cy={46} r={29} fill="#EF4444" opacity={0.25} />
          </>
        )}
        <circle cx={width / 2} cy={46} r={24} fill="#0F172A" stroke={isEnergized ? '#F87171' : '#64748B'} strokeWidth={2} />
        {/* Acoustic grill rings */}
        <circle cx={width / 2} cy={46} r={16} fill={isEnergized ? '#DC2626' : '#7F1D1D'} />
        <circle cx={width / 2} cy={46} r={8} fill="#0F172A" />
        <circle cx={width / 2} cy={46} r={3} fill={isEnergized ? '#FEF08A' : '#475569'} />
        <text x={width / 2} y={84} textAnchor="middle" fill={isEnergized ? '#FCA5A5' : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={7.6} fontWeight={800}>
          {isEnergized ? 'ALARM ON!' : `${tag} · 85dB`}
        </text>
      </>
    )
  }

  if (kind === 'motor3p-yd') {
    const isStar = motorStarDeltaMode === 'star'
    const isDelta = motorStarDeltaMode === 'delta'
    const isFault = motorStarDeltaMode === 'fault'
    const spinClass = !motorRunning
      ? undefined
      : isStar
        ? 'motor-rotor-spin-slow'
        : isDelta
          ? motorDirection === 'ccw'
            ? 'motor-rotor-spin-delta-ccw'
            : 'motor-rotor-spin-delta'
          : motorDirection === 'ccw'
            ? 'motor-rotor-spin-ccw'
            : 'motor-rotor-spin'
    const rpmLabel = !motorRunning
      ? '400V · 5.5kW'
      : isStar
        ? '960 RPM (Y)'
        : isDelta
          ? '1450 RPM (Δ)'
          : '1420 RPM'
    const badgeFill = isFault
      ? 'rgba(239, 68, 68, 0.28)'
      : isStar
        ? 'rgba(56, 189, 248, 0.24)'
        : isDelta || motorRunning
          ? 'rgba(34, 197, 94, 0.24)'
          : 'rgba(100, 116, 139, 0.25)'
    const badgeStroke = isFault
      ? '#EF4444'
      : isStar
        ? '#38BDF8'
        : isDelta || motorRunning
          ? '#22C55E'
          : '#64748B'
    const badgeText = isFault
      ? 'FAULT!'
      : isStar
        ? 'Y · 33%'
        : isDelta
          ? 'Δ · 100%'
          : motorRunning
            ? motorDirection === 'ccw'
              ? '↺ CCW'
              : '↻ CW'
            : 'IDLE'
    return (
      <>
        {/* Heavy cast-iron 6-terminal motor body */}
        <rect
          width={width}
          height={height}
          rx={14}
          fill="#1E3A5F"
          stroke={isFault ? '#EF4444' : isStar ? '#38BDF8' : motorRunning ? '#22C55E' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isFault || motorRunning || isSelected ? 2.4 : 1.5}
        />
        {/* Top & bottom terminal bays (U1-V1-W1 + PE top, W2-U2-V2 bottom) */}
        <rect x={10} y={6} width={width - 20} height={24} rx={5} fill="#0F172A" />
        <rect x={10} y={height - 30} width={width - 20} height={24} rx={5} fill="#0F172A" />

        {/* Horizontal cast-iron cooling fins */}
        {[42, 54, 66, 78, 90, 102, 114, 126].map((fy) => (
          <line key={`yd-fin-${fy}`} x1={14} y1={fy} x2={width - 14} y2={fy} stroke="#0F172A" strokeWidth={2.2} opacity={0.45} />
        ))}

        {/* Center rotor & cooling fan housing */}
        <g transform={`translate(${width / 2 - 22}, ${height / 2})`}>
          {motorRunning && isStar && (
            <circle r={44} fill="none" stroke="#38BDF8" strokeWidth={2} strokeDasharray="6 4" opacity={0.65} />
          )}
          {motorRunning && isDelta && (
            <circle r={45} fill="none" stroke="#4ADE80" strokeWidth={2.8} className="motor-delta-surge-ring" />
          )}
          <circle r={40} fill="#0F172A" stroke={isFault ? '#EF4444' : isStar ? '#38BDF8' : motorRunning ? '#4ADE80' : '#64748B'} strokeWidth={2.2} />
          <g className={spinClass}>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={`yd-blade-${deg}`}
                d="M 0 -4 L 26 -10 L 28 2 L 0 4 Z"
                fill={isStar ? '#7DD3FC' : motorRunning ? '#4ADE80' : '#64748B'}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r={12} fill="#1E293B" stroke={isStar ? '#38BDF8' : isDelta ? '#4ADE80' : '#CBD5E1'} strokeWidth={1.6} />
          </g>
          <text
            x={0}
            y={3.5}
            textAnchor="middle"
            fill={isFault ? '#FCA5A5' : isStar ? '#7DD3FC' : isDelta ? '#86EFAC' : '#94A3B8'}
            fontFamily="JetBrains Mono, monospace"
            fontSize={9.5}
            fontWeight={900}
          >
            {isStar ? 'Y' : isDelta ? 'Δ' : '3~'}
          </text>
        </g>

        {/* Right nameplate: Y-Δ 6-Terminal spec + live RPM */}
        <rect x={width - 78} y={44} width={66} height={84} rx={7} fill="#0F172A" stroke="#334155" strokeWidth={1} />
        <text x={width - 45} y={60} textAnchor="middle" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={800}>
          {tag} · Y-Δ
        </text>
        <text x={width - 45} y={74} textAnchor="middle" fill={isDelta ? '#4ADE80' : '#38BDF8'} fontFamily="JetBrains Mono, monospace" fontSize={7} fontWeight={700}>
          {isStar ? 'STAR START' : isDelta ? 'DELTA RUN' : '6-TERM'}
        </text>
        <text x={width - 45} y={88} textAnchor="middle" fill={motorRunning ? '#F8FAFC' : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={6.5} fontWeight={700}>
          {rpmLabel}
        </text>
        <rect
          x={width - 72}
          y={97}
          width={54}
          height={22}
          rx={5}
          fill={badgeFill}
          stroke={badgeStroke}
          strokeWidth={1}
        />
        <text
          x={width - 45}
          y={111}
          textAnchor="middle"
          fill={isFault ? '#FCA5A5' : isStar ? '#7DD3FC' : isDelta || motorRunning ? '#86EFAC' : '#CBD5E1'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.2}
          fontWeight={800}
        >
          {badgeText}
        </text>
      </>
    )
  }

  if (kind === 'panel-meter-3p') {
    const liveCount = [phaseLive.L1, phaseLive.L2, phaseLive.L3].filter(Boolean).length
    const vll = liveCount >= 2 ? '400V' : '000V'
    const vln = liveCount >= 1 && phaseLive.N ? '230V' : '000V'
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="#0F172A"
          stroke={liveCount === 3 ? '#38BDF8' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={liveCount === 3 || isSelected ? 2 : 1.4}
        />
        <rect x={8} y={height - 28} width={width - 16} height={22} rx={4} fill="#1E293B" />

        {/* Glowing LED Digital Display */}
        <rect x={12} y={12} width={width - 24} height={84} rx={7} fill="#020617" stroke="#334155" strokeWidth={1.2} />
        <text x={20} y={26} fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize={6.8} fontWeight={700}>
          {tag} · 3Φ DIGITAL METER
        </text>
        <text x={20} y={50} fill={liveCount >= 2 ? '#38BDF8' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={15} fontWeight={800}>
          {vll}
        </text>
        <text x={width - 20} y={48} textAnchor="end" fill="#64748B" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={700}>
          V-LL
        </text>
        <text x={20} y={71} fill={liveCount >= 1 && phaseLive.N ? '#4ADE80' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight={800}>
          {vln}
        </text>
        <text x={width - 20} y={69} textAnchor="end" fill="#64748B" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={700}>
          V-LN
        </text>

        {/* R-S-T status strip */}
        <text
          x={width / 2}
          y={88}
          textAnchor="middle"
          fill={liveCount === 3 ? '#86EFAC' : liveCount > 0 ? '#FDE047' : '#64748B'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.2}
          fontWeight={800}
        >
          {liveCount === 3 ? '● R  ● S  ● T · OK' : `FASA AKTIF: ${liveCount}/3`}
        </text>
      </>
    )
  }

  return null
}
