import { memo } from 'react'
import type { RegionalStandardSpec } from '../../data/regionalStandards'
import {
  getPlugApplianceSpec,
  type PlugApplianceId,
} from '../../data/plugAppliances'
import type { BoardComponentDef, Locale, PinRef, ThemeMode } from '../../types/circuit'
import {
  FLAT_VIEW_3D,
  buildBox3DWalls,
  computeExtrusionProjection,
  getExtrusionPalette,
  type View3DState,
} from '../../utils/extrude3d'
import { ExtraHardware25D } from './ExtraHardware25D'
import { ThreePhaseHardware25D } from './ThreePhaseHardware25D'
import { SpliceNodeBoardSvg } from './SpliceVisualSvg'

interface Component25DProps {
  component: BoardComponentDef
  locale: Locale
  theme: ThemeMode
  standardSpec: RegionalStandardSpec
  view3d?: View3DState
  mcbClosed: boolean
  mcbTripped?: boolean
  torTripped?: boolean
  elcbTripped?: boolean
  ldrNightMode?: boolean
  contactorLatched?: boolean
  isThisContactorLatched?: boolean
  motorRunning?: boolean
  motorDirection?: 'off' | 'cw' | 'ccw'
  motorPhaseLoss?: boolean
  motorStarDeltaMode?: 'off' | 'star' | 'delta' | 'fault'
  phaseLive?: { L1: boolean; L2: boolean; L3: boolean; N: boolean }
  loadWatts?: number
  loadAmps?: number
  kwhTamperAlert?: boolean
  impulseLatched?: boolean
  impulseCoilLive?: boolean
  switchStates: Record<string, boolean>
  pendingPin: PinRef | null
  isSelected: boolean
  isEnergized?: boolean
  isPhaseLive?: boolean
  isCoilLive?: boolean
  brightnessFactor?: number
  dimmerLevel?: number
  hasWires?: boolean
  isSocketLive?: boolean
  isSocketGrounded?: boolean
  pluggedAppliance?: PlugApplianceId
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
  onToggleImpulse?: () => void
  onToggleSwitch: (switchKey: string) => void
  onMomentarySwitch?: (switchKey: string, pressed: boolean) => void
  onCycleDimmer?: (componentId: string) => void
  onSelectComponent: (componentId: string) => void
  onStartDrag?: (componentId: string, e: React.PointerEvent<SVGElement>) => void
  onRemoveCustom?: (componentId: string) => void
}

const PIN_RING_COLOR: Record<string, string> = {
  phase: '#DC2626',
  switched: '#EA580C',
  common: '#DC2626',
  traveler: '#EA580C',
  neutral: '#0284C7',
  earth: '#16A34A',
}

export const Component25D = memo(function Component25D({
  component,
  locale,
  theme,
  standardSpec,
  view3d = FLAT_VIEW_3D,
  mcbClosed,
  mcbTripped = false,
  torTripped = false,
  elcbTripped = false,
  ldrNightMode = true,
  contactorLatched = false,
  isThisContactorLatched,
  motorRunning = false,
  motorDirection = 'off',
  motorPhaseLoss = false,
  motorStarDeltaMode = 'off',
  phaseLive,
  loadWatts = 0,
  loadAmps = 0,
  kwhTamperAlert = false,
  impulseLatched = false,
  impulseCoilLive = false,
  switchStates,
  pendingPin,
  isSelected,
  isEnergized = false,
  isPhaseLive = false,
  isCoilLive = false,
  brightnessFactor = 1,
  dimmerLevel,
  hasWires = true,
  isSocketLive = false,
  isSocketGrounded = false,
  pluggedAppliance = 'none',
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
  onToggleImpulse,
  onToggleSwitch,
  onMomentarySwitch,
  onCycleDimmer,
  onSelectComponent,
  onStartDrag,
  onRemoveCustom,
}: Component25DProps) {
  const { id, kind, tag, x, y, width, height, pins } = component
  const label = locale === 'en' ? component.labelEn : component.labelId
  const compCenterX = x + width / 2
  const proj = computeExtrusionProjection(kind, view3d, compCenterX)
  const palette = getExtrusionPalette(kind)
  const depthX = proj.wallX
  const depthY = proj.wallY
  const isLight = theme === 'light'
  const isPeBus = kind === 'pe-bus'
  const isNBus = kind === 'n-bus'
  const isSupplyKind = kind === 'supply' || kind === 'supply-3p'
  const isDinHardware =
    isSupplyKind ||
    kind === 'mcb' ||
    kind === 'mcb-3p' ||
    kind === 'mccb-3p' ||
    kind === 'elcb' ||
    kind === 'elcb-4p' ||
    kind === 'rcbo' ||
    kind === 'pfr-3p' ||
    kind === 'busbar-3p' ||
    kind === 'kwh-meter' ||
    kind === 'impulse-relay' ||
    kind === 'spd-1p' ||
    kind === 'tor' ||
    kind === 'contactor' ||
    isPeBus ||
    isNBus
  const cornerRx =
    kind === 'mcb' ||
    kind === 'mcb-3p' ||
    kind === 'rcbo' ||
    kind === 'impulse-relay' ||
    kind === 'spd-1p'
      ? 6
      : 10
  const boxWalls = proj.is3D
    ? buildBox3DWalls(width, height, proj.liftX, proj.liftY, cornerRx)
    : null
  const lampTermWalls =
    proj.is3D && kind === 'lamp'
      ? buildBox3DWalls(width - 32, 23, proj.liftX, proj.liftY, 6)
      : null

  if (kind === 'splice-node') {
    const splicePin = pins[0]
    const pinKeyStr = splicePin ? `${id}:${splicePin.id}` : `${id}:J`
    const isFault = faultPins.includes(pinKeyStr)
    const isGuided = guidedPins.includes(pinKeyStr)
    const isPending =
      pendingPin?.componentId === id && pendingPin?.pinId === (splicePin?.id ?? 'J')

    return (
      <g
        transform={`translate(${x}, ${y})`}
        className="board-comp board-splice-node"
        data-component-id={id}
        style={{ cursor: editLayoutMode ? 'grab' : 'pointer' }}
        onPointerDown={(e) => {
          if (editLayoutMode && onStartDrag) {
            e.stopPropagation()
            onStartDrag(id, e)
          }
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (editLayoutMode) return
          if (pendingPin) {
            onPinClick(id, splicePin?.id ?? 'J')
          } else {
            onSelectComponent(id)
          }
        }}
      >
        <g transform={proj.is3D ? `translate(${proj.liftX}, ${proj.liftY})` : undefined}>
          {/* Invisible comfortable hit area for easy tap on mobile & desktop */}
          <circle cx={24} cy={24} r={22} fill="transparent" />
          <SpliceNodeBoardSvg
            spliceType={component.spliceType ?? 't-joint'}
            spliceCover={component.spliceCover ?? 'tape'}
            wireType={component.spliceWireType ?? 'L1'}
            isPhaseLive={isPhaseLive}
            isSelected={isSelected || isPending}
            tag={tag}
            locale={locale}
          />
          {(isFault || isGuided || isPending) && (
            <circle
              cx={24}
              cy={24}
              r={14.5}
              fill="none"
              stroke={isPending ? '#F59E0B' : isFault ? '#EF4444' : '#3B82F6'}
              strokeWidth={1.8}
              strokeDasharray="4 2.5"
              pointerEvents="none"
            />
          )}
          {/* Interactive pin hook for Testpen / AVO Meter / Dragging wire */}
          {splicePin && (
            <circle
              cx={splicePin.dx}
              cy={splicePin.dy}
              r={10}
              fill="transparent"
              data-pin-key={pinKeyStr}
              onPointerEnter={() => onPinHover?.(id, splicePin.id)}
              onPointerLeave={() => onPinHover?.(id, null)}
              onClick={(e) => {
                e.stopPropagation()
                if (editLayoutMode) return
                if (pendingPin) {
                  onPinClick(id, splicePin.id)
                } else {
                  onSelectComponent(id)
                }
              }}
            />
          )}
          {editLayoutMode && isCustom && onRemoveCustom && (
            <g
              transform="translate(46, 2)"
              onClick={(e) => {
                e.stopPropagation()
                onRemoveCustom(id)
              }}
              style={{ cursor: 'pointer' }}
              role="button"
              aria-label={`Remove ${tag}`}
            >
              <circle r={10} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.6} />
              <text x={0} y={3.5} textAnchor="middle" fill="#FFFFFF" fontSize={12} fontWeight={700}>
                ×
              </text>
            </g>
          )}
        </g>
      </g>
    )
  }

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="board-comp"
      data-component-id={id}
    >
      {/* Ground shadow & volumetric 3D / 2.5D extrusion anchored to panel backplate (z = 0) */}
      {kind === 'lamp' ? (
        <>
          <circle
            cx={width / 2 + proj.shadowX}
            cy={48 + proj.shadowY}
            r={proj.is3D ? 45 : 42}
            fill={proj.is3D ? 'rgba(15, 23, 42, 0.34)' : 'rgba(0, 0, 0, 0.36)'}
            filter="url(#compShadow)"
          />
          <rect
            x={16 + proj.shadowX * 0.7}
            y={height - 26 + proj.shadowY * 0.7}
            width={width - 32}
            height={23}
            rx={6}
            fill="rgba(15, 23, 42, 0.28)"
            filter="url(#compShadow)"
          />
          {proj.is3D ? (
            <>
              {/* True 3D cylindrical porcelain base stack rising from board plane to elevated canopy */}
              {[0, 0.2, 0.4, 0.6, 0.8].map((t) => (
                <circle
                  key={t}
                  cx={width / 2 + proj.liftX * t}
                  cy={48 + proj.liftY * t}
                  r={42 - t * 0.6}
                  fill={t < 0.35 ? '#94A3B8' : t < 0.7 ? '#CBD5E1' : '#E2E8F0'}
                  stroke="#64748B"
                  strokeOpacity={t === 0 ? 0.55 : 0.2}
                  strokeWidth={0.9}
                />
              ))}
              {/* Seamless 3D rectangular terminal block base + walls */}
              <g transform={`translate(16, ${height - 26})`}>
                {lampTermWalls && (
                  <>
                    <path
                      d={lampTermWalls.shellPath}
                      fill={palette.frontBottom}
                      stroke={palette.edgeStroke}
                      strokeWidth={0.75}
                      strokeLinejoin="round"
                    />
                    <path
                      d={lampTermWalls.frontWallPath}
                      fill={palette.frontTop}
                      stroke={palette.edgeStroke}
                      strokeWidth={0.65}
                      strokeLinejoin="round"
                    />
                    {lampTermWalls.sideWallPath && (
                      <path
                        d={lampTermWalls.sideWallPath}
                        fill={palette.sideDark}
                        stroke={palette.edgeStroke}
                        strokeWidth={0.65}
                        strokeLinejoin="round"
                      />
                    )}
                  </>
                )}
              </g>
            </>
          ) : (
            <circle cx={width / 2 + 2.5} cy={48 + 3.5} r={42} fill="#94A3B8" opacity={0.55} />
          )}
        </>
      ) : proj.is3D && boxWalls ? (
        <>
          {/* Deep 3D cast directional shadow on board backplate */}
          <rect
            x={proj.shadowX}
            y={proj.shadowY}
            width={width}
            height={height}
            rx={cornerRx}
            fill={isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.56)'}
            filter="url(#compShadow)"
          />
          {/* Seamless rounded 3D extruded chassis shell (zero corner notch artifacts) */}
          <path
            d={boxWalls.shellPath}
            fill={palette.frontBottom}
            stroke={palette.edgeStroke}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />
          {/* Full clean 3D Bottom / Front Vertical Wall */}
          <path
            d={boxWalls.frontWallPath}
            fill={palette.frontTop}
            stroke={palette.edgeStroke}
            strokeWidth={0.85}
            strokeLinejoin="round"
          />
          {/* Subtle Position-Aware Side Wall (Right on left-side tools, Left on right-side tools) */}
          {boxWalls.sideWallPath && (
            <path
              d={boxWalls.sideWallPath}
              fill={boxWalls.sideVisible === 'right' ? palette.sideDark : palette.sideLight}
              stroke={palette.edgeStroke}
              strokeWidth={0.8}
              strokeLinejoin="round"
            />
          )}
          {/* Subtle industrial molding seam along mid-height of bottom wall */}
          <line
            x1={proj.liftX * 0.5 + 10}
            y1={height + proj.liftY * 0.5}
            x2={width + proj.liftX * 0.5 - 10}
            y2={height + proj.liftY * 0.5}
            stroke={isSupplyKind ? '#475569' : '#64748B'}
            strokeOpacity={0.42}
            strokeWidth={1.05}
            strokeLinecap="round"
          />
          {/* Crisp 3D corner crease edge */}
          {boxWalls.bevelCrease && (
            <line
              x1={boxWalls.bevelCrease.x1}
              y1={boxWalls.bevelCrease.y1}
              x2={boxWalls.bevelCrease.x2}
              y2={boxWalls.bevelCrease.y2}
              stroke={isSupplyKind ? '#64748B' : '#FFFFFF'}
              strokeOpacity={0.5}
              strokeWidth={1}
            />
          )}
          {/* Visible metallic DIN-rail underside latch clip on bottom wall */}
          {isDinHardware && (
            <rect
              x={width / 2 - 12}
              y={height - 3}
              width={24}
              height={6.5}
              rx={2}
              fill="#475569"
              stroke="#1E293B"
              strokeWidth={0.8}
            />
          )}
        </>
      ) : x < 0 ? (
        <>
          {/* Door-mounted 2.5D shadow & left-bottom bezel extrusion so buttons face INWARD flush on the swung-open left door */}
          <rect
            x={-4}
            y={4}
            width={width}
            height={height}
            rx={cornerRx}
            fill="rgba(15, 23, 42, 0.24)"
            filter="url(#compShadow)"
          />
          <path
            d={`
              M 8 2
              L -${Math.max(4, Math.abs(depthX) * 0.7)} ${Math.max(4, depthY * 0.6)}
              L -${Math.max(4, Math.abs(depthX) * 0.7)} ${height + Math.max(4, depthY * 0.6) - 8}
              Q -${Math.max(4, Math.abs(depthX) * 0.7)} ${height + Math.max(4, depthY * 0.6)} ${8 - Math.max(4, Math.abs(depthX) * 0.7)} ${height + Math.max(4, depthY * 0.6)}
              L ${width - 7} ${height + Math.max(4, depthY * 0.6)}
              L ${width - 2} ${height - 5}
              Z
            `}
            fill={isSupplyKind || kind === 'kwh-meter' || kind === 'panel-meter-3p' ? '#1E293B' : '#94A3B8'}
            opacity={0.44}
          />
        </>
      ) : (
        <>
          <rect
            x={depthX + 3}
            y={depthY + 4}
            width={width}
            height={height}
            rx={cornerRx}
            fill="rgba(0, 0, 0, 0.45)"
            filter="url(#compShadow)"
          />
          {/* 2.5D Extruded right & bottom enclosure side */}
          <path
            d={`
              M ${width - 8} 2
              L ${width + depthX} ${depthY + 5}
              L ${width + depthX} ${height + depthY - 8}
              Q ${width + depthX} ${height + depthY} ${width + depthX - 8} ${height + depthY}
              L ${depthX + 7} ${height + depthY}
              L 2 ${height - 5}
              Z
            `}
            fill={
              isSupplyKind || kind === 'kwh-meter'
                ? '#141923'
                : isPeBus
                  ? '#14532D'
                  : isNBus
                    ? '#0C4A6E'
                    : '#94A3B8'
            }
            opacity={isSupplyKind || kind === 'kwh-meter' ? 0.95 : isPeBus || isNBus ? 0.78 : 0.48}
          />
        </>
      )}

      {/* Metallic DIN-rail mounting locking clips for rail hardware (2D mode) */}
      {!proj.is3D && isDinHardware && (
        <>
          <rect x={width / 2 - 14} y={-4} width={28} height={6} rx={2} fill="#64748B" />
          <rect x={width / 2 - 10} y={height - 2} width={20} height={6} rx={2} fill="#475569" />
        </>
      )}

      {/* Elevated 3D Top Face + Interactive Terminals (lifts smoothly in 3D Desk mode) */}
      <g transform={proj.is3D ? `translate(${proj.liftX}, ${proj.liftY})` : undefined}>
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
            {/* Industrial anthracite/slate PHB kWh feeder enclosure */}
            <rect
              width={width}
              height={height}
              rx={9}
              fill="url(#supplyBody)"
              stroke={isSelected ? '#FACC15' : '#475569'}
              strokeWidth={isSelected ? 2.4 : 1.4}
            />
            {/* Brushed metallic front bezel inset */}
            <rect
              x={3}
              y={3}
              width={width - 6}
              height={height - 6}
              rx={7}
              fill="none"
              stroke="#64748B"
              strokeOpacity={0.45}
              strokeWidth={1}
            />
            {/* Corner enclosure hex screws */}
            <circle cx={10} cy={10} r={2.2} fill="#94A3B8" stroke="#0F172A" strokeWidth={0.7} />
            <circle cx={width - 10} cy={10} r={2.2} fill="#94A3B8" stroke="#0F172A" strokeWidth={0.7} />
            {/* Top PHB feeder micro-header + live emerald LED */}
            <text
              x={18}
              y={14}
              fill="#CBD5E1"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={700}
              letterSpacing={0.4}
            >
              {locale === 'en' ? 'MAIN AC SUPPLY' : 'SUMBER LISTRIK'}
            </text>
            <circle cx={width - 21} cy={11} r={2.8} fill="#22C55E" stroke="#86EFAC" strokeWidth={0.7} />

            {/* Metallic LCD bezel + backlit amber/emerald digital kWh readout */}
            <rect
              x={11}
              y={19}
              width={width - 22}
              height={46}
              rx={5}
              fill="#0A1916"
              stroke="#475569"
              strokeWidth={1.3}
            />
            <rect
              x={13.5}
              y={21.5}
              width={width - 27}
              height={41}
              rx={3.5}
              fill="#0E2620"
              stroke="#10B981"
              strokeOpacity={0.45}
              strokeWidth={0.8}
            />
            <text
              x={width / 2}
              y={39}
              textAnchor="middle"
              fill="#FACC15"
              fontFamily="JetBrains Mono, monospace"
              fontSize={13}
              fontWeight={700}
            >
              {standardSpec.supplyTag}
            </text>
            <text
              x={width / 2}
              y={53}
              textAnchor="middle"
              fill="#6EE7B7"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8.5}
              fontWeight={600}
            >
              {standardSpec.supplySubtitle}
            </text>
            {/* Tiny LCD kWh meter bar */}
            <rect x={20} y={57.5} width={width - 40} height={2} rx={1} fill="#064E3B" />
            <rect x={20} y={57.5} width={(width - 40) * 0.62} height={2} rx={1} fill="#34D399" />

            {/* Crisp L1 (Red), N (Blue), PE (Green-Yellow striped) indicator badges */}
            {/* L1 Red badge */}
            <rect x={16} y={73} width={40} height={18} rx={3.5} fill="#0F172A" stroke="#DC2626" strokeWidth={1.1} />
            <rect x={18} y={75} width={36} height={5} rx={1.5} fill="#DC2626" />
            <text
              x={36}
              y={88.5}
              textAnchor="middle"
              fill="#FCA5A5"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              L1
            </text>

            {/* N Blue badge */}
            <rect x={62} y={73} width={40} height={18} rx={3.5} fill="#0F172A" stroke="#0284C7" strokeWidth={1.1} />
            <rect x={64} y={75} width={36} height={5} rx={1.5} fill="#0284C7" />
            <text
              x={82}
              y={88.5}
              textAnchor="middle"
              fill="#7DD3FC"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              N
            </text>

            {/* PE Green-Yellow striped badge */}
            <rect x={108} y={73} width={40} height={18} rx={3.5} fill="#0F172A" stroke="#16A34A" strokeWidth={1.1} />
            <rect x={110} y={75} width={36} height={5} rx={1.5} fill="#16A34A" />
            <rect x={115} y={75} width={6} height={5} fill="#FACC15" />
            <rect x={127} y={75} width={6} height={5} fill="#FACC15" />
            <rect x={139} y={75} width={5} height={5} fill="#FACC15" />
            <text
              x={128}
              y={88.5}
              textAnchor="middle"
              fill="#86EFAC"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              ⏚ PE
            </text>

            {/* Recessed brass terminal busbar bay with molded barrier ribs */}
            <rect
              x={10}
              y={100}
              width={width - 20}
              height={37}
              rx={5}
              fill="#0B111C"
              stroke="#334155"
              strokeWidth={1}
            />
            {/* Brass busbar strips behind terminals */}
            <rect x={24} y={121} width={24} height={12} rx={2} fill="#B45309" opacity={0.75} />
            <rect x={70} y={121} width={24} height={12} rx={2} fill="#B45309" opacity={0.75} />
            <rect x={116} y={121} width={24} height={12} rx={2} fill="#B45309" opacity={0.75} />
            {/* Molded insulating barrier fins between L1 / N / PE */}
            <rect x={57} y={102} width={3} height={33} rx={1} fill="#334155" />
            <rect x={103} y={102} width={3} height={33} rx={1} fill="#334155" />
          </>
        )}

        {kind === 'supply-3p' && (
          <>
            {/* Industrial 400V 3-Phase PHB Main Distribution Feeder (R-S-T-N-PE) */}
            <rect
              width={width}
              height={height}
              rx={9}
              fill="url(#supplyBody)"
              stroke={isSelected ? '#FACC15' : '#475569'}
              strokeWidth={isSelected ? 2.4 : 1.5}
            />
            <rect
              x={3}
              y={3}
              width={width - 6}
              height={height - 6}
              rx={7}
              fill="none"
              stroke="#64748B"
              strokeOpacity={0.45}
              strokeWidth={1}
            />
            <circle cx={10} cy={10} r={2.2} fill="#94A3B8" stroke="#0F172A" strokeWidth={0.7} />
            <circle cx={width - 10} cy={10} r={2.2} fill="#94A3B8" stroke="#0F172A" strokeWidth={0.7} />
            <text
              x={20}
              y={13.5}
              fill="#94A3B8"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7}
              fontWeight={700}
              letterSpacing={0.5}
            >
              3Φ PHB · 400V/230V
            </text>
            {/* 3 live phase pilot LEDs (R / S / T) */}
            <circle cx={width - 37} cy={11} r={2.5} fill="#EF4444" stroke="#FCA5A5" strokeWidth={0.6} />
            <circle cx={width - 28} cy={11} r={2.5} fill="#D97706" stroke="#FDE68A" strokeWidth={0.6} />
            <circle cx={width - 19} cy={11} r={2.5} fill="#22C55E" stroke="#86EFAC" strokeWidth={0.6} />

            {/* Backlit 3-Phase Digital Panel Meter LCD */}
            <rect x={10} y={19} width={width - 20} height={44} rx={5} fill="#0A1916" stroke="#475569" strokeWidth={1.3} />
            <rect x={12.5} y={21.5} width={width - 25} height={39} rx={3.5} fill="#0E2620" stroke="#10B981" strokeOpacity={0.45} strokeWidth={0.8} />
            <text
              x={width / 2}
              y={38}
              textAnchor="middle"
              fill="#FACC15"
              fontFamily="JetBrains Mono, monospace"
              fontSize={12.5}
              fontWeight={700}
            >
              {standardSpec.id === 'iec-puil' ? 'PLN 400V · 3Φ' : '3Φ 400V MAINS'}
            </text>
            <text
              x={width / 2}
              y={52}
              textAnchor="middle"
              fill="#6EE7B7"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8}
              fontWeight={600}
            >
              L–L 400V · L–N 230V · 50Hz
            </text>

            {/* 5 Color-Coded Conductor Badges (R Red, S Brown, T Black, N Blue, PE Green-Yellow) */}
            {[
              { x: 9, label: 'R', bar: '#DC2626', stroke: '#DC2626', txt: '#FCA5A5' },
              { x: 47, label: 'S', bar: '#92400E', stroke: '#B45309', txt: '#FDE68A' },
              { x: 85, label: 'T', bar: '#334155', stroke: '#64748B', txt: '#E2E8F0' },
              { x: 123, label: 'N', bar: '#0284C7', stroke: '#0284C7', txt: '#7DD3FC' },
              { x: 161, label: 'PE', bar: '#16A34A', stroke: '#16A34A', txt: '#86EFAC', stripe: true },
            ].map((b) => (
              <g key={b.label}>
                <rect x={b.x} y={70} width={28} height={18} rx={3} fill="#0F172A" stroke={b.stroke} strokeWidth={1} />
                <rect x={b.x + 2} y={72} width={24} height={4.5} rx={1} fill={b.bar} />
                {b.stripe && (
                  <>
                    <rect x={b.x + 6} y={72} width={4.5} height={4.5} fill="#FACC15" />
                    <rect x={b.x + 15} y={72} width={4.5} height={4.5} fill="#FACC15" />
                  </>
                )}
                <text
                  x={b.x + 14}
                  y={85}
                  textAnchor="middle"
                  fill={b.txt}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={7.2}
                  fontWeight={700}
                >
                  {b.label}
                </text>
              </g>
            ))}

            {/* 5-Bay Recessed Brass Terminal Busbar with Insulating Barrier Ribs */}
            <rect x={8} y={95} width={width - 16} height={46} rx={5} fill="#0B111C" stroke="#334155" strokeWidth={1} />
            {[12, 50, 88, 126, 164].map((bx) => (
              <rect key={bx} x={bx} y={125} width={20} height={12} rx={2} fill="#B45309" opacity={0.75} />
            ))}
            {[40, 78, 116, 154].map((fx) => (
              <rect key={fx} x={fx} y={98} width={2.5} height={40} rx={1} fill="#334155" />
            ))}
          </>
        )}

        {kind === 'mcb-3p' && (
          <>
            {/* 3-Pole 54mm Ganged Industrial DIN-Rail Breaker (Schneider Acti9 / ABB 3P C16) */}
            <rect
              width={width}
              height={height}
              rx={6}
              fill="url(#breakerBody)"
              stroke={mcbTripped ? '#DC2626' : isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={mcbTripped || isSelected ? 2.4 : 1.4}
            />
            {/* Top 3-Pole Recessed Terminal Bays (1/L1, 3/L2, 5/L3) */}
            {[14, 52, 90].map((tx) => (
              <g key={`top-${tx}`}>
                <rect x={tx} y={4} width={28} height={24} rx={3.5} fill="#1E293B" stroke="#475569" strokeWidth={0.9} />
                <rect x={tx + 4} y={8} width={20} height={16} rx={2} fill="#0F172A" />
                <rect x={tx + 8} y={11} width={12} height={10} rx={1.5} fill="#B45309" opacity={0.55} />
              </g>
            ))}
            {/* Bottom 3-Pole Recessed Terminal Bays (2/T1, 4/T2, 6/T3) */}
            {[14, 52, 90].map((tx) => (
              <g key={`bot-${tx}`}>
                <rect x={tx} y={132} width={28} height={25} rx={3.5} fill="#1E293B" stroke="#475569" strokeWidth={0.9} />
                <rect x={tx + 4} y={136} width={20} height={17} rx={2} fill="#0F172A" />
                <rect x={tx + 8} y={139} width={12} height={10} rx={1.5} fill="#B45309" opacity={0.55} />
              </g>
            ))}

            {/* Raised Stepped 3-Pole DIN Front Escutcheon with Inter-Pole Molding Grooves */}
            <g transform={proj.is3D ? `translate(${proj.liftX * 0.16}, -3.2)` : undefined}>
              <rect x={4} y={32} width={width - 8} height={96} rx={4} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.1} />
              <line x1={6} y1={33.2} x2={width - 6} y2={33.2} stroke="#FFFFFF" strokeWidth={1.5} />
              <line x1={47} y1={33} x2={47} y2={127} stroke="#CBD5E1" strokeWidth={1} />
              <line x1={85} y1={33} x2={85} y2={127} stroke="#CBD5E1" strokeWidth={1} />
              <rect x={9} y={36} width={16} height={2.5} rx={1} fill="#16A34A" />
              <text
                x={width - 10}
                y={40.5}
                textAnchor="end"
                fill="#64748B"
                fontFamily="JetBrains Mono, monospace"
                fontSize={5.8}
                fontWeight={700}
              >
                IEC 60898 · 6kA
              </text>
              <text
                x={66}
                y={53}
                textAnchor="middle"
                fill="#0F172A"
                fontFamily="Google Sans, system-ui, sans-serif"
                fontSize={10}
                fontWeight={800}
              >
                {tag} · 400V
              </text>

              {/* 3 Synchronized Mechanical Red/Green Contact Status Windows */}
              {[15, 53, 91].map((wx, idx) => (
                <g key={wx}>
                  <rect
                    x={wx}
                    y={58}
                    width={26}
                    height={12}
                    rx={2}
                    fill={mcbTripped ? '#DC2626' : mcbClosed ? '#DC2626' : '#16A34A'}
                    stroke="#334155"
                    strokeWidth={0.9}
                    filter={mcbTripped || mcbClosed ? 'url(#ledGlowRed)' : 'url(#ledGlowGreen)'}
                    className={mcbTripped ? 'trip-flash' : undefined}
                  />
                  <text
                    x={wx + 13}
                    y={66.8}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={6.8}
                    fontWeight={700}
                  >
                    {mcbTripped ? 'TRP' : mcbClosed ? `I·${idx + 1}` : 'O'}
                  </text>
                </g>
              ))}

              {/* Interactive Ganged 3-Pole Tie-Bar Toggle Lever */}
              <g
                id="mcb-3p-toggle"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleMcb()
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={12}
                  y={74}
                  width={108}
                  height={37}
                  rx={5}
                  fill={mcbTripped ? '#FEE2E2' : '#CBD5E1'}
                  stroke={mcbTripped ? '#DC2626' : '#64748B'}
                  strokeWidth={mcbTripped ? 1.4 : 1}
                />
                {[20, 58, 96].map((tx) => (
                  <rect key={tx} x={tx} y={78} width={16} height={29} rx={2.5} fill="#475569" />
                ))}
                {/* Unified Tie-Bar across all 3 poles */}
                <g transform={proj.is3D ? `translate(${proj.liftX * 0.14}, -4)` : undefined}>
                  <rect
                    x={16}
                    y={mcbTripped ? 85 : mcbClosed ? 77 : 93}
                    width={100}
                    height={16}
                    rx={3.5}
                    fill={mcbTripped ? '#7F1D1D' : mcbClosed ? '#1E293B' : '#334155'}
                    stroke="#0F172A"
                    strokeWidth={1.1}
                  />
                  <rect
                    x={20}
                    y={mcbTripped ? 87 : mcbClosed ? 79 : 95}
                    width={92}
                    height={3.2}
                    rx={1.5}
                    fill={mcbTripped ? '#FCA5A5' : mcbClosed ? '#F59E0B' : '#94A3B8'}
                  />
                  <text
                    x={66}
                    y={mcbTripped ? 98 : mcbClosed ? 90 : 106}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={7.2}
                    fontWeight={700}
                  >
                    {mcbTripped ? 'TRIP · CLICK RESET' : mcbClosed ? 'I · 3Φ LIVE' : 'O · OFF'}
                  </text>
                </g>
              </g>
            </g>

            {/* Side Brass PE DIN-Rail Chassis Earthing Lug */}
            <rect
              x={124}
              y={132}
              width={24}
              height={25}
              rx={3.5}
              fill="#14532D"
              stroke="#22C55E"
              strokeWidth={1}
            />
          </>
        )}

        {kind === 'mcb' && (
          <>
            {/* Slim 18mm DIN-rail 1-Pole stepped polycarbonate housing (Schneider Acti9 / ABB / Broco style) */}
            <rect
              width={width}
              height={height}
              rx={6}
              fill="url(#breakerBody)"
              stroke={isSelected ? '#FACC15' : '#64748B'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />

            {/* Top recessed tunnel-terminal cavity around IN (1) */}
            <rect
              x={17}
              y={4}
              width={50}
              height={26}
              rx={4}
              fill="#1E293B"
              stroke="#475569"
              strokeWidth={1}
            />
            <rect x={23} y={8} width={38} height={18} rx={2.5} fill="#0F172A" />
            <rect x={30} y={11} width={24} height={12} rx={2} fill="#B45309" opacity={0.55} />

            {/* Bottom recessed tunnel-terminal cavity around OUT (2) */}
            <rect
              x={17}
              y={132}
              width={44}
              height={29}
              rx={4}
              fill="#1E293B"
              stroke="#475569"
              strokeWidth={1}
            />
            <rect x={22} y={136} width={34} height={20} rx={2.5} fill="#0F172A" />
            <rect x={29} y={140} width={20} height={12} rx={2} fill="#B45309" opacity={0.55} />

            {/* Raised stepped front escutcheon module (authentic T-profile DIN breaker nose) */}
            {proj.is3D && (
              <>
                <rect
                  x={4}
                  y={35}
                  width={width - 8}
                  height={97}
                  rx={4}
                  fill="#94A3B8"
                  stroke="#64748B"
                  strokeWidth={0.85}
                />
                <rect
                  x={3}
                  y={124}
                  width={width - 6}
                  height={9}
                  rx={3}
                  fill="#CBD5E1"
                  stroke="#64748B"
                  strokeWidth={0.8}
                />
              </>
            )}
            <g transform={proj.is3D ? `translate(${proj.liftX * 0.18}, -3.2)` : undefined}>
            <rect
              x={3}
              y={32}
              width={width - 6}
              height={98}
              rx={4}
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth={1.1}
            />
            {/* Top stepped shadow seam & brand accent line */}
            <line x1={4} y1={33} x2={width - 4} y2={33} stroke="#FFFFFF" strokeWidth={1.4} />
            <rect x={8} y={36} width={16} height={2.5} rx={1} fill="#16A34A" />
            <text
              x={width - 8}
              y={41}
              textAnchor="end"
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
              fontSize={6.5}
              fontWeight={700}
            >
              IEC 60898
            </text>

            {/* Bold breaker tag / curve rating */}
            <text
              x={width / 2}
              y={54}
              textAnchor="middle"
              fill="#0F172A"
              fontFamily="Google Sans, system-ui, sans-serif"
              fontSize={11}
              fontWeight={800}
            >
              {tag}
            </text>

            {/* Authentic mechanical red/green contact status window (I-ON red / O-OFF green / TRIP!) */}
            <rect
              x={14}
              y={59}
              width={width - 28}
              height={13}
              rx={2.5}
              fill={mcbTripped ? '#DC2626' : mcbClosed ? '#DC2626' : '#16A34A'}
              stroke="#334155"
              strokeWidth={1}
              filter={mcbTripped || mcbClosed ? 'url(#ledGlowRed)' : 'url(#ledGlowGreen)'}
              className={mcbTripped ? 'trip-flash' : undefined}
            />
            <text
              x={width / 2}
              y={68.5}
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="JetBrains Mono, monospace"
              fontSize={8}
              fontWeight={700}
            >
              {mcbTripped ? 'TRIP!' : mcbClosed ? 'I-ON' : 'O-OFF'}
            </text>

            {/* Interactive sculpted 3D black/anthracite curved toggle dolly lever */}
            <g
              onClick={(e) => {
                e.stopPropagation()
                onToggleMcb()
              }}
              style={{ cursor: 'pointer' }}
            >
              {/* Recessed toggle bezel & vertical guide track */}
              <rect
                x={16}
                y={76}
                width={width - 32}
                height={37}
                rx={5}
                fill={mcbTripped ? '#FEE2E2' : '#CBD5E1'}
                stroke={mcbTripped ? '#DC2626' : '#64748B'}
                strokeWidth={mcbTripped ? 1.4 : 1}
              />
              <rect
                x={24}
                y={80}
                width={width - 48}
                height={29}
                rx={3}
                fill="#475569"
              />
              {/* Lever cast shadow onto escutcheon */}
              <rect
                x={20}
                y={(mcbTripped ? 88 : mcbClosed ? 80 : 96) + (proj.is3D ? 4 : 0)}
                width={width - 40}
                height={16}
                rx={3.5}
                fill={proj.is3D ? 'rgba(15, 23, 42, 0.48)' : 'rgba(15, 23, 42, 0.4)'}
              />
              {/* Protruding 3D underside skirt of MCB toggle handle */}
              {proj.is3D && (
                <rect
                  x={20}
                  y={(mcbTripped ? 86 : mcbClosed ? 78 : 94) + 3}
                  width={width - 40}
                  height={16}
                  rx={3.5}
                  fill="#0F172A"
                />
              )}
              {/* Curved 3D anthracite dolly body (lifted outward in 3D view) */}
              <g transform={proj.is3D ? `translate(${proj.liftX * 0.16}, -4.5)` : undefined}>
              <rect
                x={20}
                y={mcbTripped ? 86 : mcbClosed ? 78 : 94}
                width={width - 40}
                height={16}
                rx={3.5}
                fill={mcbTripped ? '#7F1D1D' : mcbClosed ? '#1E293B' : '#334155'}
                stroke="#0F172A"
                strokeWidth={1.1}
              />
              {/* Orange/yellow top highlight strip */}
              <rect
                x={23}
                y={mcbTripped ? 88 : mcbClosed ? 80 : 96}
                width={width - 46}
                height={3.2}
                rx={1.5}
                fill={mcbTripped ? '#FCA5A5' : mcbClosed ? '#F59E0B' : '#94A3B8'}
              />
              {/* Horizontal grip ribs across toggle lever */}
              {[0, 3, 6].map((dy) => (
                <line
                  key={dy}
                  x1={25}
                  y1={(mcbTripped ? 93.5 : mcbClosed ? 85.5 : 101.5) + dy}
                  x2={width - 25}
                  y2={(mcbTripped ? 93.5 : mcbClosed ? 85.5 : 101.5) + dy}
                  stroke={mcbTripped ? '#FCA5A5' : '#64748B'}
                  strokeOpacity={0.55}
                  strokeWidth={1}
                  strokeLinecap="round"
                />
              ))}
              </g>
            </g>

            {/* Bottom IEC breaking capacity & voltage ratings */}
            <rect x={11} y={117} width={24} height={9.5} rx={1.5} fill="none" stroke="#64748B" strokeWidth={0.8} />
            <text
              x={23}
              y={124}
              textAnchor="middle"
              fill="#334155"
              fontFamily="JetBrains Mono, monospace"
              fontSize={6.5}
              fontWeight={700}
            >
              6000A
            </text>
            <text
              x={56}
              y={124}
              textAnchor="middle"
              fill="#475569"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7}
              fontWeight={700}
            >
              · {standardSpec.voltage}V~
            </text>
            </g>

            {/* Metallic brass DIN-rail Earth Ground Lug (PE) at bottom-right (x=74, y=150) */}
            <g>
              <rect
                x={63}
                y={138}
                width={19}
                height={24}
                rx={3.5}
                fill="#CA8A04"
                stroke="#78350F"
                strokeWidth={1}
              />
              <rect
                x={65}
                y={140}
                width={15}
                height={6}
                rx={1.5}
                fill="#FEF08A"
                opacity={0.55}
              />
              <text
                x={72.5}
                y={135.5}
                textAnchor="middle"
                fill="#16A34A"
                fontFamily="JetBrains Mono, monospace"
                fontSize={8.5}
                fontWeight={800}
              >
                ⏚
              </text>
            </g>
          </>
        )}

        {kind === 'switch-single' && (
          <>
            {/* Crisp square 86x86mm architectural wall-plate (Schneider / Broco style) */}
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#94A3B8'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {/* Subtle outer bevel highlight */}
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

            {/* Fine inner surround groove */}
            <rect
              x={15}
              y={42}
              width={width - 30}
              height={height - 50}
              rx={5}
              fill="#CBD5E1"
              stroke="#94A3B8"
              strokeWidth={1}
            />

            {/* Interactive full-height tactile beveled rocker paddle */}
            <g
              onClick={(e) => {
                e.stopPropagation()
                onToggleSwitch(id)
              }}
              style={{ cursor: 'pointer' }}
            >
              {/* 3D Protruding rocker key depth wall & shadow */}
              {proj.is3D && (
                <>
                  <rect
                    x={19}
                    y={49}
                    width={width - 38}
                    height={height - 56}
                    rx={4}
                    fill="rgba(15, 23, 42, 0.28)"
                  />
                  <rect
                    x={19}
                    y={switchStates[id] ? 47 : 46}
                    width={width - 38}
                    height={height - 56}
                    rx={4}
                    fill="#94A3B8"
                    stroke="#64748B"
                    strokeWidth={0.8}
                  />
                </>
              )}
              {/* Rocker body */}
              <rect
                x={19}
                y={proj.is3D ? (switchStates[id] ? 43 : 42) : 45}
                width={width - 38}
                height={height - 56}
                rx={4}
                fill={switchStates[id] ? '#FFFFFF' : '#E2E8F0'}
                stroke={switchStates[id] ? '#64748B' : '#94A3B8'}
                strokeWidth={1.1}
              />
              {/* Tilted shadow / specular band showing ON vs OFF angle */}
              {switchStates[id] ? (
                <>
                  {/* Top pressed-in recessed shadow */}
                  <rect
                    x={20}
                    y={46}
                    width={width - 40}
                    height={11}
                    rx={3}
                    fill="#E2E8F0"
                    opacity={0.75}
                  />
                  {/* Bottom protruding raised 3D lip */}
                  <rect
                    x={20}
                    y={height - 17}
                    width={width - 40}
                    height={5}
                    rx={2}
                    fill="#94A3B8"
                    opacity={0.65}
                  />
                </>
              ) : (
                <>
                  {/* Top raised bright highlight */}
                  <rect
                    x={20}
                    y={46}
                    width={width - 40}
                    height={6}
                    rx={2}
                    fill="#FFFFFF"
                    opacity={0.9}
                  />
                  {/* Bottom pressed-in shadow */}
                  <rect
                    x={20}
                    y={height - 23}
                    width={width - 40}
                    height={11}
                    rx={3}
                    fill="#94A3B8"
                    opacity={0.45}
                  />
                </>
              )}

              {/* Subtle architectural tag engraving */}
              <text
                x={width / 2}
                y={58}
                textAnchor="middle"
                fill="#475569"
                fontFamily="JetBrains Mono, monospace"
                fontSize={8}
                fontWeight={700}
              >
                {tag} · {switchStates[id] ? 'ON' : 'OFF'}
              </text>

              {/* Clean subtle micro-schematic (●—●) etched on rocker */}
              <circle
                cx={width / 2 - 14}
                cy={74}
                r={2.4}
                fill={switchStates[id] ? '#DC2626' : '#64748B'}
              />
              <circle
                cx={width / 2 + 14}
                cy={74}
                r={2.4}
                fill={switchStates[id] ? '#16A34A' : '#64748B'}
              />
              <line
                x1={width / 2 - 11.5}
                y1={74}
                x2={width / 2 + 11.5}
                y2={switchStates[id] ? 74 : 65}
                stroke={switchStates[id] ? '#16A34A' : '#64748B'}
                strokeWidth={2}
                strokeLinecap="round"
              />

              {/* Subtle bottom glowing indicator LED strip */}
              <rect
                x={width / 2 - 14}
                y={height - 24}
                width={28}
                height={3.5}
                rx={1.75}
                fill={switchStates[id] ? '#22C55E' : '#94A3B8'}
              />
              {switchStates[id] && (
                <rect
                  x={width / 2 - 11}
                  y={height - 23.3}
                  width={22}
                  height={1.6}
                  rx={0.8}
                  fill="#BBF7D0"
                />
              )}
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
                {switchStates[id] ? 'COM › T2' : 'COM › T1'}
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
            {/* Warm radial halo when energized */}
            {isEnergized && (
              <circle
                cx={width / 2}
                cy={50}
                r={54}
                fill="url(#lampGlow)"
                pointerEvents="none"
              />
            )}

            {/* Molded cable neck bridging circular batten canopy to bottom terminal strip */}
            <rect
              x={width / 2 - 18}
              y={84}
              width={36}
              height={14}
              rx={3}
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth={1}
            />

            {/* Compact molded porcelain/polycarbonate bottom terminal block (L / N) */}
            <rect
              x={14}
              y={height - 26}
              width={width - 28}
              height={23}
              rx={5}
              fill="#F1F5F9"
              stroke={isSelected ? '#FACC15' : '#94A3B8'}
              strokeWidth={isSelected ? 2 : 1.2}
            />
            <rect x={width / 2 - 1.5} y={height - 24} width={3} height={19} rx={1} fill="#CBD5E1" />

            {/* Sleek circular ivory/white porcelain ceiling mounting canopy */}
            <circle
              cx={width / 2}
              cy={48}
              r={42}
              fill="#F8FAFC"
              stroke={isSelected ? '#FACC15' : '#94A3B8'}
              strokeWidth={isSelected ? 2.4 : 1.4}
            />
            {/* Porcelain canopy stepped inner bevel ring */}
            <circle
              cx={width / 2}
              cy={48}
              r={36}
              fill="#F1F5F9"
              stroke="#CBD5E1"
              strokeWidth={1.1}
            />
            {/* Twin countersunk brass mounting screws on canopy flange */}
            <circle cx={width / 2 - 36} cy={48} r={2.2} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.6} />
            <circle cx={width / 2 + 36} cy={48} r={2.2} fill="url(#brassScrew)" stroke="#78350F" strokeWidth={0.6} />

            {/* Subtle top porcelain tag print */}
            <text
              x={width / 2}
              y={19}
              textAnchor="middle"
              fill="#475569"
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              {tag} · {standardSpec.voltage}V
            </text>

            {/* Metallic E27 threaded socket collar */}
            <circle
              cx={width / 2}
              cy={50}
              r={26.5}
              fill="#94A3B8"
              stroke="#64748B"
              strokeWidth={1.4}
            />
            <circle
              cx={width / 2}
              cy={50}
              r={23.5}
              fill="#CBD5E1"
              stroke="#64748B"
              strokeWidth={0.9}
              strokeDasharray="3 2"
            />
            <circle
              cx={width / 2}
              cy={50}
              r={21.5}
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth={0.8}
            />

            {/* 3D Raised brushed-steel E27 threaded collar neck rising out of canopy */}
            {proj.is3D && (
              <g>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                  <circle
                    key={t}
                    cx={width / 2 + proj.liftX * 0.28 * t}
                    cy={50 - 10 * t}
                    r={21 - t * 2.5}
                    fill={t % 0.5 === 0 ? '#94A3B8' : '#CBD5E1'}
                    stroke="#64748B"
                    strokeWidth={0.85}
                  />
                ))}
              </g>
            )}

            {/* Realistic translucent pear-shaped / frosted A60 LED bulb dome (rises in 3D view) */}
            <g transform={proj.is3D ? `translate(${proj.liftX * 0.3}, -12)` : undefined}>
              <path
                d={`
                  M ${width / 2 - 14} 65
                  C ${width / 2 - 23} 59, ${width / 2 - 23} 32, ${width / 2} 28
                  C ${width / 2 + 23} 32, ${width / 2 + 23} 59, ${width / 2 + 14} 65
                  Q ${width / 2} 72 ${width / 2 - 14} 65
                  Z
                `}
                fill={isEnergized ? 'url(#bulbOn)' : '#F1F5F9'}
                fillOpacity={isEnergized ? Math.max(0.32, Math.min(1, brightnessFactor)) : 1}
                stroke={isEnergized ? '#F59E0B' : '#94A3B8'}
                strokeWidth={1.4}
              />
              {/* Inner frosted diffuser depth & warm core when energized */}
              <circle
                cx={width / 2}
                cy={49}
                r={isEnergized ? 15 : 14}
                fill={isEnergized ? '#FEF9C3' : '#E2E8F0'}
                opacity={isEnergized ? 0.72 * Math.max(0.28, brightnessFactor) : 0.65}
              />
              {isEnergized ? (
                <circle
                  cx={width / 2}
                  cy={49}
                  r={7.5}
                  fill="#FFFFFF"
                  opacity={0.92 * Math.max(0.25, brightnessFactor)}
                />
              ) : (
                <circle
                  cx={width / 2}
                  cy={49}
                  r={7}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth={1.2}
                  strokeDasharray="2.5 2"
                />
              )}
              {/* Smooth specular highlight crescent on A60 polycarbonate diffuser */}
              <path
                d={`M ${width / 2 - 12} 43 A 14 14 0 0 1 ${width / 2 - 1} 33`}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={isEnergized ? 0.85 : 0.9}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            </g>
          </>
        )}

        {kind === 'socket' && (
          <>
            {/* Square 86x86mm architectural wall outlet matching single-pole switch */}
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#switchFrame)"
              stroke={isSelected ? '#FACC15' : '#94A3B8'}
              strokeWidth={isSelected ? 2.4 : 1.3}
            />
            {/* Crisp outer bevel highlight */}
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
            {/* Inner architectural faceplate surround groove */}
            <rect
              x={9}
              y={41}
              width={width - 18}
              height={height - 49}
              rx={6}
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth={1}
            />

            {standardSpec.socketType === 'type-f' && (
              <>
                {/* IEC / PUIL Type-F Schuko deep recessed circular well */}
                <circle cx={width / 2} cy={73} r={26.5} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.6} />
                <circle cx={width / 2} cy={73} r={23} fill="#DCE4EE" stroke="#94A3B8" strokeWidth={0.9} />
                <circle cx={width / 2} cy={73} r={20} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={0.8} />
                {/* Inner well depth shadow arc */}
                <path
                  d={`M ${width / 2 - 17} 63 A 20 20 0 0 1 ${width / 2 + 15} 59`}
                  fill="none"
                  stroke="#94A3B8"
                  strokeOpacity={0.45}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                {/* Side plug alignment guide notches */}
                <rect x={width / 2 - 22.5} y={70.5} width={3.5} height={5} rx={1} fill="#94A3B8" />
                <rect x={width / 2 + 19} y={70.5} width={3.5} height={5} rx={1} fill="#94A3B8" />
                {/* Realistic top & bottom shiny brass grounding clips */}
                <rect x={width / 2 - 3.6} y={48} width={7.2} height={8.5} rx={1.6} fill="#CA8A04" stroke="#78350F" strokeWidth={0.7} />
                <rect x={width / 2 - 2} y={49.2} width={4} height={2.8} rx={0.8} fill="#FEF08A" opacity={0.85} />
                <rect x={width / 2 - 3.6} y={89.5} width={7.2} height={8.5} rx={1.6} fill="#CA8A04" stroke="#78350F" strokeWidth={0.7} />
                <rect x={width / 2 - 2} y={90.7} width={4} height={2.8} rx={0.8} fill="#FEF08A" opacity={0.85} />
                {/* Twin 4.8mm recessed pin holes with inner child-safety shutter shading */}
                <circle cx={width / 2 - 10.5} cy={73} r={4.4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.9} />
                <path d={`M ${width / 2 - 13} 73 A 2.6 2.6 0 0 1 ${width / 2 - 8} 73`} fill="#334155" />
                <circle cx={width / 2 + 10.5} cy={73} r={4.4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.9} />
                <path d={`M ${width / 2 + 8} 73 A 2.6 2.6 0 0 1 ${width / 2 + 13} 73`} fill="#334155" />
              </>
            )}

            {standardSpec.socketType === 'type-b' && (
              <>
                {/* NEC US NEMA 5-15 (Type B) scaled cleanly inside 116x116 */}
                <rect x={width / 2 - 23} y={50} width={46} height={46} rx={12} fill="#E2E8F0" stroke="#64748B" strokeWidth={1.6} />
                {/* Taller Neutral left slot, shorter Hot right slot */}
                <rect x={width / 2 - 11.5} y={59} width={3.8} height={15} rx={0.9} fill="#0F172A" />
                <rect x={width / 2 + 7.7} y={61} width={3.8} height={12.5} rx={0.9} fill="#0F172A" />
                {/* U-shaped ground aperture */}
                <path d={`M ${width / 2 - 3.8} 81 A 3.8 3.8 0 0 1 ${width / 2 + 3.8} 81 L ${width / 2 + 3.8} 87.5 L ${width / 2 - 3.8} 87.5 Z`} fill="#0F172A" />
              </>
            )}

            {standardSpec.socketType === 'type-g' && (
              <>
                {/* BS 7671 UK Type G 13A 3-pin rectangular face scaled inside 116x116 */}
                <rect x={width / 2 - 26} y={50} width={52} height={46} rx={7} fill="#E2E8F0" stroke="#64748B" strokeWidth={1.6} />
                {/* Top vertical rectangular Earth pin */}
                <rect x={width / 2 - 3} y={56} width={6} height={11.5} rx={0.9} fill="#0F172A" />
                {/* Bottom horizontal rectangular N & L pins */}
                <rect x={width / 2 - 18.5} y={77} width={11.5} height={5.4} rx={0.9} fill="#0F172A" />
                <rect x={width / 2 + 7} y={77} width={11.5} height={5.4} rx={0.9} fill="#0F172A" />
              </>
            )}

            {standardSpec.socketType === 'type-a' && (
              <>
                {/* JIS Japan Type A twin blade face scaled inside 116x116 */}
                <rect x={width / 2 - 23} y={53} width={46} height={40} rx={9} fill="#E2E8F0" stroke="#64748B" strokeWidth={1.6} />
                <rect x={width / 2 - 10.5} y={64} width={3.8} height={18} rx={0.9} fill="#0F172A" />
                <rect x={width / 2 + 6.7} y={65.5} width={3.8} height={15} rx={0.9} fill="#0F172A" />
              </>
            )}

            {/* Crisp green / amber PE status LED */}
            <circle
              cx={width - 16}
              cy={49}
              r={3.8}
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
            {isSocketLive && (
              <circle cx={width - 17} cy={48} r={1.1} fill="#FFFFFF" opacity={0.85} />
            )}

            <text
              x={width / 2}
              y={height - 6}
              textAnchor="middle"
              fill={
                isSocketLive
                  ? isSocketGrounded
                    ? '#15803D'
                    : '#D97706'
                  : '#475569'
              }
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={700}
            >
              {isSocketLive
                ? isSocketGrounded
                  ? `${tag} · ${standardSpec.voltage}V PE✓`
                  : locale === 'en'
                    ? `${tag} · NO GROUND!`
                    : `${tag} · BELUM GROUND!`
                : `${tag} · ${standardSpec.socketRating}`}
            </text>

            {/* Inserted Schuko / Europlug + Animated Plugged-in Household Appliance */}
          </>
        )}

        <ExtraHardware25D
          component={component}
          switchStates={switchStates}
          isSelected={isSelected}
          isEnergized={isEnergized}
          isPhaseLive={isPhaseLive}
          isCoilLive={isCoilLive}
          isSocketLive={isSocketLive}
          isSocketGrounded={isSocketGrounded}
          socketType={standardSpec.socketType}
          locale={locale}
          mcbClosed={mcbClosed}
          mcbTripped={mcbTripped}
          elcbTripped={elcbTripped}
          loadWatts={loadWatts}
          loadAmps={loadAmps}
          kwhTamperAlert={kwhTamperAlert}
          impulseLatched={impulseLatched}
          impulseCoilLive={impulseCoilLive}
          hasWires={hasWires}
          dimmerLevel={dimmerLevel}
          brightnessFactor={brightnessFactor}
          onToggleSwitch={onToggleSwitch}
          onMomentarySwitch={onMomentarySwitch}
          onCycleDimmer={onCycleDimmer}
          onToggleMcb={onToggleMcb}
          onToggleElcbTrip={onToggleElcbTrip}
          onToggleImpulse={onToggleImpulse}
        />

        <ThreePhaseHardware25D
          component={component}
          locale={locale}
          isSelected={isSelected}
          isEnergized={isEnergized}
          isMcbClosed={mcbClosed}
          isMcbTripped={mcbTripped}
          isSwitchOn={Boolean(switchStates[id])}
          selectorPos={
            switchStates[`${id}:MAN`]
              ? 'MAN'
              : switchStates[`${id}:AUTO`]
                ? 'AUTO'
                : '0'
          }
          motorRunning={motorRunning}
          motorDirection={motorDirection}
          motorStarDeltaMode={motorStarDeltaMode}
          phaseLive={
            phaseLive ?? {
              L1: isPhaseLive || isEnergized,
              L2: isPhaseLive || isEnergized,
              L3: isPhaseLive || isEnergized,
              N: isEnergized || isPhaseLive,
            }
          }
          onToggleMcb={onToggleMcb}
          onToggleSwitch={onToggleSwitch}
          onCycleSelector={(cid) => onToggleSwitch(`${cid}:cycle-moa`)}
        />

        {(kind === 'socket' ||
          kind === 'socket-double' ||
          kind === 'socket-usb' ||
          kind === 'socket-ip66' ||
          kind === 'switch-combo') &&
          pluggedAppliance !== 'none' && (() => {
              const app = getPlugApplianceSpec(pluggedAppliance)
              const plugCx =
                kind === 'socket-double'
                  ? width * 0.71
                  : kind === 'socket-usb'
                    ? 48
                    : kind === 'switch-combo'
                      ? 124
                      : width / 2
              const plugCy =
                kind === 'socket-double' || kind === 'socket-usb'
                  ? 69
                  : kind === 'socket-ip66'
                    ? 71
                    : kind === 'switch-combo'
                      ? 80
                      : 73
              const cardX = width + 22
              const cardY = 8
              const cardW = 114
              const cardH = 104
              const shockRisk = app.requiresGround && isSocketLive && !isSocketGrounded
              const cordStartX =
                standardSpec.socketType === 'type-g'
                  ? plugCx + 24
                  : standardSpec.socketType === 'type-a'
                    ? plugCx + 18
                    : plugCx + 21
              const gripX1 = standardSpec.socketType === 'type-g' ? plugCx + 23.5 : plugCx + 19.5
              const gripX2 = standardSpec.socketType === 'type-g' ? plugCx + 25.8 : plugCx + 21.8
              const plugStroke = shockRisk ? '#DC2626' : isSocketLive ? '#22C55E' : '#64748B'
              return (
                <g className="plugged-appliance-group">
                  {/* Curved flexible power cord from strain-relief boot to appliance card */}
                  <path
                    d={`M ${cordStartX} ${plugCy} C ${width + 10} ${plugCy}, ${width + 6} ${cardY + 54}, ${cardX} ${cardY + 54}`}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth={4.6}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${cordStartX} ${plugCy} C ${width + 10} ${plugCy}, ${width + 6} ${cardY + 54}, ${cardX} ${cardY + 54}`}
                    fill="none"
                    stroke={isSocketLive ? '#38BDF8' : '#475569'}
                    strokeOpacity={isSocketLive ? 0.6 : 0.75}
                    strokeWidth={1.3}
                    strokeLinecap="round"
                    strokeDasharray={isSocketLive ? '6 4' : undefined}
                  />

                  {/* Strain-relief boot exiting right from the plug body */}
                  <rect
                    x={plugCx + (standardSpec.socketType === 'type-g' ? 18 : standardSpec.socketType === 'type-a' ? 12 : 14)}
                    y={plugCy - 4}
                    width={10.5}
                    height={8}
                    rx={2.6}
                    fill="#0F172A"
                    stroke="#475569"
                    strokeWidth={0.9}
                  />
                  <line x1={gripX1} y1={plugCy - 2.6} x2={gripX1} y2={plugCy + 2.6} stroke="#334155" strokeWidth={0.8} />
                  <line x1={gripX2} y1={plugCy - 2.6} x2={gripX2} y2={plugCy + 2.6} stroke="#334155" strokeWidth={0.8} />

                  {/* Standard-accurate snug plug head centered at (plugCx, plugCy) */}
                  {standardSpec.socketType === 'type-f' && app.plugPins === 3 && (
                    <g>
                      {/* Full-fit Type-F Schuko molded plug matching the r=20 recessed well */}
                      <circle
                        cx={plugCx}
                        cy={plugCy}
                        r={19.6}
                        fill="#1E293B"
                        stroke={plugStroke}
                        strokeWidth={1.8}
                      />
                      {/* Top & bottom brass earth contact strips meeting the socket clips */}
                      <rect x={plugCx - 3.6} y={plugCy - 19.6} width={7.2} height={3.4} rx={0.9} fill="#CA8A04" stroke="#78350F" strokeWidth={0.5} />
                      <rect x={plugCx - 3.6} y={plugCy + 16.2} width={7.2} height={3.4} rx={0.9} fill="#CA8A04" stroke="#78350F" strokeWidth={0.5} />
                      {/* Inner molded body ring */}
                      <circle cx={plugCx} cy={plugCy} r={14.5} fill="#0F172A" stroke="#334155" strokeWidth={1.1} />
                      {/* Top & bottom finger-grip ribs */}
                      <rect x={plugCx - 6.5} y={plugCy - 11.5} width={13} height={2.4} rx={1.1} fill="#334155" />
                      <rect x={plugCx - 6.5} y={plugCy + 9.1} width={13} height={2.4} rx={1.1} fill="#334155" />
                      {/* Center screw/cap detail */}
                      <circle cx={plugCx} cy={plugCy} r={5.4} fill="#334155" stroke="#64748B" strokeWidth={0.9} />
                      <circle cx={plugCx - 1.5} cy={plugCy - 1.5} r={1.4} fill="#94A3B8" opacity={0.45} />
                    </g>
                  )}

                  {standardSpec.socketType === 'type-f' && app.plugPins === 2 && (
                    <g>
                      {/* Authentic snug Type-C Europlug matching the twin 4.8mm holes (±10.5px) */}
                      <rect
                        x={plugCx - 18}
                        y={plugCy - 11}
                        width={36}
                        height={22}
                        rx={11}
                        fill="#1E293B"
                        stroke={plugStroke}
                        strokeWidth={1.7}
                      />
                      {/* Recessed thumb-grip ridge */}
                      <rect
                        x={plugCx - 12.5}
                        y={plugCy - 6.5}
                        width={25}
                        height={13}
                        rx={6.5}
                        fill="#0F172A"
                        stroke="#334155"
                        strokeWidth={0.9}
                      />
                      {/* Subtle live/grip specular ribs */}
                      <line x1={plugCx - 6} y1={plugCy - 3.6} x2={plugCx - 6} y2={plugCy + 3.6} stroke="#475569" strokeWidth={1.1} strokeLinecap="round" />
                      <line x1={plugCx} y1={plugCy - 4.2} x2={plugCx} y2={plugCy + 4.2} stroke="#475569" strokeWidth={1.1} strokeLinecap="round" />
                      <line x1={plugCx + 6} y1={plugCy - 3.6} x2={plugCx + 6} y2={plugCy + 3.6} stroke="#475569" strokeWidth={1.1} strokeLinecap="round" />
                    </g>
                  )}

                  {standardSpec.socketType === 'type-b' && (
                    <g>
                      <rect
                        x={plugCx - 19}
                        y={plugCy - 19}
                        width={38}
                        height={38}
                        rx={9.5}
                        fill="#1E293B"
                        stroke={plugStroke}
                        strokeWidth={1.7}
                      />
                      <rect
                        x={plugCx - 11}
                        y={plugCy - 11}
                        width={22}
                        height={22}
                        rx={5.5}
                        fill="#0F172A"
                        stroke="#334155"
                        strokeWidth={1}
                      />
                      <circle cx={plugCx} cy={plugCy} r={4.2} fill="#334155" stroke="#64748B" strokeWidth={0.8} />
                    </g>
                  )}

                  {standardSpec.socketType === 'type-g' && (
                    <g>
                      <rect
                        x={plugCx - 22}
                        y={plugCy - 19}
                        width={44}
                        height={38}
                        rx={6.5}
                        fill="#1E293B"
                        stroke={plugStroke}
                        strokeWidth={1.7}
                      />
                      <rect
                        x={plugCx - 14}
                        y={plugCy - 11.5}
                        width={28}
                        height={23}
                        rx={4}
                        fill="#0F172A"
                        stroke="#334155"
                        strokeWidth={1}
                      />
                      {/* Red BS 1363 13A fuse carrier indicator */}
                      <rect x={plugCx - 5.5} y={plugCy + 4.5} width={11} height={4.5} rx={1} fill="#B91C1C" stroke="#7F1D1D" strokeWidth={0.6} />
                      <circle cx={plugCx} cy={plugCy - 3.5} r={3.6} fill="#334155" stroke="#64748B" strokeWidth={0.8} />
                    </g>
                  )}

                  {standardSpec.socketType === 'type-a' && (
                    <g>
                      <rect
                        x={plugCx - 15}
                        y={plugCy - 11}
                        width={30}
                        height={22}
                        rx={6.5}
                        fill="#1E293B"
                        stroke={plugStroke}
                        strokeWidth={1.6}
                      />
                      <rect
                        x={plugCx - 9}
                        y={plugCy - 6}
                        width={18}
                        height={12}
                        rx={3.5}
                        fill="#0F172A"
                        stroke="#334155"
                        strokeWidth={0.9}
                      />
                      <circle cx={plugCx} cy={plugCy} r={3} fill="#334155" stroke="#64748B" strokeWidth={0.8} />
                    </g>
                  )}

                  {/* Interactive Animated Appliance Card (2.5D architectural faceplate matching Switch & Socket) */}
                  <g transform={`translate(${cardX}, ${cardY})`}>
                    {/* Soft ambient drop shadow */}
                    <rect
                      x={2}
                      y={4}
                      width={cardW}
                      height={cardH}
                      rx={12}
                      fill="rgba(15, 23, 42, 0.14)"
                    />
                    {/* Main molded faceplate body */}
                    <rect
                      width={cardW}
                      height={cardH}
                      rx={12}
                      fill={isLight ? 'url(#switchFrame)' : '#1E293B'}
                      stroke={
                        shockRisk
                          ? '#DC2626'
                          : isSocketLive
                            ? '#16A34A'
                            : isLight
                              ? '#94A3B8'
                              : '#475569'
                      }
                      strokeWidth={shockRisk || isSocketLive ? 2 : 1.3}
                    />
                    {/* Crisp outer bevel highlight */}
                    <rect
                      x={2}
                      y={2}
                      width={cardW - 4}
                      height={cardH - 4}
                      rx={10}
                      fill="none"
                      stroke={isLight ? '#FFFFFF' : '#64748B'}
                      strokeOpacity={isLight ? 0.85 : 0.25}
                      strokeWidth={1}
                    />
                    {/* Inner recessed showroom panel */}
                    <rect
                      x={6}
                      y={6}
                      width={cardW - 12}
                      height={62}
                      rx={8}
                      fill={isLight ? '#F8FAFC' : '#0F172A'}
                      stroke={isLight ? '#E2E8F0' : '#334155'}
                      strokeWidth={0.9}
                    />

                    {/* Appliance Animated Vector Art */}
                    {pluggedAppliance === 'charger' && (
                      <g transform="translate(36, 10)">
                        {/* Status LED dot */}
                        <circle
                          cx={54}
                          cy={6}
                          r={3.2}
                          fill={isSocketLive ? '#22C55E' : '#94A3B8'}
                          stroke={isSocketLive ? '#BBF7D0' : '#CBD5E1'}
                          strokeWidth={0.8}
                          filter={isSocketLive ? 'url(#ledGlowGreen)' : undefined}
                        />
                        {/* Soft contact shadow */}
                        <ellipse cx={21} cy={51} rx={15} ry={2.8} fill="rgba(15, 23, 42, 0.16)" />
                        {/* USB-C cable plugged at bottom */}
                        <path
                          d="M 21 48 L 21 53 C 21 55, 27 56, 33 54"
                          fill="none"
                          stroke="#334155"
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                        <rect x={18} y={45} width={6} height={4.5} rx={1.2} fill="#475569" stroke="#1E293B" strokeWidth={0.6} />
                        {/* Sleek brushed titanium phone body */}
                        <rect x={6} y={2} width={30} height={44} rx={5.5} fill="#0F172A" stroke="#64748B" strokeWidth={1.3} />
                        <rect x={7.5} y={3.5} width={27} height={41} rx={4.2} fill="none" stroke="#94A3B8" strokeOpacity={0.35} strokeWidth={0.8} />
                        {/* Display glass */}
                        <rect x={9} y={6} width={24} height={36} rx={3} fill={isSocketLive ? '#064E3B' : '#1E293B'} />
                        {/* Top speaker notch */}
                        <rect x={16.5} y={7.6} width={9} height={1.8} rx={0.9} fill="#020617" />
                        {/* Battery icon inside phone screen */}
                        <rect x={14.5} y={14.5} width={13} height={21} rx={2.2} fill="rgba(2, 6, 23, 0.45)" stroke={isSocketLive ? '#4ADE80' : '#64748B'} strokeWidth={1.3} />
                        <rect x={18} y={12} width={6} height={2.5} rx={0.9} fill={isSocketLive ? '#4ADE80' : '#64748B'} />
                        {isSocketLive && (
                          <>
                            <rect x={16.6} y={27} width={8.8} height={6.2} rx={1} fill="#22C55E" />
                            <rect x={16.6} y={21} width={8.8} height={4.6} rx={1} fill="#4ADE80" className="plugged-glow-pulse" />
                            {/* Crisp lightning bolt */}
                            <path d="M 22.2 16.5 L 18.8 22.5 L 21.4 22.5 L 19.8 27.5 L 23.4 21 L 20.8 21 Z" fill="#FEF08A" />
                          </>
                        )}
                        {/* Diagonal glass reflection */}
                        <path d="M 9.5 14 L 24 6 L 31 6 L 9.5 22 Z" fill="#FFFFFF" opacity={0.12} />
                      </g>
                    )}

                    {pluggedAppliance === 'fan' && (
                      <g transform="translate(57, 32)">
                        {/* Status LED dot */}
                        <circle
                          cx={32}
                          cy={-16}
                          r={3.5}
                          fill={isSocketLive ? '#22C55E' : '#94A3B8'}
                          stroke={isSocketLive ? '#BBF7D0' : '#CBD5E1'}
                          strokeWidth={0.9}
                          filter={isSocketLive ? 'url(#ledGlowGreen)' : undefined}
                        />
                        {/* Pedestal neck & weighted base with 0-1-2-3 speed buttons */}
                        <rect x={-4.5} y={16} width={9} height={15} rx={2} fill="#475569" />
                        <rect x={-2} y={16} width={2.5} height={15} fill="#94A3B8" opacity={0.45} />
                        <rect x={-16} y={29} width={32} height={7} rx={3.5} fill="#1E293B" stroke="#475569" strokeWidth={0.8} />
                        <line x1={-12} y1={30.4} x2={12} y2={30.4} stroke="#94A3B8" strokeOpacity={0.35} strokeWidth={0.9} />
                        {/* Speed button bar (0 · 1 · 2 · 3) */}
                        {[-9, -3, 3, 9].map((bx, i) => (
                          <rect
                            key={bx}
                            x={bx - 1.8}
                            y={31.2}
                            width={3.6}
                            height={2.8}
                            rx={0.8}
                            fill={isSocketLive && i === 2 ? '#22C55E' : i === 0 ? '#64748B' : '#CBD5E1'}
                          />
                        ))}

                        {/* Recessed cage backing & chrome outer bezel */}
                        <circle
                          r={23.5}
                          fill={isSocketLive ? '#E0F2FE' : '#E2E8F0'}
                          stroke="#64748B"
                          strokeWidth={2}
                        />
                        <circle
                          r={21.2}
                          fill={isSocketLive ? '#F0F9FF' : '#F8FAFC'}
                          stroke={isSocketLive ? '#38BDF8' : '#94A3B8'}
                          strokeWidth={1.1}
                        />

                        {/* Subtle rotating airflow ring behind grille */}
                        {isSocketLive && (
                          <circle
                            r={18.2}
                            fill="none"
                            stroke="#38BDF8"
                            strokeOpacity={0.5}
                            strokeWidth={2.5}
                            strokeDasharray="10 8"
                            className="plugged-fan-spin"
                          />
                        )}

                        {/* 3 Swept Aerodynamic Bezier Blades */}
                        <g className={isSocketLive ? 'plugged-fan-spin' : undefined}>
                          {[0, 120, 240].map((deg) => (
                            <g key={deg} transform={`rotate(${deg})`}>
                              <path
                                d="M -1.5 -3 C -6.5 -6, -9.5 -14.5, -3.2 -18.8 C 2.2 -20.5, 7.2 -15.5, 5.2 -9 C 4.2 -5.8, 2.2 -3.6, 1.5 -3 Z"
                                fill={isSocketLive ? '#2563EB' : '#64748B'}
                                stroke={isSocketLive ? '#93C5FD' : '#475569'}
                                strokeWidth={0.7}
                                opacity={0.92}
                              />
                              {/* Blade specular edge */}
                              <path
                                d="M -2.5 -16 C 1 -17.8, 4.4 -14.2, 3.6 -9.8"
                                fill="none"
                                stroke="#FFFFFF"
                                strokeOpacity={isSocketLive ? 0.38 : 0.2}
                                strokeWidth={0.9}
                                strokeLinecap="round"
                              />
                            </g>
                          ))}
                        </g>

                        {/* Safety Wire Guard Grille (in FRONT of blades) */}
                        <g pointerEvents="none" opacity={0.62}>
                          {[0, 30, 60, 90, 120, 150].map((deg) => (
                            <line
                              key={deg}
                              x1={0}
                              y1={-21.2}
                              x2={0}
                              y2={21.2}
                              stroke={isSocketLive ? '#1E3A8A' : '#475569'}
                              strokeWidth={0.55}
                              transform={`rotate(${deg})`}
                            />
                          ))}
                          <circle r={13.5} fill="none" stroke={isSocketLive ? '#1E3A8A' : '#475569'} strokeWidth={0.55} />
                        </g>

                        {/* Brushed Metallic Center Spinner Hub Cap */}
                        <circle r={5.4} fill="#1E293B" stroke="#94A3B8" strokeWidth={1.1} />
                        <circle r={3.6} fill={isSocketLive ? '#38BDF8' : '#64748B'} />
                        <circle cx={-1} cy={-1} r={1.1} fill="rgba(255,255,255,0.65)" />
                      </g>
                    )}

                    {pluggedAppliance === 'tv' && (
                      <g transform="translate(21, 13)">
                        {/* Soft contact shadow */}
                        <ellipse cx={36} cy={49.5} rx={24} ry={2.6} fill="rgba(15, 23, 42, 0.16)" />
                        {/* Metallic V-stand feet */}
                        <path d="M 18 42 L 10 49 M 54 42 L 62 49" stroke="#64748B" strokeWidth={3} strokeLinecap="round" />
                        <path d="M 18 42 L 10 49 M 54 42 L 62 49" stroke="#CBD5E1" strokeWidth={1} strokeLinecap="round" />
                        {/* Brushed aluminum outer bezel */}
                        <rect x={0} y={0} width={72} height={43} rx={4.5} fill="#0F172A" stroke="#64748B" strokeWidth={1.6} />
                        <rect x={1.2} y={1.2} width={69.6} height={40.6} rx={3.5} fill="none" stroke="#CBD5E1" strokeOpacity={0.35} strokeWidth={0.8} />
                        {/* Display screen */}
                        <rect
                          x={3.6}
                          y={3.6}
                          width={64.8}
                          height={34}
                          rx={2}
                          fill={isSocketLive ? '#0284C7' : '#1E293B'}
                        />
                        {isSocketLive && (
                          <>
                            <rect x={3.6} y={3.6} width={64.8} height={34} rx={2} fill="url(#castIronMotor)" opacity={0.28} />
                            <path
                              d="M 10 27 Q 22 14, 34 22 T 60 17"
                              fill="none"
                              stroke="#E0F2FE"
                              strokeWidth={2}
                              strokeLinecap="round"
                              className="plugged-glow-pulse"
                            />
                            <path
                              d="M 10 31 Q 26 24, 42 29 T 62 24"
                              fill="none"
                              stroke="#7DD3FC"
                              strokeOpacity={0.65}
                              strokeWidth={1.2}
                              strokeLinecap="round"
                            />
                          </>
                        )}
                        {/* Diagonal glass reflection */}
                        <path d="M 3.6 3.6 L 42 3.6 L 14 37.6 L 3.6 37.6 Z" fill="#FFFFFF" opacity={isSocketLive ? 0.14 : 0.08} />
                        {/* Lower chin bar + glowing standby/power LED */}
                        <rect x={28} y={39} width={16} height={2.2} rx={1} fill="#334155" />
                        <circle
                          cx={36}
                          cy={40.1}
                          r={1.6}
                          fill={isSocketLive ? '#22C55E' : '#EF4444'}
                          filter={isSocketLive ? 'url(#ledGlowGreen)' : undefined}
                        />
                      </g>
                    )}

                    {pluggedAppliance === 'rice-cooker' && (
                      <g transform="translate(31, 13)">
                        {/* Soft contact shadow */}
                        <ellipse cx={26} cy={49} rx={22} ry={3.2} fill="rgba(15, 23, 42, 0.16)" />
                        {/* Side feet */}
                        <rect x={10} y={44.5} width={6.5} height={4} rx={1.8} fill="#334155" />
                        <rect x={35.5} y={44.5} width={6.5} height={4} rx={1.8} fill="#334155" />
                        {/* Top carry handle arch behind lid */}
                        <path d="M 4 21 C 0 18, 0 28, 4 27 M 48 21 C 52 18, 52 28, 48 27" fill="none" stroke="#64748B" strokeWidth={2.4} strokeLinecap="round" />
                        {/* Main metallic cylindrical drum */}
                        <rect x={4} y={16} width={44} height={30} rx={8} fill="#E2E8F0" stroke="#64748B" strokeWidth={1.4} />
                        {/* Brushed steel body band */}
                        <rect x={4.8} y={20} width={42.4} height={20} rx={4} fill="#CBD5E1" stroke="#94A3B8" strokeWidth={0.7} />
                        {/* Vertical specular highlight left-side */}
                        <rect x={8.5} y={19} width={5.5} height={23} rx={2.5} fill="#FFFFFF" opacity={0.48} />
                        {/* Hinged domed white lid */}
                        <path d="M 5.5 18.5 Q 26 2.5, 46.5 18.5 Z" fill="#F8FAFC" stroke="#64748B" strokeWidth={1.3} />
                        <path d="M 10 15.5 Q 26 6, 42 15.5" fill="none" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.9} />
                        {/* Chrome steam vent & lid latch button */}
                        <rect x={21} y={5.5} width={10} height={4.2} rx={2} fill="#94A3B8" stroke="#475569" strokeWidth={0.7} />
                        <rect x={23.5} y={6.5} width={5} height={1.6} rx={0.8} fill="#1E293B" />
                        <rect x={21.5} y={14.5} width={9} height={3.5} rx={1.4} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.7} />
                        {/* Front recessed control bezel */}
                        <rect x={18} y={24} width={16} height={19} rx={3.5} fill="#F1F5F9" stroke="#64748B" strokeWidth={0.9} />
                        <rect x={20} y={26} width={12} height={5} rx={1.2} fill="#0F172A" />
                        {/* Dual Cook/Warm LEDs */}
                        <circle
                          cx={23}
                          cy={28.5}
                          r={1.6}
                          fill={isSocketLive ? '#EF4444' : '#475569'}
                          filter={isSocketLive ? 'url(#ledGlowRed)' : undefined}
                        />
                        <circle
                          cx={29}
                          cy={28.5}
                          r={1.6}
                          fill={isSocketLive ? '#F59E0B' : '#475569'}
                        />
                        {/* Mechanical cook lever switch */}
                        <rect x={21.5} y={34} width={9} height={6} rx={1.6} fill={isSocketLive ? '#CBD5E1' : '#E2E8F0'} stroke="#475569" strokeWidth={0.8} />
                        <line x1={23} y1={37} x2={29} y2={37} stroke="#475569" strokeWidth={0.9} strokeLinecap="round" />
                        {/* Rising animated steam wisps */}
                        {isSocketLive && (
                          <path
                            d="M 21 3 Q 23 -1.5, 20 -5 M 29 3 Q 31 -1.5, 28 -5"
                            fill="none"
                            stroke="#94A3B8"
                            strokeWidth={1.6}
                            strokeLinecap="round"
                            className="plugged-glow-pulse"
                          />
                        )}
                      </g>
                    )}

                    {pluggedAppliance === 'iron' && (
                      <g transform="translate(22, 15)">
                        {/* Soft contact shadow */}
                        <ellipse cx={35} cy={46.5} rx={29} ry={2.8} fill="rgba(15, 23, 42, 0.16)" />
                        {/* Rear cord strain relief */}
                        <path d="M 55 24 L 64 18" stroke="#334155" strokeWidth={3} strokeLinecap="round" />
                        <path d="M 55 24 L 64 18" stroke="#94A3B8" strokeWidth={0.8} strokeDasharray="2 2" strokeLinecap="round" />
                        {/* Ergonomic dark-blue rubberized handle */}
                        <path
                          d="M 21 22 L 26 9 C 28 6, 48 6, 52 12 L 56 26"
                          fill="none"
                          stroke="#1E3A8A"
                          strokeWidth={5.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M 25 10 C 28 7.5, 46 7.5, 50 12"
                          fill="none"
                          stroke="#60A5FA"
                          strokeOpacity={0.55}
                          strokeWidth={1.4}
                          strokeLinecap="round"
                        />
                        {/* Sculpted glossy upper shell */}
                        <path
                          d="M 7 35 L 59 35 C 63 35, 62 28, 56 23 L 43 16 L 19 18 C 12 20, 8 27, 7 35 Z"
                          fill="#F1F5F9"
                          stroke="#475569"
                          strokeWidth={1.4}
                          strokeLinejoin="round"
                        />
                        {/* Blue accent side panel */}
                        <path
                          d="M 11 33 L 56 33 C 54 27, 46 22, 34 22 C 22 22, 14 27, 11 33 Z"
                          fill={isSocketLive ? '#DBEAFE' : '#E2E8F0'}
                          stroke="#94A3B8"
                          strokeWidth={0.8}
                        />
                        {/* Circular temperature dial */}
                        <circle cx={34} cy={27} r={5} fill="#E2E8F0" stroke="#475569" strokeWidth={1} />
                        <circle cx={34} cy={27} r={3} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.7} />
                        <line x1={34} y1={24.5} x2={34} y2={26.5} stroke="#1E3A8A" strokeWidth={1} strokeLinecap="round" />
                        {/* Amber thermostat indicator LED */}
                        <circle
                          cx={46}
                          cy={28}
                          r={2.2}
                          fill={isSocketLive ? '#F59E0B' : '#94A3B8'}
                          filter={isSocketLive ? 'url(#ledGlowAmber)' : undefined}
                        />
                        {/* Brushed stainless soleplate with heat glow */}
                        <rect
                          x={5}
                          y={35}
                          width={58}
                          height={6}
                          rx={2.5}
                          fill={isSocketLive ? '#F97316' : '#94A3B8'}
                          stroke="#475569"
                          strokeWidth={1.1}
                          className={isSocketLive ? 'plugged-glow-pulse' : ''}
                        />
                        <line x1={9} y1={36.8} x2={59} y2={36.8} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={0.9} />
                        {/* Steam wisps */}
                        {isSocketLive && (
                          <path
                            d="M 14 43 Q 16 46, 14 48 M 28 43 Q 30 46, 28 48 M 42 43 Q 44 46, 42 48"
                            fill="none"
                            stroke="#FDBA74"
                            strokeWidth={1.4}
                            strokeLinecap="round"
                            className="plugged-glow-pulse"
                          />
                        )}
                      </g>
                    )}

                    {pluggedAppliance === 'kettle' && (
                      <g transform="translate(30, 11)">
                        {/* Soft contact shadow */}
                        <ellipse cx={26} cy={52.5} rx={21} ry={2.8} fill="rgba(15, 23, 42, 0.16)" />
                        {/* Pouring spout on left */}
                        <path d="M 12 12 L 4 14 L 9 23 Z" fill="#CBD5E1" stroke="#475569" strokeWidth={1.1} strokeLinejoin="round" />
                        {/* Ergonomic curved black handle */}
                        <path d="M 41 16 C 53 15, 55 31, 43 38" fill="none" stroke="#1E293B" strokeWidth={4.5} strokeLinecap="round" />
                        <path d="M 43 17 C 51 17, 52.5 29, 44 35.5" fill="none" stroke="#475569" strokeWidth={1.1} strokeLinecap="round" />
                        {/* Tapered brushed stainless steel body */}
                        <path
                          d="M 11 10 L 39 10 L 44 44 L 6 44 Z"
                          fill="#E2E8F0"
                          stroke="#475569"
                          strokeWidth={1.4}
                          strokeLinejoin="round"
                        />
                        {/* Vertical metallic specular highlight */}
                        <path d="M 15 12 L 19 12 L 15 42 L 11 42 Z" fill="#FFFFFF" opacity={0.55} />
                        <path d="M 33 12 L 36.5 12 L 40 42 L 36.5 42 Z" fill="#94A3B8" opacity={0.3} />
                        {/* Translucent water-level window */}
                        <rect x={23} y={18} width={6.5} height={19} rx={2.5} fill="#0F172A" stroke="#64748B" strokeWidth={0.9} />
                        <rect x={24.1} y={24} width={4.3} height={11.8} rx={1.6} fill={isSocketLive ? '#38BDF8' : '#64748B'} opacity={0.88} />
                        {[22, 26, 30, 34].map((wy) => (
                          <line key={wy} x1={24} y1={wy} x2={26.5} y2={wy} stroke="#E2E8F0" strokeWidth={0.6} />
                        ))}
                        {/* Hinged domed lid & knob */}
                        <path d="M 11.5 10 Q 25 3.5, 38.5 10 Z" fill="#F8FAFC" stroke="#475569" strokeWidth={1.1} />
                        <rect x={21.5} y={4.5} width={7} height={3} rx={1.2} fill="#334155" />
                        {/* 360-degree dark heating dock base */}
                        <rect x={5} y={44} width={40} height={7} rx={3} fill="#1E293B" stroke="#475569" strokeWidth={1.1} />
                        <circle
                          cx={25}
                          cy={47.5}
                          r={2.2}
                          fill={isSocketLive ? '#EF4444' : '#64748B'}
                          filter={isSocketLive ? 'url(#ledGlowRed)' : undefined}
                        />
                        {/* Rising animated steam wisps */}
                        {isSocketLive && (
                          <path
                            d="M 16 6 Q 18 1, 15 -3 M 28 3 Q 30 -1, 27 -4"
                            fill="none"
                            stroke="#FB923C"
                            strokeWidth={1.7}
                            strokeLinecap="round"
                            className="plugged-glow-pulse"
                          />
                        )}
                      </g>
                    )}

                    {/* Appliance Name & Live Status Pill */}
                    <text
                      x={cardW / 2}
                      y={76}
                      textAnchor="middle"
                      fill={isLight ? '#0F172A' : '#F8FAFC'}
                      fontFamily="Google Sans, system-ui, sans-serif"
                      fontSize={10.5}
                      fontWeight={700}
                    >
                      {locale === 'en' ? app.shortLabelEn : app.shortLabelId}
                    </text>
                    <rect
                      x={10}
                      y={82}
                      width={cardW - 20}
                      height={16}
                      rx={8}
                      fill={
                        shockRisk
                          ? '#DC2626'
                          : isSocketLive
                            ? '#16A34A'
                            : isLight
                              ? '#E2E8F0'
                              : '#334155'
                      }
                    />
                    <text
                      x={cardW / 2}
                      y={93}
                      textAnchor="middle"
                      fill={shockRisk || isSocketLive ? '#FFFFFF' : isLight ? '#475569' : '#CBD5E1'}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={8.5}
                      fontWeight={800}
                    >
                      {shockRisk
                        ? '⚠ NO PE!'
                        : isSocketLive
                          ? `ON · ${app.watts}W`
                          : `OFF · ${app.watts}W`}
                    </text>
                  </g>
                </g>
              )
            })()}

        {kind === 'tor' && (
          <>
            {/* Real-world top 3-phase copper/brass mounting prongs (connect under contactor L1/L2/L3) */}
            {[26, 59, 92].map((px) => (
              <g key={`tor-prong-${px}`}>
                <rect x={px - 5} y={-9} width={10} height={11} rx={2} fill="#D97706" stroke="#92400E" strokeWidth={0.9} />
                <rect x={px - 2.5} y={-7} width={5} height={7} rx={1} fill="#FDE68A" opacity={0.65} />
              </g>
            ))}

            {/* Main dark slate DIN body with crisp beveled edge */}
            <rect
              width={width}
              height={height}
              rx={10}
              fill="url(#supplyBody)"
              stroke={torTripped ? '#EF4444' : isSelected ? '#FACC15' : '#475569'}
              strokeWidth={torTripped || isSelected ? 2.2 : 1.3}
            />
            <rect x={4} y={4} width={width - 8} height={height - 8} rx={7} fill="none" stroke="#64748B" strokeWidth={0.6} opacity={0.45} />

            {/* Top nameplate header */}
            <rect x={9} y={8} width={width - 18} height={19} rx={4} fill="#0F172A" stroke="#334155" strokeWidth={0.8} />
            <text
              x={width / 2}
              y={20.5}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={700}
            >
              {tag}
            </text>

            {/* Calibrated thermal current setting dial (left) */}
            <g transform="translate(34, 55)">
              <rect x={-21} y={-21} width={42} height={42} rx={8} fill="#1E293B" stroke="#475569" strokeWidth={1} />
              {/* Radial scale ticks */}
              {[-130, -90, -50, -10, 30, 70, 110].map((deg) => (
                <line
                  key={`tor-tick-${deg}`}
                  x1={0}
                  y1={-15.5}
                  x2={0}
                  y2={-12.2}
                  stroke={deg >= 70 ? '#EF4444' : '#CBD5E1'}
                  strokeWidth={1.1}
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle r={11.5} fill="#0F172A" stroke="#64748B" strokeWidth={1.1} />
              <line x1={0} y1={0} x2={6} y2={-6.5} stroke="#F59E0B" strokeWidth={2.2} strokeLinecap="round" />
              <circle r={2.2} fill="#FDE68A" />
              <text y={18} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize={5.8} fontWeight={700}>
                2.5–4A
              </text>
            </g>

            {/* Right: Internal Bimetallic Coil/Heater & Live 95–96 NC Contact Bridge */}
            <rect x={60} y={34} width={49} height={42} rx={6} fill="#0F172A" stroke={torTripped ? '#EF4444' : '#334155'} strokeWidth={1} />
            {/* Tiny bimetallic zigzag heater strip */}
            <path
              d="M66 44 L71 41 L71 47 L76 41 L76 47 L81 44"
              fill="none"
              stroke={torTripped ? '#F87171' : '#F59E0B'}
              strokeWidth={1.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x={96} y={47} textAnchor="middle" fill={torTripped ? '#FCA5A5' : '#86EFAC'} fontFamily="JetBrains Mono, monospace" fontSize={6.5} fontWeight={700}>
              {torTripped ? 'TRIP' : 'OK'}
            </text>

            {/* Live NC 95–96 mechanical bridge schematic */}
            <line x1={67} y1={65} x2={76} y2={65} stroke="#CBD5E1" strokeWidth={1.5} />
            <line x1={93} y1={65} x2={102} y2={65} stroke="#CBD5E1" strokeWidth={1.5} />
            <circle cx={76} cy={65} r={1.8} fill="#FDE047" />
            <circle cx={93} cy={65} r={1.8} fill="#FDE047" />
            <line
              x1={76}
              y1={65}
              x2={torTripped ? 91 : 93}
              y2={torTripped ? 56 : 65}
              stroke={torTripped ? '#EF4444' : '#4ADE80'}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <text x={84.5} y={73.5} textAnchor="middle" fill={torTripped ? '#FCA5A5' : '#86EFAC'} fontFamily="JetBrains Mono, monospace" fontSize={6.2} fontWeight={700}>
              95–96 {torTripped ? 'OPEN' : 'NC'}
            </text>

            {/* Interactive TEST TRIP / RESET plunger */}
            <g
              id="btn-tor-trip"
              onClick={(e) => {
                e.stopPropagation()
                onToggleTorTrip?.()
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={12}
                y={84}
                width={width - 24}
                height={26}
                rx={6}
                fill={torTripped ? '#16A34A' : '#DC2626'}
                stroke={torTripped ? '#86EFAC' : '#FCA5A5'}
                strokeWidth={1.2}
                className={torTripped ? 'trip-flash' : undefined}
              />
              <text
                x={width / 2}
                y={100.5}
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9}
                fontWeight={700}
              >
                {torTripped ? '↺ RESET TOR' : '⚡ TEST TRIP'}
              </text>
            </g>

            {/* Recessed bottom terminal bay separating 95–96 NC & 97–98 NO */}
            <rect x={8} y={height - 32} width={width - 16} height={26} rx={4} fill="#0F172A" opacity={0.85} />
            <line x1={width / 2} y1={height - 32} x2={width / 2} y2={height - 6} stroke="#475569" strokeWidth={1.3} />
            {pins.length >= 4 && (
              <>
                <line x1={width * 0.27} y1={height - 32} x2={width * 0.27} y2={height - 6} stroke="#334155" strokeWidth={1} />
                <line x1={width * 0.73} y1={height - 32} x2={width * 0.73} y2={height - 6} stroke="#334155" strokeWidth={1} />
                <text x={width * 0.75} y={79.5} textAnchor="middle" fill={torTripped ? '#FDE047' : '#94A3B8'} fontFamily="JetBrains Mono, monospace" fontSize={5.8} fontWeight={700}>
                  97–98 {torTripped ? 'CLOSED' : 'NO'}
                </text>
              </>
            )}
          </>
        )}

        {kind === 'contactor' && (() => {
          const isThisLatched =
            typeof isThisContactorLatched === 'boolean'
              ? isThisContactorLatched
              : contactorLatched &&
                (id === 'km2'
                  ? motorDirection === 'ccw'
                  : id === 'km1'
                    ? motorDirection !== 'ccw'
                    : true)
          const latchColor = id === 'km2' ? '#7C3AED' : '#16A34A'
          const latchBg = id === 'km2' ? '#F3E8FF' : '#DCFCE7'
          const isFull3Phase = pins.length >= 10
          if (isFull3Phase) {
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
                {/* Top & bottom recessed terminal rail bays with molded phase barriers */}
                <rect x={8} y={5} width={width - 16} height={26} rx={4} fill="#1E293B" opacity={0.92} />
                <rect x={8} y={height - 31} width={width - 16} height={26} rx={4} fill="#1E293B" opacity={0.92} />
                {[42, 80, 118, 156, 194].map((rx) => (
                  <g key={`km-rib-${rx}`}>
                    <line x1={rx} y1={6} x2={rx} y2={30} stroke="#475569" strokeWidth={1.2} />
                    <line x1={rx} y1={height - 30} x2={rx} y2={height - 6} stroke="#475569" strokeWidth={1.2} />
                  </g>
                ))}

                {/* Central Industrial Contactor Nameplate (y=44..120) */}
                <rect x={8} y={44} width={width - 16} height={76} rx={6} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.1} />
                <rect x={12} y={48} width={width - 24} height={15} rx={3.5} fill="#0F172A" />
                {/* Live COIL ON / OFF LED Indicator */}
                <circle
                  cx={20}
                  cy={55.5}
                  r={3.2}
                  fill={isThisLatched ? '#22C55E' : '#475569'}
                  stroke={isThisLatched ? '#86EFAC' : '#334155'}
                  strokeWidth={0.8}
                />
                <text
                  x={width / 2 - 12}
                  y={58.5}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={7.5}
                  fontWeight={700}
                >
                  {tag} · 400V 3Φ · AC-3
                </text>
                {/* Mechanical Armature Plunger Window (physically retracts IN when coil energized) */}
                <rect x={width - 54} y={50.5} width={38} height={10} rx={2.5} fill="#1E293B" stroke="#475569" strokeWidth={0.8} />
                <rect
                  x={isThisLatched ? width - 35 : width - 52}
                  y={52}
                  width={17}
                  height={7}
                  rx={1.8}
                  fill={isThisLatched ? latchColor : '#94A3B8'}
                />
                <text
                  x={isThisLatched ? width - 44 : width - 25}
                  y={57.6}
                  textAnchor="middle"
                  fill={isThisLatched ? '#86EFAC' : '#CBD5E1'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={5.4}
                  fontWeight={800}
                >
                  {isThisLatched ? 'IN' : 'OUT'}
                </text>

                {/* Live 3-Pole Main Power Contacts (aligned under 1/L1, 3/L2, 5/L3) */}
                {[23, 61, 99].map((px, i) => (
                  <g key={`km-pole-${px}`}>
                    <line x1={px} y1={66} x2={px} y2={82} stroke="#475569" strokeWidth={1.5} />
                    <line x1={px} y1={96} x2={px} y2={114} stroke="#475569" strokeWidth={1.5} />
                    <circle cx={px} cy={82} r={1.8} fill="#D97706" />
                    <circle cx={px} cy={96} r={1.8} fill="#D97706" />
                    <line
                      x1={px}
                      y1={96}
                      x2={isThisLatched ? px : px - 6}
                      y2={82}
                      stroke={isThisLatched ? latchColor : '#475569'}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                    />
                    <text
                      x={px}
                      y={74}
                      dx={9}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={5.5}
                      fontWeight={700}
                      fill="#64748B"
                    >
                      {i + 1}
                    </text>
                  </g>
                ))}

                {/* Aux Contacts: 13–14 NO (x=137) & 21–22 NC (x=175) */}
                <g>
                  <line x1={137} y1={66} x2={137} y2={82} stroke="#475569" strokeWidth={1.3} />
                  <line x1={137} y1={96} x2={137} y2={114} stroke="#475569" strokeWidth={1.3} />
                  <circle cx={137} cy={82} r={1.6} fill="#64748B" />
                  <circle cx={137} cy={96} r={1.6} fill="#64748B" />
                  <line
                    x1={137}
                    y1={96}
                    x2={isThisLatched ? 137 : 131}
                    y2={82}
                    stroke={isThisLatched ? '#16A34A' : '#64748B'}
                    strokeWidth={1.9}
                    strokeLinecap="round"
                  />
                  <text x={137} y={118} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={5.4} fontWeight={700} fill={isThisLatched ? '#15803D' : '#64748B'}>
                    NO
                  </text>
                </g>
                <g>
                  <line x1={175} y1={66} x2={175} y2={82} stroke="#475569" strokeWidth={1.3} />
                  <line x1={175} y1={96} x2={175} y2={114} stroke="#475569" strokeWidth={1.3} />
                  <circle cx={175} cy={82} r={1.6} fill="#2563EB" />
                  <circle cx={175} cy={96} r={1.6} fill="#2563EB" />
                  <line
                    x1={175}
                    y1={96}
                    x2={isThisLatched ? 181 : 175}
                    y2={82}
                    stroke={isThisLatched ? '#D97706' : '#2563EB'}
                    strokeWidth={1.9}
                    strokeLinecap="round"
                  />
                  <text x={175} y={118} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={5.4} fontWeight={700} fill={isThisLatched ? '#B45309' : '#1D4ED8'}>
                    NC
                  </text>
                </g>

                {/* Dashed mechanical armature coupling bar linking coil A1–A2 to all poles */}
                <line
                  x1={23}
                  y1={89}
                  x2={199}
                  y2={89}
                  stroke={isThisLatched ? latchColor : '#94A3B8'}
                  strokeWidth={1.1}
                  strokeDasharray="3 2.5"
                />

                {/* Authentic IEC Electromagnet Coil Symbol aligned directly between A1 (top) & A2 (bottom) */}
                <g>
                  <line x1={213} y1={65} x2={213} y2={76} stroke={isThisLatched ? '#D97706' : '#64748B'} strokeWidth={1.4} />
                  <line x1={213} y1={102} x2={213} y2={114} stroke={isThisLatched ? '#D97706' : '#64748B'} strokeWidth={1.4} />
                  <rect
                    x={199}
                    y={76}
                    width={26}
                    height={26}
                    rx={3}
                    fill={isThisLatched ? '#FEF3C7' : '#E2E8F0'}
                    stroke={isThisLatched ? '#D97706' : '#475569'}
                    strokeWidth={1.4}
                    filter={isThisLatched ? 'url(#ledGlowAmber)' : undefined}
                  />
                  {/* Diagonal coil indicator line + label */}
                  <line x1={202} y1={99} x2={222} y2={79} stroke={isThisLatched ? '#B45309' : '#64748B'} strokeWidth={1} opacity={0.55} />
                  <text
                    x={212}
                    y={91.5}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={6.2}
                    fontWeight={800}
                    fill={isThisLatched ? '#92400E' : '#334155'}
                  >
                    COIL
                  </text>
                  <text
                    x={212}
                    y={118}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={5.4}
                    fontWeight={700}
                    fill={isThisLatched ? '#D97706' : '#64748B'}
                  >
                    A1–A2
                  </text>
                </g>

                {/* Status LED Pill inside nameplate */}
                <rect
                  x={16}
                  y={102}
                  width={88}
                  height={13}
                  rx={6.5}
                  fill={isThisLatched ? latchBg : '#E2E8F0'}
                  stroke={isThisLatched ? latchColor : '#94A3B8'}
                  strokeWidth={0.9}
                  filter={isThisLatched ? 'url(#ledGlowGreen)' : undefined}
                />
                <text
                  x={60}
                  y={111}
                  textAnchor="middle"
                  fill={isThisLatched ? latchColor : '#475569'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={6.2}
                  fontWeight={700}
                >
                  {isThisLatched ? '● LATCHED' : '○ OPEN'}
                </text>
              </>
            )
          }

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
              <rect x={10} y={8} width={width - 20} height={22} rx={5} fill="#0F172A" />
              <text
                x={width / 2}
                y={22}
                textAnchor="middle"
                fill="#F8FAFC"
                fontFamily="JetBrains Mono, monospace"
                fontSize={9}
                fontWeight={700}
              >
                {tag} · {standardSpec.voltage}V
              </text>

              {/* Central Schematic: 13–14 NO Contact (left) + Live A1–A2 Coil (right) */}
              <rect x={10} y={38} width={width - 20} height={74} rx={6} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1} />
              {/* 13–14 NO contact bridge */}
              <line x1={38} y1={48} x2={38} y2={62} stroke="#475569" strokeWidth={1.5} />
              <line x1={38} y1={82} x2={38} y2={100} stroke="#475569" strokeWidth={1.5} />
              <circle cx={38} cy={62} r={2} fill="#64748B" />
              <circle cx={38} cy={82} r={2} fill="#64748B" />
              <line
                x1={38}
                y1={82}
                x2={isThisLatched ? 38 : 30}
                y2={62}
                stroke={isThisLatched ? latchColor : '#475569'}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              <text x={38} y={108} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={6.2} fontWeight={700} fill="#475569">
                13–14 NO
              </text>

              {/* Dashed coupling line */}
              <line x1={40} y1={72} x2={82} y2={72} stroke={isThisLatched ? latchColor : '#94A3B8'} strokeWidth={1.1} strokeDasharray="3 2" />

              {/* Coil box directly aligned with A1/A2 */}
              <rect
                x={82}
                y={58}
                width={34}
                height={28}
                rx={4}
                fill={isThisLatched ? '#FEF3C7' : '#E2E8F0'}
                stroke={isThisLatched ? '#D97706' : '#475569'}
                strokeWidth={1.4}
                filter={isThisLatched ? 'url(#ledGlowAmber)' : undefined}
              />
              <text x={99} y={74.5} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={7.2} fontWeight={800} fill={isThisLatched ? '#92400E' : '#334155'}>
                COIL
              </text>
              <text x={99} y={108} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={6.2} fontWeight={700} fill={isThisLatched ? '#D97706' : '#475569'}>
                A1–A2
              </text>

              {/* Recessed bottom terminal bay */}
              <rect x={8} y={height - 32} width={width - 16} height={26} rx={4} fill="#1E293B" opacity={0.9} />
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
            {/* Top ABS bevel & 4 corner mounting screws */}
            <line x1={12} y1={1.5} x2={width - 12} y2={1.5} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={1.3} />
            {[
              [12, 12],
              [width - 12, 12],
              [12, height - 12],
              [width - 12, height - 12],
            ].map(([sx, sy]) => (
              <g key={`${sx}-${sy}`}>
                <circle cx={sx} cy={sy} r={3.2} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.7} />
                <line x1={sx - 1.8} y1={sy - 1.1} x2={sx + 1.8} y2={sy + 1.1} stroke="#475569" strokeWidth={0.8} strokeLinecap="round" />
              </g>
            ))}
            <g
              id="btn-pb-stop"
              onPointerDown={(e) => {
                e.stopPropagation()
                if (onMomentarySwitch) {
                  onMomentarySwitch(id, true)
                } else {
                  onToggleSwitch(id)
                }
              }}
              onPointerUp={(e) => {
                e.stopPropagation()
                onMomentarySwitch?.(id, false)
              }}
              onPointerLeave={(e) => {
                e.stopPropagation()
                onMomentarySwitch?.(id, false)
              }}
              onPointerCancel={(e) => {
                e.stopPropagation()
                onMomentarySwitch?.(id, false)
              }}
              onClick={(e) => e.stopPropagation()}
              style={{ cursor: 'pointer' }}
            >
              {/* Metallic chrome outer bezel collar */}
              <circle cx={width / 2} cy={78} r={31} fill="#94A3B8" stroke="#475569" strokeWidth={1.8} />
              <circle cx={width / 2} cy={78} r={27} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth={1.2} />
              <circle cx={width / 2} cy={78} r={24} fill="#1E293B" />
              <circle
                cx={width / 2}
                cy={switchStates[id] ? 80 : 78}
                r={switchStates[id] ? 20.5 : 22}
                fill={switchStates[id] ? '#991B1B' : '#DC2626'}
                stroke="#FCA5A5"
                strokeWidth={1.6}
                filter={switchStates[id] ? 'url(#ledGlowRed)' : undefined}
              />
              <ellipse
                cx={width / 2}
                cy={switchStates[id] ? 70 : 68}
                rx={11}
                ry={3.2}
                fill="rgba(255,255,255,0.22)"
                pointerEvents="none"
              />
              <text
                x={width / 2}
                y={switchStates[id] ? 84 : 82}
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
                {switchStates[id] ? 'NC · OPEN' : 'S0 · NC'}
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
              {/* Top ABS bevel & 4 corner mounting screws */}
              <line x1={12} y1={1.5} x2={width - 12} y2={1.5} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={1.3} />
              {[
                [12, 12],
                [width - 12, 12],
                [12, height - 12],
                [width - 12, height - 12],
              ].map(([sx, sy]) => (
                <g key={`${sx}-${sy}`}>
                  <circle cx={sx} cy={sy} r={3.2} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.7} />
                  <line x1={sx - 1.8} y1={sy - 1.1} x2={sx + 1.8} y2={sy + 1.1} stroke="#475569" strokeWidth={0.8} strokeLinecap="round" />
                </g>
              ))}
              <g
                id={`btn-${id}`}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  if (onMomentarySwitch) {
                    onMomentarySwitch(id, true)
                  } else {
                    onToggleSwitch(id)
                  }
                }}
                onPointerUp={(e) => {
                  e.stopPropagation()
                  onMomentarySwitch?.(id, false)
                }}
                onPointerLeave={(e) => {
                  e.stopPropagation()
                  onMomentarySwitch?.(id, false)
                }}
                onPointerCancel={(e) => {
                  e.stopPropagation()
                  onMomentarySwitch?.(id, false)
                }}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'pointer' }}
              >
                {/* Metallic chrome outer bezel collar */}
                <circle cx={width / 2} cy={78} r={31} fill="#94A3B8" stroke="#475569" strokeWidth={1.8} />
                <circle cx={width / 2} cy={78} r={27} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth={1.2} />
                <circle cx={width / 2} cy={78} r={24} fill="#1E293B" />
                <circle
                  cx={width / 2}
                  cy={switchStates[id] ? 80 : 78}
                  r={switchStates[id] ? 20.5 : 22}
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
                  filter={switchStates[id] ? 'url(#ledGlowGreen)' : undefined}
                />
                <ellipse
                  cx={width / 2}
                  cy={switchStates[id] ? 70 : 68}
                  rx={11}
                  ry={3.2}
                  fill="rgba(255,255,255,0.22)"
                  pointerEvents="none"
                />
                <text
                  x={width / 2}
                  y={switchStates[id] ? 84 : 82}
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
                  {switchStates[id] ? 'NO · HELD' : `${tag}`}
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
              fill="url(#castIronMotor)"
              stroke={
                motorRunning
                  ? '#22C55E'
                  : torTripped
                    ? '#EF4444'
                    : motorPhaseLoss
                      ? '#F59E0B'
                      : isSelected
                        ? '#FACC15'
                        : '#475569'
              }
              strokeWidth={
                motorRunning || torTripped || motorPhaseLoss || isSelected ? 2.2 : 1.4
              }
            />
            {/* Cast-iron top metallic lip highlight */}
            <line x1={14} y1={1.8} x2={width - 14} y2={1.8} stroke="#94A3B8" strokeOpacity={0.35} strokeWidth={1.3} />
            {/* Recessed top terminal junction box bar */}
            <rect x={14} y={6} width={width - 28} height={24} rx={4} fill="#0F172A" stroke="#334155" strokeWidth={0.9} />
            {/* Sculpted cooling fins on motor housing (left & right flanks) */}
            {[50, 62, 74, 86, 98, 110].map((fy) => (
              <g key={fy}>
                <line x1={12} y1={fy} x2={44} y2={fy} stroke="#0F172A" strokeWidth={3.2} strokeLinecap="round" />
                <line x1={12} y1={fy - 1} x2={44} y2={fy - 1} stroke="#475569" strokeWidth={1.3} strokeLinecap="round" />
                <line x1={12} y1={fy + 1.2} x2={44} y2={fy + 1.2} stroke="#020617" strokeOpacity={0.6} strokeWidth={0.9} />
              </g>
            ))}

            {/* Spinning 2.5D Motor Fan Rotor with subtle motion-blur ring */}
            <circle
              cx={width / 2}
              cy={84}
              r={36}
              fill="#0B1120"
              stroke={motorRunning ? '#22C55E' : motorPhaseLoss ? '#F59E0B' : '#475569'}
              strokeWidth={2.2}
              filter={motorRunning ? 'url(#ledGlowGreen)' : undefined}
            />
            {motorRunning && (
              <circle
                cx={width / 2}
                cy={84}
                r={27}
                fill="none"
                stroke={motorDirection === 'ccw' ? '#A855F7' : '#38BDF8'}
                strokeOpacity={0.35}
                strokeWidth={5.5}
                strokeDasharray="14 10"
              />
            )}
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
                <rect
                  x={-4}
                  y={-26}
                  width={8}
                  height={52}
                  rx={3}
                  fill={
                    motorRunning
                      ? motorDirection === 'ccw'
                        ? '#A855F7'
                        : '#38BDF8'
                      : motorPhaseLoss
                        ? '#F59E0B'
                        : '#64748B'
                  }
                />
                <rect
                  x={-26}
                  y={-4}
                  width={52}
                  height={8}
                  rx={3}
                  fill={
                    motorRunning
                      ? motorDirection === 'ccw'
                        ? '#A855F7'
                        : '#38BDF8'
                      : motorPhaseLoss
                        ? '#F59E0B'
                        : '#64748B'
                  }
                />
                <circle r={8.5} fill="#E2E8F0" stroke="#334155" strokeWidth={1.5} />
                <circle r={3} fill="#475569" />
              </g>
            </g>

            {/* Pilot Indicator Lamps: RUN (Green) & TRIP / PHASE FAULT (Red/Amber) with soft LED halo */}
            <circle
              cx={width - 22}
              cy={64}
              r={6.2}
              fill={motorRunning ? '#22C55E' : '#1E293B'}
              stroke={motorRunning ? '#BBF7D0' : '#64748B'}
              strokeWidth={1.2}
              filter={motorRunning ? 'url(#ledGlowGreen)' : undefined}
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
              r={6.2}
              fill={torTripped ? '#EF4444' : motorPhaseLoss ? '#F59E0B' : '#1E293B'}
              stroke={torTripped ? '#FECACA' : motorPhaseLoss ? '#FDE68A' : '#64748B'}
              strokeWidth={1.2}
              filter={torTripped ? 'url(#ledGlowRed)' : motorPhaseLoss ? 'url(#ledGlowAmber)' : undefined}
              className={torTripped || motorPhaseLoss ? 'trip-flash' : undefined}
            />
            <text
              x={width - 22}
              y={111}
              textAnchor="middle"
              fill={torTripped ? '#FCA5A5' : motorPhaseLoss ? '#FDE68A' : '#64748B'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={7.5}
              fontWeight={700}
            >
              {motorPhaseLoss ? '1Φ!' : 'TRIP'}
            </text>

            <text
              x={width / 2}
              y={138}
              textAnchor="middle"
              fill={
                motorRunning
                  ? '#86EFAC'
                  : motorPhaseLoss
                    ? '#FCD34D'
                    : torTripped
                      ? '#FCA5A5'
                      : '#CBD5E1'
              }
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
                  : motorPhaseLoss
                    ? '⚠ 1Φ LOSS · STALL'
                    : 'M1 · 400V 3Φ'}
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
      </g>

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
        const isDensePins = pins.length >= 10
        const badgeW = isDensePins
          ? Math.max(22, Math.min(38, Math.ceil(pin.label.length * 5.8 + 6)))
          : Math.max(26, Math.min(50, Math.ceil(pin.label.length * 7.2 + 10)))
        const labelX = isMcb
          ? pin.id === 'PE'
            ? 26
            : -(badgeW / 2 + 12)
          : 0
        const labelY = isMcb ? 4 : isTopPin ? 23 : -14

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

            {/* Outer colored collar with recessed socket rim */}
            <circle
              r={8.6}
              fill={isLight ? '#1E293B' : '#0F172A'}
              stroke={isPending ? '#F59E0B' : ringColor}
              strokeWidth={2}
            />
            <circle
              r={6.4}
              fill="none"
              stroke="rgba(0, 0, 0, 0.45)"
              strokeWidth={1.1}
            />

            {/* Metallic brass slotted Phillips screw head */}
            <circle r={5.4} fill="url(#brassScrew)" stroke="#713F12" strokeWidth={0.55} />
            <line
              x1={-3.4}
              y1={-1.8}
              x2={3.4}
              y2={1.8}
              stroke="#5C320D"
              strokeWidth={1.15}
              strokeLinecap="round"
            />
            <line
              x1={-1.8}
              y1={3.4}
              x2={1.8}
              y2={-3.4}
              stroke="#5C320D"
              strokeWidth={1.15}
              strokeLinecap="round"
            />
            <circle cx={-1.6} cy={-1.8} r={0.95} fill="rgba(255, 255, 255, 0.55)" pointerEvents="none" />

            {/* High-contrast inward pin label badge */}
            <rect
              x={labelX - badgeW / 2}
              y={labelY - 12}
              width={badgeW}
              height={16}
              rx={4}
              fill={isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(11, 14, 19, 0.94)'}
              stroke={isLight ? '#94A3B8' : '#475569'}
              strokeWidth={0.9}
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
                    : '#F8FAFC'
              }
              fontFamily="JetBrains Mono, monospace"
              fontSize={isDensePins ? 8.5 : 11}
              fontWeight={800}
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
            fill="rgba(37, 99, 235, 0.08)"
            stroke="#2563EB"
            strokeWidth={1.8}
            strokeDasharray="6 4"
            pointerEvents="all"
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              if (onStartDrag) {
                e.stopPropagation()
                onStartDrag(id, e)
              }
            }}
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

      {/* Component caption placed cleanly away from 3D front walls and top jumper bus wires */}
      <text
        x={width / 2 + (y < 200 ? proj.liftX : 0)}
        y={
          y < 200
            ? proj.liftY -
              (kind === 'mcb-3p' || (kind === 'contactor' && pins.length >= 10)
                ? 30
                : kind === 'mcb' || kind === 'rcbo'
                  ? 22
                  : 16)
            : height + 24
        }
        textAnchor="middle"
        fill={isLight ? '#1E293B' : '#E2E8F0'}
        fontSize={13.5}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  )
})
