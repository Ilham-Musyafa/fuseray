import type { BoardComponentDef } from '../../types/circuit'

interface ExtraHardware25DProps {
  component: BoardComponentDef
  switchStates: Record<string, boolean>
  isSelected: boolean
  isEnergized: boolean
  isSocketLive: boolean
  isSocketGrounded: boolean
  mcbClosed: boolean
  hasWires?: boolean
  dimmerLevel?: number
  brightnessFactor?: number
  onToggleSwitch: (switchKey: string) => void
  onMomentarySwitch?: (switchKey: string, pressed: boolean) => void
  onCycleDimmer?: (componentId: string) => void
}

export function ExtraHardware25D({
  component,
  switchStates,
  isSelected,
  isEnergized,
  isSocketLive,
  isSocketGrounded,
  mcbClosed,
  hasWires = true,
  dimmerLevel,
  brightnessFactor = 1,
  onToggleSwitch,
  onMomentarySwitch,
  onCycleDimmer,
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
            <rect x={24} y={44} width={width - 48} height={26} rx={4} fill={active ? '#DCFCE7' : '#E2E8F0'} stroke={active ? '#16A34A' : '#64748B'} strokeWidth={1.3} />
            <text x={width / 2} y={61} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight={700} fill={active ? '#14532D' : '#334155'}>
              06:00
            </text>
            {[42, 58, 74, 90].map((cx) => (
              <circle key={cx} cx={cx} cy={80} r={3.5} fill="#CBD5E1" stroke="#475569" strokeWidth={1} />
            ))}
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
            y={98}
            width={width - 36}
            height={26}
            rx={6}
            fill={active ? '#16A34A' : '#334155'}
            stroke={active ? '#86EFAC' : '#64748B'}
            strokeWidth={1}
          />
          <text
            x={width / 2}
            y={115}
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
        <rect
          width={width}
          height={height}
          rx={12}
          fill="url(#fixtureBody)"
          stroke={isEnergized ? '#38BDF8' : isSelected ? '#FACC15' : '#3B475C'}
          strokeWidth={isEnergized || isSelected ? 2 : 1.3}
        />
        <circle cx={width / 2} cy={52} r={28} fill="#0F172A" stroke={isEnergized ? '#38BDF8' : '#475569'} strokeWidth={2} />
        <g transform={`translate(${width / 2}, 52)`}>
          <g className={isEnergized ? 'motor-rotor-spin' : undefined}>
            <rect x={-3.5} y={-20} width={7} height={40} rx={3} fill={isEnergized ? '#38BDF8' : '#64748B'} />
            <rect x={-20} y={-3.5} width={40} height={7} rx={3} fill={isEnergized ? '#38BDF8' : '#64748B'} />
            <circle r={6} fill="#E2E8F0" />
          </g>
        </g>
        <text x={width / 2} y={92} textAnchor="middle" fill={isEnergized ? '#7DD3FC' : '#CBD5E1'} fontFamily="JetBrains Mono, monospace" fontSize={8.5} fontWeight={700}>
          {tag} · FAN {isEnergized ? 'ON' : 'OFF'}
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

  return null
}
