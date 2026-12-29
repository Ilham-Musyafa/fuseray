import type { BoardComponentDef } from '../../types/circuit'

interface ExtraHardware25DProps {
  component: BoardComponentDef
  switchStates: Record<string, boolean>
  isSelected: boolean
  isEnergized: boolean
  isSocketLive: boolean
  isSocketGrounded: boolean
  mcbClosed: boolean
  mcbTripped?: boolean
  elcbTripped?: boolean
  loadWatts?: number
  loadAmps?: number
  kwhTamperAlert?: boolean
  impulseLatched?: boolean
  impulseCoilLive?: boolean
  hasWires?: boolean
  dimmerLevel?: number
  brightnessFactor?: number
  onToggleSwitch: (switchKey: string) => void
  onMomentarySwitch?: (switchKey: string, pressed: boolean) => void
  onCycleDimmer?: (componentId: string) => void
  onToggleMcb?: () => void
  onToggleElcbTrip?: () => void
  onToggleImpulse?: () => void
}

export function ExtraHardware25D({
  component,
  switchStates,
  isSelected,
  isEnergized,
  isSocketLive,
  isSocketGrounded,
  mcbClosed,
  mcbTripped = false,
  elcbTripped = false,
  loadWatts = 0,
  loadAmps = 0,
  kwhTamperAlert = false,
  impulseLatched = false,
  impulseCoilLive = false,
  hasWires = true,
  dimmerLevel,
  brightnessFactor = 1,
  onToggleSwitch,
  onMomentarySwitch,
  onCycleDimmer,
  onToggleMcb,
  onToggleElcbTrip,
  onToggleImpulse,
}: ExtraHardware25DProps) {
  const { id, kind, tag, width, height } = component
  const active = Boolean(switchStates[id])
  const effectiveDimmerPct =
    typeof dimmerLevel === 'number' ? dimmerLevel : active ? 100 : 0
  const dimGlowOpacity = isEnergized ? Math.max(0.28, Math.min(1, brightnessFactor)) : 1

  if (kind === 'switch-triple') {
    const s1 = Boolean(switchStates[`${id}:1`])
    const s2 = Boolean(switchStates[`${id}:2`])
    const s3 = Boolean(switchStates[`${id}:3`])
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.4 : 1.3}
        />
        {[
          { key: `${id}:1`, on: s1, x: 18, lbl: '1' },
          { key: `${id}:2`, on: s2, x: 66, lbl: '2' },
          { key: `${id}:3`, on: s3, x: 114, lbl: '3' },
        ].map((g) => (
          <g
            key={g.key}
            onClick={(e) => {
              e.stopPropagation()
              onToggleSwitch(g.key)
            }}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x={g.x}
              y={46}
              width={44}
              height={64}
              rx={6}
              fill={g.on ? '#F8FAFC' : '#CBD5E1'}
              stroke={g.on ? '#16A34A' : '#64748B'}
              strokeWidth={1.3}
            />
            <line
              x1={g.x + 12}
              y1={78}
              x2={g.x + 32}
              y2={g.on ? 78 : 66}
              stroke={g.on ? '#16A34A' : '#64748B'}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <circle cx={g.x + 12} cy={78} r={2.4} fill="#0F172A" />
            <circle cx={g.x + 32} cy={78} r={2.4} fill="#0F172A" />
            <text
              x={g.x + 22}
              y={102}
              textAnchor="middle"
              fill={g.on ? '#15803D' : '#475569'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={700}
            >
              {g.lbl}·{g.on ? 'ON' : 'OFF'}
            </text>
          </g>
        ))}
        <text x={width / 2} y={125} textAnchor="middle" fill="#334155" fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
          {tag} · 3-GANG
        </text>
      </>
    )
  }

  if (kind === 'switch-dpst') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={active ? '#DC2626' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={active || isSelected ? 2.2 : 1.3}
        />
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={26}
            y={46}
            width={width - 52}
            height={52}
            rx={7}
            fill={active ? '#DC2626' : '#CBD5E1'}
            stroke={active ? '#991B1B' : '#64748B'}
            strokeWidth={1.6}
          />
          <text x={width / 2} y={68} textAnchor="middle" fill={active ? '#FFFFFF' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize={10} fontWeight={700}>
            {active ? 'I · 2P ON' : 'O · ISOLATED'}
          </text>
          <text x={width / 2} y={86} textAnchor="middle" fill={active ? '#FEE2E2' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
            L+N · 20A DPST
          </text>
        </g>
      </>
    )
  }

  if (kind === 'switch-pullcord') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <circle cx={width / 2} cy={68} r={22} fill={active ? '#DCFCE7' : '#E2E8F0'} stroke={active ? '#16A34A' : '#64748B'} strokeWidth={1.8} />
          <line x1={width / 2} y1={72} x2={width / 2} y2={active ? 110 : 102} stroke="#475569" strokeWidth={2.2} strokeDasharray="3 2" />
          <rect x={width / 2 - 7} y={active ? 106 : 98} width={14} height={16} rx={5} fill={active ? '#16A34A' : '#94A3B8'} />
          <text x={width / 2} y={71} textAnchor="middle" fill={active ? '#15803D' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
            {active ? 'ON' : 'PULL'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'switch-bell') {
    const pressBell = (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation()
      if (onMomentarySwitch) {
        onMomentarySwitch(id, true)
      } else {
        onToggleSwitch(id)
      }
    }
    const releaseBell = (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation()
      if (onMomentarySwitch) {
        onMomentarySwitch(id, false)
      }
    }
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        <g
          onPointerDown={pressBell}
          onPointerUp={releaseBell}
          onPointerLeave={releaseBell}
          onPointerCancel={releaseBell}
          onClick={(e) => e.stopPropagation()}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={28}
            y={active ? 50 : 48}
            width={width - 56}
            height={58}
            rx={9}
            fill={active ? '#FEF08A' : '#E2E8F0'}
            stroke={active ? '#D97706' : '#64748B'}
            strokeWidth={1.6}
          />
          <text x={width / 2} y={active ? 81 : 79} textAnchor="middle" fontSize={20}>
            🔔
          </text>
          <text x={width / 2} y={100} textAnchor="middle" fill={active ? '#B45309' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
            {active ? 'RINGING' : 'HOLD BELL'}
          </text>
        </g>
        <text x={width / 2} y={124} textAnchor="middle" fill="#334155" fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
          {tag}
        </text>
      </>
    )
  }

  if (kind === 'switch-combo') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        {/* Left: Rocker Switch */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect x={16} y={48} width={54} height={66} rx={7} fill={active ? '#F8FAFC' : '#CBD5E1'} stroke={active ? '#16A34A' : '#64748B'} strokeWidth={1.4} />
          <line x1={28} y1={80} x2={58} y2={active ? 80 : 68} stroke={active ? '#16A34A' : '#64748B'} strokeWidth={2.4} strokeLinecap="round" />
          <text x={43} y={104} textAnchor="middle" fill={active ? '#15803D' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
            {active ? 'SW ON' : 'SW OFF'}
          </text>
        </g>
        {/* Right: Grounded Socket */}
        <circle cx={124} cy={80} r={26} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.5} />
        <circle cx={114} cy={80} r={4.5} fill="#0F172A" />
        <circle cx={134} cy={80} r={4.5} fill="#0F172A" />
        <rect x={122} y={55} width={4} height={6} rx={1} fill="#D97706" />
        <rect x={122} y={99} width={4} height={6} rx={1} fill="#D97706" />
        <circle cx={154} cy={56} r={4} fill={isSocketLive ? '#22C55E' : '#94A3B8'} />
        <text x={width / 2} y={128} textAnchor="middle" fill="#334155" fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · COMBO {isSocketGrounded ? 'PE✓' : ''}
        </text>
      </>
    )
  }

  if (kind === 'switch-dimmer') {
    const dimOn = effectiveDimmerPct > 0
    // Map 0..100% smoothly across a 240° rotary arc (-150° to +90°)
    const angleDeg = -150 + (effectiveDimmerPct / 100) * 240
    const rad = (angleDeg * Math.PI) / 180
    const needleX = width / 2 + Math.cos(rad) * 14
    const needleY = 78 + Math.sin(rad) * 14
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.3}
        />
        <g
          onClick={(e) => {
            e.stopPropagation()
            if (onCycleDimmer) {
              onCycleDimmer(id)
            } else {
              onToggleSwitch(id)
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          <circle cx={width / 2} cy={78} r={28} fill="#E2E8F0" stroke={dimOn ? '#D97706' : '#64748B'} strokeWidth={2} />
          <circle cx={width / 2} cy={78} r={19} fill="#1E293B" stroke="#94A3B8" strokeWidth={1.5} />
          <line
            x1={width / 2}
            y1={78}
            x2={needleX}
            y2={needleY}
            stroke={dimOn ? '#FACC15' : '#CBD5E1'}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <text x={width / 2} y={124} textAnchor="middle" fill={dimOn ? '#B45309' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
            {dimOn ? `${tag} · ${effectiveDimmerPct}% DIM` : `${tag} · 0% OFF`}
          </text>
        </g>
      </>
    )
  }

  if (
    kind === 'switch-pir' ||
    kind === 'switch-timer' ||
    kind === 'switch-remote' ||
    kind === 'switch-smart' ||
    kind === 'switch-keycard'
  ) {
    const onText =
      kind === 'switch-pir'
        ? 'MOTION · ON'
        : kind === 'switch-timer'
          ? '06:00 · ON'
          : kind === 'switch-remote'
            ? 'RF · ON'
            : kind === 'switch-smart'
              ? 'WI-FI · ON'
              : 'CARD IN · ON'
    const offText =
      kind === 'switch-pir'
        ? 'IDLE · OFF'
        : kind === 'switch-timer'
          ? '06:00 · OFF'
          : kind === 'switch-remote'
            ? 'RF · OFF'
            : kind === 'switch-smart'
              ? 'WI-FI · OFF'
              : 'NO CARD'
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#switchFrame)"
          stroke={active ? '#16A34A' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={active || isSelected ? 2 : 1.4}
        />
        {/* Realistic physical hardware face per smart/sensor type */}
        {kind === 'switch-pir' && (
          <>
            <circle cx={width / 2} cy={66} r={22} fill="#FFFFFF" stroke={active ? '#16A34A' : '#64748B'} strokeWidth={1.6} />
            <circle cx={width / 2} cy={66} r={14} fill="none" stroke="#CBD5E1" strokeWidth={1} />
            <circle cx={width / 2} cy={66} r={7} fill={active ? '#DCFCE7' : '#E2E8F0'} stroke="#94A3B8" strokeWidth={1} />
            <line x1={width / 2 - 22} y1={66} x2={width / 2 + 22} y2={66} stroke="#CBD5E1" strokeWidth={1} />
            <line x1={width / 2} y1={44} x2={width / 2} y2={88} stroke="#CBD5E1" strokeWidth={1} />
          </>
        )}
        {kind === 'switch-timer' && (
          <>
            <rect x={24} y={38} width={width - 48} height={24} rx={4} fill={active ? '#DCFCE7' : '#E2E8F0'} stroke={active ? '#16A34A' : '#64748B'} strokeWidth={1.3} />
            <text x={width / 2} y={54} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight={700} fill={active ? '#14532D' : '#334155'}>
              06:00
            </text>
            {[46, 66, 86, 106].map((cx) => (
              <circle key={cx} cx={cx} cy={71} r={3.2} fill="#CBD5E1" stroke="#475569" strokeWidth={1} />
            ))}
            <text x={width / 2} y={84} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={700} fill="#475569">
              {active ? '15–18 (NO CLOSED)' : '15–16 (NC CLOSED)'}
            </text>
          </>
        )}
        {kind === 'switch-remote' && (
          <>
            <rect x={20} y={46} width={58} height={38} rx={5} fill="#FFFFFF" stroke="#64748B" strokeWidth={1.3} />
            <text x={49} y={68} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700} fill="#334155">
              RF 433
            </text>
            <rect x={86} y={44} width={34} height={44} rx={5} fill="#1E293B" stroke="#475569" strokeWidth={1.2} />
            <circle cx={103} cy={56} r={4.5} fill="#16A34A" />
            <circle cx={103} cy={70} r={4.5} fill="#DC2626" />
          </>
        )}
        {kind === 'switch-smart' && (
          <>
            <rect x={20} y={46} width={width - 40} height={42} rx={8} fill="#FFFFFF" stroke="#64748B" strokeWidth={1.4} />
            <path d={`M ${width / 2 - 14} 64 A 16 16 0 0 1 ${width / 2 + 14} 64`} fill="none" stroke={active ? '#2563EB' : '#94A3B8'} strokeWidth={2} strokeLinecap="round" />
            <path d={`M ${width / 2 - 8} 70 A 9 9 0 0 1 ${width / 2 + 8} 70`} fill="none" stroke={active ? '#2563EB' : '#94A3B8'} strokeWidth={2} strokeLinecap="round" />
            <circle cx={width / 2} cy={76} r={2.5} fill={active ? '#2563EB' : '#94A3B8'} />
          </>
        )}
        {kind === 'switch-keycard' && (
          <>
            {active && (
              <rect x={width / 2 - 20} y={42} width={40} height={26} rx={3} fill="#2563EB" stroke="#1D4ED8" strokeWidth={1.2} />
            )}
            <rect x={28} y={64} width={width - 56} height={8} rx={2.5} fill="#1E293B" />
            <rect x={42} y={78} width={width - 84} height={4} rx={2} fill={active ? '#22C55E' : '#94A3B8'} />
          </>
        )}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={18}
            y={kind === 'switch-timer' ? 91 : 98}
            width={width - 36}
            height={kind === 'switch-timer' ? 24 : 26}
            rx={6}
            fill={active ? '#16A34A' : '#334155'}
            stroke={active ? '#86EFAC' : '#64748B'}
            strokeWidth={1}
          />
          <text
            x={width / 2}
            y={kind === 'switch-timer' ? 106.5 : 115}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={8.5}
            fontWeight={700}
          >
            {active ? onText : offText}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'timer-h3cr') {
    // Authentic Omron H3CR-A8 Analog Time Delay Relay mounted on PF083A 8-Pin Octal Socket
    const cx = width / 2 + 12
    const cy = 83
    return (
      <>
        {/* Black PF083A 8-Pin DIN Socket Base with yellow DIN release clip */}
        <rect
          width={width}
          height={height}
          rx={10}
          fill="#1E293B"
          stroke={active ? '#F59E0B' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={active || isSelected ? 2 : 1.5}
        />
        {/* PF083A screw terminal channel dividers (top & bottom) */}
        {[54, 98, 142].map((dx) => (
          <g key={dx}>
            <line x1={dx} y1={4} x2={dx} y2={30} stroke="#334155" strokeWidth={1.6} />
            <line x1={dx} y1={height - 30} x2={dx} y2={height - 4} stroke="#334155" strokeWidth={1.6} />
          </g>
        ))}
        {/* Amber DIN rail lock tab */}
        <rect x={width / 2 - 14} y={height - 5} width={28} height={5} rx={1.5} fill="#F59E0B" />

        {/* Cream H3CR-A8 relay body seated inside PF083A socket */}
        <rect
          x={14}
          y={33}
          width={width - 28}
          height={height - 66}
          rx={7}
          fill="#F5F1E6"
          stroke="#CBD5E1"
          strokeWidth={1.5}
        />
        {/* Left status panel: POWER & OUT LEDs + model label */}
        <text x={24} y={49} fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800} fill="#334155">
          POWER
        </text>
        <rect x={24} y={53} width={16} height={5} rx={2.5} fill="#22C55E" stroke="#15803D" strokeWidth={0.8} />
        <text x={24} y={70} fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={800} fill="#334155">
          OUT
        </text>
        <rect
          x={24}
          y={74}
          width={16}
          height={5}
          rx={2.5}
          fill={active ? '#F97316' : '#94A3B8'}
          stroke={active ? '#C2410C' : '#64748B'}
          strokeWidth={0.8}
        />
        <text x={24} y={96} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={800} fill="#475569">
          H3CR
        </text>

        {/* Rotary Time Dial (Black scale ring + white center knob + red pointer needle) */}
        <circle cx={cx} cy={cy} r={34} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.4} />
        <circle cx={cx} cy={cy} r={29} fill="#1E293B" stroke="#475569" strokeWidth={1.2} />
        {/* Scale tick marks */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180
          const x1 = cx + Math.cos(rad) * 23
          const y1 = cy + Math.sin(rad) * 23
          const x2 = cx + Math.cos(rad) * 28
          const y2 = cy + Math.sin(rad) * 28
          return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E2E8F0" strokeWidth={1.3} />
        })}
        {/* Red pointer needle (rotates when OUT is active) */}
        <line
          x1={cx}
          y1={cy}
          x2={active ? cx + 18 : cx - 10}
          y2={active ? cy - 15 : cy - 21}
          stroke="#EF4444"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r={11} fill="#F8FAFC" stroke="#94A3B8" strokeWidth={1.4} />
        <circle cx={cx} cy={cy} r={4.5} fill="#E2E8F0" />

        {/* Interactive Clickable Trigger Pill */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={22}
            y={108}
            width={width - 44}
            height={21}
            rx={5}
            fill={active ? '#EA580C' : '#334155'}
            stroke={active ? '#FDBA74' : '#64748B'}
            strokeWidth={1}
          />
          <text
            x={width / 2}
            y={121.5}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={8}
            fontWeight={700}
          >
            {active ? 'OUT ON · 1-3 / 8-6' : 'DELAY · 1-4 / 8-5 NC'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'switch-touch') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={14}
          fill="#0F172A"
          stroke={active ? '#38BDF8' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={active || isSelected ? 2.2 : 1.4}
        />
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleSwitch(id)
          }}
          style={{ cursor: 'pointer' }}
        >
          <circle
            cx={width / 2}
            cy={78}
            r={22}
            fill={active ? 'rgba(56, 189, 248, 0.22)' : 'rgba(148, 163, 184, 0.08)'}
            stroke={active ? '#38BDF8' : '#64748B'}
            strokeWidth={2.4}
          />
          <text x={width / 2} y={83} textAnchor="middle" fill={active ? '#38BDF8' : '#94A3B8'} fontSize={14} fontWeight={700}>
            ⏻
          </text>
          <text x={width / 2} y={120} textAnchor="middle" fill={active ? '#7DD3FC' : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
            {tag} · {active ? 'TOUCH ON' : 'TOUCH'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'junction-box') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={14}
          fill="url(#breakerBody)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.5}
        />
        {/* Internal isolated L and N busbars */}
        <line x1={30} y1={20} x2={114} y2={20} stroke="#D97706" strokeWidth={2.5} strokeDasharray="4 3" />
        <line x1={30} y1={92} x2={114} y2={92} stroke="#0284C7" strokeWidth={2.5} strokeDasharray="4 3" />
        <rect x={28} y={42} width={width - 56} height={28} rx={6} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1} />
        <text x={width / 2} y={59} textAnchor="middle" fill="#0F172A" fontFamily="JetBrains Mono, monospace" fontSize={9.5} fontWeight={700}>
          {tag} · T-DOS
        </text>
      </>
    )
  }

  if (kind === 'lamp-tl') {
    const w = component.watts ?? 36
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#fixtureBody)"
          stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#3B475C'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.3}
        />
        <rect
          x={16}
          y={28}
          width={width - 32}
          height={24}
          rx={12}
          fill={isEnergized ? '#F0F9FF' : '#475569'}
          fillOpacity={isEnergized ? dimGlowOpacity : 1}
          stroke={isEnergized ? '#38BDF8' : '#64748B'}
          strokeWidth={2}
        />
        <text x={width / 2} y={70} textAnchor="middle" fill={isEnergized ? '#7DD3FC' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
          {tag} · {w}W TL {isEnergized ? (brightnessFactor < 0.85 ? 'DIM' : 'ON') : 'OFF'}
        </text>
      </>
    )
  }

  if (kind === 'lamp-downlight') {
    const w = component.watts ?? 12
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#FDE047' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        <circle cx={width / 2} cy={48} r={30} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={2} />
        <circle cx={width / 2} cy={48} r={22} fill={isEnergized ? '#FEF9C3' : '#334155'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#FACC15' : '#475569'} strokeWidth={1.6} />
        <text x={width / 2} y={90} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W DOWNLIGHT
        </text>
      </>
    )
  }

  if (kind === 'lamp-panel') {
    const w = component.watts ?? 24
    return (
      <>
        <rect width={width} height={height} rx={10} fill="url(#fixtureBody)" stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        <rect x={22} y={14} width={width - 44} height={60} rx={4} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.6} />
        <rect x={28} y={20} width={width - 56} height={48} rx={2} fill={isEnergized ? '#F8FAFC' : '#475569'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#7DD3FC' : '#64748B'} strokeWidth={1.2} />
        <text x={width / 2} y={88} textAnchor="middle" fill={isEnergized ? '#7DD3FC' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W PANEL
        </text>
      </>
    )
  }

  if (kind === 'lamp-spotlight') {
    const w = component.watts ?? 15
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#FACC15' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        <rect x={26} y={16} width={width - 52} height={8} rx={3} fill="#64748B" />
        <rect x={width / 2 - 4} y={24} width={8} height={14} rx={2} fill="#94A3B8" />
        <rect x={width / 2 - 16} y={36} width={32} height={30} rx={6} fill="#334155" stroke="#94A3B8" strokeWidth={1.5} />
        <ellipse cx={width / 2} cy={66} rx={13} ry={5} fill={isEnergized ? '#FEF08A' : '#1E293B'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#F59E0B' : '#64748B'} strokeWidth={1.3} />
        <text x={width / 2} y={88} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W SPOT
        </text>
      </>
    )
  }

  if (kind === 'lamp-sconce') {
    const w = component.watts ?? 10
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#F59E0B' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        {isEnergized && (
          <>
            <polygon points={`${width / 2 - 16},34 ${width / 2 + 16},34 ${width / 2 + 28},12 ${width / 2 - 28},12`} fill="rgba(253,224,71,0.38)" fillOpacity={dimGlowOpacity} />
            <polygon points={`${width / 2 - 16},64 ${width / 2 + 16},64 ${width / 2 + 28},84 ${width / 2 - 28},84`} fill="rgba(253,224,71,0.38)" fillOpacity={dimGlowOpacity} />
          </>
        )}
        <rect x={width / 2 - 18} y={34} width={36} height={30} rx={5} fill="#334155" stroke="#94A3B8" strokeWidth={1.5} />
        <text x={width / 2} y={92} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W WALL
        </text>
      </>
    )
  }

  if (kind === 'lamp-pendant') {
    const w = component.watts ?? 25
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#FACC15' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        <line x1={width / 2} y1={12} x2={width / 2} y2={34} stroke="#94A3B8" strokeWidth={2.2} />
        <path d={`M ${width / 2 - 30} 66 Q ${width / 2} 22 ${width / 2 + 30} 66 Z`} fill="#334155" stroke="#94A3B8" strokeWidth={1.5} />
        <ellipse cx={width / 2} cy={66} rx={26} ry={6} fill={isEnergized ? '#FEF08A' : '#1E293B'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#F59E0B' : '#64748B'} strokeWidth={1.4} />
        <text x={width / 2} y={92} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W PENDANT
        </text>
      </>
    )
  }

  if (kind === 'lamp-strip') {
    const w = component.watts ?? 20
    return (
      <>
        <rect width={width} height={height} rx={10} fill="url(#fixtureBody)" stroke={isEnergized ? '#FACC15' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        {/* 12V DC Driver block */}
        <rect x={16} y={24} width={44} height={28} rx={4} fill="#334155" stroke="#94A3B8" strokeWidth={1.3} />
        <text x={38} y={41} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize={8} fontWeight={700}>
          12V DC
        </text>
        {/* Glowing SMD LED Strip */}
        <rect x={68} y={32} width={width - 84} height={12} rx={6} fill={isEnergized ? '#FEF08A' : '#475569'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#F59E0B' : '#64748B'} strokeWidth={1.5} />
        {[78, 94, 110, 126, 142].map((cx) => (
          <circle key={cx} cx={cx} cy={38} r={2.4} fill={isEnergized ? '#FFFFFF' : '#94A3B8'} fillOpacity={isEnergized ? dimGlowOpacity : 1} />
        ))}
        <text x={width / 2} y={76} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W LED STRIP
        </text>
      </>
    )
  }

  if (kind === 'lamp-floodlight') {
    const w = component.watts ?? 50
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        {/* Aluminum IP65 housing + mounting yoke */}
        <rect x={24} y={16} width={width - 48} height={54} rx={6} fill="#1E293B" stroke="#94A3B8" strokeWidth={2} />
        <rect x={32} y={23} width={width - 64} height={40} rx={3} fill={isEnergized ? '#F0F9FF' : '#334155'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#38BDF8' : '#64748B'} strokeWidth={1.4} />
        {isEnergized && (
          <circle cx={width / 2} cy={43} r={10} fill="#FEF08A" fillOpacity={dimGlowOpacity} />
        )}
        <text x={width / 2} y={88} textAnchor="middle" fill={isEnergized ? '#7DD3FC' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W IP65 PE
        </text>
      </>
    )
  }

  if (kind === 'lamp-bollard') {
    const w = component.watts ?? 15
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#FACC15' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        {/* Garden Bollard Pillar */}
        <rect x={width / 2 - 14} y={16} width={28} height={18} rx={4} fill={isEnergized ? '#FEF08A' : '#475569'} fillOpacity={isEnergized ? dimGlowOpacity : 1} stroke={isEnergized ? '#F59E0B' : '#94A3B8'} strokeWidth={1.5} />
        <rect x={width / 2 - 11} y={34} width={22} height={40} rx={2} fill="#334155" stroke="#94A3B8" strokeWidth={1.4} />
        <rect x={width / 2 - 20} y={72} width={40} height={6} rx={2} fill="#64748B" />
        <text x={width / 2} y={92} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W GARDEN
        </text>
      </>
    )
  }

  if (kind === 'lamp-pju') {
    const w = component.watts ?? 100
    return (
      <>
        <rect width={width} height={height} rx={12} fill="url(#fixtureBody)" stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#3B475C'} strokeWidth={isEnergized || isSelected ? 2 : 1.3} />
        {/* Curved Cobra PJU Street Light arm + head */}
        <path d="M 28 74 L 28 34 Q 28 20 48 20 L 82 20" fill="none" stroke="#94A3B8" strokeWidth={5} strokeLinecap="round" />
        <rect x={76} y={14} width={58} height={18} rx={7} fill="#475569" stroke="#CBD5E1" strokeWidth={1.5} />
        <rect x={84} y={28} width={42} height={7} rx={3} fill={isEnergized ? '#FEF08A' : '#1E293B'} fillOpacity={isEnergized ? dimGlowOpacity : 1} />
        {isEnergized && (
          <polygon points="86,35 124,35 142,74 68,74" fill="rgba(253,224,71,0.28)" fillOpacity={dimGlowOpacity} />
        )}
        <text x={width / 2} y={90} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · {w}W PJU PE
        </text>
      </>
    )
  }

  if (kind === 'lamp-emergency') {
    const emergencyGlow = hasWires && (!mcbClosed || !isEnergized)
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#fixtureBody)"
          stroke={emergencyGlow ? '#22C55E' : isSelected ? '#FACC15' : '#3B475C'}
          strokeWidth={2}
        />
        <rect
          x={18}
          y={20}
          width={width - 36}
          height={34}
          rx={6}
          fill={emergencyGlow ? '#16A34A' : '#1E293B'}
          stroke={emergencyGlow ? '#86EFAC' : '#475569'}
          strokeWidth={1.4}
        />
        <text x={width / 2} y={41} textAnchor="middle" fill={hasWires ? '#FFFFFF' : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={9.5} fontWeight={700}>
          {!hasWires
            ? 'STANDBY · UNWIRED'
            : emergencyGlow
              ? 'EXIT · BATT ON'
              : '⚡ CHARGING'}
        </text>
        <text x={width / 2} y={72} textAnchor="middle" fill="#CBD5E1" fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · EMERGENCY
        </text>
      </>
    )
  }

  if (kind === 'bell') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#fixtureBody)"
          stroke={isEnergized ? '#FACC15' : isSelected ? '#FACC15' : '#3B475C'}
          strokeWidth={isEnergized || isSelected ? 2.2 : 1.3}
        />
        <circle cx={width / 2} cy={48} r={24} fill={isEnergized ? '#FEF08A' : '#1E293B'} stroke={isEnergized ? '#F59E0B' : '#64748B'} strokeWidth={2} />
        <text x={width / 2} y={55} textAnchor="middle" fontSize={20}>
          🔔
        </text>
        <text x={width / 2} y={86} textAnchor="middle" fill={isEnergized ? '#FDE047' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={9} fontWeight={700}>
          {isEnergized ? '♪ DING-DONG!' : `${tag} · BELL`}
        </text>
      </>
    )
  }

  if (kind === 'exhaust-fan') {
    return (
      <>
        {/* Matte ABS square outer housing matching panel hardware */}
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#breakerBody)"
          stroke={isEnergized ? '#0284C7' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.3}
        />
        <line x1={10} y1={1.5} x2={width - 10} y2={1.5} stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={1.3} />
        {/* 4 Corner mounting screws */}
        {[
          [9, 9],
          [width - 9, 9],
          [9, height - 9],
          [width - 9, height - 9],
        ].map(([sx, sy]) => (
          <g key={`${sx}-${sy}`}>
            <circle cx={sx} cy={sy} r={2.8} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.65} />
            <line x1={sx - 1.5} y1={sy - 0.9} x2={sx + 1.5} y2={sy + 0.9} stroke="#475569" strokeWidth={0.75} strokeLinecap="round" />
          </g>
        ))}
        {/* Live power LED indicator (top-right inside bezel) */}
        <circle
          cx={width - 18}
          cy={14}
          r={3.8}
          fill={isEnergized ? '#22C55E' : '#94A3B8'}
          stroke={isEnergized ? '#BBF7D0' : '#CBD5E1'}
          strokeWidth={0.9}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        {/* Recessed fan duct cavity with horizontal louver shadows */}
        <circle cx={width / 2} cy={51} r={31} fill="#0F172A" stroke="#334155" strokeWidth={2} />
        <g opacity={0.35} pointerEvents="none">
          {[32, 40, 48, 56, 64, 72].map((ly) => (
            <line key={ly} x1={width / 2 - 22} y1={ly} x2={width / 2 + 22} y2={ly} stroke="#64748B" strokeWidth={1.2} />
          ))}
        </g>
        {isEnergized && (
          <circle
            cx={width / 2}
            cy={51}
            r={25.5}
            fill="none"
            stroke="#38BDF8"
            strokeOpacity={0.48}
            strokeWidth={3}
            strokeDasharray="11 9"
            className="fan-spin-fast"
          />
        )}
        {/* 5 Swept Aerodynamic Exhaust Blades */}
        <g transform={`translate(${width / 2}, 51)`}>
          <g className={isEnergized ? 'motor-rotor-spin' : undefined}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M -2 -5 C -7.5 -9, -10 -18, -3 -24 C 3 -25.5, 8.5 -19, 6 -10.5 C 4.8 -7.2, 2.5 -5.4, 2 -5 Z"
                  fill={isEnergized ? '#38BDF8' : '#64748B'}
                  stroke={isEnergized ? '#BAE6FD' : '#475569'}
                  strokeWidth={0.7}
                  opacity={0.93}
                />
              </g>
            ))}
            <circle r={7.2} fill="#E2E8F0" stroke="#334155" strokeWidth={1.2} />
            <circle r={2.8} fill={isEnergized ? '#0284C7' : '#475569'} />
          </g>
          {/* Thin concentric protective grille rings */}
          <circle r={17} fill="none" stroke="#94A3B8" strokeOpacity={0.4} strokeWidth={0.7} pointerEvents="none" />
          <circle r={25} fill="none" stroke="#94A3B8" strokeOpacity={0.35} strokeWidth={0.7} pointerEvents="none" />
        </g>
        <text x={width / 2} y={94} textAnchor="middle" fill={isEnergized ? '#0369A1' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={800}>
          {tag} · {isEnergized ? '● ON' : 'OFF'}
        </text>
      </>
    )
  }

  if (kind === 'pe-bus') {
    const stations =
      component.pins.length > 0
        ? component.pins.map((p) => ({ id: p.id, x: p.dx, y: p.dy }))
        : [0, 1, 2, 3].map((idx) => ({
            id: `E${idx + 1}`,
            x: Math.round(24 + idx * ((width - 48) / 3)),
            y: Math.round(height * 0.76),
          }))
    const busY = stations[0]?.y ?? Math.round(height * 0.76)
    const labelOnBottom = busY < height / 2
    const plateY = labelOnBottom ? height - 26 : 7

    const hexPoints = (cx: number, cy: number, r: number) =>
      [0, 1, 2, 3, 4, 5]
        .map((i) => {
          const a = (Math.PI / 3) * i - Math.PI / 6
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
        })
        .join(' ')

    return (
      <>
        {/* Green-yellow insulated DIN-rail polyamide PE block */}
        <rect
          width={width}
          height={height}
          rx={8}
          fill="#16A34A"
          stroke={isSelected ? '#FACC15' : '#14532D'}
          strokeWidth={isSelected ? 2.4 : 1.5}
        />
        {/* IEC Green-Yellow safety shoulder stripes */}
        <rect x={3} y={3} width={7} height={height - 6} rx={3.5} fill="#FACC15" opacity={0.92} />
        <rect x={width - 10} y={3} width={7} height={height - 6} rx={3.5} fill="#FACC15" opacity={0.92} />
        <rect x={4} y={11} width={5} height={7} rx={1} fill="#16A34A" />
        <rect x={4} y={height - 18} width={5} height={7} rx={1} fill="#16A34A" />
        <rect x={width - 9} y={11} width={5} height={7} rx={1} fill="#16A34A" />
        <rect x={width - 9} y={height - 18} width={5} height={7} rx={1} fill="#16A34A" />

        {/* Inner molded insulating well */}
        <rect
          x={11}
          y={4}
          width={width - 22}
          height={height - 8}
          rx={5}
          fill="#15803D"
          stroke="#22C55E"
          strokeOpacity={0.5}
          strokeWidth={0.9}
        />

        {/* High-contrast ⏚ PE EARTH BUS nameplate */}
        <rect
          x={15}
          y={plateY}
          width={width - 30}
          height={18}
          rx={4}
          fill="#052E16"
          stroke="#FACC15"
          strokeOpacity={0.65}
          strokeWidth={0.9}
        />
        <text
          x={width / 2}
          y={plateY + 12.8}
          textAnchor="middle"
          fill="#FEF08A"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={800}
          letterSpacing={0.5}
        >
          ⏚ PE EARTH BUS
        </text>

        {/* Solid machined brass distribution busbar rail */}
        <rect
          x={12}
          y={busY - 12}
          width={width - 24}
          height={24}
          rx={3.5}
          fill="#B45309"
          stroke="#78350F"
          strokeWidth={1.1}
        />
        <rect
          x={13.5}
          y={busY - 10.5}
          width={width - 27}
          height={17}
          rx={2.5}
          fill="#D97706"
        />
        {/* Metallic top brass specular highlight */}
        <rect
          x={15}
          y={busY - 9.5}
          width={width - 30}
          height={4}
          rx={1.5}
          fill="#FEF08A"
          opacity={0.55}
        />

        {/* 4 Machined brass hex clamping collars for E1, E2, E3, E4 */}
        {stations.map((st) => (
          <g key={st.id}>
            <polygon
              points={hexPoints(st.x, st.y, 11.2)}
              fill="#EAB308"
              stroke="#78350F"
              strokeWidth={1.1}
            />
            <polygon
              points={hexPoints(st.x, st.y, 8.8)}
              fill="#FACC15"
              opacity={0.45}
            />
          </g>
        ))}

        {/* Side DIN-rail steel mounting clamp tabs */}
        <rect x={-2} y={height / 2 - 8} width={5} height={16} rx={1.5} fill="#94A3B8" stroke="#475569" strokeWidth={0.8} />
        <rect x={width - 3} y={height / 2 - 8} width={5} height={16} rx={1.5} fill="#94A3B8" stroke="#475569" strokeWidth={0.8} />
      </>
    )
  }

  if (kind === 'n-bus') {
    const stations =
      component.pins.length > 0
        ? component.pins.map((p) => ({ id: p.id, x: p.dx, y: p.dy }))
        : [0, 1, 2, 3].map((idx) => ({
            id: `N${idx + 1}`,
            x: Math.round(24 + idx * ((width - 48) / 3)),
            y: Math.round(height * 0.76),
          }))
    const busY = stations[0]?.y ?? Math.round(height * 0.76)
    const labelOnBottom = busY < height / 2
    const plateY = labelOnBottom ? height - 26 : 7
    const hexPoints = (cx: number, cy: number, r: number) =>
      [0, 1, 2, 3, 4, 5]
        .map((i) => {
          const a = (Math.PI / 3) * i - Math.PI / 6
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
        })
        .join(' ')

    return (
      <>
        {/* IEC Blue DIN-rail polyamide Neutral Busbar */}
        <rect
          width={width}
          height={height}
          rx={8}
          fill="#0284C7"
          stroke={isSelected ? '#FACC15' : '#0C4A6E'}
          strokeWidth={isSelected ? 2.4 : 1.5}
        />
        <rect
          x={11}
          y={4}
          width={width - 22}
          height={height - 8}
          rx={5}
          fill="#0369A1"
          stroke="#38BDF8"
          strokeOpacity={0.55}
          strokeWidth={0.9}
        />
        <rect
          x={15}
          y={plateY}
          width={width - 30}
          height={18}
          rx={4}
          fill="#082F49"
          stroke="#38BDF8"
          strokeOpacity={0.65}
          strokeWidth={0.9}
        />
        <text
          x={width / 2}
          y={plateY + 12.8}
          textAnchor="middle"
          fill="#BAE6FD"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={800}
          letterSpacing={0.5}
        >
          N · NEUTRAL BUS
        </text>
        <rect
          x={12}
          y={busY - 12}
          width={width - 24}
          height={24}
          rx={3.5}
          fill="#B45309"
          stroke="#78350F"
          strokeWidth={1.1}
        />
        <rect
          x={13.5}
          y={busY - 10.5}
          width={width - 27}
          height={17}
          rx={2.5}
          fill="#D97706"
        />
        <rect
          x={15}
          y={busY - 9.5}
          width={width - 30}
          height={4}
          rx={1.5}
          fill="#FEF08A"
          opacity={0.55}
        />
        {stations.map((st) => (
          <g key={st.id}>
            <polygon
              points={hexPoints(st.x, st.y, 11.2)}
              fill="#EAB308"
              stroke="#78350F"
              strokeWidth={1.1}
            />
            <polygon
              points={hexPoints(st.x, st.y, 8.8)}
              fill="#FACC15"
              opacity={0.45}
            />
          </g>
        ))}
        <rect x={-2} y={height / 2 - 8} width={5} height={16} rx={1.5} fill="#94A3B8" stroke="#475569" strokeWidth={0.8} />
        <rect x={width - 3} y={height / 2 - 8} width={5} height={16} rx={1.5} fill="#94A3B8" stroke="#475569" strokeWidth={0.8} />
      </>
    )
  }

  if (kind === 'kwh-meter') {
    const isDrawingPower = mcbClosed && loadWatts > 0 && !mcbTripped
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#supplyBody)"
          stroke={kwhTamperAlert ? '#F59E0B' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={kwhTamperAlert || isSelected ? 2.2 : 1.5}
        />
        {/* Top meter header silkscreen */}
        <text
          x={16}
          y={20}
          fill="#94A3B8"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={700}
        >
          {tag} · PLN 1Φ
        </text>
        {/* Backlit Digital Prepaid LCD Screen */}
        <rect
          x={14}
          y={28}
          width={width - 28}
          height={44}
          rx={5}
          fill={kwhTamperAlert ? '#FEF3C7' : mcbClosed ? '#DCFCE7' : '#CBD5E1'}
          stroke={kwhTamperAlert ? '#D97706' : mcbClosed ? '#16A34A' : '#64748B'}
          strokeWidth={1.5}
        />
        <text
          x={width / 2}
          y={47}
          textAnchor="middle"
          fill={kwhTamperAlert ? '#B45309' : '#0F172A'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={12.5}
          fontWeight={800}
        >
          {kwhTamperAlert ? '⚠ PERIKSA!' : `${loadWatts} W`}
        </text>
        <text
          x={width / 2}
          y={63}
          textAnchor="middle"
          fill={kwhTamperAlert ? '#92400E' : '#15803D'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={700}
        >
          {kwhTamperAlert
            ? 'N-PE TAMPER / LEAK'
            : `${loadAmps.toFixed(2)} A · 230V~`}
        </text>
        {/* Pulse LED (imp/kWh) & Status LEDs */}
        <circle
          cx={28}
          cy={84}
          r={4.2}
          fill={isDrawingPower ? '#EF4444' : '#475569'}
          className={isDrawingPower ? 'kwh-pulse-led' : undefined}
        />
        <text x={37} y={87} fill="#CBD5E1" fontFamily="JetBrains Mono, monospace" fontSize={7.5} fontWeight={700}>
          1600 imp/kWh
        </text>
        <circle
          cx={width - 20}
          cy={84}
          r={4}
          fill={kwhTamperAlert ? '#F59E0B' : mcbClosed ? '#22C55E' : '#64748B'}
        />
        {/* Prepaid Token Keypad Grid (3x3 compact) */}
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={22 + col * 27}
              y={94 + row * 11}
              width={21}
              height={8}
              rx={2}
              fill={col === 3 && row === 2 ? '#16A34A' : col === 3 && row === 0 ? '#DC2626' : '#334155'}
              stroke="#475569"
              strokeWidth={0.7}
            />
          )),
        )}
        {/* Bottom Terminal Shield Lip */}
        <rect
          x={10}
          y={131}
          width={width - 20}
          height={25}
          rx={4}
          fill="#0F172A"
          stroke="#334155"
          strokeWidth={1}
        />
      </>
    )
  }

  if (kind === 'rcbo') {
    const isTripped = mcbTripped || elcbTripped
    const isOn = mcbClosed && !isTripped
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={8}
          fill="url(#breakerBody)"
          stroke={isTripped ? '#DC2626' : isSelected ? '#FACC15' : '#2563EB'}
          strokeWidth={isTripped || isSelected ? 2.2 : 1.5}
        />
        <rect x={8} y={32} width={width - 16} height={18} rx={3} fill="#EFF6FF" stroke="#BFDBFE" strokeWidth={0.9} />
        <text
          x={width / 2}
          y={44}
          textAnchor="middle"
          fill="#1E40AF"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={800}
        >
          {tag} · C10 30mA
        </text>
        {/* Left Pole: MCB Toggle Lever */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleMcb?.()
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={14}
            y={56}
            width={48}
            height={14}
            rx={3}
            fill={isTripped ? '#DC2626' : isOn ? '#16A34A' : '#64748B'}
            className={isTripped ? 'trip-flash' : undefined}
          />
          <text
            x={38}
            y={66}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={8}
            fontWeight={800}
          >
            {isTripped ? 'TRIP' : isOn ? 'I · ON' : 'O · OFF'}
          </text>
          <rect
            x={14}
            y={74}
            width={48}
            height={36}
            rx={5}
            fill="#CBD5E1"
            stroke="#64748B"
            strokeWidth={1.1}
          />
          <rect
            x={19}
            y={isOn ? 78 : 92}
            width={38}
            height={14}
            rx={3.5}
            fill="#0F172A"
            stroke="#334155"
            strokeWidth={1}
          />
          <rect
            x={26}
            y={isOn ? 83 : 97}
            width={24}
            height={4}
            rx={2}
            fill={isTripped ? '#EF4444' : isOn ? '#22C55E' : '#FACC15'}
          />
        </g>
        {/* Right Pole: 30mA Residual Test / Reset Button */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleElcbTrip?.()
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={70}
            y={56}
            width={48}
            height={54}
            rx={6}
            fill={elcbTripped ? '#DC2626' : '#2563EB'}
            stroke={elcbTripped ? '#991B1B' : '#1D4ED8'}
            strokeWidth={1.4}
          />
          <text
            x={94}
            y={78}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={12}
            fontWeight={800}
          >
            {elcbTripped ? 'RST' : 'T'}
          </text>
          <text
            x={94}
            y={94}
            textAnchor="middle"
            fill="#DBEAFE"
            fontFamily="JetBrains Mono, monospace"
            fontSize={7.8}
            fontWeight={700}
          >
            {elcbTripped ? '30mA!' : 'TEST'}
          </text>
        </g>
        <text
          x={width / 2}
          y={122}
          textAnchor="middle"
          fill="#475569"
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.5}
          fontWeight={700}
        >
          RCBO 1P+N · 6kA
        </text>
      </>
    )
  }

  if (kind === 'impulse-relay') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={8}
          fill="url(#breakerBody)"
          stroke={impulseLatched ? '#16A34A' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={impulseLatched || isSelected ? 2 : 1.4}
        />
        <text
          x={width / 2}
          y={44}
          textAnchor="middle"
          fill="#334155"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={800}
        >
          {tag} · iTL 16A
        </text>
        {/* Coil Pulse LED + Contact Flag */}
        <rect x={16} y={52} width={width - 32} height={24} rx={5} fill="#0F172A" stroke="#334155" strokeWidth={1.1} />
        <circle
          cx={29}
          cy={64}
          r={4.5}
          fill={impulseCoilLive ? '#FACC15' : '#475569'}
        />
        <text
          x={63}
          y={67.5}
          textAnchor="middle"
          fill={impulseLatched ? '#4ADE80' : '#94A3B8'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={800}
        >
          {impulseLatched ? '1–2 ON' : '1–2 OFF'}
        </text>
        {/* Interactive Manual Override Lever */}
        <g
          onClick={(e) => {
            e.stopPropagation()
            onToggleImpulse?.()
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={20}
            y={84}
            width={width - 40}
            height={32}
            rx={6}
            fill={impulseLatched ? '#16A34A' : '#334155'}
            stroke={impulseLatched ? '#86EFAC' : '#64748B'}
            strokeWidth={1.3}
          />
          <text
            x={width / 2}
            y={104}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontSize={8.8}
            fontWeight={800}
          >
            {impulseLatched ? 'LATCHED' : 'FLIP 1–2'}
          </text>
        </g>
      </>
    )
  }

  if (kind === 'spd-1p') {
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={8}
          fill="url(#breakerBody)"
          stroke={isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isSelected ? 2.2 : 1.5}
        />
        {/* Twin Pluggable Varistor Cartridges (L & N) */}
        {[
          { x: 14, label: 'L · 275V' },
          { x: 64, label: 'N · 275V' },
        ].map((cart) => (
          <g key={cart.label}>
            <rect
              x={cart.x}
              y={34}
              width={42}
              height={76}
              rx={5}
              fill="#1E293B"
              stroke="#475569"
              strokeWidth={1.3}
            />
            {/* Healthy Green Thermal Status Window */}
            <rect x={cart.x + 9} y={44} width={24} height={11} rx={2.5} fill="#22C55E" stroke="#15803D" strokeWidth={0.9} />
            <text
              x={cart.x + 21}
              y={52}
              textAnchor="middle"
              fill="#052E16"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7}
              fontWeight={800}
            >
              OK
            </text>
            <text
              x={cart.x + 21}
              y={76}
              textAnchor="middle"
              fill="#FACC15"
              fontSize={14}
            >
              ⚡
            </text>
            <text
              x={cart.x + 21}
              y={98}
              textAnchor="middle"
              fill="#CBD5E1"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.2}
              fontWeight={700}
            >
              {cart.label}
            </text>
          </g>
        ))}
        <text
          x={width / 2}
          y={122}
          textAnchor="middle"
          fill="#DC2626"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={800}
        >
          {tag} · TYPE 2 · 20kA
        </text>
      </>
    )
  }

  if (kind === 'ceiling-fan') {
    const w = component.watts ?? 60
    const cx = width / 2
    const cy = 48
    const spinClass = !isEnergized
      ? undefined
      : brightnessFactor >= 0.85
        ? 'fan-spin-fast'
        : brightnessFactor >= 0.55
          ? 'fan-spin-med'
          : 'fan-spin-slow'
    const speedLabel = !isEnergized
      ? 'OFF'
      : brightnessFactor >= 0.85
        ? 'MAX'
        : brightnessFactor >= 0.55
          ? 'MED'
          : 'LOW'

    return (
      <>
        {/* Matte cast-iron / charcoal outer housing */}
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#castIronMotor)"
          stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.4}
        />
        {/* Subtle top metallic lip highlight */}
        <rect
          x={6}
          y={2}
          width={width - 12}
          height={2.2}
          rx={1.1}
          fill="#94A3B8"
          fillOpacity={0.32}
        />
        {/* Inner recessed panel border */}
        <rect
          x={5}
          y={5}
          width={width - 10}
          height={height - 24}
          rx={8}
          fill="#0B1220"
          fillOpacity={0.45}
          stroke="#1E293B"
          strokeWidth={1}
        />
        {/* 4 corner mounting screws */}
        {[
          [11, 11],
          [width - 11, 11],
          [11, height - 26],
          [width - 11, height - 26],
        ].map(([sx, sy], i) => (
          <g key={i} transform={`translate(${sx}, ${sy})`}>
            <circle r={3.2} fill="#334155" stroke="#0F172A" strokeWidth={0.8} />
            <circle r={2.3} fill="url(#brassScrew)" />
            <line x1={-1.4} y1={0} x2={1.4} y2={0} stroke="#451A03" strokeWidth={0.65} />
            <line x1={0} y1={-1.4} x2={0} y2={1.4} stroke="#451A03" strokeWidth={0.65} />
          </g>
        ))}
        {/* Live power LED indicator (top-right, clear of screw) */}
        <circle
          cx={width - 21}
          cy={12}
          r={3.8}
          fill={isEnergized ? '#22C55E' : '#334155'}
          stroke={isEnergized ? '#BBF7D0' : '#64748B'}
          strokeWidth={0.9}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        {/* Recessed circular airflow chamber */}
        <circle
          cx={cx}
          cy={cy}
          r={39}
          fill="#090D16"
          stroke={isEnergized ? '#0EA5E9' : '#334155'}
          strokeWidth={1.8}
        />
        <circle
          cx={cx}
          cy={cy}
          r={35.5}
          fill="none"
          stroke="#1E293B"
          strokeWidth={1}
        />
        {/* Subtle rotating radial airflow ring when energized */}
        {isEnergized && (
          <circle
            cx={cx}
            cy={cy}
            r={33}
            fill="none"
            stroke="#38BDF8"
            strokeOpacity={0.38}
            strokeWidth={3}
            strokeDasharray="11 9"
            className={spinClass}
          />
        )}
        {/* Rotating blade assembly */}
        <g transform={`translate(${cx}, ${cy})`}>
          <g className={spinClass}>
            {[0, 120, 240].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                {/* Swept aerodynamic Bezier blade */}
                <path
                  d="M -2.5 -10 C -6 -16 -9.5 -24 -8.2 -32.5 C -7.4 -35.8 -1 -37.2 4.8 -35.2 C 8.2 -34 9.5 -30.5 7.2 -24 C 5.5 -19 3.8 -14.5 2.5 -10 Z"
                  fill={isEnergized ? '#0EA5E9' : '#475569'}
                  fillOpacity={isEnergized ? 0.92 : 0.95}
                  stroke={isEnergized ? '#BAE6FD' : '#334155'}
                  strokeWidth={0.9}
                />
                {/* Specular leading-edge highlight */}
                <path
                  d="M -6.2 -31.5 C -5.5 -34.2 -1 -35.5 4.1 -33.9"
                  fill="none"
                  stroke="#E0F2FE"
                  strokeOpacity={isEnergized ? 0.72 : 0.35}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />
                {/* Blade-arm bracket with dual rivets */}
                <path
                  d="M -3 -8.5 L -2.2 -17.5 Q 0 -18.5 2.2 -17.5 L 3 -8.5 Z"
                  fill="#94A3B8"
                  stroke="#334155"
                  strokeWidth={0.7}
                />
                <circle cx={-1.1} cy={-14.2} r={0.9} fill="#1E293B" />
                <circle cx={1.1} cy={-14.2} r={0.9} fill="#1E293B" />
              </g>
            ))}
            {/* Brushed metallic central motor drum */}
            <circle
              r={11.5}
              fill="#1E293B"
              stroke={isEnergized ? '#38BDF8' : '#64748B'}
              strokeWidth={1.4}
            />
            <circle
              r={9}
              fill="#CBD5E1"
              stroke="#475569"
              strokeWidth={1}
            />
            <circle
              r={7.1}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={0.7}
            />
            {/* Brass center hub cap */}
            <circle
              r={4.2}
              fill="url(#brassScrew)"
              stroke="#78350F"
              strokeWidth={0.7}
            />
            <circle
              cx={-1.1}
              cy={-1.1}
              r={1.1}
              fill="#FEF3C7"
              fillOpacity={0.75}
            />
          </g>
        </g>
        {/* Bottom status plate */}
        <rect
          x={8}
          y={height - 19}
          width={width - 16}
          height={14}
          rx={4}
          fill="#0F172A"
          stroke={isEnergized ? '#0284C7' : '#334155'}
          strokeWidth={0.9}
        />
        <text
          x={cx}
          y={height - 9.2}
          textAnchor="middle"
          fill={isEnergized ? '#7DD3FC' : '#CBD5E1'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={700}
        >
          {tag} · {w}W · {isEnergized ? `● ${speedLabel}` : 'OFF'}
        </text>
      </>
    )
  }

  if (kind === 'fuse-box') {
    return (
      <>
        {/* Porcelain / bakelite fuse carrier base */}
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#breakerBody)"
          stroke={isSelected ? '#FACC15' : '#94A3B8'}
          strokeWidth={isSelected ? 2.4 : 1.35}
        />
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={height - 4}
          rx={8.5}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.85}
          strokeWidth={1.1}
        />
        {/* Inner recessed ceramic channel */}
        <rect
          x={12}
          y={28}
          width={width - 24}
          height={height - 56}
          rx={6}
          fill="#E2E8F0"
          stroke="#64748B"
          strokeWidth={1.1}
        />
        {/* Top & bottom brass lug plates */}
        <rect x={28} y={32} width={width - 56} height={11} rx={2.5} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.8} />
        <rect x={28} y={height - 43} width={width - 56} height={11} rx={2.5} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.8} />
        {/* Cylindrical glass/ceramic patron fuse body */}
        <rect
          x={30}
          y={45}
          width={width - 60}
          height={height - 90}
          rx={4}
          fill="#F8FAFC"
          stroke="#64748B"
          strokeWidth={1.2}
        />
        {/* Brass fuse endcaps */}
        <rect x={30} y={45} width={width - 60} height={8} rx={2} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.7} />
        <rect x={30} y={height - 53} width={width - 60} height={8} rx={2} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.7} />
        {/* Internal melt-link wire visible through glass window */}
        <rect x={38} y={55} width={width - 76} height={height - 110} rx={2} fill="#0F172A" opacity={0.85} />
        <line
          x1={width / 2}
          y1={56}
          x2={width / 2}
          y2={height - 56}
          stroke={isEnergized ? '#F59E0B' : '#CBD5E1'}
          strokeWidth={2}
          filter={isEnergized ? 'url(#ledGlowAmber)' : undefined}
        />
        {/* Specular glass reflection */}
        <line x1={40.5} y1={56} x2={40.5} y2={height - 56} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.2} />
        {/* Rating badge */}
        <rect x={16} y={height - 30} width={width - 32} height={14} rx={3.5} fill="#0F172A" />
        <text
          x={width / 2}
          y={height - 20.5}
          textAnchor="middle"
          fill="#F8FAFC"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={800}
        >
          {tag} · 10A FUSE
        </text>
      </>
    )
  }

  if (kind === 'ballast') {
    return (
      <>
        {/* Laminated steel ballast enclosure */}
        <rect
          width={width}
          height={height}
          rx={8}
          fill="url(#switchFrame)"
          stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#64748B'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.35}
        />
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={height - 4}
          rx={6.5}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.8}
          strokeWidth={1}
        />
        {/* Mounting flanges left & right */}
        {[8, width - 8].map((sx) => (
          <circle key={sx} cx={sx} cy={14} r={3.2} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.7} />
        ))}
        {/* Laminated iron core & copper winding window */}
        <rect x={42} y={14} width={width - 84} height={46} rx={4} fill="#334155" stroke="#0F172A" strokeWidth={1.2} />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={44} y1={20 + i * 8} x2={width - 44} y2={20 + i * 8} stroke="#475569" strokeWidth={1} />
        ))}
        {/* Exposed copper choke coil band */}
        <rect x={56} y={18} width={width - 112} height={38} rx={3} fill="#B45309" stroke="#78350F" strokeWidth={0.9} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={60 + i * 5} y1={19} x2={60 + i * 5} y2={55} stroke="#F59E0B" strokeOpacity={0.55} strokeWidth={1.4} />
        ))}
        {/* Specular coil highlight */}
        <rect x={58} y={20} width={6} height={34} rx={2} fill="#FEF3C7" opacity={0.28} />
        {/* Status LED */}
        <circle
          cx={width - 20}
          cy={14}
          r={3.2}
          fill={isEnergized ? '#22C55E' : '#64748B'}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        {/* Bottom rating plate */}
        <rect x={14} y={height - 23} width={width - 28} height={15} rx={3.5} fill="#0F172A" />
        <text
          x={width / 2}
          y={height - 12.8}
          textAnchor="middle"
          fill="#E2E8F0"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={700}
        >
          {tag} · BALLAST 36W
        </text>
      </>
    )
  }

  if (kind === 'starter-tl') {
    return (
      <>
        {/* Mounting collar base */}
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#breakerBody)"
          stroke={isEnergized ? '#F59E0B' : isSelected ? '#FACC15' : '#94A3B8'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.35}
        />
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={height - 4}
          rx={8.5}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.85}
          strokeWidth={1}
        />
        {/* Recessed starter capsule */}
        <rect
          x={18}
          y={12}
          width={width - 36}
          height={64}
          rx={18}
          fill="#E2E8F0"
          stroke="#64748B"
          strokeWidth={1.3}
        />
        <rect
          x={23}
          y={16}
          width={10}
          height={56}
          rx={5}
          fill="#FFFFFF"
          opacity={0.62}
        />
        {/* Inner neon glow bulb visible inside rim */}
        <circle
          cx={width / 2}
          cy={38}
          r={11}
          fill={isEnergized ? '#FB923C' : '#334155'}
          stroke={isEnergized ? '#FED7AA' : '#64748B'}
          strokeWidth={1.2}
          filter={isEnergized ? 'url(#ledGlowAmber)' : undefined}
        />
        <circle cx={width / 2} cy={38} r={4.5} fill={isEnergized ? '#FEF08A' : '#64748B'} />
        {/* Twist-lock aluminum collar */}
        <rect x={16} y={66} width={width - 32} height={10} rx={2.5} fill="#94A3B8" stroke="#475569" strokeWidth={0.9} />
        <text
          x={width / 2}
          y={59}
          textAnchor="middle"
          fill="#0F172A"
          fontFamily="JetBrains Mono, monospace"
          fontSize={8}
          fontWeight={800}
        >
          S10
        </text>
        <text
          x={width / 2}
          y={height - 23}
          textAnchor="middle"
          fill="#475569"
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.5}
          fontWeight={700}
        >
          {tag} · 4–65W
        </text>
      </>
    )
  }

  if (kind === 'lamp-exit') {
    return (
      <>
        {/* Aluminum ceiling/wall housing frame */}
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#castIronMotor)"
          stroke={isEnergized ? '#22C55E' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.4}
        />
        {/* Backlit acrylic green EXIT sign face */}
        <rect
          x={8}
          y={28}
          width={width - 16}
          height={52}
          rx={6}
          fill={isEnergized ? '#16A34A' : '#14532D'}
          stroke={isEnergized ? '#86EFAC' : '#166534'}
          strokeWidth={1.3}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        {/* Subtle glass sheen diagonal */}
        <path d="M 10 30 L 68 30 L 24 78 L 10 78 Z" fill="#FFFFFF" opacity={isEnergized ? 0.14 : 0.05} />
        {/* Running figure door pictogram + EXIT text */}
        <rect x={18} y={36} width={22} height={36} rx={2} fill="#FFFFFF" opacity={0.95} />
        <circle cx={29} cy={44} r={3.2} fill="#15803D" />
        <path
          d="M 24 52 L 29 48 L 35 53 M 29 48 L 28 58 L 23 65 M 28 58 L 35 64"
          fill="none"
          stroke="#15803D"
          strokeWidth={2.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x={92}
          y={61}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Google Sans, system-ui, sans-serif"
          fontSize={22}
          fontWeight={800}
          letterSpacing={2}
        >
          EXIT
        </text>
        {/* Top battery charge indicator LED */}
        <circle
          cx={width - 16}
          cy={14}
          r={3.2}
          fill={isEnergized ? '#22C55E' : '#F59E0B'}
          filter={isEnergized ? 'url(#ledGlowGreen)' : 'url(#ledGlowAmber)'}
        />
        <text
          x={width / 2}
          y={height - 6.5}
          textAnchor="middle"
          fill="#CBD5E1"
          fontFamily="JetBrains Mono, monospace"
          fontSize={7.8}
          fontWeight={700}
        >
          {tag} · {isEnergized ? '● AC + BATT' : 'BACKUP'}
        </text>
      </>
    )
  }

  if (kind === 'socket-double') {
    const wellCenters = [width * 0.29, width * 0.71]
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#switchFrame)"
          stroke={isEnergized ? '#22C55E' : isSelected ? '#FACC15' : '#94A3B8'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.3}
        />
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={height - 4}
          rx={8.5}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.85}
          strokeWidth={1.1}
        />
        <rect
          x={9}
          y={36}
          width={width - 18}
          height={height - 46}
          rx={6}
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth={1}
        />
        {wellCenters.map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy={69} r={24} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.4} />
            <circle cx={wx} cy={69} r={19} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={0.8} />
            <rect x={wx - 3.2} y={46.5} width={6.4} height={7} rx={1.4} fill="#CA8A04" stroke="#78350F" strokeWidth={0.6} />
            <rect x={wx - 3.2} y={84.5} width={6.4} height={7} rx={1.4} fill="#CA8A04" stroke="#78350F" strokeWidth={0.6} />
            <circle cx={wx - 9.5} cy={69} r={4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.8} />
            <circle cx={wx + 9.5} cy={69} r={4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.8} />
          </g>
        ))}
        <circle
          cx={width - 14}
          cy={44}
          r={3.5}
          fill={isEnergized ? '#22C55E' : '#94A3B8'}
          stroke="#FFFFFF"
          strokeWidth={0.9}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        <text
          x={width / 2}
          y={height - 13}
          textAnchor="middle"
          fill={isEnergized ? '#15803D' : '#475569'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.5}
          fontWeight={700}
        >
          {tag} · 2×16A + PE
        </text>
      </>
    )
  }

  if (kind === 'socket-usb') {
    const wellX = 48
    return (
      <>
        <rect
          width={width}
          height={height}
          rx={10}
          fill="url(#switchFrame)"
          stroke={isEnergized ? '#22C55E' : isSelected ? '#FACC15' : '#94A3B8'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.3}
        />
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={height - 4}
          rx={8.5}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.85}
          strokeWidth={1.1}
        />
        <rect
          x={9}
          y={36}
          width={width - 18}
          height={height - 46}
          rx={6}
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth={1}
        />
        {/* Left Type-F Schuko well */}
        <circle cx={wellX} cy={69} r={24} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.4} />
        <circle cx={wellX} cy={69} r={19} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={0.8} />
        <rect x={wellX - 3.2} y={46.5} width={6.4} height={7} rx={1.4} fill="#CA8A04" stroke="#78350F" strokeWidth={0.6} />
        <rect x={wellX - 3.2} y={84.5} width={6.4} height={7} rx={1.4} fill="#CA8A04" stroke="#78350F" strokeWidth={0.6} />
        <circle cx={wellX - 9.5} cy={69} r={4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.8} />
        <circle cx={wellX + 9.5} cy={69} r={4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.8} />
        {/* Right recessed USB-A + USB-C PD 20W module */}
        <rect x={86} y={45} width={44} height={48} rx={6} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1} />
        {/* USB-A port */}
        <rect x={96} y={53} width={24} height={10} rx={2} fill="#0F172A" stroke="#64748B" strokeWidth={0.9} />
        <rect x={99} y={56} width={18} height={3} rx={0.8} fill="#38BDF8" />
        <text x={108} y={71} textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize={6.8} fontWeight={700}>
          USB-A
        </text>
        {/* USB-C port */}
        <rect x={99} y={75} width={18} height={7} rx={3.5} fill="#0F172A" stroke="#64748B" strokeWidth={0.9} />
        <rect x={102} y={77.8} width={12} height={1.4} rx={0.7} fill="#38BDF8" />
        <text x={108} y={89.5} textAnchor="middle" fill="#0284C7" fontFamily="JetBrains Mono, monospace" fontSize={6.8} fontWeight={800}>
          PD 20W
        </text>
        <circle
          cx={122}
          cy={50}
          r={2.8}
          fill={isEnergized ? '#22C55E' : '#94A3B8'}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        <text
          x={width / 2}
          y={height - 13}
          textAnchor="middle"
          fill={isEnergized ? '#15803D' : '#475569'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.2}
          fontWeight={700}
        >
          {tag} · 16A + USB-C
        </text>
      </>
    )
  }

  if (kind === 'socket-ip66') {
    const cx = width / 2
    return (
      <>
        {/* Rugged dark-gray polycarbonate IP66 weatherproof enclosure */}
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#castIronMotor)"
          stroke={isEnergized ? '#22C55E' : isSelected ? '#FACC15' : '#475569'}
          strokeWidth={isEnergized || isSelected ? 2.2 : 1.5}
        />
        {/* Rubber waterproof gasket rim */}
        <rect
          x={7}
          y={30}
          width={width - 14}
          height={height - 46}
          rx={8}
          fill="#1E293B"
          stroke="#0F172A"
          strokeWidth={1.6}
        />
        {/* 4 corner mounting screws */}
        {[
          [14, 37],
          [width - 14, 37],
          [14, height - 23],
          [width - 14, height - 23],
        ].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r={2.8} fill="url(#brassScrew)" stroke="#451A03" strokeWidth={0.6} />
        ))}
        {/* Inner socket well visible beneath translucent smoke lid */}
        <circle cx={cx} cy={71} r={23} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.4} />
        <circle cx={cx} cy={71} r={18.5} fill="#E2E8F0" />
        <rect x={cx - 3.2} y={49.5} width={6.4} height={6.5} rx={1.3} fill="#CA8A04" />
        <rect x={cx - 3.2} y={86} width={6.4} height={6.5} rx={1.3} fill="#CA8A04" />
        <circle cx={cx - 9} cy={71} r={3.8} fill="#0F172A" />
        <circle cx={cx + 9} cy={71} r={3.8} fill="#0F172A" />
        {/* Hinged translucent smoke weather cover overlay */}
        <rect
          x={14}
          y={37}
          width={width - 28}
          height={height - 58}
          rx={6}
          fill="#94A3B8"
          fillOpacity={0.28}
          stroke="#CBD5E1"
          strokeOpacity={0.65}
          strokeWidth={1.2}
        />
        {/* Diagonal cover reflection */}
        <path d="M 16 39 L 66 39 L 28 96 L 16 96 Z" fill="#FFFFFF" opacity={0.18} />
        {/* Bottom snap-lock latch */}
        <rect x={cx - 18} y={height - 23} width={36} height={6} rx={2} fill="#334155" stroke="#64748B" strokeWidth={0.8} />
        {/* IP66 status badge */}
        <circle
          cx={width - 18}
          cy={14}
          r={3.2}
          fill={isEnergized ? '#22C55E' : '#94A3B8'}
          filter={isEnergized ? 'url(#ledGlowGreen)' : undefined}
        />
        <text
          x={cx}
          y={height - 6.5}
          textAnchor="middle"
          fill={isEnergized ? '#86EFAC' : '#CBD5E1'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={8.2}
          fontWeight={800}
        >
          {tag} · IP66 16A
        </text>
      </>
    )
  }

  return null
}
