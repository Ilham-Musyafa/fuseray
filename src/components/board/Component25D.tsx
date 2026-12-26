import type { RegionalStandardSpec } from '../../data/regionalStandards'
import type { BoardComponentDef, Locale, PinRef, ThemeMode } from '../../types/circuit'
import { ExtraHardware25D } from './ExtraHardware25D'

interface Component25DProps {
  component: BoardComponentDef
  locale: Locale
  theme: ThemeMode
  standardSpec: RegionalStandardSpec
  mcbClosed: boolean
  mcbTripped?: boolean
  torTripped?: boolean
  elcbTripped?: boolean
  ldrNightMode?: boolean
  contactorLatched?: boolean
  motorRunning?: boolean
  motorDirection?: 'off' | 'cw' | 'ccw'
  switchStates: Record<string, boolean>
  pendingPin: PinRef | null
  isSelected: boolean
  isEnergized?: boolean
  isSocketLive?: boolean
  isSocketGrounded?: boolean
  faultPins?: string[]
  guidedPins?: string[]
  editLayoutMode?: boolean
  isCustom?: boolean
  onPinClick: (componentId: string, pinId: string) => void
  onPinHover?: (componentId: string, pinId: string | null) => void
  onToggleMcb: () => void
  onToggleTorTrip?: () => void
  onToggleElcbTrip?: () => void
  onToggleLdrNightMode?: () => void
  onToggleSwitch: (switchKey: string) => void
  onSelectComponent: (componentId: string) => void
  onStartDrag?: (componentId: string, e: React.PointerEvent<SVGGElement>) => void
  onRemoveCustom?: (componentId: string) => void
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
  standardSpec,
  mcbClosed,
  mcbTripped = false,
  torTripped = false,
  elcbTripped = false,
  ldrNightMode = true,
  contactorLatched = false,
  motorRunning = false,
  motorDirection = 'off',
  switchStates,
  pendingPin,
  isSelected,
  isEnergized = false,
  isSocketLive = false,
  isSocketGrounded = false,
  faultPins = [],
  guidedPins = [],
  editLayoutMode = false,
  isCustom = false,
  onPinClick,
  onPinHover,
  onToggleMcb,
  onToggleTorTrip,
  onToggleElcbTrip,
  onToggleLdrNightMode,
  onToggleSwitch,
  onSelectComponent,
  onStartDrag,
  onRemoveCustom,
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

      {/* Metallic DIN-rail mounting locking clips for rail hardware */}
      {(kind === 'supply' || kind === 'mcb' || kind === 'tor' || kind === 'contactor') && (
        <>
          <rect x={width / 2 - 14} y={-4} width={28} height={6} rx={2} fill="#64748B" />
          <rect x={width / 2 - 10} y={height - 2} width={20} height={6} rx={2} fill="#475569" />
        </>
      )}

      {/* Main selectable / draggable chassis body */}
      <g
        onPointerDown={(e) => {
          if (editLayoutMode && onStartDrag) {
            e.stopPropagation()
            onStartDrag(id, e)
          }
        }}
        onClick={() => {
          if (!editLayoutMode) onSelectComponent(id)
        }}
        style={{ cursor: editLayoutMode ? 'grab' : 'pointer' }}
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
              {standardSpec.supplyTag}
            </text>
            <text
              x={width / 2}
              y={58}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize={10.5}
              fontWeight={600}
            >
              {standardSpec.supplySubtitle}
            </text>
            {/* Color indicator bars matching selected country standard */}
            <rect x={24} y={76} width={24} height={6} rx={3} fill={standardSpec.wireColors.L1} />
            <rect x={66} y={76} width={24} height={6} rx={3} fill={standardSpec.wireColors.N} />
            <rect x={108} y={76} width={24} height={6} rx={3} fill={standardSpec.wireColors.PE} />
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
              C10 · {standardSpec.voltage}V~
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
              {/* Live internal contact schematic (opens / closes with rocker) */}
              <circle cx={42} cy={78} r={3} fill="#D97706" />
              <circle cx={78} cy={78} r={3} fill="#D97706" />
              <line
                x1={45}
                y1={78}
                x2={75}
                y2={switchStates[id] ? 78 : 66}
                stroke={switchStates[id] ? '#16A34A' : '#64748B'}
                strokeWidth={2.4}
                strokeLinecap="round"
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
              {/* Live SPDT internal wiper schematic (pivots COM -> T1 or COM -> T2) */}
              <circle cx={46} cy={76} r={3} fill="#D97706" />
              <circle cx={100} cy={66} r={2.8} fill={switchStates[id] ? '#94A3B8' : '#16A34A'} />
              <circle cx={100} cy={86} r={2.8} fill={switchStates[id] ? '#16A34A' : '#94A3B8'} />
              <line
                x1={49}
                y1={76}
                x2={97}
                y2={switchStates[id] ? 86 : 66}
                stroke="#D97706"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
              <text
                x={73}
                y={104}
                textAnchor="middle"
                fill={switchStates[id] ? '#D97706' : '#475569'}
                fontFamily="JetBrains Mono, monospace"
                fontSize={10}
                fontWeight={700}
              >
                {switchStates[id] ? 'COM→T2' : 'COM→T1'}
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

        {kind === 'switch-cross' && (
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
                x={28}
                y={46}
                width={width - 56}
                height={64}
                rx={7}
                fill={switchStates[id] ? '#FEF3C7' : '#CBD5E1'}
                stroke={switchStates[id] ? '#D97706' : '#64748B'}
                strokeWidth={1.4}
              />
              {/* Live 4-pin internal schematic: parallel straight vs crossed */}
              <line
                x1={52}
                y1={64}
                x2={132}
                y2={switchStates[id] ? 88 : 64}
                stroke="#D97706"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <line
                x1={52}
                y1={88}
                x2={132}
                y2={switchStates[id] ? 64 : 88}
                stroke="#EA580C"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <circle cx={52} cy={64} r={3} fill="#0F172A" />
              <circle cx={52} cy={88} r={3} fill="#0F172A" />
              <circle cx={132} cy={64} r={3} fill="#0F172A" />
              <circle cx={132} cy={88} r={3} fill="#0F172A" />
              <text
                x={width / 2}
                y={104}
                textAnchor="middle"
                fill={switchStates[id] ? '#B45309' : '#334155'}
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {switchStates[id] ? '✕ CROSS' : '═ STRAIGHT'}
              </text>
              <text
                x={width / 2}
                y={124}
                textAnchor="middle"
                fill="#334155"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {tag} · 4-PIN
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
              y={99}
              textAnchor="middle"
              fill="#CBD5E1"
              fontFamily="JetBrains Mono, monospace"
              fontSize={9}
              fontWeight={700}
            >
              {tag} · {standardSpec.voltage}V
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
            {standardSpec.socketType === 'type-f' && (
              <>
                {/* IEC / PUIL Type-F Schuko recessed circular well */}
                <circle cx={width / 2} cy={82} r={34} fill="#CBD5E1" stroke="#64748B" strokeWidth={2} />
                <circle cx={width / 2} cy={82} r={28} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1} />
                <rect x={width / 2 - 4} y={50} width={8} height={9} rx={1.5} fill="#CA8A04" />
                <rect x={width / 2 - 4} y={105} width={8} height={9} rx={1.5} fill="#CA8A04" />
                <circle cx={width / 2 - 13} cy={82} r={5.5} fill="#0F172A" />
                <circle cx={width / 2 + 13} cy={82} r={5.5} fill="#0F172A" />
              </>
            )}
            {standardSpec.socketType === 'type-b' && (
              <>
                {/* NEC US NEMA 5-15 (Type B) face */}
                <rect x={width / 2 - 28} y={54} width={56} height={56} rx={14} fill="#E2E8F0" stroke="#64748B" strokeWidth={2} />
                {/* Taller Neutral left slot, shorter Hot right slot */}
                <rect x={width / 2 - 14} y={65} width={4.5} height={18} rx={1} fill="#0F172A" />
                <rect x={width / 2 + 9.5} y={67} width={4.5} height={15} rx={1} fill="#0F172A" />
                {/* U-shaped ground aperture */}
                <path d={`M ${width / 2 - 4.5} 92 A 4.5 4.5 0 0 1 ${width / 2 + 4.5} 92 L ${width / 2 + 4.5} 99 L ${width / 2 - 4.5} 99 Z`} fill="#0F172A" />
              </>
            )}
            {standardSpec.socketType === 'type-g' && (
              <>
                {/* BS 7671 UK Type G 13A 3-pin rectangular face */}
                <rect x={width / 2 - 32} y={54} width={64} height={56} rx={8} fill="#E2E8F0" stroke="#64748B" strokeWidth={2} />
                {/* Top vertical rectangular Earth pin */}
                <rect x={width / 2 - 3.5} y={61} width={7} height={14} rx={1} fill="#0F172A" />
                {/* Bottom horizontal rectangular N & L pins */}
                <rect x={width / 2 - 22} y={87} width={14} height={6.5} rx={1} fill="#0F172A" />
                <rect x={width / 2 + 8} y={87} width={14} height={6.5} rx={1} fill="#0F172A" />
              </>
            )}
            {standardSpec.socketType === 'type-a' && (
              <>
                {/* JIS Japan Type A twin blade face */}
                <rect x={width / 2 - 28} y={58} width={56} height={48} rx={10} fill="#E2E8F0" stroke="#64748B" strokeWidth={2} />
                <rect x={width / 2 - 13} y={71} width={4.5} height={22} rx={1} fill="#0F172A" />
                <rect x={width / 2 + 8.5} y={73} width={4.5} height={18} rx={1} fill="#0F172A" />
              </>
            )}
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
                  ? `${tag} · ${standardSpec.voltage}V PE✓`
                  : `${tag} · NO PE!`
                : `${tag} · ${standardSpec.socketRating}`}
            </text>
          </>
        )}

        {kind === 'tor' && (
          <>
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#supplyBody)"
              stroke={torTripped ? '#EF4444' : isSelected ? '#FACC15' : '#475569'}
              strokeWidth={torTripped || isSelected ? 2.2 : 1.3}
            />
            <text
              x={width / 2}
              y={24}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="Google Sans, system-ui, sans-serif"
              fontSize={11.5}
              fontWeight={700}
            >
              {tag}
            </text>
            {/* Thermal amp dial */}
            <circle cx={34} cy={56} r={14} fill="#0F172A" stroke="#64748B" strokeWidth={1.4} />
            <line x1={34} y1={56} x2={42} y2={48} stroke="#F59E0B" strokeWidth={2} strokeLinecap="round" />
            <text
              x={80}
              y={53}
              textAnchor="middle"
              fill="#94A3B8"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={600}
            >
              2.5–4A
            </text>
            <text
              x={80}
              y={66}
              textAnchor="middle"
              fill={torTripped ? '#FCA5A5' : '#86EFAC'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={700}
            >
              {torTripped ? 'OPEN' : '95–96 NC'}
            </text>
            {/* Interactive TEST TRIP / RESET button */}
            <g
              id="btn-tor-trip"
              onClick={(e) => {
                e.stopPropagation()
                onToggleTorTrip?.()
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={16}
                y={82}
                width={width - 32}
                height={28}
                rx={6}
                fill={torTripped ? '#16A34A' : '#DC2626'}
                stroke={torTripped ? '#86EFAC' : '#FCA5A5'}
                strokeWidth={1.2}
                className={torTripped ? 'trip-flash' : undefined}
              />
              <text
                x={width / 2}
                y={100}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {torTripped ? '↺ RESET TOR' : '⚡ TEST TRIP'}
              </text>
            </g>
          </>
        )}

        {kind === 'contactor' && (() => {
          const isThisLatched =
            contactorLatched &&
            (id === 'km2'
              ? motorDirection === 'ccw'
              : id === 'km1'
                ? motorDirection !== 'ccw'
                : true)
          const latchColor = id === 'km2' ? '#7C3AED' : '#16A34A'
          const latchBg = id === 'km2' ? '#F3E8FF' : '#DCFCE7'
          return (
            <>
              <rect
                width={width}
                height={height}
                rx={10}
                fill="url(#breakerBody)"
                stroke={isThisLatched ? latchColor : isSelected ? '#FACC15' : '#64748B'}
                strokeWidth={isThisLatched || isSelected ? 2.2 : 1.3}
              />
              <rect x={10} y={10} width={width - 20} height={24} rx={5} fill="#0F172A" />
              <text
                x={width / 2}
                y={25.5}
                textAnchor="middle"
                fill="#F8FAFC"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {tag} · {standardSpec.voltage}V
              </text>
              {/* Mechanical Armature Pull-In Window */}
              <rect
                x={22}
                y={44}
                width={width - 44}
                height={40}
                rx={6}
                fill={isThisLatched ? latchBg : '#CBD5E1'}
                stroke={isThisLatched ? latchColor : '#64748B'}
                strokeWidth={1.4}
              />
              <rect
                x={32}
                y={isThisLatched ? 52 : 56}
                width={width - 64}
                height={22}
                rx={4}
                fill={isThisLatched ? latchColor : '#475569'}
              />
              <text
                x={width / 2}
                y={isThisLatched ? 67 : 71}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9}
                fontWeight={700}
              >
                {isThisLatched ? '● LATCHED' : '○ OPEN'}
              </text>
              <text
                x={width / 2}
                y={104}
                textAnchor="middle"
                fill="#475569"
                fontFamily="JetBrains Mono, monospace"
                fontSize={8.5}
                fontWeight={700}
              >
                13–14 NO · A1–A2
              </text>
            </>
          )
        })()}

        {kind === 'pb-stop' && (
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
              id="btn-pb-stop"
              onClick={(e) => {
                e.stopPropagation()
                onToggleSwitch(id)
              }}
              style={{ cursor: 'pointer' }}
            >
              <circle cx={width / 2} cy={78} r={30} fill="#E2E8F0" stroke="#64748B" strokeWidth={2} />
              <circle
                cx={width / 2}
                cy={78}
                r={22}
                fill={switchStates[id] ? '#991B1B' : '#DC2626'}
                stroke="#FCA5A5"
                strokeWidth={1.6}
              />
              <text
                x={width / 2}
                y={82}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={10}
                fontWeight={700}
              >
                STOP
              </text>
              <text
                x={width / 2}
                y={124}
                textAnchor="middle"
                fill="#334155"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9}
                fontWeight={700}
              >
                {switchStates[id] ? 'NC · PRESSED' : 'S0 · NC'}
              </text>
            </g>
          </>
        )}

        {kind === 'pb-start' && (() => {
          const isRev = id === 'pb-rev'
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
              <g
                id={`btn-${id}`}
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleSwitch(id)
                }}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={width / 2} cy={78} r={30} fill="#E2E8F0" stroke="#64748B" strokeWidth={2} />
                <circle
                  cx={width / 2}
                  cy={78}
                  r={22}
                  fill={
                    isRev
                      ? switchStates[id]
                        ? '#6D28D9'
                        : '#7C3AED'
                      : switchStates[id]
                        ? '#15803D'
                        : '#16A34A'
                  }
                  stroke={isRev ? '#DDD6FE' : '#86EFAC'}
                  strokeWidth={1.6}
                />
                <text
                  x={width / 2}
                  y={82}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={10}
                  fontWeight={700}
                >
                  {isRev ? 'REV' : 'START'}
                </text>
                <text
                  x={width / 2}
                  y={124}
                  textAnchor="middle"
                  fill="#334155"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={9}
                  fontWeight={700}
                >
                  {switchStates[id] ? 'NO · CLOSED' : `${tag}`}
                </text>
              </g>
            </>
          )
        })()}

        {kind === 'motor3p' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#fixtureBody)"
              stroke={motorRunning ? '#22C55E' : torTripped ? '#EF4444' : isSelected ? '#FACC15' : '#3B475C'}
              strokeWidth={motorRunning || torTripped || isSelected ? 2.2 : 1.3}
            />
            {/* Cooling fins on motor housing */}
            <line x1={14} y1={58} x2={42} y2={58} stroke="#475569" strokeWidth={2} />
            <line x1={14} y1={72} x2={42} y2={72} stroke="#475569" strokeWidth={2} />
            <line x1={14} y1={86} x2={42} y2={86} stroke="#475569" strokeWidth={2} />
            <line x1={14} y1={100} x2={42} y2={100} stroke="#475569" strokeWidth={2} />

            {/* Spinning 2.5D Motor Fan Rotor */}
            <circle
              cx={width / 2}
              cy={84}
              r={34}
              fill="#0F172A"
              stroke={motorRunning ? '#22C55E' : '#475569'}
              strokeWidth={2.2}
            />
            <g transform={`translate(${width / 2}, 84)`}>
              <g
                className={
                  motorRunning
                    ? motorDirection === 'ccw'
                      ? 'motor-rotor-spin-ccw'
                      : 'motor-rotor-spin'
                    : undefined
                }
              >
                <rect x={-4} y={-26} width={8} height={52} rx={3} fill={motorRunning ? (motorDirection === 'ccw' ? '#A855F7' : '#38BDF8') : '#64748B'} />
                <rect x={-26} y={-4} width={52} height={8} rx={3} fill={motorRunning ? (motorDirection === 'ccw' ? '#A855F7' : '#38BDF8') : '#64748B'} />
                <circle r={8} fill="#E2E8F0" stroke="#334155" strokeWidth={1.5} />
              </g>
            </g>

            {/* Pilot Indicator Lamps: RUN (Green) & TRIP (Red) */}
            <circle
              cx={width - 22}
              cy={64}
              r={6}
              fill={motorRunning ? '#22C55E' : '#1E293B'}
              stroke="#64748B"
              strokeWidth={1.2}
            />
            <text
              x={width - 22}
              y={79}
              textAnchor="middle"
              fill={motorRunning ? '#86EFAC' : '#64748B'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              RUN
            </text>
            <circle
              cx={width - 22}
              cy={96}
              r={6}
              fill={torTripped ? '#EF4444' : '#1E293B'}
              stroke="#64748B"
              strokeWidth={1.2}
              className={torTripped ? 'trip-flash' : undefined}
            />
            <text
              x={width - 22}
              y={111}
              textAnchor="middle"
              fill={torTripped ? '#FCA5A5' : '#64748B'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              TRIP
            </text>

            <text
              x={width / 2}
              y={138}
              textAnchor="middle"
              fill={motorRunning ? '#86EFAC' : '#CBD5E1'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={700}
            >
              {motorRunning
                ? motorDirection === 'ccw'
                  ? 'M1 · CCW ↺ 1500'
                  : 'M1 · CW ↻ 1500'
                : torTripped
                  ? 'M1 · TOR TRIP!'
                  : 'M1 · 1.5kW 3Φ'}
            </text>
          </>
        )}

        {kind === 'elcb' && (
          <>
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#breakerBody)"
              stroke={elcbTripped ? '#DC2626' : isSelected ? '#FACC15' : '#2563EB'}
              strokeWidth={elcbTripped || isSelected ? 2.2 : 1.5}
            />
            <text
              x={width / 2}
              y={53}
              textAnchor="middle"
              fill="#0F172A"
              fontFamily="Google Sans, system-ui, sans-serif"
              fontSize={10.5}
              fontWeight={700}
            >
              {tag}
            </text>
            <rect
              x={14}
              y={60}
              width={width - 28}
              height={16}
              rx={4}
              fill={elcbTripped ? '#DC2626' : '#16A34A'}
              className={elcbTripped ? 'trip-flash' : undefined}
            />
            <text
              x={width / 2}
              y={71.5}
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={700}
            >
              {elcbTripped ? '⚡ 30mA TRIP!' : 'I · ARMED 30mA'}
            </text>
            <g
              id="btn-elcb-test"
              onClick={(e) => {
                e.stopPropagation()
                onToggleElcbTrip?.()
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={16}
                y={82}
                width={width - 32}
                height={28}
                rx={6}
                fill={elcbTripped ? '#16A34A' : '#2563EB'}
                stroke="#FFFFFF"
                strokeWidth={1}
              />
              <text
                x={width / 2}
                y={100}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9}
                fontWeight={700}
              >
                {elcbTripped ? '↺ RESET ELCB' : 'T · TEST 30mA'}
              </text>
            </g>
          </>
        )}

        {kind === 'ldr' && (
          <>
            <rect
              width={width}
              height={height}
              rx={12}
              fill="url(#supplyBody)"
              stroke={ldrNightMode ? '#38BDF8' : '#F59E0B'}
              strokeWidth={1.8}
            />
            {/* Photocell dome */}
            <circle
              cx={width / 2}
              cy={66}
              r={20}
              fill={ldrNightMode ? '#1E293B' : '#FEF08A'}
              stroke={ldrNightMode ? '#38BDF8' : '#F59E0B'}
              strokeWidth={2}
            />
            <text
              x={width / 2}
              y={71}
              textAnchor="middle"
              fontSize={16}
            >
              {ldrNightMode ? '🌙' : '☀️'}
            </text>
            <g
              id="btn-ldr-toggle"
              onClick={(e) => {
                e.stopPropagation()
                onToggleLdrNightMode?.()
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={18}
                y={94}
                width={width - 36}
                height={28}
                rx={7}
                fill={ldrNightMode ? '#0284C7' : '#D97706'}
              />
              <text
                x={width / 2}
                y={112}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9.5}
                fontWeight={700}
              >
                {ldrNightMode ? 'NIGHT · RELAY ON' : 'DAY · RELAY OFF'}
              </text>
            </g>
          </>
        )}
        <ExtraHardware25D
          component={component}
          switchStates={switchStates}
          isSelected={isSelected}
          isEnergized={isEnergized}
          isSocketLive={isSocketLive}
          isSocketGrounded={isSocketGrounded}
          mcbClosed={mcbClosed}
          onToggleSwitch={onToggleSwitch}
        />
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

      {/* Interactive 2.5D Brass Terminal Pins — labels placed inward away from wire exits */}
      {pins.map((pin) => {
        const isPending =
          pendingPin?.componentId === id && pendingPin?.pinId === pin.id
        const isFault = faultPins.includes(`${id}:${pin.id}`)
        const isGuided = guidedPins.includes(`${id}:${pin.id}`)
        const ringColor = isFault
          ? '#EF4444'
          : isGuided
            ? '#10B981'
            : (PIN_RING_COLOR[pin.role] ?? '#FACC15')
        const isTopPin = pin.dy < height / 2
        const isMcb = kind === 'mcb'
        const labelX = isMcb ? 28 : 0
        const labelY = isMcb ? 3 : isTopPin ? 20 : -13

        return (
          <g
            key={pin.id}
            transform={`translate(${pin.dx}, ${pin.dy})`}
            onClick={(e) => {
              e.stopPropagation()
              onPinClick(id, pin.id)
            }}
            onMouseEnter={() => onPinHover?.(id, pin.id)}
            onMouseLeave={() => onPinHover?.(id, null)}
            style={{ cursor: 'crosshair' }}
            className="terminal-pin"
            role="button"
            aria-label={`${tag} terminal ${pin.label}`}
          >
            {/* Generous hit target */}
            <circle r={15} fill="transparent" />

            {/* Pulsing selection, fault, or guided target ring */}
            {(isPending || isFault || isGuided) && (
              <circle
                r={13.5}
                fill={
                  isFault
                    ? 'rgba(239, 68, 68, 0.25)'
                    : isGuided && !isPending
                      ? 'rgba(16, 185, 129, 0.28)'
                      : 'rgba(250, 204, 21, 0.28)'
                }
                stroke={
                  isFault
                    ? '#EF4444'
                    : isGuided && !isPending
                      ? '#10B981'
                      : '#F59E0B'
                }
                strokeWidth={2.2}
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

            {/* High-contrast inward pin label badge */}
            <rect
              x={labelX - 18}
              y={labelY - 9.5}
              width={36}
              height={12.5}
              rx={3.5}
              fill={isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(11, 14, 19, 0.92)'}
              stroke={isLight ? '#CBD5E1' : '#334155'}
              strokeWidth={0.75}
              pointerEvents="none"
            />
            <text
              x={labelX}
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
              fontSize={8.5}
              fontWeight={700}
              pointerEvents="none"
            >
              {pin.label}
            </text>
          </g>
        )
      })}

      {/* Edit Layout Mode: dashed drag border + delete badge for custom components */}
      {editLayoutMode && (
        <>
          <rect
            x={-4}
            y={-4}
            width={width + 8}
            height={height + 8}
            rx={14}
            fill="rgba(37, 99, 235, 0.06)"
            stroke="#2563EB"
            strokeWidth={1.8}
            strokeDasharray="6 4"
            pointerEvents="none"
          />
          {isCustom && onRemoveCustom && (
            <g
              transform={`translate(${width + 2}, -2)`}
              onClick={(e) => {
                e.stopPropagation()
                onRemoveCustom(id)
              }}
              style={{ cursor: 'pointer' }}
              role="button"
              aria-label={`Remove ${tag}`}
            >
              <circle r={11} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.8} />
              <text
                x={0}
                y={4}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="sans-serif"
                fontSize={13}
                fontWeight={700}
              >
                ×
              </text>
            </g>
          )}
        </>
      )}
    </g>
  )
}
