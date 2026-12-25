import type { BoardComponentDef, Locale, PinRef, ThemeMode } from '../../types/circuit'

interface Component25DProps {
  component: BoardComponentDef
  locale: Locale
  theme: ThemeMode
  mcbClosed: boolean
  mcbTripped?: boolean
  switchStates: Record<string, boolean>
  pendingPin: PinRef | null
  isSelected: boolean
  isEnergized?: boolean
  isSocketLive?: boolean
  isSocketGrounded?: boolean
  faultPins?: string[]
  onPinClick: (componentId: string, pinId: string) => void
  onToggleMcb: () => void
  onToggleSwitch: (switchKey: string) => void
  onSelectComponent: (componentId: string) => void
}

const PIN_RING_COLOR: Record<string, string> = {
  phase: '#D97706',
  switched: '#F59E0B',
  common: '#D97706',
  traveler: '#EA580C',
  neutral: '#0284C7',
  earth: '#65A30D',
}

export function Component25D({
  component,
  locale,
  theme,
  mcbClosed,
  mcbTripped = false,
  switchStates,
  pendingPin,
  isSelected,
  isEnergized = false,
  isSocketLive = false,
  isSocketGrounded = false,
  faultPins = [],
  onPinClick,
  onToggleMcb,
  onToggleSwitch,
  onSelectComponent,
}: Component25DProps) {
  const { id, kind, tag, x, y, width, height, pins } = component
  const label = locale === 'en' ? component.labelEn : component.labelId
  const depthX = 7
  const depthY = 8
  const isLight = theme === 'light'

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="board-comp"
      data-component-id={id}
    >
      {/* Ground shadow on panel backplate */}
      <rect
        x={depthX + 3}
        y={depthY + 4}
        width={width}
        height={height}
        rx={12}
        fill="rgba(0, 0, 0, 0.45)"
        filter="url(#compShadow)"
      />

      {/* 2.5D Extruded right & bottom enclosure side */}
      <path
        d={`
          M ${width - 10} 2
          L ${width + depthX} ${depthY + 6}
          L ${width + depthX} ${height + depthY - 10}
          Q ${width + depthX} ${height + depthY} ${width + depthX - 10} ${height + depthY}
          L ${depthX + 8} ${height + depthY}
          L 2 ${height - 6}
          Z
        `}
        fill={kind === 'supply' ? '#141923' : '#94A3B8'}
        opacity={kind === 'supply' ? 0.95 : 0.45}
      />

      {/* Main selectable chassis body */}
      <g
        onClick={() => onSelectComponent(id)}
        style={{ cursor: 'pointer' }}
        role="button"
        aria-label={`${tag} ${label}`}
      >
        {kind === 'supply' && (
          <>
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#supplyBody)"
              stroke={isSelected ? '#FACC15' : '#3B475C'}
              strokeWidth={isSelected ? 2.2 : 1.3}
            />
            <rect x={10} y={10} width={width - 20} height={30} rx={6} fill="#0F141D" stroke="#2D3748" />
            <text
              x={width / 2}
              y={29}
              textAnchor="middle"
              fill="#FACC15"
              fontFamily="JetBrains Mono, monospace"
              fontSize={12}
              fontWeight={700}
            >
              {tag}
            </text>
            <text
              x={width / 2}
              y={58}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize={10.5}
              fontWeight={600}
            >
              50Hz · 1Φ MAINS
            </text>
            {/* Color indicator bars above each terminal */}
            <rect x={24} y={76} width={24} height={6} rx={3} fill="#D97706" />
            <rect x={66} y={76} width={24} height={6} rx={3} fill="#38BDF8" />
            <rect x={108} y={76} width={24} height={6} rx={3} fill="#84CC16" />
          </>
        )}

        {kind === 'mcb' && (
          <>
            <rect
              width={width}
              height={height}
              rx={9}
              fill="url(#breakerBody)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {/* Top label plate */}
            <text
              x={width / 2}
              y={44}
              textAnchor="middle"
              fill="#0F172A"
              fontFamily="Google Sans, system-ui, sans-serif"
              fontSize={12}
              fontWeight={700}
            >
              {tag}
            </text>

            {/* Mechanical status flag window */}
            <rect
              x={26}
              y={52}
              width={56}
              height={15}
              rx={3}
              fill={mcbTripped ? '#DC2626' : mcbClosed ? '#EF4444' : '#22C55E'}
              stroke="#334155"
              strokeWidth={1}
              className={mcbTripped ? 'trip-flash' : undefined}
            />
            <text
              x={54}
              y={63}
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={700}
            >
              {mcbTripped ? '⚡ TRIP!' : mcbClosed ? 'I · ON' : 'O · OFF'}
            </text>

            {/* Interactive 3D Breaker Toggle Lever */}
            <g
              onClick={(e) => {
                e.stopPropagation()
                onToggleMcb()
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={24}
                y={72}
                width={60}
                height={42}
                rx={6}
                fill={mcbTripped ? '#FEE2E2' : '#CBD5E1'}
                stroke={mcbTripped ? '#DC2626' : '#64748B'}
                strokeWidth={mcbTripped ? 1.5 : 1}
              />
              {/* 3D lever handle shifts UP (ON), MID (TRIP), or DOWN (OFF) */}
              <rect
                x={31}
                y={mcbTripped ? 84 : mcbClosed ? 76 : 92}
                width={46}
                height={18}
                rx={4}
                fill={mcbTripped ? '#991B1B' : mcbClosed ? '#1E293B' : '#334155'}
                stroke="#0F172A"
                strokeWidth={1.2}
              />
              <rect
                x={35}
                y={mcbTripped ? 87 : mcbClosed ? 79 : 95}
                width={38}
                height={4}
                rx={2}
                fill={mcbTripped ? '#FCA5A5' : mcbClosed ? '#FACC15' : '#94A3B8'}
              />
            </g>
            <text
              x={width / 2}
              y={126}
              textAnchor="middle"
              fill="#475569"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={600}
            >
              C10 · 230V~
            </text>
          </>
        )}

        {kind === 'switch-single' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {/* Interactive 2.5D Rocker */}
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
                width={68}
                height={64}
                rx={7}
                fill={switchStates[id] ? '#F8FAFC' : '#CBD5E1'}
                stroke="#64748B"
                strokeWidth={1.4}
              />
              <rect
                x={28}
                y={switchStates[id] ? 48 : 88}
                width={64}
                height={20}
                rx={5}
                fill={switchStates[id] ? '#E2E8F0' : '#94A3B8'}
                opacity={0.75}
              />
              {/* Neon locator bar */}
              <rect
                x={46}
                y={75}
                width={28}
                height={5}
                rx={2.5}
                fill={switchStates[id] ? '#F59E0B' : '#64748B'}
              />
              <text
                x={60}
                y={124}
                textAnchor="middle"
                fill="#334155"
                fontFamily="JetBrains Mono, monospace"
                fontSize={10}
                fontWeight={700}
              >
                {tag} · {switchStates[id] ? 'ON' : 'OFF'}
              </text>
            </g>
          </>
        )}

        {kind === 'switch-series' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {[1, 2].map((gang) => {
              const key = `${id}:${gang}`
              const isOn = Boolean(switchStates[key])
              const gx = gang === 1 ? 18 : 78
              return (
                <g
                  key={key}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleSwitch(key)
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={gx}
                    y={46}
                    width={52}
                    height={64}
                    rx={6}
                    fill={isOn ? '#F8FAFC' : '#CBD5E1'}
                    stroke="#64748B"
                    strokeWidth={1.3}
                  />
                  <rect
                    x={gx + 2}
                    y={isOn ? 48 : 88}
                    width={48}
                    height={20}
                    rx={4}
                    fill={isOn ? '#E2E8F0' : '#94A3B8'}
                    opacity={0.75}
                  />
                  <rect
                    x={gx + 14}
                    y={75}
                    width={24}
                    height={5}
                    rx={2.5}
                    fill={isOn ? '#F59E0B' : '#64748B'}
                  />
                  <text
                    x={gx + 26}
                    y={124}
                    textAnchor="middle"
                    fill="#334155"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={9.5}
                    fontWeight={700}
                  >
                    S{gang} {isOn ? 'ON' : 'OFF'}
                  </text>
                </g>
              )
            })}
          </>
        )}

        {kind === 'switch-hotel' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            <g
              onClick={(e) => {
                e.stopPropagation()
                onToggleSwitch(id)
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={31}
                y={46}
                width={84}
                height={64}
                rx={7}
                fill={switchStates[id] ? '#F8FAFC' : '#CBD5E1'}
                stroke="#64748B"
                strokeWidth={1.4}
              />
              <rect
                x={33}
                y={switchStates[id] ? 48 : 88}
                width={80}
                height={20}
                rx={5}
                fill={switchStates[id] ? '#E2E8F0' : '#94A3B8'}
                opacity={0.75}
              />
              <text
                x={73}
                y={83}
                textAnchor="middle"
                fill={switchStates[id] ? '#D97706' : '#475569'}
                fontFamily="JetBrains Mono, monospace"
                fontSize={13}
                fontWeight={700}
              >
                {switchStates[id] ? '⇄ T2' : '⇄ T1'}
              </text>
              <text
                x={73}
                y={124}
                textAnchor="middle"
                fill="#334155"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {tag}
              </text>
            </g>
          </>
        )}

        {kind === 'lamp' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#fixtureBody)"
              stroke={isSelected ? '#FACC15' : '#3B475C'}
              strokeWidth={isSelected ? 2.2 : 1.3}
            />
            {/* Warm radial glow when energized */}
            {isEnergized && (
              <circle
                cx={width / 2}
                cy={58}
                r={52}
                fill="url(#lampGlow)"
                pointerEvents="none"
              />
            )}
            {/* Ceiling socket base ring */}
            <circle cx={width / 2} cy={58} r={34} fill="#1E293B" stroke="#475569" strokeWidth={2} />
            {/* Semi-3D Glass Bulb */}
            <circle
              cx={width / 2}
              cy={58}
              r={26}
              fill={isEnergized ? 'url(#bulbOn)' : 'url(#bulbOff)'}
              stroke={isEnergized ? '#FDE047' : '#64748B'}
              strokeWidth={1.5}
            />
            {/* Tungsten filament */}
            <path
              d={`M ${width / 2 - 8} 66 L ${width / 2 - 4} 50 L ${width / 2} 57 L ${width / 2 + 4} 50 L ${width / 2 + 8} 66`}
              fill="none"
              stroke={isEnergized ? '#FFFFFF' : '#94A3B8'}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Glass specular highlight */}
            <path
              d={`M ${width / 2 - 15} 48 A 18 18 0 0 1 ${width / 2 - 2} 36`}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <text
              x={width / 2}
              y={108}
              textAnchor="middle"
              fill="#CBD5E1"
              fontFamily="JetBrains Mono, monospace"
              fontSize={10.5}
              fontWeight={700}
            >
              {tag} · 230V
            </text>
          </>
        )}

        {kind === 'socket' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {/* Recessed Type-F circular socket well */}
            <circle cx={width / 2} cy={82} r={34} fill="#CBD5E1" stroke="#64748B" strokeWidth={2} />
            <circle cx={width / 2} cy={82} r={28} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1} />
            {/* Brass PE grounding clips top & bottom */}
            <rect x={width / 2 - 4} y={50} width={8} height={9} rx={1.5} fill="#CA8A04" />
            <rect x={width / 2 - 4} y={105} width={8} height={9} rx={1.5} fill="#CA8A04" />
            {/* Twin L / N apertures */}
            <circle cx={width / 2 - 13} cy={82} r={5.5} fill="#0F172A" />
            <circle cx={width / 2 + 13} cy={82} r={5.5} fill="#0F172A" />
            {/* Live / Grounded status LED */}
            <circle
              cx={width - 18}
              cy={50}
              r={4.5}
              fill={
                isSocketLive
                  ? isSocketGrounded
                    ? '#22C55E'
                    : '#F59E0B'
                  : '#94A3B8'
              }
              stroke="#FFFFFF"
              strokeWidth={1}
            />
            <text
              x={width / 2}
              y={128}
              textAnchor="middle"
              fill="#334155"
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={700}
            >
              {isSocketLive
                ? isSocketGrounded
                  ? `${tag} · 230V PE✓`
                  : `${tag} · NO PE!`
                : `${tag} · 16A`}
            </text>
          </>
        )}
      </g>

      {/* Component caption placed away from the center cable conduit */}
      <text
        x={width / 2}
        y={y < 200 ? -16 : height + 24}
        textAnchor="middle"
        fill={isLight ? '#334155' : '#CBD5E1'}
        fontSize={11.5}
        fontWeight={600}
      >
        {label}
      </text>

      {/* Interactive 2.5D Brass Terminal Pins */}
      {pins.map((pin) => {
        const isPending =
          pendingPin?.componentId === id && pendingPin?.pinId === pin.id
        const isFault = faultPins.includes(`${id}:${pin.id}`)
        const ringColor = isFault
          ? '#EF4444'
          : (PIN_RING_COLOR[pin.role] ?? '#FACC15')
        const isTopPin = pin.dy < height / 2
        const labelY = isTopPin ? -15 : 22

        return (
          <g
            key={pin.id}
            transform={`translate(${pin.dx}, ${pin.dy})`}
            onClick={(e) => {
              e.stopPropagation()
              onPinClick(id, pin.id)
            }}
            style={{ cursor: 'crosshair' }}
            className="terminal-pin"
            role="button"
            aria-label={`${tag} terminal ${pin.label}`}
          >
            {/* Generous hit target */}
            <circle r={15} fill="transparent" />

            {/* Pulsing selection or fault ring */}
            {(isPending || isFault) && (
              <circle
                r={12.5}
                fill={
                  isFault
                    ? 'rgba(239, 68, 68, 0.25)'
                    : 'rgba(250, 204, 21, 0.28)'
                }
                stroke={isFault ? '#EF4444' : '#F59E0B'}
                strokeWidth={2}
                className="pin-pulse"
              />
            )}

            {/* Outer colored collar */}
            <circle
              r={8.5}
              fill={isLight ? '#1E293B' : '#0F172A'}
              stroke={isPending ? '#F59E0B' : ringColor}
              strokeWidth={2}
            />

            {/* Brass screw head */}
            <circle r={5.2} fill="url(#brassScrew)" />
            <line
              x1={-3.2}
              y1={-2.2}
              x2={3.2}
              y2={2.2}
              stroke="#713F12"
              strokeWidth={1.3}
              strokeLinecap="round"
            />

            {/* High-contrast pin label badge */}
            <rect
              x={-18}
              y={labelY - 10}
              width={36}
              height={13}
              rx={3.5}
              fill={isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(11, 14, 19, 0.88)'}
              stroke={isLight ? '#CBD5E1' : 'none'}
              strokeWidth={0.75}
              pointerEvents="none"
            />
            <text
              x={0}
              y={labelY}
              textAnchor="middle"
              fill={
                isPending
                  ? '#D97706'
                  : isLight
                    ? '#0F172A'
                    : '#F1F5F9'
              }
              fontFamily="JetBrains Mono, monospace"
              fontSize={9}
              fontWeight={700}
              pointerEvents="none"
            >
              {pin.label}
            </text>
          </g>
        )
      })}
    </g>
  )
}
