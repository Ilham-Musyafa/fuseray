import { useEffect, useRef, useState } from 'react'
import { LIGHTING_LAYOUTS } from '../../data/lightingExercises'
import { TRANSLATIONS } from '../../i18n/translations'
import { useLabStore } from '../../store/useLabStore'
import type { BoardComponentDef, SimulationResult, WireType } from '../../types/circuit'
import { Component25D } from './Component25D'

const WIRE_COLORS: Record<WireType, string> = {
  L1: '#D97706',
  L2: '#374151',
  L3: '#94A3B8',
  N: '#38BDF8',
  PE: '#84CC16',
}

function getPinCoords(
  components: BoardComponentDef[],
  componentId: string,
  pinId: string,
): { x: number; y: number } | null {
  const comp = components.find((c) => c.id === componentId)
  if (!comp) return null
  const pin = comp.pins.find((p) => p.id === pinId)
  if (!pin) return null
  return { x: comp.x + pin.dx, y: comp.y + pin.dy }
}

function buildWirePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  indexOffset = 0,
): string {
  const dx = Math.abs(x2 - x1)
  const dy = Math.abs(y2 - y1)
  const bow = Math.min(82, Math.max(36, (dx + dy) * 0.2)) + (indexOffset % 3) * 8

  // Bottom-pin on top row (e.g. PLN L1) going to top-pin on top row (e.g. MCB IN)
  if (y1 > 180 && y1 < 250 && y2 < 120) {
    const midX = (x1 + x2) / 2 + 12
    return `M ${x1} ${y1} C ${x1} ${y1 + 42}, ${midX} ${y1 + 42}, ${midX} ${(y1 + y2) / 2} C ${midX} ${y2 - 36}, ${x2} ${y2 - 36}, ${x2} ${y2}`
  }

  if (dy < 35) {
    const arcY = y1 > 260 ? y1 - bow * 0.85 : y1 + bow * 0.85
    return `M ${x1} ${y1} C ${x1} ${arcY}, ${x2} ${arcY}, ${x2} ${y2}`
  }

  const c1y = y1 < y2 ? y1 + bow : y1 - bow
  const c2y = y2 > y1 ? y2 - bow : y2 + bow
  return `M ${x1} ${y1} C ${x1} ${c1y}, ${x2} ${c2y}, ${x2} ${y2}`
}

interface WiringBoard25DProps {
  sim: SimulationResult
}

export function WiringBoard25D({ sim }: WiringBoard25DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(
    null,
  )
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null)

  const {
    locale,
    theme,
    activeExercise,
    selectedWireType,
    wireColorOverrides,
    paintMode,
    mcbClosed,
    torTripped,
    wires,
    pendingPin,
    switchStates,
    selectedComponentId,
    highlightedPins,
    handlePinClick,
    cancelPendingPin,
    removeWire,
    recolorWire,
    toggleMcb,
    toggleTorTrip,
    toggleSwitch,
    selectComponent,
  } = useLabStore()

  const isLight = theme === 'light'
  const t = TRANSLATIONS[locale]
  const layout = LIGHTING_LAYOUTS[activeExercise]

  const faultPins = Array.from(
    new Set([
      ...sim.violations.flatMap((v) => v.affectedPins),
      ...highlightedPins,
    ]),
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pendingPin) {
        cancelPendingPin()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pendingPin, cancelPendingPin])

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pendingPin || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const scaleX = 920 / rect.width
    const scaleY = 540 / rect.height
    setCursorPos({
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    })
  }

  const pendingCoords = pendingPin
    ? getPinCoords(layout.components, pendingPin.componentId, pendingPin.pinId)
    : null

  const statusPillClass =
    sim.mcbTripped || sim.torTripped
      ? 'sim-pill sim-pill-danger'
      : sim.violations.length > 0
        ? 'sim-pill sim-pill-warn'
        : sim.isSafePass
          ? 'sim-pill sim-pill-safe'
          : 'board-badge'

  const statusPillText = sim.mcbTripped
    ? locale === 'en'
      ? '⚡ MCB TRIPPED · SHORT CIRCUIT'
      : '⚡ MCB TRIP · KORSLETING'
    : sim.torTripped
      ? locale === 'en'
        ? '🔥 TOR 95–96 TRIPPED · OVERLOAD'
        : '🔥 TOR 95–96 TRIP · BEBAN LEBIH'
      : sim.violations.length > 0
        ? locale === 'en'
          ? `⚠ ${sim.violations.length} PUIL ISSUE`
          : `⚠ ${sim.violations.length} PELANGGARAN PUIL`
        : sim.motorRunning
          ? `✓ 3Φ MOTOR RUNNING · ${sim.loadWatts}W (${sim.loadAmps}A)`
          : sim.isSafePass
            ? `✓ IEC/PUIL PASS · ${sim.loadWatts}W (${sim.loadAmps}A)`
            : `${t.workbenchReadyBadge} · ${sim.loadWatts}W`

  return (
    <div className="board-canvas-wrap">
      <div className="board-hud">
        <span className={statusPillClass}>{statusPillText}</span>
        <span className="board-hint">
          {pendingPin ? t.pendingPinHint : t.wiringHint}
        </span>
        <span className="board-wire-count">
          {t.wireCountLabel}: <strong>{wires.length}</strong>
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 920 540"
        className="wiring-svg"
        onPointerMove={handlePointerMove}
        onClick={() => {
          if (pendingPin) cancelPendingPin()
        }}
        role="img"
        aria-label={t.workbenchTitle}
      >
        <defs>
          <filter id="compShadow" x="-15%" y="-15%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="4" />
            <feOffset dx="2" dy="4" />
            <feComponentTransfer>
              <feFuncA type="linear" slope={isLight ? 0.18 : 0.55} />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="panelBackplate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#141923'} />
            <stop offset="100%" stopColor={isLight ? '#F1F5F9' : '#0C1017'} />
          </linearGradient>

          <linearGradient id="dinRailMetal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLight ? '#CBD5E1' : '#475569'} />
            <stop offset="28%" stopColor={isLight ? '#F1F5F9' : '#94A3B8'} />
            <stop offset="50%" stopColor={isLight ? '#94A3B8' : '#334155'} />
            <stop offset="82%" stopColor={isLight ? '#CBD5E1' : '#64748B'} />
            <stop offset="100%" stopColor={isLight ? '#64748B' : '#1E293B'} />
          </linearGradient>

          <linearGradient id="supplyBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#263042" />
            <stop offset="100%" stopColor="#181F2C" />
          </linearGradient>

          <linearGradient id="breakerBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>

          <linearGradient id="switchFrame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>

          <linearGradient id="fixtureBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#232C3C" />
            <stop offset="100%" stopColor="#151B26" />
          </linearGradient>

          <radialGradient id="brassScrew" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#CA8A04" />
            <stop offset="100%" stopColor="#854D0E" />
          </radialGradient>

          <radialGradient id="bulbOff" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0.9" />
          </radialGradient>

          <radialGradient id="bulbOn" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>

          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FACC15" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Architectural Panel Backplate */}
        <rect
          x={12}
          y={12}
          width={896}
          height={516}
          rx={18}
          fill="url(#panelBackplate)"
          stroke={isLight ? '#E2E8F0' : '#273142'}
          strokeWidth={1.5}
        />

        {/* Corner mounting bolts */}
        {[
          [32, 32],
          [888, 32],
          [32, 508],
          [888, 508],
        ].map(([cx, cy], idx) => (
          <g key={idx} transform={`translate(${cx}, ${cy})`}>
            <circle
              r={6}
              fill={isLight ? '#E2E8F0' : '#1E293B'}
              stroke={isLight ? '#94A3B8' : '#475569'}
              strokeWidth={1.2}
            />
            <line
              x1={-3}
              y1={-3}
              x2={3}
              y2={3}
              stroke={isLight ? '#64748B' : '#64748B'}
              strokeWidth={1.2}
            />
          </g>
        ))}

        {/* Top 35mm Metallic DIN Rail */}
        <g transform="translate(36, 134)">
          <rect
            x={0}
            y={7}
            width={848}
            height={28}
            rx={3}
            fill={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(0,0,0,0.45)'}
          />
          <rect x={0} y={0} width={848} height={28} rx={3} fill="url(#dinRailMetal)" />
          <line x1={8} y1={6} x2={840} y2={6} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1} />
          <line x1={8} y1={22} x2={840} y2={22} stroke="#0F172A" strokeOpacity={0.25} strokeWidth={1} />
        </g>

        {/* Bottom Wall-Mount Rail */}
        <g transform="translate(36, 388)">
          <rect
            x={0}
            y={7}
            width={848}
            height={26}
            rx={3}
            fill={isLight ? 'rgba(15,23,42,0.1)' : 'rgba(0,0,0,0.45)'}
          />
          <rect x={0} y={0} width={848} height={26} rx={3} fill="url(#dinRailMetal)" opacity={0.9} />
        </g>

        {/* Wiring Conduit Channel */}
        <rect
          x={42}
          y={258}
          width={836}
          height={42}
          rx={8}
          fill={isLight ? '#F8FAFC' : '#0B0F16'}
          stroke={isLight ? '#CBD5E1' : '#1E293B'}
          strokeDasharray="6 6"
        />
        <text
          x={460}
          y={283}
          textAnchor="middle"
          fill={isLight ? '#94A3B8' : '#334155'}
          fontFamily="JetBrains Mono, monospace"
          fontSize={10}
          letterSpacing="0.16em"
        >
          IEC 60364 / PUIL CONDUIT CHANNEL
        </text>

        {/* 2.5D Hardware Components */}
        {layout.components.map((comp) => (
          <Component25D
            key={comp.id}
            component={comp}
            locale={locale}
            theme={theme}
            mcbClosed={mcbClosed}
            mcbTripped={sim.mcbTripped}
            torTripped={torTripped}
            contactorLatched={sim.contactorLatched}
            motorRunning={sim.motorRunning}
            switchStates={switchStates}
            pendingPin={pendingPin}
            isSelected={selectedComponentId === comp.id}
            isEnergized={sim.energizedLampIds.includes(comp.id)}
            isSocketLive={sim.energizedSocketIds.includes(comp.id)}
            isSocketGrounded={sim.groundedSocketIds.includes(comp.id)}
            faultPins={faultPins}
            onPinClick={handlePinClick}
            onToggleMcb={toggleMcb}
            onToggleTorTrip={toggleTorTrip}
            onToggleSwitch={toggleSwitch}
            onSelectComponent={selectComponent}
          />
        ))}

        {/* Connected 2.5D Multi-Layer Wires */}
        <g className="wire-layer">
          {wires.map((wire, idx) => {
            const p1 = getPinCoords(
              layout.components,
              wire.fromComponentId,
              wire.fromPinId,
            )
            const p2 = getPinCoords(
              layout.components,
              wire.toComponentId,
              wire.toPinId,
            )
            if (!p1 || !p2) return null

            const d = buildWirePath(p1.x, p1.y, p2.x, p2.y, idx)
            const color =
              wire.customColor ??
              wireColorOverrides[wire.wireType] ??
              WIRE_COLORS[wire.wireType]
            const isHovered = hoveredWireId === wire.id
            const isLiveCurrent = sim.activeWireIds.includes(wire.id)
            const activePaintColor = wireColorOverrides[selectedWireType]

            return (
              <g
                key={wire.id}
                onClick={(e) => {
                  e.stopPropagation()
                  if (paintMode) {
                    recolorWire(wire.id, activePaintColor)
                  } else {
                    removeWire(wire.id)
                  }
                }}
                onPointerEnter={() => setHoveredWireId(wire.id)}
                onPointerLeave={() => setHoveredWireId(null)}
                style={{ cursor: paintMode ? 'copy' : 'pointer' }}
              >
                <title>
                  {paintMode
                    ? locale === 'en'
                      ? 'Click wire to repaint with selected color'
                      : 'Klik kabel untuk mengganti warnanya'
                    : t.clickWireRemove}
                </title>

                {/* 2.5D Wire drop shadow on backplate */}
                <path
                  d={d}
                  transform="translate(2, 6)"
                  fill="none"
                  stroke={isLight ? 'rgba(15,23,42,0.16)' : 'rgba(0,0,0,0.45)'}
                  strokeWidth={7}
                  strokeLinecap="round"
                />

                {/* Hover halo (active paint color in Paint Mode, red in Delete Mode) */}
                {isHovered && (
                  <path
                    d={d}
                    fill="none"
                    stroke={paintMode ? activePaintColor : '#EF4444'}
                    strokeWidth={12}
                    strokeLinecap="round"
                    strokeOpacity={0.45}
                  />
                )}

                {/* Main IEC/PUIL insulated cable */}
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={6}
                  strokeLinecap="round"
                />

                {/* PE Green-Yellow authentic stripe (when using default green PE) */}
                {wire.wireType === 'PE' &&
                  (!wire.customColor || wire.customColor === '#84CC16') && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth={6}
                      strokeDasharray="10 10"
                      strokeLinecap="butt"
                    />
                  )}

                {/* Live animated electrical current pulse */}
                {isLiveCurrent && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#FEF08A"
                    strokeWidth={2.8}
                    strokeDasharray="6 14"
                    strokeLinecap="round"
                    className="wire-current-flow"
                    pointerEvents="none"
                  />
                )}

                {/* 3D tubular top specular sheen */}
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(255,255,255,0.34)"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />

                {/* Copper crimp ferrules at pins */}
                <circle cx={p1.x} cy={p1.y} r={3.4} fill="#FDE68A" stroke="#92400E" strokeWidth={1} />
                <circle cx={p2.x} cy={p2.y} r={3.4} fill="#FDE68A" stroke="#92400E" strokeWidth={1} />

                {/* Wide invisible click hitbox */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={18}
                  strokeLinecap="round"
                />
              </g>
            )
          })}

          {/* Live rubber-band preview wire while drawing */}
          {pendingCoords && cursorPos && (
            <path
              d={buildWirePath(
                pendingCoords.x,
                pendingCoords.y,
                cursorPos.x,
                cursorPos.y,
              )}
              fill="none"
              stroke={wireColorOverrides[selectedWireType]}
              strokeWidth={4.5}
              strokeDasharray="8 6"
              strokeLinecap="round"
              pointerEvents="none"
            />
          )}
        </g>
      </svg>
    </div>
  )
}
