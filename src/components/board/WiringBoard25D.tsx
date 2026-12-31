import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  Award,
  BookMarked,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  Flame,
  Gauge,
  GitBranch,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  Lock,
  Maximize2,
  Moon,
  MoreHorizontal,
  Move,
  PackageCheck,
  Paintbrush,
  Pencil,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  SearchCode,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Undo2,
  Unlock,
  Wand2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { ChunkErrorBoundary } from '../common/ChunkErrorBoundary'
import { LiveFocusPill } from './LiveFocusPill'
import {
  createFaultFinderScenario,
  type FaultMission,
} from '../../utils/faultFinder'

const BomEstimatorModal = lazy(() =>
  import('./BomEstimatorModal').then((m) => ({
    default: m.BomEstimatorModal,
  })),
)
import {
  BEGINNER_SCENARIOS,
  type BeginnerScenario,
} from '../../data/beginnerScenarios'
import { THREE_PHASE_SCENARIOS } from '../../data/threePhaseScenarios'
import {
  getDefaultWattsForKind,
  getWattageOptionsForKind,
  LIGHTING_HARDWARE_CATALOG,
  swapComponentWithCatalog,
} from '../../data/lightingCatalog'
import {
  LIGHTING_LAYOUTS,
  type SpawnableComponentKind,
} from '../../data/lightingExercises'
import {
  MARKET_WIRE_COLORS,
  REGIONAL_STANDARDS,
} from '../../data/regionalStandards'
import {
  PLUG_APPLIANCES,
  type PlugApplianceId,
} from '../../data/plugAppliances'
import { checkBoardContinuity } from '../../engine/circuitSolver'
import { EXERCISES, TRANSLATIONS } from '../../i18n/translations'
import { useLabStore } from '../../store/useLabStore'
import type {
  BoardComponentDef,
  CircuitLoadoutJson,
  ExerciseId,
  SimulationResult,
  WireConnection,
  SpliceCover,
  SpliceType,
  TdosStyle,
  WirePoint,
  WireType,
} from '../../types/circuit'
import {
  formatExamTimer,
  getExamBriefingText,
  pickExamFaultPreset,
} from '../../utils/examChallenge'
import {
  getPinLiftOffset,
  type View3DState,
} from '../../utils/extrude3d'
import {
  computeScenarioGhostWire,
  type GhostWireHint,
} from '../../utils/ghostHint'
import { describePinRole, getNextGuidedStep } from '../../utils/guidedHint'
import { getHardwareStudioPreview } from '../../utils/hardwareStudioAssets'
import {
  computeSmartSnap,
  type SmartSnapResult,
} from '../../utils/smartSnap'
import {
  playContactorClack,
  playShortCircuitZap,
  playTestpenBeep,
} from '../../utils/soundFx'
import { getTestpenCursorCss } from '../../utils/testpenCursor'
import {
  buildWirePath,
  classifyWireGauge,
  getPinCoords,
  WIRE_GAUGE_METRICS,
  type PanelDuctRoutingConfig,
  type Row1Box,
} from '../../utils/wireRouting'
import { Component25D } from './Component25D'
import { SpliceCardIconSvg } from './SpliceVisualSvg'
import type { GuidebookTab } from './LightingGuidebookModal'

const BlueprintImportModal = lazy(() =>
  import('./BlueprintImportModal').then((m) => ({
    default: m.BlueprintImportModal,
  })),
)
const loadHardwarePickerModal = () =>
  import('./HardwarePickerModal').then((m) => ({
    default: m.HardwarePickerModal,
  }))
const HardwarePickerModal = lazy(loadHardwarePickerModal)
const LightingGuidebookModal = lazy(() =>
  import('./LightingGuidebookModal').then((m) => ({
    default: m.LightingGuidebookModal,
  })),
)
const ThreePhaseGuideModal = lazy(() =>
  import('./ThreePhaseGuideModal').then((m) => ({
    default: m.ThreePhaseGuideModal,
  })),
)
const IecSchematicModal = lazy(() =>
  import('./IecSchematicModal').then((m) => ({
    default: m.IecSchematicModal,
  })),
)

const WIRE_COLORS: Record<WireType, string> = {
  L1: '#C81E1E',
  L2: '#92400E',
  L3: '#1E293B',
  N: '#1D6FA5',
  PE: '#1F8A4C',
}

function darkenWireHex(hex: string, factor = 0.72): string {
  const clean = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#0F172A'
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * factor)
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * factor)
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * factor)
  return `rgb(${r}, ${g}, ${b})`
}

interface TestedPinState {
  exerciseId: string
  componentId: string
  pinId: string
  x: number
  y: number
  isLive: boolean
}

interface ProbePin {
  exerciseId: string
  componentId: string
  pinId: string
  x: number
  y: number
}

interface WiringBoard25DProps {
  sim: SimulationResult
  onOpenMentor?: () => void
  bottomDock?: ReactNode
}

export function WiringBoard25D({ sim, onOpenMentor, bottomDock }: WiringBoard25DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const studioZoomBtnRef = useRef<HTMLButtonElement | null>(null)
  const prevTrippedRef = useRef(false)
  const prevLatchedRef = useRef(false)
  const prevElcbRef = useRef(false)
  const toastTimerRef = useRef<number | null>(null)
  const zoomHoldDelayRef = useRef<number | null>(null)
  const zoomHoldTimerRef = useRef<number | null>(null)
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(
    null,
  )
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null)
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null)
  const [roomNightMode, setRoomNightMode] = useState(false)
  const [learnMenuOpen, setLearnMenuOpen] = useState(false)
  const [view3dMode, setView3dMode] = useState(false)
  const [tiltDeg, setTiltDeg] = useState(20)
  const [yawDeg, setYawDeg] = useState(0)
  const [orbitDragMode, setOrbitDragMode] = useState(false)
  const [orbiting, setOrbiting] = useState<{
    startClientX: number
    startClientY: number
    startTilt: number
    startYaw: number
  } | null>(null)
  const view3dState: View3DState = {
    enabled: view3dMode,
    tiltDeg,
    yawDeg,
  }
  const [toast, setToast] = useState<{
    id: number
    text: string
    tone: 'info' | 'success' | 'danger'
  } | null>(null)
  const [testedPin, setTestedPin] = useState<TestedPinState | null>(null)
  const [redProbe, setRedProbe] = useState<ProbePin | null>(null)
  const [blackProbe, setBlackProbe] = useState<ProbePin | null>(null)
  const [showStudioZoom, setShowStudioZoom] = useState(false)
  const [studioZoomPos, setStudioZoomPos] = useState<{ top: number; left: number } | null>(null)
  const [brokenStudioCompId, setBrokenStudioCompId] = useState<string | null>(null)
  const [boardZoomed] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 640 ? 1.32 : 1,
  )
  const [zoomLocked, setZoomLocked] = useState(false)
  const zoomRailRef = useRef<HTMLElement | null>(null)
  const lastZoomLockToastRef = useRef(0)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [panning, setPanning] = useState<{
    startClientX: number
    startClientY: number
    startPanX: number
    startPanY: number
  } | null>(null)
  const [examElapsed, setExamElapsed] = useState(0)
  const [showExamHint, setShowExamHint] = useState(false)
  const [pickerMode, setPickerMode] = useState<'add' | 'swap' | null>(null)
  const [hoveredPin, setHoveredPin] = useState<{
    componentId: string
    pinId: string
  } | null>(null)
  const [dragging, setDragging] = useState<{
    id: string
    offsetX: number
    offsetY: number
  } | null>(null)
  const [activeSnap, setActiveSnap] = useState<SmartSnapResult | null>(null)

  const {
    locale,
    theme,
    regionalStandard,
    skillTier,
    snapRulerEnabled,
    activeModule,
    activeExercise,
    selectedWireType,
    wireColorOverrides,
    wireRoutingStyle,
    paintMode,
    testpenMode,
    multimeterMode,
    editLayoutMode,
    guidedMode,
    examMode,
    examAttempt,
    examStartedAt,
    examPassedSeconds,
    soundEnabled,
    mcbClosed,
    mcbStates,
    latchedContactorIds,
    dimmerLevels,
    impulseStates,
    torTripped,
    ldrNightMode,
    wires,
    positionOverrides,
    customComponents,
    componentSwaps,
    wattageOverrides,
    socketAppliances,
    blownFuseIds,
    extraRails,
    setExtraRails,
    replaceFuse,
    historyPast,
    historyFuture,
    completedExercises,
    boardOrientation,
    orientationLocked,
    activeScenarioId,
    completedScenarioIds,
    pendingPin,
    pendingWaypoints,
    switchStates,
    selectedComponentId,
    highlightedPins,
    setSelectedWireType,
    setSocketAppliance,
    togglePaintMode,
    toggleTestpenMode,
    toggleMultimeterMode,
    toggleEditLayoutMode,
    toggleSnapRuler,
    toggleBoardOrientation,
    toggleOrientationLock,
    setActiveScenario,
    markScenarioCompleted,
    toggleGuidedMode,
    startExamMode,
    exitExamMode,
    completeExam,
    undo,
    redo,
    handlePinClick,
    addPendingWaypoint,
    cancelPendingPin,
    removeWire,
    spliceWire,
    updateSpliceConfig,
    startBranchFromSplice,
    removeSpliceNode,
    updateTdosConfig,
    recolorWire,
    moveComponent,
    addCustomComponent,
    addCatalogComponent,
    swapComponent,
    setComponentWatts,
    labelOverrides,
    setComponentLabel,
    autoTidyWires,
    removeCustomComponent,
    resetLayout,
    toggleMcb,
    toggleMcbById,
    toggleTorTrip,
    toggleElcbTrip,
    toggleLdrNightMode,
    toggleImpulseRelay,
    toggleSwitch,
    setMomentarySwitch,
    cycleDimmer,
    selectComponent,
    setActiveExercise,
    loadPreset,
    loadCustomLoadout,
    clearWires,
  } = useLabStore()

  const updateExtraRails = (delta: number) => {
    setExtraRails(extraRails + delta)
  }

  const [lastWireClickPos, setLastWireClickPos] = useState<WirePoint | null>(null)
  const [renamingCompId, setRenamingCompId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [academyOpen, setAcademyOpen] = useState(false)
  const [blueprintOpen, setBlueprintOpen] = useState(false)
  const [guidebookOpen, setGuidebookOpen] = useState(false)
  const [schematicOpen, setSchematicOpen] = useState(false)
  const [bomOpen, setBomOpen] = useState(false)
  const [faultMission, setFaultMission] = useState<FaultMission | null>(null)
  const [faultHintOpen, setFaultHintOpen] = useState(false)
  const [guidebookTab, setGuidebookTab] = useState<GuidebookTab>('roadmap')
  const [scenarioHintOpen, setScenarioHintOpen] = useState(false)
  const [dismissedDiagSig, setDismissedDiagSig] = useState<string | null>(null)
  const hudMoreBtnRef = useRef<HTMLButtonElement | null>(null)
  const hudMoreMenuRef = useRef<HTMLDivElement | null>(null)
  const [hudMoreOpen, setHudMoreOpen] = useState(false)

  const handleStartFaultFinder = () => {
    const correctWires = layout.presets?.correct ?? []
    if (correctWires.length === 0) return
    const { mission, wires: faulted } = createFaultFinderScenario(correctWires)
    loadCustomLoadout(activeExercise, activeModule, faulted, true)
    setFaultMission(mission)
    setFaultHintOpen(false)
    pushToast(
      locale === 'en'
        ? '🔍 Fault Finder started! Probe with Testpen/AVO and fix the hidden issue.'
        : '🔍 Mode Cari Kerusakan aktif! Cek pakai Tespen/AVO lalu perbaiki masalahnya.',
      'info',
    )
  }

  const openGuidebook = (tab: GuidebookTab = 'roadmap') => {
    setGuidebookTab(tab)
    setGuidebookOpen(true)
  }

  const handleStartBeginnerScenario = (scenario: BeginnerScenario) => {
    const loadout = scenario.buildLoadout()
    loadCustomLoadout(
      loadout.exerciseId,
      'lighting',
      loadout.wires,
      false,
      loadout.positionOverrides ?? {},
      loadout.customComponents ?? [],
    )
    setActiveScenario(scenario.id)
    setScenarioHintOpen(false)
    setDismissedDiagSig(null)
    if (useLabStore.getState().guidedMode) {
      toggleGuidedMode()
    }
    pushToast(
      locale === 'en'
        ? `📋 Exercise #${scenario.number} loaded — wire safely, then press Start Simulation!`
        : `📋 Soal #${scenario.number} dimuat — rakit kabel sesuai logika dasar lalu klik Mulai Simulasi!`,
      'info',
    )
  }

  const handleRotateBoard = () => {
    if (orientationLocked) {
      pushToast(
        locale === 'en'
          ? '🔒 Board orientation is locked — unlock first to rotate.'
          : '🔒 Orientasi papan sedang dikunci — klik ikon gembok untuk membuka kunci.',
        'info',
      )
      return
    }
    const ok = toggleBoardOrientation()
    if (ok) {
      const nextHorizontal = boardOrientation !== 'horizontal'
      pushToast(
        nextHorizontal
          ? locale === 'en'
            ? '🔄 Horizontal Board View (90°) active — wider panel layout!'
            : '🔄 Orientasi Horizontal (90°) aktif — papan lebih luas & lega!'
          : locale === 'en'
            ? '🔄 Standard Board Orientation (0°) restored.'
            : '🔄 Orientasi Papan Standar (0°) dikembalikan.',
        'info',
      )
    }
  }

  const handleToggleOrientationLock = () => {
    const nextLocked = !orientationLocked
    toggleOrientationLock()
    pushToast(
      nextLocked
        ? locale === 'en'
          ? '🔒 Orientation Locked — board angle & rotation fixed while wiring.'
          : '🔒 Orientasi Dikunci — posisi & sudut papan tidak berubah saat merakit kabel.'
        : locale === 'en'
          ? '🔓 Orientation Unlocked — you can rotate the board freely.'
          : '🔓 Kunci Orientasi Dibuka — papan dapat diputar kembali.',
      'info',
    )
  }

  useEffect(() => {
    const menuEl = hudMoreMenuRef.current
    if (!menuEl) return
    const onToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string }
      const isOpen = toggleEvent.newState === 'open'
      setHudMoreOpen(isOpen)
      if (!isOpen) return

      const supportsAnchor =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('position-area', 'block-end')

      if (!supportsAnchor && hudMoreBtnRef.current) {
        const rect = hudMoreBtnRef.current.getBoundingClientRect()
        menuEl.style.position = 'fixed'
        menuEl.style.top = `${Math.min(window.innerHeight - 240, rect.bottom + 6)}px`
        menuEl.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`
        menuEl.style.left = 'auto'
        menuEl.style.bottom = 'auto'
      } else {
        menuEl.style.top = ''
        menuEl.style.left = ''
        menuEl.style.right = ''
        menuEl.style.bottom = ''
      }
    }
    menuEl.addEventListener('toggle', onToggle)
    return () => menuEl.removeEventListener('toggle', onToggle)
  }, [])

  const handleApplyBlueprint = (
    loadout: CircuitLoadoutJson,
    summaryLabel: string,
  ) => {
    const meta = EXERCISES.find((ex) => ex.id === loadout.exerciseId)
    loadCustomLoadout(
      loadout.exerciseId,
      meta?.moduleId ?? 'lighting',
      loadout.wires,
      loadout.mcbClosed,
      loadout.positionOverrides ?? {},
      loadout.customComponents ?? [],
    )
    if (useLabStore.getState().guidedMode) {
      toggleGuidedMode()
    }
    pushToast(summaryLabel, 'success')
  }

  const handleStartThreePhaseTutorial = (
    exerciseId: ExerciseId,
    loadDemo: boolean,
  ) => {
    setActiveExercise(exerciseId, 'motor3p')
    if (loadDemo) {
      loadPreset('correct')
      if (useLabStore.getState().guidedMode) {
        toggleGuidedMode()
      }
      pushToast(
        locale === 'en'
          ? '▶ Live 3-Phase Demo loaded! Inspect wire flow, AVO 400V L–L, or press START.'
          : '▶ Demo 3-Phase dimuat! Amati aliran arus, ukur 400V L–L pakai AVO, atau tekan START.',
        'info',
      )
    } else {
      clearWires()
      if (!useLabStore.getState().guidedMode) {
        toggleGuidedMode()
      }
      pushToast(
        locale === 'en'
          ? '📘 Guided 3-Phase Tutorial active — follow the highlighted pins step by step!'
          : '📘 Tutorial 3-Phase Interaktif aktif — ikuti sorotan pin langkah demi langkah!',
        'success',
      )
    }
    setAcademyOpen(false)
  }

  // Automatically hide Testpen & AVO probe readouts whenever mode turns off or exercise switches
  const activeTestedPin =
    testpenMode && testedPin?.exerciseId === activeExercise ? testedPin : null
  const activeRedProbe =
    multimeterMode && redProbe?.exerciseId === activeExercise ? redProbe : null
  const activeBlackProbe =
    multimeterMode && blackProbe?.exerciseId === activeExercise
      ? blackProbe
      : null
  const visibleSnap = editLayoutMode && activeSnap ? activeSnap : null

  useEffect(() => {
    if (!examMode || !examStartedAt || examPassedSeconds !== null) return
    const tick = () => {
      setExamElapsed(Math.max(0, Math.floor((Date.now() - examStartedAt) / 1000)))
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [examMode, examStartedAt, examPassedSeconds])

  useEffect(() => {
    if (examMode && examStartedAt && examPassedSeconds === null && sim.isSafePass) {
      const secs = Math.max(1, Math.floor((Date.now() - examStartedAt) / 1000))
      completeExam(secs)
    }
  }, [examMode, examStartedAt, examPassedSeconds, sim.isSafePass, completeExam])

  const isLight = theme === 'light'
  const t = TRANSLATIONS[locale]
  const layout = LIGHTING_LAYOUTS[activeExercise]
  const standardSpec = REGIONAL_STANDARDS[regionalStandard]

  const [boardZoneOverride, setBoardZoneOverride] = useState<'auto' | 'lighting' | 'panel3p'>('auto')
  const [ductMode, setDuctMode] = useState<'off' | 'open' | 'cover'>('open')
  const [panelSize, setPanelSize] = useState<'400x600' | '600x800' | '800x1000'>('600x800')
  const [activeDoorSlotIdx, setActiveDoorSlotIdx] = useState<number | null>(null)

  const isFullCustomBoard = customComponents.some(
    (c) => c.kind === 'supply' || c.kind === 'supply-3p',
  )
  const rawEffectiveComponents: BoardComponentDef[] = (
    isFullCustomBoard
      ? customComponents.map((c) => {
          const w = wattageOverrides[c.id]
          return w !== undefined ? { ...c, watts: w } : c
        })
      : [
          ...layout.components.map((c) => {
            const swapId = componentSwaps[c.id]
            const swapped = swapId ? (swapComponentWithCatalog(c, swapId) ?? c) : c
            const w = wattageOverrides[c.id]
            return w !== undefined ? { ...swapped, watts: w } : swapped
          }),
          ...customComponents,
        ]
  )
  const autoIs3Phase =
    activeExercise.startsWith('3phase-') ||
    rawEffectiveComponents.some(
      (c) =>
        c.kind === 'supply-3p' ||
        c.kind === 'mcb-3p' ||
        c.kind === 'contactor' ||
        c.kind === 'tor' ||
        c.kind === 'motor3p' ||
        c.kind === 'busbar-3p' ||
        c.kind === 'pfr-3p' ||
        c.kind === 'panel-meter-3p' ||
        c.kind === 'pilot-rst' ||
        c.kind === 'pilot-lamp' ||
        c.kind === 'buzzer-panel' ||
        c.kind === 'estop' ||
        c.kind === 'selector-moa',
    )
  const isPanel3P =
    boardZoneOverride === 'panel3p' ||
    (boardZoneOverride === 'auto' && autoIs3Phase)

  // Real industrial PHB panels mount pushbuttons, E-Stop, pilot lamps, selectors & panel meters
  // directly into modular punch-out slots on the wide parallelogram steel door (not on DIN rails).
  const DOOR_MOUNT_KINDS = new Set([
    'pb-stop',
    'pb-start',
    'estop',
    'pilot-rst',
    'pilot-lamp',
    'selector-moa',
    'panel-meter-3p',
    'buzzer-panel',
  ])
  // 8 modular punch-out door slots (2 columns x 4 rows — sheared flush with the parallelogram door via skewY(-5.12))
  const DOOR_SLOTS = [
    { idx: 0, cx: -148, cy: 132, col: 1, row: 0 },
    { idx: 1, cx: -314, cy: 132, col: 0, row: 0 },
    { idx: 2, cx: -148, cy: 274, col: 1, row: 1 },
    { idx: 3, cx: -314, cy: 274, col: 0, row: 1 },
    { idx: 4, cx: -148, cy: 416, col: 1, row: 2 },
    { idx: 5, cx: -314, cy: 416, col: 0, row: 2 },
    { idx: 6, cx: -148, cy: 558, col: 1, row: 3 },
    { idx: 7, cx: -314, cy: 558, col: 0, row: 3 },
  ] as const

  const autoDoorCandidates = isPanel3P
    ? rawEffectiveComponents.filter(
        (c) => DOOR_MOUNT_KINDS.has(c.kind) && !positionOverrides[c.id] && c.x >= 0,
      )
    : []

  const effectiveComponents: BoardComponentDef[] = rawEffectiveComponents.map((c) => {
    const pos = positionOverrides[c.id]
    const customLabel = labelOverrides[c.id]

    // Auto-mount unpositioned door controls into the wide parallelogram door slots
    let autoDoorPos: { x: number; y: number } | undefined
    if (isPanel3P && !pos && DOOR_MOUNT_KINDS.has(c.kind) && c.x >= 0) {
      const doorIdx = autoDoorCandidates.findIndex((dc) => dc.id === c.id)
      const slot = DOOR_SLOTS[doorIdx % DOOR_SLOTS.length]
      if (doorIdx >= 0 && slot) {
        autoDoorPos = {
          x: Math.round(slot.cx - c.width / 2),
          y: Math.round(slot.cy - c.height / 2),
        }
      }
    }

    const finalX = pos ? pos.x : autoDoorPos ? autoDoorPos.x : c.x
    const finalY = pos ? pos.y : autoDoorPos ? autoDoorPos.y : c.y
    if (finalX === c.x && finalY === c.y && !customLabel) return c
    return {
      ...c,
      x: finalX,
      y: finalY,
      ...(customLabel ? { labelEn: customLabel, labelId: customLabel } : {}),
    }
  })

  // Track which of the 8 door slots are occupied by a component
  const occupiedDoorSlotIndices = new Set<number>()
  if (isPanel3P) {
    for (const c of effectiveComponents) {
      if (c.x < 0) {
        const compCx = c.x + c.width / 2
        const compCy = c.y + c.height / 2
        for (const slot of DOOR_SLOTS) {
          if (Math.hypot(compCx - slot.cx, compCy - slot.cy) < 76) {
            occupiedDoorSlotIndices.add(slot.idx)
          }
        }
      }
    }
  }

  const selectedComp = effectiveComponents.find((c) => c.id === selectedComponentId)
  const nonSwappableKinds = new Set([
    'supply',
    'supply-3p',
    'mcb-3p',
    'tor',
    'pb-stop',
    'pb-start',
    'contactor',
    'motor3p',
  ])
  const canSwapSelected = Boolean(
    selectedComp && !nonSwappableKinds.has(selectedComp.kind),
  )
  const selectedWattOptions = selectedComp
    ? getWattageOptionsForKind(selectedComp.kind)
    : []

  const customCompIds = new Set(
    customComponents
      .filter((c) => c.kind !== 'supply' && c.kind !== 'supply-3p')
      .map((c) => c.id),
  )

  const guidedStep = guidedMode
    ? getNextGuidedStep(effectiveComponents, wires, layout.presets.correct)
    : null
  const guidedPins =
    guidedStep && guidedStep.fromPinKey && guidedStep.toPinKey
      ? [guidedStep.fromPinKey, guidedStep.toPinKey]
      : []
  const guidedFromCoords =
    guidedStep?.nextWire
      ? getPinCoords(
          effectiveComponents,
          guidedStep.nextWire.fromComponentId,
          guidedStep.nextWire.fromPinId,
          view3dState,
        )
      : null
  const guidedToCoords =
    guidedStep?.nextWire
      ? getPinCoords(
          effectiveComponents,
          guidedStep.nextWire.toComponentId,
          guidedStep.nextWire.toPinId,
          view3dState,
        )
      : null

  const selectedWire = wires.find((w) => w.id === selectedWireId) ?? null

  const formatWireLabel = (wire: WireConnection): string => {
    const c1 = effectiveComponents.find((c) => c.id === wire.fromComponentId)
    const c2 = effectiveComponents.find((c) => c.id === wire.toComponentId)
    const p1 = c1?.pins.find((p) => p.id === wire.fromPinId)
    const p2 = c2?.pins.find((p) => p.id === wire.toPinId)
    const left = c1 ? `${c1.tag}·${p1?.label ?? wire.fromPinId}` : wire.fromPinId
    const right = c2 ? `${c2.tag}·${p2?.label ?? wire.toPinId}` : wire.toPinId
    return `${left} ↔ ${right}`
  }

  const hoveredWire = hoveredWireId
    ? wires.find((w) => w.id === hoveredWireId) ?? null
    : null

  const hoveredWireText = (() => {
    if (!hoveredWire || pendingPin) return null
    const isLive = sim.activeWireIds.includes(hoveredWire.id)
    const voltBadge = isLive
      ? `⚡ ${standardSpec.voltage}V LIVE`
      : locale === 'en'
        ? '0V · Click to inspect or edit'
        : '0V · Klik untuk inspeksi / edit'
    return `${formatWireLabel(hoveredWire)} · ${hoveredWire.wireType} · ${voltBadge}`
  })()

  const pinWireCounts = (() => {
    const counts = new Map<string, number>()
    for (const w of wires) {
      const k1 = `${w.fromComponentId}:${w.fromPinId}`
      const k2 = `${w.toComponentId}:${w.toPinId}`
      counts.set(k1, (counts.get(k1) ?? 0) + 1)
      counts.set(k2, (counts.get(k2) ?? 0) + 1)
    }
    return counts
  })()

  const hoveredPinText = (() => {
    if (!hoveredPin) return null
    const comp = effectiveComponents.find((c) => c.id === hoveredPin.componentId)
    const pin = comp?.pins.find((p) => p.id === hoveredPin.pinId)
    if (!comp || !pin) return null
    const base = describePinRole(
      comp,
      pin,
      locale,
      standardSpec.voltage,
      skillTier === 'beginner',
    )
    const cnt = pinWireCounts.get(`${comp.id}:${pin.id}`) ?? 0
    if (cnt === 0) return base
    const suffix =
      locale === 'en'
        ? cnt === 1
          ? ' · 1 wire (click to couple)'
          : ` · ${cnt} wires coupled`
        : cnt === 1
          ? ' · 1 kabel (klik untuk kopel)'
          : ` · ${cnt} kabel dikopel`
    return `${base}${suffix}`
  })()

  // Magnetic Pin Snap: lock rubber-band wire to nearest valid target pin within 28px
  const snappedPin = (() => {
    if (!pendingPin || !cursorPos) return null
    let best: {
      componentId: string
      pinId: string
      tag: string
      pinLabel: string
      x: number
      y: number
      compX: number
      compY: number
      compW: number
      compH: number
      pinDx: number
      pinDy: number
      dist: number
    } | null = null
    for (const comp of effectiveComponents) {
      const lift = getPinLiftOffset(comp.kind, view3dState, comp.x + comp.width / 2)
      for (const pin of comp.pins) {
        if (comp.id === pendingPin.componentId && pin.id === pendingPin.pinId) {
          continue
        }
        const px = comp.x + pin.dx + lift.dx
        const py = comp.y + pin.dy + lift.dy
        const dist = Math.hypot(cursorPos.x - px, cursorPos.y - py)
        if (dist <= 28 && (!best || dist < best.dist)) {
          best = {
            componentId: comp.id,
            pinId: pin.id,
            tag: comp.tag,
            pinLabel: pin.label,
            x: px,
            y: py,
            compX: comp.x + lift.dx,
            compY: comp.y + lift.dy,
            compW: comp.width,
            compH: comp.height,
            pinDx: pin.dx,
            pinDy: pin.dy,
            dist,
          }
        }
      }
    }
    return best
  })()

  const pendingSourceLabel = (() => {
    if (!pendingPin) return null
    const comp = effectiveComponents.find((c) => c.id === pendingPin.componentId)
    const pin = comp?.pins.find((p) => p.id === pendingPin.pinId)
    return comp ? `${comp.tag}·${pin?.label ?? pendingPin.pinId}` : pendingPin.pinId
  })()

  const pushToast = (text: string, tone: 'info' | 'success' | 'danger' = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    setToast({ id: Date.now(), text, tone })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 2600)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const connectedCompIds = new Set<string>()
  for (const w of wires) {
    connectedCompIds.add(w.fromComponentId)
    connectedCompIds.add(w.toComponentId)
  }
  const allMcbIds = effectiveComponents
    .filter((c) => c.kind === 'mcb' || c.kind === 'mcb-3p' || c.kind === 'rcbo')
    .map((c) => c.id)

  // Compute reactive ambient room light pools (warm 2700K, cool 6500K, emergency green)
  const COOL_WHITE_LAMPS = new Set([
    'lamp-tl',
    'lamp-panel',
    'lamp-floodlight',
    'lamp-pju',
  ])
  const WARM_LAMPS = new Set([
    'lamp',
    'lamp-downlight',
    'lamp-spotlight',
    'lamp-sconce',
    'lamp-pendant',
    'lamp-strip',
    'lamp-bollard',
  ])

  const ambientLightPools = effectiveComponents
    .map((comp) => {
      const isMainsLit = sim.energizedLampIds.includes(comp.id)
      const isEmergencyBackup =
        comp.kind === 'lamp-emergency' &&
        connectedCompIds.has(comp.id) &&
        (!mcbClosed || sim.mcbTripped)
      if (!isMainsLit && !isEmergencyBackup) return null
      if (
        !WARM_LAMPS.has(comp.kind) &&
        !COOL_WHITE_LAMPS.has(comp.kind) &&
        comp.kind !== 'lamp-emergency'
      ) {
        return null
      }
      const brightness = isEmergencyBackup
        ? 1
        : (sim.dimmerBrightnessMap[comp.id] ?? 1)
      const watts = (comp.watts ?? getDefaultWattsForKind(comp.kind)) * brightness
      const radius = Math.min(
        245,
        Math.max(64, (70 + Math.sqrt(Math.max(1, watts)) * 12.5) * Math.max(0.55, brightness)),
      )
      const gradientId =
        comp.kind === 'lamp-emergency'
          ? 'ambientEmergencyPool'
          : COOL_WHITE_LAMPS.has(comp.kind)
            ? 'ambientCoolPool'
            : 'ambientWarmPool'
      return {
        id: comp.id,
        cx: comp.x + comp.width / 2,
        cy: comp.y + comp.height / 2,
        radius,
        watts,
        gradientId,
        isEmergencyBackup,
      }
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)

  // Estimated room illuminance (~90 lm/W over ~12 m² room area => ~7.5 lx/W)
  const estimatedRoomLux = Math.round(
    ambientLightPools.reduce((sum, p) => sum + p.watts * 7.5, 0),
  )

  // Trigger procedural Web Audio SFX & micro-toasts when MCB/ELCB trips or KM1 latches
  const hasOverloadTrip = sim.violations.some((v) => v.code === 'MCB_OVERLOAD_TRIP')
  useEffect(() => {
    if (sim.mcbTripped && !prevTrippedRef.current) {
      playShortCircuitZap(soundEnabled)
      pushToast(
        hasOverloadTrip && !sim.shortCircuit
          ? locale === 'en'
            ? '🔥 MCB Tripped — Branch Overload (I > Rating)!'
            : '🔥 MCB Trip — Beban Lebih Melebihi Rating Ampere!'
          : locale === 'en'
            ? '⚡ MCB Tripped — Short Circuit Detected!'
            : '⚡ MCB Trip — Korsleting Terdeteksi!',
        'danger',
      )
    }
    prevTrippedRef.current = sim.mcbTripped
  }, [sim.mcbTripped, sim.shortCircuit, hasOverloadTrip, soundEnabled, locale])

  useEffect(() => {
    if (sim.elcbTripped && !prevElcbRef.current) {
      pushToast(
        locale === 'en'
          ? '🛡️ ELCB 30mA Tripped — Current Imbalance / Leakage!'
          : '🛡️ ELCB 30mA Trip — Arus Bocor / Ketidakseimbangan ΣI ≠ 0!',
        'danger',
      )
    }
    prevElcbRef.current = sim.elcbTripped
  }, [sim.elcbTripped, locale])

  useEffect(() => {
    if (sim.contactorLatched && !prevLatchedRef.current) {
      playContactorClack(soundEnabled)
    }
    prevLatchedRef.current = sim.contactorLatched
  }, [sim.contactorLatched, soundEnabled])

  const faultPins = Array.from(
    new Set([
      ...sim.violations.flatMap((v) => v.affectedPins),
      ...highlightedPins,
    ]),
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if (e.key === 'Escape') {
        if (showStudioZoom) {
          setShowStudioZoom(false)
        } else if (pendingPin) {
          cancelPendingPin()
        } else if (editLayoutMode) {
          toggleEditLayoutMode()
        } else if (testpenMode) {
          toggleTestpenMode()
        } else if (multimeterMode) {
          toggleMultimeterMode()
        } else if (paintMode) {
          togglePaintMode()
        } else if (selectedWireId) {
          setSelectedWireId(null)
        } else if (selectedComponentId) {
          selectComponent(null)
        }
        return
      }

      if (
        !isEditable &&
        !pickerMode &&
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        e.key.toLowerCase() === 'd' &&
        selectedComp &&
        canSwapSelected
      ) {
        e.preventDefault()
        const catalogMatch = LIGHTING_HARDWARE_CATALOG.find(
          (i) => i.kind === selectedComp.kind,
        )
        if (catalogMatch) {
          addCatalogComponent(catalogMatch.id, selectedComp.watts, {
            x: Math.min(1020, selectedComp.x + 42),
            y: Math.min(540 + extraRails * 180, selectedComp.y + 24),
          })
          pushToast(
            locale === 'en'
              ? `✓ Duplicated ${selectedComp.tag} (Ctrl+D)`
              : `✓ Berhasil duplikat ${selectedComp.tag} (Ctrl+D)`,
            'success',
          )
        }
        return
      }

      if (isEditable || e.ctrlKey || e.metaKey || e.altKey || pickerMode) {
        return
      }

      const key = e.key.toLowerCase()
      if (key === 'm') {
        e.preventDefault()
        toggleEditLayoutMode()
      } else if (key === 't') {
        e.preventDefault()
        toggleTestpenMode()
      } else if (key === 'a') {
        e.preventDefault()
        toggleMultimeterMode()
      } else if (key === 'p') {
        e.preventDefault()
        togglePaintMode()
      } else if (key === 'v') {
        e.preventDefault()
        setView3dMode((v) => !v)
      } else if (key === 'g') {
        e.preventDefault()
        toggleGuidedMode()
      } else if (key === 'r' && editLayoutMode) {
        e.preventDefault()
        toggleSnapRuler()
        pushToast(
          !snapRulerEnabled
            ? locale === 'en'
              ? '📏 Smart Alignment Ruler: ON (Canva Magnetic Snap)'
              : '📏 Penggaris Sejajar Otomatis: AKTIF (Snap Magnetik)'
            : locale === 'en'
              ? '📏 Smart Alignment Ruler: OFF (Free Grid Move)'
              : '📏 Penggaris Sejajar Otomatis: NONAKTIF (Geser Bebas)',
          'info',
        )
      } else if (key === 's' && selectedComp && canSwapSelected) {
        e.preventDefault()
        setPickerMode('swap')
      } else if (key === 'd' && selectedComp && canSwapSelected) {
        e.preventDefault()
        const catalogMatch = LIGHTING_HARDWARE_CATALOG.find(
          (i) => i.kind === selectedComp.kind,
        )
        if (catalogMatch) {
          addCatalogComponent(catalogMatch.id, selectedComp.watts, {
            x: Math.min(1020, selectedComp.x + 42),
            y: Math.min(540 + extraRails * 180, selectedComp.y + 24),
          })
          pushToast(
            locale === 'en'
              ? `✓ Duplicated ${selectedComp.tag}`
              : `✓ Berhasil duplikat ${selectedComp.tag}`,
            'success',
          )
        }
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedWireId
      ) {
        e.preventDefault()
        removeWire(selectedWireId)
        setSelectedWireId(null)
        if (mcbClosed && !sim.mcbTripped && !sim.shortCircuit) {
          pushToast(
            locale === 'en'
              ? `⚠️ K3 Safety: Wire deleted under live ${standardSpec.voltage}V! Shut off MCB next time.`
              : `⚠️ Peringatan K3: Kabel dihapus saat panel ${standardSpec.voltage}V aktif! Matikan MCB dulu.`,
            'danger',
          )
        } else {
          pushToast(
            locale === 'en' ? '✓ Wire deleted (Del)' : '✓ Kabel dihapus (Del)',
            'info',
          )
        }
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedComp &&
        selectedComp.kind !== 'supply' &&
        selectedComp.kind !== 'supply-3p' &&
        customComponents.some((c) => c.id === selectedComp.id)
      ) {
        e.preventDefault()
        removeCustomComponent(selectedComp.id)
        pushToast(
          locale === 'en' ? '✓ Component removed' : '✓ Komponen dihapus',
          'info',
        )
      } else if (
        editLayoutMode &&
        selectedComp &&
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight')
      ) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const nextX =
          selectedComp.x +
          (e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0)
        const nextY =
          selectedComp.y +
          (e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0)
        const snap = computeSmartSnap(
          selectedComp,
          nextX,
          nextY,
          effectiveComponents,
          snapRulerEnabled && !e.altKey,
        )
        moveComponent(selectedComp.id, snap.x, snap.y, true)
        setActiveSnap(snap)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    showStudioZoom,
    pendingPin,
    cancelPendingPin,
    editLayoutMode,
    toggleEditLayoutMode,
    snapRulerEnabled,
    toggleSnapRuler,
    testpenMode,
    toggleTestpenMode,
    multimeterMode,
    toggleMultimeterMode,
    paintMode,
    togglePaintMode,
    toggleGuidedMode,
    selectedWireId,
    removeWire,
    mcbClosed,
    sim.mcbTripped,
    sim.shortCircuit,
    standardSpec.voltage,
    selectedComponentId,
    selectComponent,
    pickerMode,
    selectedComp,
    canSwapSelected,
    addCatalogComponent,
    customComponents,
    removeCustomComponent,
    effectiveComponents,
    moveComponent,
    locale,
    extraRails,
  ])

  const BOARD_W = 1200
  const BASE_BOARD_H = 680
  const EXTRA_RAIL_STEP = 180
  const BOARD_H = BASE_BOARD_H + extraRails * EXTRA_RAIL_STEP
  const camW = BOARD_W / zoomLevel
  const camH = BOARD_H / zoomLevel
  const maxPanX = Math.max(0, (BOARD_W - camW) / 2 + 120)
  const maxPanY = Math.max(0, (BOARD_H - camH) / 2 + 90)
  const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, pan.x))
  const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, pan.y))
  const camX = (BOARD_W - camW) / 2 + clampedPanX
  const camY = (BOARD_H - camH) / 2 + clampedPanY

  const notifyZoomLocked = () => {
    const now = Date.now()
    if (now - lastZoomLockToastRef.current < 1600) return
    lastZoomLockToastRef.current = now
    pushToast(
      locale === 'en'
        ? '🔒 Zoom is locked — click the zoom lock icon to unlock'
        : '🔒 Zoom terkunci — klik ikon gembok zoom untuk membuka',
      'info',
    )
  }

  const applyZoom = (next: number) => {
    if (zoomLocked) {
      notifyZoomLocked()
      return
    }
    const clamped = Math.max(0.5, Math.min(2.2, Number(next.toFixed(2))))
    setZoomLevel(clamped)
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 })
    }
  }

  const stepZoomByPercent = (deltaPct: number) => {
    if (zoomLocked) {
      notifyZoomLocked()
      return
    }
    setZoomLevel((prev) => {
      const next = Math.max(
        0.5,
        Math.min(2.2, Number((prev + deltaPct * 0.01).toFixed(2))),
      )
      if (next <= 1) {
        setPan({ x: 0, y: 0 })
      }
      return next
    })
  }

  const stepZoomByOnePercent = (dir: 1 | -1) => {
    stepZoomByPercent(dir)
  }

  const stopZoomHold = () => {
    if (zoomHoldDelayRef.current !== null) {
      window.clearTimeout(zoomHoldDelayRef.current)
      zoomHoldDelayRef.current = null
    }
    if (zoomHoldTimerRef.current !== null) {
      window.clearInterval(zoomHoldTimerRef.current)
      zoomHoldTimerRef.current = null
    }
  }

  const startZoomHold = (dir: 1 | -1) => {
    if (zoomLocked) {
      notifyZoomLocked()
      return
    }
    stopZoomHold()
    stepZoomByOnePercent(dir)
    zoomHoldDelayRef.current = window.setTimeout(() => {
      zoomHoldTimerRef.current = window.setInterval(() => {
        stepZoomByOnePercent(dir)
      }, 50)
    }, 320)
  }

  const handleToggleZoomLock = () => {
    stopZoomHold()
    const next = !zoomLocked
    setZoomLocked(next)
    pushToast(
      next
        ? locale === 'en'
          ? `🔒 Zoom locked at ${Math.round(zoomLevel * 100)}%`
          : `🔒 Zoom dikunci di ${Math.round(zoomLevel * 100)}%`
        : locale === 'en'
          ? '🔓 Zoom unlocked (mouse wheel & slider active)'
          : '🔓 Kunci zoom dibuka (scroll mouse & slider aktif)',
      'info',
    )
  }

  useEffect(() => {
    return () => {
      if (zoomHoldDelayRef.current !== null) {
        window.clearTimeout(zoomHoldDelayRef.current)
      }
      if (zoomHoldTimerRef.current !== null) {
        window.clearInterval(zoomHoldTimerRef.current)
      }
    }
  }, [])

  // Non-passive mouse wheel zoom on BOTH the zoom slider bar (#canvas-zoom-rail) and the SVG board canvas
  useEffect(() => {
    const railEl = zoomRailRef.current
    const svgEl = svgRef.current

    const warnLocked = () => {
      const now = Date.now()
      if (now - lastZoomLockToastRef.current < 1600) return
      lastZoomLockToastRef.current = now
      pushToast(
        locale === 'en'
          ? '🔒 Zoom is locked — click the zoom lock icon to unlock'
          : '🔒 Zoom terkunci — klik ikon gembok zoom untuk membuka',
        'info',
      )
    }

    const onRailWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (zoomLocked) {
        warnLocked()
        return
      }
      const stepPct = e.shiftKey ? 1 : 5
      const dir = e.deltaY < 0 ? 1 : -1
      setZoomLevel((prev) => {
        const next = Math.max(
          0.5,
          Math.min(2.2, Number((prev + dir * stepPct * 0.01).toFixed(2))),
        )
        if (next <= 1) setPan({ x: 0, y: 0 })
        return next
      })
    }

    const onSvgWheel = (e: WheelEvent) => {
      // Allow pinch/Ctrl+wheel everywhere; let plain wheel scroll vertically when extra DIN rails are active
      const isDesktop = typeof window !== 'undefined' && window.innerWidth > 1080
      if (!e.ctrlKey && !e.metaKey && (!isDesktop || extraRails > 0)) return
      e.preventDefault()
      if (zoomLocked) {
        warnLocked()
        return
      }
      const stepPct = e.shiftKey ? 2 : 6
      const dir = e.deltaY < 0 ? 1 : -1
      setZoomLevel((prev) => {
        const next = Math.max(
          0.5,
          Math.min(2.2, Number((prev + dir * stepPct * 0.01).toFixed(2))),
        )
        if (next <= 1) setPan({ x: 0, y: 0 })
        return next
      })
    }

    const scrollerEl =
      svgEl?.parentElement instanceof HTMLElement ? svgEl.parentElement : null
    railEl?.addEventListener('wheel', onRailWheel, { passive: false })
    if (scrollerEl) {
      scrollerEl.addEventListener('wheel', onSvgWheel, { passive: false })
    } else {
      svgEl?.addEventListener('wheel', onSvgWheel, { passive: false })
    }
    return () => {
      railEl?.removeEventListener('wheel', onRailWheel)
      if (scrollerEl) {
        scrollerEl.removeEventListener('wheel', onSvgWheel)
      } else {
        svgEl?.removeEventListener('wheel', onSvgWheel)
      }
    }
  }, [zoomLocked, locale, extraRails])

  // Real-time 3-second ON-delay countdown for Omron H3CR-A8 timers when coil (2·L + 7·N) is live
  const hasLiveBreakerForTimer =
    mcbClosed || Object.values(mcbStates).some(Boolean)
  const h3crCoilSig = effectiveComponents
    .filter((c) => c.kind === 'timer-h3cr')
    .map((c) => {
      const coilLive =
        hasLiveBreakerForTimer &&
        !sim.mcbTripped &&
        sim.livePhaseNodes.includes(`${c.id}:2`) &&
        sim.liveNeutralNodes.includes(`${c.id}:7`)
      return `${c.id}:${coilLive ? '1' : '0'}:${switchStates[c.id] ? '1' : '0'}`
    })
    .join('|')

  useEffect(() => {
    if (!h3crCoilSig) return
    const timers: number[] = []
    for (const entry of h3crCoilSig.split('|')) {
      const [id, coilFlag, outFlag] = entry.split(':')
      if (!id) continue
      const coilLive = coilFlag === '1'
      const outOn = outFlag === '1'
      if (coilLive && !outOn) {
        const t = window.setTimeout(() => {
          setMomentarySwitch(id, true)
        }, 3000)
        timers.push(t)
      } else if (!coilLive && outOn) {
        setMomentarySwitch(id, false)
      }
    }
    return () => {
      for (const t of timers) window.clearTimeout(t)
    }
  }, [h3crCoilSig, setMomentarySwitch])

  // Ensure Move Mode dragging cleanly ends even if pointer is released outside the SVG bounds
  useEffect(() => {
    if (!dragging) return
    const onWinPointerUp = () => {
      setDragging(null)
      setActiveSnap(null)
    }
    window.addEventListener('pointerup', onWinPointerUp)
    window.addEventListener('pointercancel', onWinPointerUp)
    return () => {
      window.removeEventListener('pointerup', onWinPointerUp)
      window.removeEventListener('pointercancel', onWinPointerUp)
    }
  }, [dragging])

  const resetCamera = () => {
    if (zoomLocked) {
      notifyZoomLocked()
      return
    }
    stopZoomHold()
    setZoomLevel(1)
    setPan({ x: 0, y: 0 })
  }

  const getSvgCoords = (e: React.MouseEvent<SVGElement>): WirePoint | null => {
    const svg = svgRef.current
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (ctm) {
      const pt = svg.createSVGPoint()
      pt.x = e.clientX
      pt.y = e.clientY
      const transformed = pt.matrixTransform(ctm.inverse())
      return { x: transformed.x, y: transformed.y }
    }
    const rect = svg.getBoundingClientRect()
    const svgAspect = camW / camH
    const boxAspect = rect.width / rect.height
    let renderW = rect.width
    let renderH = rect.height
    let offsetX = 0
    let offsetY = 0
    if (boxAspect > svgAspect) {
      renderW = rect.height * svgAspect
      offsetX = (rect.width - renderW) / 2
    } else {
      renderH = rect.width / svgAspect
      offsetY = (rect.height - renderH) / 2
    }
    return {
      x: camX + ((e.clientX - rect.left - offsetX) / renderW) * camW,
      y: camY + ((e.clientY - rect.top - offsetY) / renderH) * camH,
    }
  }

  const handleStartDrag = (
    componentId: string,
    e: React.PointerEvent<SVGElement>,
  ) => {
    const pt = getSvgCoords(e)
    const comp = effectiveComponents.find((c) => c.id === componentId)
    if (!pt || !comp) return
    try {
      svgRef.current?.setPointerCapture(e.pointerId)
    } catch {
      // Ignore synthetic PointerEvent in tests without active pointerId
    }
    selectComponent(componentId)
    const initialSnap = computeSmartSnap(
      comp,
      comp.x,
      comp.y,
      effectiveComponents,
      snapRulerEnabled && !e.altKey,
    )
    setActiveSnap(initialSnap)
    setDragging({
      id: componentId,
      offsetX: pt.x - comp.x,
      offsetY: pt.y - comp.y,
    })
  }

  const handlePointerDownSvg = (e: React.PointerEvent<SVGSVGElement>) => {
    // Allow interactive 3D camera orbit via Orbit Mode toggle, Right-Click + Drag, or Alt + Drag
    if (
      view3dMode &&
      !orientationLocked &&
      !dragging &&
      !pendingPin &&
      !editLayoutMode &&
      (orbitDragMode || e.button === 2 || (e.altKey && e.button === 0))
    ) {
      e.preventDefault()
      setOrbiting({
        startClientX: e.clientX,
        startClientY: e.clientY,
        startTilt: tiltDeg,
        startYaw: yawDeg,
      })
      return
    }
    // Allow smooth canvas pan when zoomed in (left-drag on empty board) or middle-mouse drag
    if (dragging || pendingPin || editLayoutMode) return
    const isMiddle = e.button === 1
    const isEmptyBoard =
      e.target === svgRef.current ||
      (e.target instanceof Element && e.target.getAttribute('data-board-bg') === 'true')
    if (isMiddle || (zoomLevel > 1.02 && isEmptyBoard && e.button === 0)) {
      if (isMiddle) e.preventDefault()
      setPanning({
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: clampedPanX,
        startPanY: clampedPanY,
      })
    }
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (orbiting) {
      const dx = e.clientX - orbiting.startClientX
      const dy = e.clientY - orbiting.startClientY
      const nextYaw = Math.max(-28, Math.min(28, Math.round(orbiting.startYaw + dx * 0.16)))
      const nextTilt = Math.max(6, Math.min(34, Math.round(orbiting.startTilt - dy * 0.14)))
      setYawDeg(nextYaw)
      setTiltDeg(nextTilt)
      return
    }
    if (panning && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect()
      const dx = ((e.clientX - panning.startClientX) / rect.width) * camW
      const dy = ((e.clientY - panning.startClientY) / rect.height) * camH
      setPan({
        x: Math.max(-maxPanX, Math.min(maxPanX, panning.startPanX - dx)),
        y: Math.max(-maxPanY, Math.min(maxPanY, panning.startPanY - dy)),
      })
      return
    }
    if (dragging) {
      const pt = getSvgCoords(e)
      if (pt) {
        const draggedComp = effectiveComponents.find((c) => c.id === dragging.id)
        if (draggedComp) {
          const snap = computeSmartSnap(
            draggedComp,
            pt.x - dragging.offsetX,
            pt.y - dragging.offsetY,
            effectiveComponents,
            snapRulerEnabled && !e.altKey,
          )
          // Always pass exact=true during Move Mode drag so 1px smooth motion never jumps over red alignment guides
          moveComponent(dragging.id, snap.x, snap.y, true)
          setActiveSnap(snap)
        } else {
          moveComponent(
            dragging.id,
            pt.x - dragging.offsetX,
            pt.y - dragging.offsetY,
            true,
          )
        }
      }
      return
    }
    if (!pendingPin) return
    const pt = getSvgCoords(e)
    if (pt) setCursorPos(pt)
  }

  const anyLiveBreaker =
    !sim.shortCircuit &&
    (allMcbIds.length > 0
      ? allMcbIds.some(
          (id) => (mcbStates[id] ?? mcbClosed) && !sim.trippedMcbIds.includes(id),
        )
      : mcbClosed && !sim.mcbTripped)

  const getNodePhase = (k: string): 'L1' | 'L2' | 'L3' | null => {
    if (sim.phaseL1Nodes.includes(k)) return 'L1'
    if (sim.phaseL2Nodes.includes(k)) return 'L2'
    if (sim.phaseL3Nodes.includes(k)) return 'L3'
    if (sim.livePhaseNodes.includes(k) || sim.openNeutralLiveNodes.includes(k)) {
      return 'L1'
    }
    return null
  }

  const measureVoltageBetween = (k1: string, k2: string): number => {
    const p1 = getNodePhase(k1)
    const p2 = getNodePhase(k2)
    // True 3-Phase Line-to-Line voltage (√3 × V_LN ≈ 400V at 230V IEC/PUIL)
    if (p1 && p2 && p1 !== p2) {
      return standardSpec.voltage === 230
        ? 400
        : Math.round(standardSpec.voltage * Math.sqrt(3))
    }
    const isReturnRef = (k: string) =>
      sim.liveNeutralNodes.includes(k) || sim.liveEarthNodes.includes(k)
    if ((p1 && isReturnRef(k2)) || (p2 && isReturnRef(k1))) {
      return standardSpec.voltage
    }
    return 0
  }

  const onBoardPinClick = (componentId: string, pinId: string) => {
    if (editLayoutMode) return
    if (multimeterMode) {
      const coords = getPinCoords(effectiveComponents, componentId, pinId, view3dState)
      if (!coords) return
      const probe: ProbePin = {
        exerciseId: activeExercise,
        componentId,
        pinId,
        x: coords.x,
        y: coords.y,
      }
      if (!activeRedProbe || (activeRedProbe && activeBlackProbe)) {
        setRedProbe(probe)
        setBlackProbe(null)
        playTestpenBeep(soundEnabled, false)
      } else {
        setBlackProbe(probe)
        const k1 = `${activeRedProbe.componentId}:${activeRedProbe.pinId}`
        const k2 = `${componentId}:${pinId}`
        if (anyLiveBreaker) {
          playTestpenBeep(soundEnabled, measureVoltageBetween(k1, k2) > 0)
        } else {
          const isCont = checkBoardContinuity(
            effectiveComponents,
            wires,
            mcbClosed,
            switchStates,
            torTripped,
            sim.elcbTripped,
            ldrNightMode,
            k1,
            k2,
            {
              mcbStates,
              dimmerLevels,
              impulseStates,
              prevLatchedContactorIds: latchedContactorIds,
            },
          )
          playTestpenBeep(soundEnabled, isCont)
        }
      }
      return
    }

    if (testpenMode) {
      const coords = getPinCoords(effectiveComponents, componentId, pinId, view3dState)
      const pinIdKey = `${componentId}:${pinId}`
      const isLive =
        !sim.shortCircuit &&
        (sim.livePhaseNodes.includes(pinIdKey) ||
          sim.openNeutralLiveNodes.includes(pinIdKey))
      playTestpenBeep(soundEnabled, isLive)
      if (coords) {
        setTestedPin({
          exerciseId: activeExercise,
          componentId,
          pinId,
          x: coords.x,
          y: coords.y,
          isLive,
        })
      }
      return
    }
    if (anyLiveBreaker) {
      pushToast(
        locale === 'en'
          ? `⚠️ K3 Safety: Live ${standardSpec.voltage}V! Stop Sim (MCB OFF) before wiring.`
          : `⚠️ Peringatan K3: Panel bertegangan ${standardSpec.voltage}V! Matikan Simulasi (MCB OFF) sebelum merangkai.`,
        'danger',
      )
    }
    setTestedPin(null)
    setSelectedWireId(null)
    handlePinClick(componentId, pinId)
  }

  // Compute live Digital Multimeter reading when both Red & Black probes are placed
  const multimeterReading = (() => {
    if (!multimeterMode || !activeRedProbe || !activeBlackProbe) return null
    const k1 = `${activeRedProbe.componentId}:${activeRedProbe.pinId}`
    const k2 = `${activeBlackProbe.componentId}:${activeBlackProbe.pinId}`
    const fmtProbe = (compId: string, pinId: string) => {
      const comp = effectiveComponents.find((c) => c.id === compId)
      const pin = comp?.pins.find((p) => p.id === pinId)
      const compName = comp ? (locale === 'en' ? comp.labelEn : comp.labelId) : compId
      return `${compName} (${pin?.label ?? pinId})`
    }
    const readablePins = `${fmtProbe(activeRedProbe.componentId, activeRedProbe.pinId)} ↔ ${fmtProbe(activeBlackProbe.componentId, activeBlackProbe.pinId)}`
    if (anyLiveBreaker) {
      const measuredV = measureVoltageBetween(k1, k2)
      const volts = measuredV > 0 ? `${measuredV}.0 V AC` : '0.0 V AC'
      return {
        mode: measuredV >= 350 ? '3Φ L–L VOLT' : 'AC VOLT',
        value: volts,
        alert: measuredV > 0,
        pins: readablePins,
      }
    }
    const isContinuous = checkBoardContinuity(
      effectiveComponents,
      wires,
      mcbClosed,
      switchStates,
      torTripped,
      sim.elcbTripped,
      ldrNightMode,
      k1,
      k2,
      {
        mcbStates,
        dimmerLevels,
        impulseStates,
        prevLatchedContactorIds: latchedContactorIds,
      },
    )
    return {
      mode: 'OHM / BEEP',
      value: isContinuous ? '0.2 Ω · BEEP' : 'OL (OPEN)',
      alert: isContinuous,
      pins: readablePins,
    }
  })()

  const pendingCoords = pendingPin
    ? getPinCoords(effectiveComponents, pendingPin.componentId, pendingPin.pinId, view3dState)
    : null

  const statusPillClass =
    sim.mcbTripped || sim.torTripped || sim.elcbTripped
      ? 'sim-pill sim-pill-danger'
      : sim.violations.length > 0
        ? 'sim-pill sim-pill-warn'
        : sim.isSafePass
          ? 'sim-pill sim-pill-safe'
          : 'board-badge'

  const statusPillText = sim.mcbTripped
    ? hasOverloadTrip && !sim.shortCircuit
      ? locale === 'en'
        ? '🔥 MCB TRIPPED · OVERLOAD'
        : '🔥 MCB TRIP · BEBAN LEBIH'
      : locale === 'en'
        ? '⚡ MCB TRIPPED · SHORT CIRCUIT'
        : '⚡ MCB TRIP · KORSLETING'
    : sim.elcbTripped
      ? locale === 'en'
        ? '🛡️ ELCB 30mA TRIPPED · LEAKAGE'
        : '🛡️ ELCB 30mA TRIP · ARUS BOCOR'
      : sim.torTripped
        ? locale === 'en'
          ? '🔥 TOR 95–96 TRIPPED · OVERLOAD'
          : '🔥 TOR 95–96 TRIP · BEBAN LEBIH'
        : sim.violations.length > 0
          ? locale === 'en'
            ? `⚠ ${sim.violations.length} Wiring Issue${sim.violations.length > 1 ? 's' : ''}`
            : `⚠ ${sim.violations.length} Masalah Kabel`
          : sim.motorRunning
            ? locale === 'en'
              ? `✓ 3-Phase Motor ON · ${sim.loadWatts}W (${sim.loadAmps}A)`
              : `✓ Motor 3-Fasa Aktif · ${sim.loadWatts}W (${sim.loadAmps}A)`
            : sim.isSafePass
              ? locale === 'en'
                ? `✓ Circuit Safe · ${sim.loadWatts}W`
                : `✓ Rangkaian Aman · ${sim.loadWatts}W`
              : locale === 'en'
                ? `Power: ${sim.loadWatts}W`
                : `Daya: ${sim.loadWatts}W`

  const boardHintText = editLayoutMode
    ? locale === 'en'
      ? '✋ Move Mode Active — Drag any part on the board to reposition'
      : '✋ Mode Geser Aktif — Tarik komponen mana saja di papan untuk merapikan posisi'
    : multimeterMode
      ? locale === 'en'
        ? '📟 Multimeter (AVO) Active — Click Pin 1 (Red +) then Pin 2 (Black COM) to measure Volt AC or Ohm'
        : '📟 Multimeter (AVO) Aktif — Klik Pin 1 (Merah +) lalu Pin 2 (Hitam COM) untuk ukur Volt AC / Ohm'
      : testpenMode
        ? locale === 'en'
          ? `⚡ Testpen ${standardSpec.voltage}V Active — Click any brass terminal pin to check live power`
          : `⚡ Tespen ${standardSpec.voltage}V Aktif — Klik baut terminal mana saja untuk cek tegangan listrik`
        : paintMode
          ? locale === 'en'
            ? '🎨 Paint Mode Active — Click any wire to repaint it with your chosen color'
            : '🎨 Mode Cat Aktif — Klik kabel mana saja untuk mengganti warnanya'
          : pendingPin
            ? locale === 'en'
              ? 'Click empty board to add 90° bend · Click destination pin to finish · Esc to cancel'
              : 'Klik area papan untuk tekukan siku · Klik pin tujuan untuk selesai · Esc untuk batal'
            : t.wiringHint

  const spawnOptions: { kind: SpawnableComponentKind; labelEn: string; labelId: string }[] = [
    { kind: 'mcb', labelEn: 'MCB', labelId: 'MCB' },
    { kind: 'switch-single', labelEn: 'Switch', labelId: 'Saklar' },
    { kind: 'switch-hotel', labelEn: '2-Way', labelId: 'Tukar' },
    { kind: 'switch-cross', labelEn: 'Cross', labelId: 'Silang' },
    { kind: 'lamp', labelEn: 'Lamp', labelId: 'Lampu' },
    { kind: 'socket', labelEn: 'Socket', labelId: 'Stop Kontak' },
  ]

  const activeScenario = activeScenarioId
    ? BEGINNER_SCENARIOS.find((s) => s.id === activeScenarioId) ??
      THREE_PHASE_SCENARIOS.find((s) => s.id === activeScenarioId) ??
      null
    : null
  const scenarioEval = activeScenario
    ? activeScenario.evaluate(effectiveComponents, wires, sim, mcbClosed)
    : null

  useEffect(() => {
    if (
      activeScenario &&
      scenarioEval?.passed &&
      !completedScenarioIds.includes(activeScenario.id)
    ) {
      markScenarioCompleted(activeScenario.id)
      pushToast(
        locale === 'en'
          ? `🎉 Exercise #${activeScenario.number} PASSED! 100% PUIL Safe.`
          : `🎉 Soal #${activeScenario.number} LULUS! Rangkaian 100% aman sesuai PUIL.`,
        'success',
      )
    }
  }, [
    activeScenario,
    scenarioEval?.passed,
    completedScenarioIds,
    markScenarioCompleted,
    locale,
  ])

  const [ghostHint, setGhostHint] = useState<GhostWireHint | null>(null)
  const ghostHintTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (ghostHintTimerRef.current) {
        window.clearTimeout(ghostHintTimerRef.current)
      }
    }
  }, [])

  const triggerGhostHint = () => {
    let next: GhostWireHint | null = null
    if (activeScenario) {
      next = computeScenarioGhostWire(effectiveComponents, wires)
    } else if (guidedStep?.nextWire) {
      next = {
        fromComponentId: guidedStep.nextWire.fromComponentId,
        fromPinId: guidedStep.nextWire.fromPinId,
        toComponentId: guidedStep.nextWire.toComponentId,
        toPinId: guidedStep.nextWire.toPinId,
        wireType: guidedStep.nextWire.wireType,
        labelEn: guidedStep.instructionEn,
        labelId: guidedStep.instructionId,
      }
    }
    if (!next) {
      pushToast(
        locale === 'en'
          ? '✅ All primary connections look complete — test your circuit with Live Sim!'
          : '✅ Semua sambungan utama sudah lengkap — coba jalankan Live Sim!',
        'success',
      )
      return
    }
    setSelectedWireType(next.wireType)
    setGhostHint(next)
    if (ghostHintTimerRef.current) {
      window.clearTimeout(ghostHintTimerRef.current)
    }
    ghostHintTimerRef.current = window.setTimeout(() => {
      setGhostHint(null)
    }, 6500)
    pushToast(
      locale === 'en'
        ? `👻 Ghost Hint: ${next.labelEn} (connect it yourself!)`
        : `👻 Garis Bantu: ${next.labelId} (sambungkan sendiri ya!)`,
      'info',
    )
  }

  // Compute MCB thermal load utilization for live current animation & thermal warning pill
  const mcbRatings = effectiveComponents
    .filter((c) => c.kind === 'mcb' || c.kind === 'mcb-3p')
    .map((c) => c.ratingAmps ?? 10)
  const mcbRatingAmps = mcbRatings.length > 0 ? Math.min(...mcbRatings) : 10
  const thermalLoadPct = mcbClosed
    ? Math.round((sim.loadAmps / Math.max(mcbRatingAmps, 1)) * 100)
    : 0
  const thermalState: 'normal' | 'warm' | 'critical' =
    sim.mcbTripped || thermalLoadPct >= 100
      ? 'critical'
      : thermalLoadPct >= 80
        ? 'warm'
        : 'normal'

  const diagSignature = sim.diagnostics
    .map((d) => `${d.code}:${d.componentId}`)
    .join('|')

  // Standard Industrial Box Panel Dimensions (400x600 Compact, 600x800 Standard, 800x1000 Large)
  const PANEL_SIZE_PRESETS = {
    '400x600': { rightX: 780, label: '400×600', maxModules: 4 },
    '600x800': { rightX: 980, label: '600×800', maxModules: 6 },
    '800x1000': { rightX: 1186, label: '800×1000', maxModules: 8 },
  } as const
  const rightmostCompX = effectiveComponents
    .filter((c) => c.x >= 0)
    .reduce((maxX, c) => Math.max(maxX, c.x + (c.width || 160)), 0)
  const presetRightX = PANEL_SIZE_PRESETS[panelSize].rightX
  const panelRightX = isPanel3P
    ? Math.max(presetRightX, Math.min(1186, Math.ceil((rightmostCompX + 58) / 20) * 20))
    : 1186
  const panelBodyW = panelRightX - 14
  const panelCenterX = 14 + panelBodyW / 2
  const panelRailW = panelBodyW - 44

  // Shared PVC Cable Duct geometry (used for Open slotted base, Over-Wire Cover lid, AND duct-channel wire routing!)
  const panelDuctRects = isPanel3P
    ? [
        // Door-hinge vertical slotted PVC duct on the swung-open door
        { x: -36, y: 74, w: 22, h: BOARD_H - 148, vert: true, onDoor: true },
        // Left vertical feeder duct inside main cabinet
        { x: 24, y: 74, w: 24, h: BOARD_H - 148, vert: true, onDoor: false },
        // Right vertical distribution duct inside main cabinet
        { x: panelRightX - 36, y: 74, w: 24, h: BOARD_H - 148, vert: true, onDoor: false },
        // Horizontal inter-rail duct 1 (between Rail 1 & Rail 2)
        { x: 48, y: 290, w: panelRightX - 84, h: 28, vert: false, onDoor: false },
        // Horizontal inter-rail duct 2 (between Rail 2 & Rail 3)
        { x: 48, y: 490, w: panelRightX - 84, h: 28, vert: false, onDoor: false },
        ...Array.from({ length: extraRails }, (_, r) => ({
          x: 48,
          y: 660 + r * 170,
          w: panelRightX - 84,
          h: 28,
          vert: false,
          onDoor: false,
        })),
      ]
    : []

  const panelDuctConfig: PanelDuctRoutingConfig | undefined =
    isPanel3P && ductMode !== 'off'
      ? {
          horizontalCentersY: [
            304,
            504,
            ...Array.from({ length: extraRails }, (_, r) => 674 + r * 170),
          ],
          leftDuctX: 36,
          doorHingeDuctX: -25,
          hingeBridgeYs: [188, 388],
        }
      : undefined
  const showLiveDiagnostics =
    mcbClosed &&
    sim.violations.length === 0 &&
    sim.diagnostics.length > 0 &&
    dismissedDiagSig !== diagSignature

  const hasSecondaryHudActive =
    editLayoutMode ||
    roomNightMode ||
    view3dMode ||
    examMode ||
    boardOrientation === 'horizontal' ||
    orientationLocked

  const handleToggleExamMode = () => {
    if (examMode) {
      exitExamMode()
      setShowExamHint(false)
      return
    }
    if (wires.length > 0) {
      const ok = window.confirm(
        locale === 'en'
          ? 'Start Fault-Finding Challenge? Your current wiring will be replaced (you can press Undo / Ctrl+Z to restore it).'
          : 'Mulai Tantangan Cari Gangguan? Kabel saat ini akan diganti dengan soal gangguan (Anda bisa klik Undo / Ctrl+Z untuk mengembalikannya).',
      )
      if (!ok) return
    }
    setShowExamHint(false)
    startExamMode(false)
  }

  const handleToggleNightMode = () => {
    const next = !roomNightMode
    setRoomNightMode(next)
    pushToast(
      next
        ? locale === 'en'
          ? '🌙 Night Room View — Lamps now cast reactive Watt/Lux light pools!'
          : '🌙 Mode Ruang Gelap — Lampu memancarkan cahaya reaktif sesuai Watt & Lux!'
        : locale === 'en'
          ? '☀️ Daylight Workbench View restored'
          : '☀️ Mode Siang Papan Praktik dikembalikan',
      'info',
    )
  }

  const handleToggleView3d = () => {
    const next = !view3dMode
    setView3dMode(next)
    if (!next) {
      setYawDeg(0)
    }
    pushToast(
      next
        ? locale === 'en'
          ? '📐 Semi-3D Tabletop Workbench active — adjust tilt & angle anytime!'
          : '📐 Meja Praktik Semi-3D aktif — atur kemiringan & rotasi papan sesuka hati!'
        : locale === 'en'
          ? '📋 Flat 2D Technical Panel view restored'
          : '📋 Tampilan Panel Datar 2D dikembalikan',
      'info',
    )
  }

  return (
    <div
      className="board-canvas-wrap"
      data-sim-state={
        !mcbClosed
          ? 'stopped'
          : sim.shortCircuit
            ? 'short'
            : sim.violations.some((v) => v.severity === 'error')
              ? 'critical'
              : 'live'
      }
    >
      <div className="board-hud">
        <div className="board-hud-status-group">
          <button
            id="btn-toolbar-catalog"
            type="button"
            className="toolbar-catalog-primary desktop-only-control"
            onPointerEnter={() => void loadHardwarePickerModal()}
            onFocus={() => void loadHardwarePickerModal()}
            onClick={() => setPickerMode('add')}
            title={
              locale === 'en'
                ? `Electrical Parts Catalog (${LIGHTING_HARDWARE_CATALOG.length} parts)`
                : `Katalog Alat Listrik (${LIGHTING_HARDWARE_CATALOG.length} komponen)`
            }
          >
            <LayoutGrid size={14} />
            <span>{locale === 'en' ? 'Parts' : 'Alat'}</span>
          </button>
          <div className="learn-dropdown-wrap mobile-hud-secondary">
            <button
              id="btn-learning-menu"
              type="button"
              className="guidebook-trigger-btn"
              aria-haspopup="menu"
              aria-expanded={learnMenuOpen}
              onClick={() => setLearnMenuOpen((v) => !v)}
              title={
                locale === 'en'
                  ? 'Learning Resources, IEC Schematic, 3-Phase Guide & Blueprint Importer'
                  : 'Buku Panduan, 13 Soal, Diagram Skema, Dasar 3-Fasa & Impor'
              }
            >
              <BookMarked size={13} />
              <span>{locale === 'en' ? 'Learn & Tools' : 'Materi & Skema'}</span>
              <ChevronDown size={12} />
            </button>
            {learnMenuOpen && (
              <div
                id="learning-dropdown-menu"
                className="learn-dropdown-popover"
                role="menu"
                onMouseLeave={() => setLearnMenuOpen(false)}
              >
                <button
                  id="btn-lighting-guidebook"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    openGuidebook('roadmap')
                  }}
                >
                  <BookMarked size={14} color="#059669" />
                  <span>{locale === 'en' ? 'Guidebook & 13 Exercises' : 'Buku Panduan & 13 Soal'}</span>
                </button>
                <button
                  id="btn-iec-schematic"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    setSchematicOpen(true)
                  }}
                >
                  <GitBranch size={14} color="#0284C7" />
                  <span>{locale === 'en' ? 'Live IEC Schematic (SLD)' : 'Diagram Skema (SLD)'}</span>
                </button>
                <button
                  id="btn-3p-academy"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    setAcademyOpen(true)
                  }}
                >
                  <BookOpen size={14} color="#7C3AED" />
                  <span>{locale === 'en' ? '3-Phase Starter Guide' : 'Dasar Motor 3-Fasa'}</span>
                </button>
                <button
                  id="btn-blueprint-studio"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    setBlueprintOpen(true)
                  }}
                >
                  <FileCode2 size={14} color="#0D9488" />
                  <span>{locale === 'en' ? 'Import / Quick Build (Offline)' : 'Impor / Susun Cepat (Offline)'}</span>
                </button>
                <div className="top-popover-divider" />
                <button
                  id="btn-bom-estimator"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    setBomOpen(true)
                  }}
                >
                  <PackageCheck size={14} color="#2563EB" />
                  <span>{locale === 'en' ? 'BOM & Cable Estimator' : 'Estimasi Bahan & Kabel (BOM)'}</span>
                </button>
                <button
                  id="btn-fault-finder"
                  type="button"
                  role="menuitem"
                  className="dock-menu-item"
                  onClick={() => {
                    setLearnMenuOpen(false)
                    handleStartFaultFinder()
                  }}
                >
                  <SearchCode size={14} color="#EA580C" />
                  <span>{locale === 'en' ? 'Fault Finder Mini-Game' : 'Cari Kerusakan (Latihan)'}</span>
                </button>
              </div>
            )}
          </div>

          <button
            id="btn-guided-mode"
            type="button"
            className={
              guidedMode ? 'board-tool-btn board-tool-active' : 'board-tool-btn'
            }
            aria-pressed={guidedMode}
            onClick={toggleGuidedMode}
            title={
              locale === 'en'
                ? 'Step-by-step beginner wiring guide'
                : 'Panduan langkah demi langkah untuk pemula'
            }
          >
            <Compass size={13} />
            <span>{locale === 'en' ? 'Guide' : 'Panduan'}</span>
          </button>
          <button
            id="btn-exam-mode"
            type="button"
            className={
              examMode
                ? 'board-tool-btn exam-btn-active mobile-hud-secondary'
                : 'board-tool-btn mobile-hud-secondary'
            }
            aria-pressed={examMode}
            onClick={handleToggleExamMode}
            title={
              locale === 'en'
                ? 'Timed Fault-Finding Challenge'
                : 'Tantangan Cari Gangguan (Berwaktu)'
            }
          >
            <Target size={13} />
            <span>{locale === 'en' ? 'Challenge' : 'Tantangan'}</span>
          </button>

          {/* Dynamic status & telemetry pills always sit AFTER fixed buttons so buttons never jump */}
          <span className={statusPillClass}>{statusPillText}</span>
          <span className="board-wire-count mobile-only-control mobile-wire-count">
            {t.wireCountLabel}: <strong>{wires.length}</strong>
          </span>

          {activeModule === 'motor3p' && (
            <span
              id="phase-balance-pill"
              className={
                sim.phaseLoads.L1 + sim.phaseLoads.L2 + sim.phaseLoads.L3 === 0
                  ? 'phase-balance-pill'
                  : sim.phaseImbalancePct > 50
                    ? 'phase-balance-pill phase-balance-warn'
                    : 'phase-balance-pill phase-balance-ok'
              }
              title={
                locale === 'en'
                  ? `3-Phase Load Balance (${sim.phaseImbalancePct}% imbalance)`
                  : `Keseimbangan Beban 3-Fasa (selisih ${sim.phaseImbalancePct}%)`
              }
            >
              R:{sim.phaseLoads.L1}W · S:{sim.phaseLoads.L2}W · T:{sim.phaseLoads.L3}W
            </span>
          )}
          {mcbClosed && (sim.loadAmps > 0 || sim.mcbTripped) && (
            <span
              id="thermal-load-pill"
              className={`thermal-load-pill thermal-${thermalState}`}
              title={
                locale === 'en'
                  ? `MCB C${mcbRatingAmps} Load: ${sim.loadAmps.toFixed(2)}A / ${mcbRatingAmps}A (${thermalLoadPct}%)`
                  : `Beban MCB C${mcbRatingAmps}: ${sim.loadAmps.toFixed(2)}A / ${mcbRatingAmps}A (${thermalLoadPct}%)`
              }
            >
              <Flame size={12} />
              <span>
                {thermalState === 'critical'
                  ? 'MCB TRIP'
                  : thermalState === 'warm'
                    ? locale === 'en'
                      ? `MCB ${thermalLoadPct}% 🔥`
                      : `MCB ${thermalLoadPct}% 🔥`
                    : locale === 'en'
                      ? `MCB ${thermalLoadPct}%`
                      : `MCB ${thermalLoadPct}%`}
              </span>
            </span>
          )}
        </div>
        <span className="board-hint">{boardHintText}</span>
        <div className="board-hud-right">
          {/* Mobile-only quick work tools (Desktop uses the Slim Left Vertical Tool Rail) */}
          <button
            id="btn-open-catalog"
            type="button"
            className="board-tool-btn catalog-trigger-btn mobile-only-control"
            onClick={() => setPickerMode('add')}
            title={
              locale === 'en'
                ? `Open Electrical Parts Catalog (${LIGHTING_HARDWARE_CATALOG.length} parts)`
                : `Buka Katalog Alat Listrik (${LIGHTING_HARDWARE_CATALOG.length} komponen)`
            }
          >
            <LayoutGrid size={13} />
            <span>{locale === 'en' ? 'Catalog' : 'Katalog'}</span>
          </button>
          <button
            id="btn-hud-testpen"
            type="button"
            className={
              testpenMode
                ? 'board-tool-btn hud-tool-testpen-active mobile-only-control'
                : 'board-tool-btn mobile-only-control'
            }
            aria-pressed={testpenMode}
            onClick={toggleTestpenMode}
            title={
              locale === 'en'
                ? 'Toggle Testpen phase detector (T)'
                : 'Aktifkan Tespen cek listrik 230V (T)'
            }
          >
            <Zap size={13} />
            <span>{locale === 'en' ? 'Testpen' : 'Tespen'}</span>
          </button>
          <button
            id="btn-hud-avo"
            type="button"
            className={
              multimeterMode
                ? 'board-tool-btn hud-tool-avo-active mobile-only-control'
                : 'board-tool-btn mobile-only-control'
            }
            aria-pressed={multimeterMode}
            onClick={toggleMultimeterMode}
            title={
              locale === 'en'
                ? 'Toggle Digital Multimeter / AVO (A)'
                : 'Aktifkan Multimeter (AVO) Digital (A)'
            }
          >
            <Gauge size={13} />
            <span>{locale === 'en' ? 'AVO' : 'AVO'}</span>
          </button>

          <span
            className="board-progress-pill mobile-hud-secondary"
            title={
              locale === 'en'
                ? 'Completed modules on this device (100% SAFE)'
                : 'Modul selesai di perangkat ini (100% AMAN)'
            }
          >
            <Award size={12} />
            <span>
              {completedExercises.length}/{EXERCISES.length}
            </span>
          </span>
          <span className="board-wire-count mobile-hud-secondary">
            {t.wireCountLabel}: <strong>{wires.length}</strong>
          </span>
          <button
            id="btn-auto-tidy-wires"
            type="button"
            className="btn-auto-tidy"
            disabled={wires.length === 0}
            onClick={() => {
              autoTidyWires(effectiveComponents)
              pushToast(
                locale === 'en'
                  ? 'Wires tidied into conduit lanes (Ctrl+Z to undo)'
                  : 'Kabel dirapikan ke jalur pipa (Ctrl+Z untuk batal)',
                'success',
              )
            }}
            title={
              locale === 'en'
                ? 'Auto-tidy wires into clean 90° conduit lanes'
                : 'Rapikan semua kabel otomatis ke jalur pipa siku 90°'
            }
          >
            <Wand2 size={12} aria-hidden="true" />
            <span>{locale === 'en' ? 'Tidy' : 'Rapikan'}</span>
          </button>

          <button
            ref={hudMoreBtnRef}
            id="btn-hud-more-mobile"
            type="button"
            className={
              hasSecondaryHudActive
                ? 'board-tool-btn mobile-only-control hud-more-btn hud-more-btn-active'
                : 'board-tool-btn mobile-only-control hud-more-btn'
            }
            popoverTarget="hud-more-menu"
            popoverTargetAction="toggle"
            aria-haspopup="menu"
            aria-expanded={hudMoreOpen}
            aria-controls="hud-more-menu"
            aria-label={locale === 'en' ? 'More board tools' : 'Alat papan lainnya'}
            title={locale === 'en' ? 'More Tools' : 'Lainnya'}
          >
            <MoreHorizontal size={15} />
            {hasSecondaryHudActive && (
              <span className="hud-more-active-dot" aria-hidden="true" />
            )}
          </button>

          <div
            ref={hudMoreMenuRef}
            id="hud-more-menu"
            popover="auto"
            role="menu"
            aria-labelledby="btn-hud-more-mobile"
            className="top-popover-menu hud-more-menu"
          >
            <div className="hud-more-quick-row">
              <button
                id="hud-more-undo"
                type="button"
                className="hud-more-quick-btn"
                disabled={historyPast.length === 0}
                onClick={undo}
              >
                <Undo2 size={14} />
                <span>Undo</span>
              </button>
              <button
                id="hud-more-redo"
                type="button"
                className="hud-more-quick-btn"
                disabled={historyFuture.length === 0}
                onClick={redo}
              >
                <Redo2 size={14} />
                <span>Redo</span>
              </button>
              <span className="hud-more-progress-badge">
                <Award size={12} />
                <span>
                  {completedExercises.length}/{EXERCISES.length}
                </span>
              </span>
            </div>

            <div className="top-popover-divider" />

            <button
              id="hud-more-move"
              type="button"
              role="menuitem"
              className={
                editLayoutMode
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                toggleEditLayoutMode()
              }}
            >
              <Move size={15} />
              <span>{locale === 'en' ? 'Move Components' : 'Geser Komponen'}</span>
            </button>

            <button
              id="hud-more-night"
              type="button"
              role="menuitem"
              className={
                roomNightMode
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                handleToggleNightMode()
              }}
            >
              {roomNightMode ? <Sun size={15} /> : <Moon size={15} />}
              <span>
                {roomNightMode
                  ? locale === 'en'
                    ? 'Daylight Workbench'
                    : 'Mode Siang'
                  : locale === 'en'
                    ? 'Night Room View'
                    : 'Mode Ruang Gelap'}
              </span>
            </button>

            <button
              id="hud-more-3d"
              type="button"
              role="menuitem"
              className={
                view3dMode
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                handleToggleView3d()
              }}
            >
              <Box size={15} />
              <span>
                {view3dMode
                  ? locale === 'en'
                    ? 'Switch to 2D Flat'
                    : 'Kembali ke 2D Datar'
                  : locale === 'en'
                    ? '3D Desk Workbench'
                    : 'Meja Praktik 3D'}
              </span>
            </button>

            <button
              id="hud-more-exam"
              type="button"
              role="menuitem"
              className={
                examMode
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                handleToggleExamMode()
              }}
            >
              <Target size={15} />
              <span>
                {examMode
                  ? locale === 'en'
                    ? 'Exit Challenge'
                    : 'Keluar Tantangan'
                  : locale === 'en'
                    ? 'Fault Challenge'
                    : 'Tantangan Gangguan'}
              </span>
            </button>

            <div className="top-popover-divider" />

            <button
              id="hud-more-rotate"
              type="button"
              role="menuitem"
              className={
                boardOrientation === 'horizontal'
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                handleRotateBoard()
              }}
            >
              <RotateCw size={15} />
              <span>
                {boardOrientation === 'horizontal'
                  ? locale === 'en'
                    ? 'Normal Orientation (0°)'
                    : 'Orientasi Normal (0°)'
                  : locale === 'en'
                    ? 'Rotate Horizontal (90°)'
                    : 'Putar Horizontal (90°)'}
              </span>
            </button>

            <button
              id="hud-more-lock-orient"
              type="button"
              role="menuitem"
              className={
                orientationLocked
                  ? 'dock-menu-item dock-menu-item-active'
                  : 'dock-menu-item'
              }
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                handleToggleOrientationLock()
              }}
            >
              {orientationLocked ? <Lock size={15} /> : <Unlock size={15} />}
              <span>
                {orientationLocked
                  ? locale === 'en'
                    ? 'Unlock Orientation'
                    : 'Buka Kunci Orientasi'
                  : locale === 'en'
                    ? 'Lock Orientation'
                    : 'Kunci Orientasi Papan'}
              </span>
            </button>

            <div className="top-popover-divider" />

            <button
              id="hud-more-schematic"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                setSchematicOpen(true)
              }}
            >
              <GitBranch size={15} />
              <span>
                {locale === 'en'
                  ? 'IEC Schematic & SLD (Live)'
                  : 'Skema IEC & SLD (Live)'}
              </span>
            </button>

            <button
              id="hud-more-guidebook"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                openGuidebook('roadmap')
              }}
            >
              <BookMarked size={15} />
              <span>
                {locale === 'en'
                  ? 'Guidebook & Glossary'
                  : 'Buku Panduan & Glosarium'}
              </span>
            </button>

            <button
              id="hud-more-scenarios"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                openGuidebook('exercises')
              }}
            >
              <ClipboardCheck size={15} />
              <span>
                {locale === 'en'
                  ? `${BEGINNER_SCENARIOS.length} Beginner Exercises (${completedScenarioIds.length}/${BEGINNER_SCENARIOS.length})`
                  : `Latihan ${BEGINNER_SCENARIOS.length} Soal (${completedScenarioIds.length}/${BEGINNER_SCENARIOS.length})`}
              </span>
            </button>

            <button
              id="hud-more-3p-academy"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                setAcademyOpen(true)
              }}
            >
              <BookOpen size={15} />
              <span>
                {locale === 'en' ? '3Φ Starter Academy' : 'Belajar 3-Phase (3Φ)'}
              </span>
            </button>

            <button
              id="hud-more-blueprint"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                hudMoreMenuRef.current?.hidePopover()
                setBlueprintOpen(true)
              }}
            >
              <FileCode2 size={15} />
              <span>
                {locale === 'en' ? 'Import / Build Diagram' : 'Import / Rakit Diagram'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Fixed-height stage frame so floating Guide/Exam/Move/Scenario/FaultFinder & diagnostic overlays cause 0px board zoom-out */}
      <div
        className="board-stage-frame"
        data-board-orientation={boardOrientation}
        data-orientation-locked={orientationLocked ? 'true' : 'false'}
        data-panel-zone={isPanel3P ? 'panel3p' : 'lighting'}
      >
      <div
        className="board-mode-segment-pill"
        role="group"
        aria-label={locale === 'en' ? 'Installation mode indicator' : 'Indikator mode instalasi'}
      >
        <button
          id="btn-zone-lighting"
          type="button"
          className={!isPanel3P ? 'board-mode-seg-btn is-active-1p' : 'board-mode-seg-btn'}
          aria-pressed={!isPanel3P}
          onClick={() => setBoardZoneOverride('lighting')}
          title={
            locale === 'en'
              ? '1-Phase Lighting Workbench (230V · L/N/PE)'
              : 'Papan Instalasi Penerangan 1-Fasa (230V · L/N/PE)'
          }
        >
          <Lightbulb size={12} />
          <span>{locale === 'en' ? '1P Lighting' : '1P Penerangan'}</span>
        </button>
        <button
          id="btn-zone-panel3p"
          type="button"
          className={isPanel3P ? 'board-mode-seg-btn is-active-3p' : 'board-mode-seg-btn'}
          aria-pressed={isPanel3P}
          onClick={() => setBoardZoneOverride('panel3p')}
          title={
            locale === 'en'
              ? '3-Phase Industrial Box Panel (PHB · 400V R-S-T) — Lighting parts can still be added!'
              : 'Box Panel Listrik 3-Fasa (PHB · 400V R-S-T) — alat Penerangan tetap bisa ditambahkan!'
          }
        >
          <Box size={12} />
          <span>{locale === 'en' ? '3P Panel PHB' : '3P Panel PHB'}</span>
        </button>
      </div>
      {isPanel3P && (
        <div
          className="board-duct-segment-pill"
          role="group"
          aria-label={locale === 'en' ? 'Cable duct protection' : 'Duct pelindung kabel'}
        >
          <span className="board-duct-label">{locale === 'en' ? 'Duct' : 'Duct'}</span>
          {(
            [
              { id: 'off', en: 'Off', idLabel: 'Off' },
              { id: 'open', en: 'Open', idLabel: 'Terbuka' },
              { id: 'cover', en: 'Cover', idLabel: 'Tutup' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              id={`btn-duct-${opt.id}`}
              type="button"
              className={ductMode === opt.id ? 'board-mode-seg-btn is-active-duct' : 'board-mode-seg-btn'}
              aria-pressed={ductMode === opt.id}
              onClick={() => setDuctMode(opt.id)}
              title={
                opt.id === 'off'
                  ? locale === 'en'
                    ? 'Hide cable wiring ducts'
                    : 'Sembunyikan duct pelindung kabel'
                  : opt.id === 'open'
                    ? locale === 'en'
                      ? 'Show open slotted PVC cable ducts'
                      : 'Tampilkan duct kabel PVC terbuka (slot kabel terlihat)'
                    : locale === 'en'
                      ? 'Show snap-on PVC duct covers closed'
                      : 'Pasang penutup duct kabel PVC'
              }
            >
              <span>{locale === 'en' ? opt.en : opt.idLabel}</span>
            </button>
          ))}
        </div>
      )}
      {isPanel3P && (
        <div
          className="board-size-segment-pill"
          role="group"
          aria-label={locale === 'en' ? 'Standard industrial panel size' : 'Ukuran standar box panel'}
        >
          <span className="board-duct-label">{locale === 'en' ? 'Box' : 'Box'}</span>
          {(
            [
              { id: '400x600', label: '400×600', descEn: 'Compact PHB (400×600mm · 1 Motor DOL)', descId: 'Panel Compact (400×600mm · 1 Motor DOL)' },
              { id: '600x800', label: '600×800', descEn: 'Standard PHB (600×800mm · Rev-Fwd / Star-Delta)', descId: 'Panel Standar (600×800mm · Rev-Fwd / Star-Delta)' },
              { id: '800x1000', label: '800×1000', descEn: 'Large PHB (800×1000mm · Multi-Motor Industrial)', descId: 'Panel Besar (800×1000mm · Multi-Motor Industri)' },
            ] as const
          ).map((sz) => (
            <button
              key={sz.id}
              id={`btn-panel-size-${sz.id}`}
              type="button"
              className={panelSize === sz.id ? 'board-mode-seg-btn is-active-duct' : 'board-mode-seg-btn'}
              aria-pressed={panelSize === sz.id}
              onClick={() => {
                setPanelSize(sz.id)
                if (sz.id === '800x1000' && extraRails < 1) {
                  updateExtraRails(1)
                } else if (sz.id !== '800x1000' && extraRails > 0) {
                  updateExtraRails(-extraRails)
                }
              }}
              title={locale === 'en' ? sz.descEn : sz.descId}
            >
              <span>{sz.label}</span>
            </button>
          ))}
        </div>
      )}
      {isPanel3P && activeDoorSlotIdx !== null && (() => {
        const slot = DOOR_SLOTS[activeDoorSlotIdx]
        if (!slot) return null
        const DOOR_PICKER_ITEMS = [
          { id: 'ctrl-pb-start', labelEn: 'Start PB (NO)', labelId: 'Tombol Start (NO)', dot: '#16A34A', w: 124, h: 126 },
          { id: 'ctrl-pb-stop', labelEn: 'Stop PB (NC)', labelId: 'Tombol Stop (NC)', dot: '#DC2626', w: 124, h: 126 },
          { id: 'ctrl-estop', labelEn: 'Emergency Stop', labelId: 'Emergency Stop', dot: '#EAB308', w: 124, h: 126 },
          { id: 'ind-pilot-run', labelEn: 'Pilot RUN (Green)', labelId: 'Lampu RUN (Hijau)', dot: '#22C55E', w: 112, h: 112 },
          { id: 'ind-pilot-stop', labelEn: 'Pilot STOP (Red)', labelId: 'Lampu STOP (Merah)', dot: '#EF4444', w: 112, h: 112 },
          { id: 'ind-pilot-trip', labelEn: 'Pilot TRIP (Amber)', labelId: 'Lampu TRIP (Kuning)', dot: '#F59E0B', w: 112, h: 112 },
          { id: 'ind-pilot-rst', labelEn: 'Pilot R·S·T (3P)', labelId: 'Lampu Fasa R·S·T', dot: '#3B82F6', w: 132, h: 118 },
          { id: 'ctrl-selector-moa', labelEn: 'Selector M-O-A', labelId: 'Selektor M-O-A', dot: '#64748B', w: 124, h: 124 },
          { id: 'meter-3p-digital', labelEn: 'Panel Meter (V/A)', labelId: 'Panel Meter (V/A)', dot: '#0EA5E9', w: 136, h: 124 },
          { id: 'ind-buzzer-panel', labelEn: 'Alarm Buzzer', labelId: 'Buzzer Alarm', dot: '#F97316', w: 116, h: 116 },
        ] as const
        return (
          <div
            id="door-slot-picker-popover"
            className="door-slot-picker-popover"
            role="dialog"
            aria-label={locale === 'en' ? `Door Slot ${slot.idx + 1} Picker` : `Pilih Alat Slot Pintu ${slot.idx + 1}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="door-slot-picker-head">
              <span>
                {locale === 'en'
                  ? `Door Slot ${slot.idx + 1} — Install Control`
                  : `Slot Pintu ${slot.idx + 1} — Pasang Alat`}
              </span>
              <button
                type="button"
                className="exam-close-btn"
                onClick={() => setActiveDoorSlotIdx(null)}
                aria-label="Close"
              >
                <X size={13} />
              </button>
            </div>
            <div className="door-slot-picker-grid">
              {DOOR_PICKER_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="door-slot-picker-item"
                  onClick={() => {
                    addCatalogComponent(item.id, undefined, {
                      x: Math.round(slot.cx - item.w / 2),
                      y: Math.round(slot.cy - item.h / 2),
                    })
                    setActiveDoorSlotIdx(null)
                  }}
                >
                  <span className="door-slot-dot" style={{ background: item.dot }} />
                  <span>{locale === 'en' ? item.labelEn : item.labelId}</span>
                </button>
              ))}
            </div>
          </div>
        )
      })()}
      <div
        className="din-rail-floating-pill"
        role="group"
        aria-label={locale === 'en' ? 'DIN rail count' : 'Jumlah rel DIN'}
      >
        <button
          id="btn-rail-remove"
          type="button"
          className="zoom-rail-btn din-rail-step-btn"
          disabled={extraRails <= 0}
          onClick={() => updateExtraRails(-1)}
          title={
            locale === 'en'
              ? 'Remove bottom DIN rail (min 3)'
              : 'Kurangi rel DIN bawah (min 3)'
          }
          aria-label={locale === 'en' ? 'Remove DIN rail' : 'Kurangi rel DIN'}
        >
          −
        </button>
        <span
          id="din-rail-count-label"
          className="din-rail-count-label"
          title={
            locale === 'en'
              ? `${3 + extraRails} DIN rails active (scroll down for extra rails)`
              : `${3 + extraRails} rel DIN aktif (scroll ke bawah untuk rel tambahan)`
          }
        >
          {3 + extraRails} {locale === 'en' ? 'Rails' : 'Rel'}
        </span>
        <button
          id="btn-rail-add"
          type="button"
          className="zoom-rail-btn din-rail-step-btn"
          disabled={extraRails >= 4}
          onClick={() => updateExtraRails(1)}
          title={
            locale === 'en'
              ? 'Add extra DIN rail below with scrollbar (max 7)'
              : 'Tambah rel DIN ke bawah dengan scrollbar (maks 7)'
          }
          aria-label={locale === 'en' ? 'Add DIN rail' : 'Tambah rel DIN'}
        >
          +
        </button>
      </div>
      {/* Slim Floating Left Vertical Tool Rail (Desktop CAD Ergonomics — comfortable sizing) */}
      <aside
        className="board-left-tool-rail desktop-only-control"
        aria-label={locale === 'en' ? 'Workbench tools' : 'Alat kerja papan'}
      >
        <button
          id="btn-rail-testpen"
          type="button"
          className={
            testpenMode ? 'left-rail-btn left-rail-testpen-active' : 'left-rail-btn'
          }
          aria-pressed={testpenMode}
          onClick={toggleTestpenMode}
          title={locale === 'en' ? 'Testpen Detector (T)' : 'Tespen 230V (T)'}
        >
          <Zap size={19} />
          <span>{locale === 'en' ? 'Testpen' : 'Tespen'}</span>
        </button>
        <button
          id="btn-rail-avo"
          type="button"
          className={
            multimeterMode ? 'left-rail-btn left-rail-avo-active' : 'left-rail-btn'
          }
          aria-pressed={multimeterMode}
          onClick={toggleMultimeterMode}
          title={locale === 'en' ? 'Multimeter / AVO (A)' : 'Multimeter AVO (A)'}
        >
          <Gauge size={19} />
          <span>AVO</span>
        </button>
        <button
          id="btn-rail-move"
          type="button"
          className={
            editLayoutMode ? 'left-rail-btn left-rail-move-active' : 'left-rail-btn'
          }
          aria-pressed={editLayoutMode}
          onClick={toggleEditLayoutMode}
          title={locale === 'en' ? 'Move Components (M)' : 'Geser Alat (M)'}
        >
          <Move size={19} />
          <span>{locale === 'en' ? 'Move' : 'Geser'}</span>
        </button>
        <span className="left-rail-divider" aria-hidden="true" />
        <button
          id="btn-room-night-mode"
          type="button"
          className={
            roomNightMode ? 'left-rail-btn left-rail-night-active' : 'left-rail-btn'
          }
          aria-pressed={roomNightMode}
          onClick={handleToggleNightMode}
          title={locale === 'en' ? 'Night Room Lighting' : 'Mode Ruang Gelap'}
        >
          {roomNightMode ? <Sun size={19} /> : <Moon size={19} />}
          <span>{roomNightMode ? (locale === 'en' ? 'Day' : 'Siang') : (locale === 'en' ? 'Night' : 'Malam')}</span>
        </button>
        <button
          id="btn-3d-view"
          type="button"
          className={
            view3dMode ? 'left-rail-btn left-rail-3d-active' : 'left-rail-btn'
          }
          aria-pressed={view3dMode}
          onClick={handleToggleView3d}
          title={locale === 'en' ? 'Toggle 3D Desk View' : 'Tampilan 3D'}
        >
          <Box size={19} />
          <span>{view3dMode ? '2D' : '3D'}</span>
        </button>
        <span className="left-rail-divider" aria-hidden="true" />
        <button
          id="btn-undo"
          type="button"
          className="left-rail-btn left-rail-history-btn"
          disabled={historyPast.length === 0}
          onClick={undo}
          title={locale === 'en' ? 'Undo (Ctrl+Z)' : 'Urungkan (Ctrl+Z)'}
          aria-label="Undo (Ctrl+Z)"
        >
          <Undo2 size={18} />
          <span>{locale === 'en' ? 'Undo' : 'Undo'}</span>
        </button>
        <button
          id="btn-redo"
          type="button"
          className="left-rail-btn left-rail-history-btn"
          disabled={historyFuture.length === 0}
          onClick={redo}
          title={locale === 'en' ? 'Redo (Ctrl+Y)' : 'Ulangi (Ctrl+Y)'}
          aria-label="Redo (Ctrl+Y)"
        >
          <Redo2 size={18} />
          <span>{locale === 'en' ? 'Redo' : 'Redo'}</span>
        </button>
      </aside>
      {showLiveDiagnostics && (
        <div
          id="live-diagnostic-banner"
          className={
            sim.diagnostics[0].severity === 'warning'
              ? 'live-diag-banner live-diag-warn live-diag-floating'
              : 'live-diag-banner live-diag-info live-diag-floating'
          }
          role="status"
        >
          <div className="live-diag-icon" aria-hidden="true">
            <Lightbulb size={14} />
          </div>
          <div className="live-diag-copy">
            <strong>
              {locale === 'en'
                ? sim.diagnostics[0].titleEn
                : sim.diagnostics[0].titleId}
            </strong>
            <span>
              {locale === 'en'
                ? sim.diagnostics[0].detailEn
                : sim.diagnostics[0].detailId}
            </span>
          </div>
          <button
            id="btn-dismiss-diagnostic"
            type="button"
            className="exam-close-btn"
            onClick={() => setDismissedDiagSig(diagSignature)}
            aria-label={locale === 'en' ? 'Dismiss diagnostic' : 'Tutup petunjuk'}
          >
            <X size={12} />
          </button>
        </div>
      )}
      {(examMode ||
        (guidedMode && guidedStep) ||
        editLayoutMode ||
        (activeScenario !== null && scenarioEval) ||
        faultMission) && (
      <div className="board-top-overlays">
      {/* Beginner Scenario Mission Banner */}
      {activeScenario && scenarioEval && (
        <div
          id="active-scenario-banner"
          className={
            scenarioEval.passed
              ? 'scenario-mission-banner scenario-mission-passed'
              : 'scenario-mission-banner'
          }
          role="status"
        >
          <div className="scenario-mission-head">
            <div className="scenario-mission-title-wrap">
              <span className="scenario-mission-badge">
                {scenarioEval.passed
                  ? locale === 'en'
                    ? `✓ EX #${activeScenario.number} PASSED`
                    : `✓ SOAL #${activeScenario.number} LULUS`
                  : locale === 'en'
                    ? `📋 EXERCISE #${activeScenario.number}`
                    : `📋 SOAL #${activeScenario.number}`}
              </span>
              <strong>
                {locale === 'en' ? activeScenario.titleEn : activeScenario.titleId}
              </strong>
            </div>
            <div className="scenario-mission-actions">
              <button
                id="btn-ghost-wire-hint"
                type="button"
                className="exam-action-btn ghost-hint-btn"
                onClick={triggerGhostHint}
                title={
                  locale === 'en'
                    ? 'Show a temporary Socratic ghost wire for the next safe connection (does not auto-wire)'
                    : 'Tampilkan garis bantu transparan sementara untuk 1 sambungan berikutnya (tanpa auto-kabel)'
                }
              >
                <Sparkles size={12} />
                <span>{locale === 'en' ? 'Ghost Wire' : 'Garis Bantu'}</span>
              </button>
              <button
                type="button"
                className="exam-action-btn"
                onClick={() => setScenarioHintOpen((h) => !h)}
              >
                <HelpCircle size={12} />
                <span>
                  {scenarioHintOpen
                    ? locale === 'en'
                      ? 'Hide Hint'
                      : 'Tutup Hint'
                    : locale === 'en'
                      ? 'Hint'
                      : 'Petunjuk'}
                </span>
              </button>
              <button
                type="button"
                className="exam-action-btn"
                onClick={() => openGuidebook('exercises')}
              >
                <ClipboardCheck size={12} />
                <span>{locale === 'en' ? 'All 10' : 'Daftar Soal'}</span>
              </button>
              <button
                id="btn-close-active-scenario"
                type="button"
                className="exam-close-btn"
                onClick={() => setActiveScenario(null)}
                aria-label={locale === 'en' ? 'Exit exercise' : 'Keluar soal'}
              >
                <X size={13} />
              </button>
            </div>
          </div>
          <div className="scenario-checks-row">
            {scenarioEval.checks.map((chk) => (
              <span
                key={chk.id}
                className={
                  chk.passed
                    ? 'scenario-check-chip scenario-check-ok'
                    : 'scenario-check-chip'
                }
              >
                {chk.passed ? <CheckCircle2 size={12} /> : <span className="scenario-check-dot" />}
                <span>{locale === 'en' ? chk.labelEn : chk.labelId}</span>
              </span>
            ))}
          </div>
          {scenarioHintOpen && (
            <div className="scenario-mission-hint">
              💡 {locale === 'en' ? activeScenario.hintEn : activeScenario.hintId}
            </div>
          )}
        </div>
      )}

      {/* Fault Finder Mini-Game Banner */}
      {faultMission && (
        <div id="fault-finder-banner" className="fault-finder-banner" role="status">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <strong>
              🔍 {locale === 'en' ? `Fault Finder: ${faultMission.titleEn}` : `Cari Kerusakan: ${faultMission.titleId}`}
            </strong>
            <span>
              {faultHintOpen
                ? locale === 'en'
                  ? `💡 ${faultMission.hintEn}`
                  : `💡 ${faultMission.hintId}`
                : locale === 'en'
                  ? faultMission.symptomEn
                  : faultMission.symptomId}
            </span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="exam-action-btn"
              onClick={() => setFaultHintOpen((h) => !h)}
            >
              <span>{faultHintOpen ? (locale === 'en' ? 'Hide Hint' : 'Tutup Hint') : locale === 'en' ? 'Hint' : 'Petunjuk'}</span>
            </button>
            <button
              type="button"
              className="exam-action-btn"
              onClick={() => {
                const hasActiveLoad =
                  sim.energizedLampIds.length > 0 ||
                  sim.motorRunning ||
                  sim.energizedSocketIds.length > 0
                if (
                  sim.isSafePass &&
                  hasActiveLoad &&
                  sim.diagnostics.length === 0 &&
                  !sim.shortCircuit &&
                  !sim.mcbTripped
                ) {
                  setFaultMission(null)
                  pushToast(
                    locale === 'en'
                      ? '✅ Fault fixed! Circuit passed safety inspection.'
                      : '✅ Kerusakan berhasil diperbaiki! Rangkaian kembali aman.',
                    'success',
                  )
                } else {
                  pushToast(
                    locale === 'en'
                      ? '⚠ Still has a wiring issue or dead load — check with Testpen / Mentor AI.'
                      : '⚠ Masih ada masalah kabel atau beban belum menyala — cek pakai Tespen / Mentor AI.',
                    'info',
                  )
                }
              }}
            >
              <CheckCircle2 size={12} />
              <span>{locale === 'en' ? 'Check Fix' : 'Cek Perbaikan'}</span>
            </button>
            <button
              type="button"
              className="exam-close-btn"
              onClick={() => setFaultMission(null)}
              aria-label={locale === 'en' ? 'Exit Fault Finder' : 'Keluar Cari Kerusakan'}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Fault-Finding Practice Challenge Banner */}
      {examMode && (() => {
        const briefing = pickExamFaultPreset(activeExercise, examAttempt)
        const text = getExamBriefingText(briefing, locale)
        const passed = examPassedSeconds !== null
        const displayTime = formatExamTimer(
          passed ? examPassedSeconds : examElapsed,
        )
        return (
          <div
            className={
              passed ? 'exam-banner exam-banner-passed' : 'exam-banner'
            }
            role="status"
          >
            <div className="exam-banner-left">
              <span
                className={
                  passed ? 'exam-timer-badge exam-timer-passed' : 'exam-timer-badge'
                }
              >
                {passed
                  ? `🏆 ${locale === 'en' ? 'SOLVED' : 'SELESAI'} · ${displayTime}`
                  : `🎯 ${locale === 'en' ? 'DRILL' : 'LATIHAN'} · ${displayTime}`}
              </span>
              <div className="exam-banner-copy">
                <strong>
                  {passed
                    ? locale === 'en'
                      ? 'Fault diagnosed & fixed — 100/100 IEC/PUIL Compliant!'
                      : 'Gangguan berhasil diperbaiki — 100/100 Standar PUIL!'
                    : text.title}
                </strong>
                {!passed && showExamHint && (
                  <span className="exam-banner-hint">{text.hint}</span>
                )}
              </div>
            </div>
            <div className="exam-banner-actions">
              {!passed && (
                <button
                  id="btn-exam-hint"
                  type="button"
                  className="exam-action-btn"
                  onClick={() => setShowExamHint((h) => !h)}
                >
                  <span>
                    {showExamHint
                      ? locale === 'en'
                        ? 'Hide Hint'
                        : 'Tutup Hint'
                      : locale === 'en'
                        ? '💡 Show Hint'
                        : '💡 Lihat Hint'}
                  </span>
                </button>
              )}
              {passed && (
                <button
                  id="btn-exam-print"
                  type="button"
                  className="exam-action-btn exam-print-btn"
                  onClick={() => window.print()}
                >
                  <Printer size={12} />
                  <span>{locale === 'en' ? 'Print PDF' : 'Cetak PDF'}</span>
                </button>
              )}
              <button
                id="btn-exam-next"
                type="button"
                className="exam-action-btn"
                onClick={() => {
                  setShowExamHint(false)
                  startExamMode(true)
                }}
              >
                <RotateCcw size={12} />
                <span>{locale === 'en' ? 'New Fault' : 'Soal Baru'}</span>
              </button>
              <button
                id="btn-exam-exit"
                type="button"
                className="exam-close-btn"
                onClick={() => {
                  setShowExamHint(false)
                  exitExamMode()
                }}
                title={locale === 'en' ? 'Exit Challenge' : 'Keluar Tantangan'}
                aria-label="Exit Challenge"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )
      })()}

      {/* Step-by-Step Guided Beginner Banner */}
      {guidedMode && guidedStep && (
        <div className="guided-banner" role="status">
          <div className="guided-banner-left">
            <span className="guided-step-badge">
              {guidedStep.isComplete
                ? locale === 'en'
                  ? '✓ COMPLETE'
                  : '✓ SELESAI'
                : locale === 'en'
                  ? `STEP ${guidedStep.stepNumber}/${guidedStep.totalSteps}`
                  : `LANGKAH ${guidedStep.stepNumber}/${guidedStep.totalSteps}`}
            </span>
            {!guidedStep.isComplete &&
              (guidedStep.stageEn || guidedStep.stageId) && (
                <span className="guided-stage-pill">
                  {locale === 'en' ? guidedStep.stageEn : guidedStep.stageId}
                </span>
              )}
            <div className="guided-step-stack">
              <span className="guided-step-text">
                {locale === 'en'
                  ? guidedStep.instructionEn
                  : guidedStep.instructionId}
              </span>
              {!guidedStep.isComplete &&
                (guidedStep.tipEn || guidedStep.tipId) && (
                  <span className="guided-step-tip">
                    💡 {locale === 'en' ? guidedStep.tipEn : guidedStep.tipId}
                  </span>
                )}
            </div>
          </div>
          <div className="guided-banner-actions">
            {!guidedStep.isComplete && guidedStep.nextWire && (
              <button
                id="btn-guided-ghost-hint"
                type="button"
                className="guided-sync-btn ghost-hint-btn"
                onClick={triggerGhostHint}
                title={
                  locale === 'en'
                    ? 'Preview a temporary dashed ghost wire for this step'
                    : 'Tampilkan garis bantu putus-putus sementara untuk langkah ini'
                }
              >
                <Sparkles size={12} />
                <span>{locale === 'en' ? 'Ghost Wire' : 'Garis Bantu'}</span>
              </button>
            )}
            {guidedStep.wireType && selectedWireType !== guidedStep.wireType && (
              <button
                id="btn-guided-sync-wire"
                type="button"
                className="guided-sync-btn"
                onClick={() => setSelectedWireType(guidedStep.wireType!)}
              >
                {locale === 'en'
                  ? `Use ${guidedStep.wireType} Wire`
                  : `Pilih Kabel ${guidedStep.wireType}`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sandbox / Edit Layout Spawner Bar */}
      {editLayoutMode && (
        <div className="sandbox-add-bar" role="toolbar" aria-label="Add hardware components">
          <span className="sandbox-bar-label">
            {locale === 'en' ? 'Add Hardware:' : 'Tambah Komponen:'}
          </span>
          {spawnOptions.map((opt) => (
            <button
              key={opt.kind}
              id={`btn-add-${opt.kind}`}
              type="button"
              className="sandbox-add-chip"
              onClick={() => addCustomComponent(opt.kind)}
            >
              <Plus size={12} />
              <span>{locale === 'en' ? opt.labelEn : opt.labelId}</span>
            </button>
          ))}
          {(Object.keys(positionOverrides).length > 0 ||
            customComponents.length > 0) && (
            <button
              id="btn-reset-layout"
              type="button"
              className="sandbox-reset-chip"
              onClick={resetLayout}
            >
              <RotateCcw size={12} />
              <span>{locale === 'en' ? 'Reset' : 'Reset'}</span>
            </button>
          )}
        </div>
      )}
      </div>
      )}

      <div
        className={[
          'board-svg-scroller',
          extraRails > 0 ? 'board-has-extra-rails' : '',
          boardZoomed ? 'board-zoomed' : '',
          view3dMode ? 'board-3d-stage' : '',
          boardOrientation === 'horizontal' ? 'board-rotated-horizontal' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <svg
          ref={svgRef}
          viewBox={
            isPanel3P
              ? `${camX - 434} ${camY} ${Math.max(panelRightX + 462, 1260) / zoomLevel} ${camH + 34}`
              : `${camX} ${camY} ${camW} ${camH}`
          }
          className={
            [
              'wiring-svg',
              orbiting
                ? 'wiring-svg-orbiting'
                : orbitDragMode && view3dMode
                  ? 'wiring-svg-orbit-ready'
                  : panning
                    ? 'wiring-svg-panning'
                    : zoomLevel > 1.02
                      ? 'wiring-svg-pannable'
                      : '',
              view3dMode ? 'wiring-svg-3d' : '',
              boardOrientation === 'horizontal' ? 'wiring-svg-horizontal' : '',
            ]
              .filter(Boolean)
              .join(' ')
          }
          style={{
            ...(extraRails > 0
              ? {
                  height: `${(BOARD_H / BASE_BOARD_H) * 100}%`,
                  minHeight: `${(BOARD_H / BASE_BOARD_H) * 100}%`,
                  flexShrink: 0,
                }
              : {}),
            ...(testpenMode ? { cursor: getTestpenCursorCss() } : {}),
            ...(editLayoutMode || (view3dMode && orbitDragMode)
              ? { touchAction: 'none' }
              : {}),
            ...(boardOrientation === 'horizontal'
              ? {
                  transform: view3dMode
                    ? `rotateX(${tiltDeg}deg) rotateZ(${90 + yawDeg}deg) scale(0.92)`
                    : 'rotate(90deg)',
                }
              : view3dMode
                ? {
                    transform: `rotateX(${tiltDeg}deg) rotateZ(${yawDeg}deg)`,
                  }
                : {}),
          }}
          onPointerDown={handlePointerDownSvg}
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            setDragging(null)
            setActiveSnap(null)
            setPanning(null)
            setOrbiting(null)
          }}
          onPointerLeave={() => {
            setPanning(null)
            setOrbiting(null)
          }}
          onPointerCancel={() => {
            setDragging(null)
            setActiveSnap(null)
            setPanning(null)
            setOrbiting(null)
          }}
          onContextMenu={(e) => {
            if (view3dMode && !orientationLocked) {
              e.preventDefault()
              return
            }
            if (pendingPin) {
              e.preventDefault()
              cancelPendingPin()
            } else if (selectedWireId) {
              e.preventDefault()
              setSelectedWireId(null)
            }
          }}
          onClick={(e) => {
            if (pendingPin) {
              if (snappedPin) {
                handlePinClick(snappedPin.componentId, snappedPin.pinId)
                return
              }
              const pt = getSvgCoords(e)
              if (pt) addPendingWaypoint(pt)
            } else {
              if (testedPin) setTestedPin(null)
              if (selectedWireId) setSelectedWireId(null)
              if (selectedComponentId) selectComponent(null)
            }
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

          <filter id="snapPopoverShadow" x="-25%" y="-35%" width="150%" height="190%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" />
            <feOffset dx="0" dy="3" />
            <feComponentTransfer>
              <feFuncA type="linear" slope={isLight && !roomNightMode ? 0.16 : 0.48} />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="wireContactShadow" x="-12%" y="-12%" width="124%" height="130%">
            <feDropShadow
              dx={view3dMode ? 1.6 : 0.9}
              dy={view3dMode ? 3.8 : 2.6}
              stdDeviation={view3dMode ? 2.5 : 2.1}
              floodColor="#0F172A"
              floodOpacity={isLight && !roomNightMode ? 0.24 : 0.54}
            />
          </filter>

          <filter id="ledGlowGreen" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="ledGlowAmber" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="ledGlowRed" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <pattern
            id="peHelicalStripe"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="12" height="12" fill="#1F8A4C" />
            <rect x="0" y="0" width="4.2" height="12" fill="#EAB308" />
          </pattern>

          <linearGradient id="ferruleMetalGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="35%" stopColor="#FDE68A" />
            <stop offset="65%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>

          <linearGradient id="panelBackplate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#141923'} />
            <stop offset="100%" stopColor={isLight ? '#F1F5F9' : '#0C1017'} />
          </linearGradient>

          <linearGradient id="dinRailMetal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLight ? '#E2E8F0' : '#64748B'} />
            <stop offset="18%" stopColor={isLight ? '#F8FAFC' : '#CBD5E1'} />
            <stop offset="36%" stopColor={isLight ? '#CBD5E1' : '#64748B'} />
            <stop offset="52%" stopColor={isLight ? '#94A3B8' : '#334155'} />
            <stop offset="76%" stopColor={isLight ? '#E2E8F0' : '#94A3B8'} />
            <stop offset="90%" stopColor={isLight ? '#CBD5E1' : '#475569'} />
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

          <linearGradient id="castIronMotor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="28%" stopColor="#1E293B" />
            <stop offset="72%" stopColor="#162032" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          <radialGradient id="brassScrew" cx="32%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="32%" stopColor="#FACC15" />
            <stop offset="68%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#713F12" />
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

          <linearGradient id="panelBackplateNight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#070B14" />
            <stop offset="100%" stopColor="#0D1424" />
          </linearGradient>

          <radialGradient id="ambientWarmPool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.68" />
            <stop offset="42%" stopColor="#F59E0B" stopOpacity="0.32" />
            <stop offset="78%" stopColor="#D97706" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="ambientCoolPool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.68" />
            <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="80%" stopColor="#0284C7" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="ambientEmergencyPool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#22C55E" stopOpacity="0.32" />
            <stop offset="82%" stopColor="#16A34A" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
          </radialGradient>

          <clipPath id="panelBackplateClip">
            <rect x={14} y={14} width={1172} height={BOARD_H - 28} rx={20} />
          </clipPath>

          <pattern id="panelDotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle
              cx="12"
              cy="12"
              r="1"
              fill={roomNightMode ? '#334155' : isLight ? '#CBD5E1' : '#1E293B'}
              opacity={roomNightMode ? 0.35 : 0.48}
            />
          </pattern>

          <linearGradient
            id="panelSpecular3D"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
            gradientTransform={`rotate(${Math.round(yawDeg * 1.4)}, 0.5, 0.5)`}
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={roomNightMode ? 0.04 : 0.28} />
            <stop offset="38%" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="56%" stopColor="#93C5FD" stopOpacity={roomNightMode ? 0.06 : 0.1} />
            <stop offset="100%" stopColor="#0F172A" stopOpacity={roomNightMode ? 0.2 : 0.06} />
          </linearGradient>
        </defs>

        {/* Physical 3D Beveled Panel Slab Thickness (visible when 3D Desk View is active) */}
        {view3dMode && (() => {
          const slabY = Math.round(7 + Math.sin((Math.max(6, tiltDeg) * Math.PI) / 180) * 11)
          const slabX = Math.round(-Math.sin((yawDeg * Math.PI) / 180) * 8)
          return (
            <g pointerEvents="none" className="board-3d-slab-chassis">
              <rect
                x={14 + slabX}
                y={14 + slabY}
                width={1172}
                height={BOARD_H - 28}
                rx={20}
                fill={roomNightMode || !isLight ? '#1E293B' : '#94A3B8'}
                stroke={roomNightMode || !isLight ? '#0F172A' : '#64748B'}
                strokeWidth={1.6}
              />
              {/* Subtle metallic underside bevel highlight */}
              <rect
                x={16 + slabX * 0.5}
                y={14 + slabY * 0.55}
                width={1168}
                height={BOARD_H - 28}
                rx={19}
                fill={roomNightMode || !isLight ? '#334155' : '#CBD5E1'}
                opacity={0.7}
              />
            </g>
          )
        })()}

        {/* Architectural Panel Backplate (Style C clean compact cabinet for 3P Panel PHB, open workbench for 1P Lighting) */}
        <rect
          data-board-bg="true"
          x={14}
          y={14}
          width={panelBodyW}
          height={BOARD_H - 28}
          rx={isPanel3P ? 12 : 20}
          fill={roomNightMode ? 'url(#panelBackplateNight)' : 'url(#panelBackplate)'}
          stroke={
            isPanel3P
              ? roomNightMode || !isLight
                ? '#475569'
                : '#64748B'
              : view3dMode
                ? roomNightMode || !isLight
                  ? '#475569'
                  : '#CBD5E1'
                : roomNightMode
                  ? '#1E293B'
                  : isLight
                    ? '#E2E8F0'
                    : '#273142'
          }
          strokeWidth={isPanel3P ? 3 : view3dMode ? 2 : 1.5}
        />
        <rect
          data-board-bg="true"
          x={14}
          y={14}
          width={panelBodyW}
          height={BOARD_H - 28}
          rx={isPanel3P ? 12 : 20}
          fill="url(#panelDotGrid)"
          pointerEvents="none"
        />

        {/* Hybrid 3-Phase Open Electrical Panel (Style C Clean Body + Style B Realistic Open Door + Optional Cable Ducts) */}
        {isPanel3P && (
          <g className="panel-3p-enclosure" pointerEvents="none">
            {/* Style C: Thin recessed inner cabinet lip & crisp architectural corner framing */}
            <rect
              x={20}
              y={20}
              width={panelBodyW - 12}
              height={BOARD_H - 40}
              rx={8}
              fill="none"
              stroke={isLight ? '#CBD5E1' : '#334155'}
              strokeWidth={1.2}
            />

            {/* Top Copper Busbar Strip Hint (R · S · T) — open top-right space above Rail 1 */}
            <g transform={`translate(${panelRightX - 294}, 31)`} opacity={0.92}>
              <rect x={0} y={0} width={205} height={5} rx={2} fill="#C2783C" stroke="#92400E" strokeWidth={0.5} />
              <rect x={0} y={8} width={205} height={5} rx={2} fill="#C2783C" stroke="#92400E" strokeWidth={0.5} />
              <rect x={0} y={16} width={205} height={5} rx={2} fill="#C2783C" stroke="#92400E" strokeWidth={0.5} />
              <circle cx={14} cy={2.5} r={2.1} fill="#92400E" />
              <circle cx={14} cy={10.5} r={2.1} fill="#111827" />
              <circle cx={14} cy={18.5} r={2.1} fill="#64748B" />
              <text
                x={214}
                y={14}
                fill={isLight ? '#64748B' : '#94A3B8'}
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize={8.2}
                fontWeight={700}
              >
                R·S·T 400V
              </text>
            </g>

            {/* Optional PVC Cable Wiring Duct Base (Slotted channel sits behind wires; Cover lids render ABOVE wires!) */}
            {ductMode !== 'off' && (
              <g className="panel-cable-ducts" opacity={0.82}>
                {panelDuctRects.map((d, idx) => (
                  <g key={`duct-base-${idx}`}>
                    <rect
                      x={d.x}
                      y={d.y}
                      width={d.w}
                      height={d.h}
                      rx={3}
                      fill={isLight ? '#E2E8F0' : '#1E293B'}
                      stroke={isLight ? '#94A3B8' : '#475569'}
                      strokeWidth={1.1}
                    />
                    {/* Slotted PVC fingers along horizontal ducts */}
                    {!d.vert && (
                      <>
                        {Array.from({ length: Math.max(1, Math.floor((d.w - 18) / 22)) }, (_, s) => (
                          <g key={s}>
                            <rect
                              x={d.x + 10 + s * 22}
                              y={d.y + 2}
                              width={10}
                              height={5}
                              rx={1}
                              fill={isLight ? '#94A3B8' : '#0F172A'}
                              opacity={0.5}
                            />
                            <rect
                              x={d.x + 10 + s * 22}
                              y={d.y + d.h - 7}
                              width={10}
                              height={5}
                              rx={1}
                              fill={isLight ? '#94A3B8' : '#0F172A'}
                              opacity={0.5}
                            />
                          </g>
                        ))}
                      </>
                    )}
                    {/* Slotted PVC fingers along vertical ducts (cabinet + door hinge) */}
                    {d.vert && (
                      <>
                        {Array.from({ length: Math.max(1, Math.floor((d.h - 20) / 20)) }, (_, s) => (
                          <rect
                            key={s}
                            x={d.x + 3}
                            y={d.y + 10 + s * 20}
                            width={d.w - 6}
                            height={9}
                            rx={1.5}
                            fill={isLight ? '#94A3B8' : '#0F172A'}
                            opacity={0.46}
                          />
                        ))}
                      </>
                    )}
                  </g>
                ))}
              </g>
            )}

            {/* Top-center industrial PHB nameplate seated cleanly on top bezel */}
            <g transform={`translate(${panelCenterX - 185}, 3)`}>
              <rect
                x={0}
                y={0}
                width={370}
                height={21}
                rx={6}
                fill={isLight ? '#0F172A' : '#020617'}
                stroke={isLight ? '#475569' : '#64748B'}
                strokeWidth={1.2}
              />
              <circle cx={8} cy={5.5} r={1.6} fill="#94A3B8" />
              <circle cx={362} cy={5.5} r={1.6} fill="#94A3B8" />
              <circle cx={8} cy={15.5} r={1.6} fill="#94A3B8" />
              <circle cx={362} cy={15.5} r={1.6} fill="#94A3B8" />
              <circle cx={26} cy={10.5} r={3.2} fill="#B45309" stroke="#FDE68A" strokeWidth={0.7} />
              <circle cx={35} cy={10.5} r={3.2} fill="#111827" stroke="#94A3B8" strokeWidth={0.7} />
              <circle cx={44} cy={10.5} r={3.2} fill="#64748B" stroke="#E2E8F0" strokeWidth={0.7} />
              <circle cx={53} cy={10.5} r={3.2} fill="#2563EB" stroke="#93C5FD" strokeWidth={0.7} />
              <circle cx={62} cy={10.5} r={3.2} fill="#16A34A" stroke="#FEF08A" strokeWidth={1.1} />
              <text
                x={208}
                y={14}
                textAnchor="middle"
                fill="#F8FAFC"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize={9.6}
                fontWeight={800}
                letterSpacing="0.06em"
              >
                {locale === 'en'
                  ? `PANEL PHB · ${PANEL_SIZE_PRESETS[panelSize].label}mm · 400V`
                  : `PANEL PHB · ${PANEL_SIZE_PRESETS[panelSize].label}mm · 400V`}
              </text>
            </g>

            {/* WIDE PARALLELOGRAM SWUNG-OPEN INDUSTRIAL STEEL DOOR (Matches Paint reference + 8 modular punch-out slots!) */}
            <g className="panel-open-door-b">
              {/* Soft ground shadow cast behind open parallelogram door */}
              <polygon
                points={`-406,62 12,18 12,${BOARD_H - 18} -406,${BOARD_H + 26}`}
                fill="rgba(15, 23, 42, 0.14)"
                transform="translate(-5, 9)"
              />
              {/* Steel door outer edge/thickness (parallelogram: both top & bottom slope downward to the left) */}
              <polygon
                points={`-414,54 10,16 10,${BOARD_H - 16} -414,${BOARD_H + 22}`}
                fill={isLight ? '#94A3B8' : '#334155'}
                stroke={isLight ? '#475569' : '#64748B'}
                strokeWidth={2}
              />
              {/* Inner RAL 7035 door leaf */}
              <polygon
                points={`-404,61 4,22 4,${BOARD_H - 22} -404,${BOARD_H + 17}`}
                fill={isLight ? '#E2E8F0' : '#1E293B'}
                stroke={isLight ? '#64748B' : '#475569'}
                strokeWidth={1.2}
              />
              {/* Inner rubber gasket parallelogram */}
              <polygon
                points={`-394,71 -6,34 -6,${BOARD_H - 34} -394,${BOARD_H + 3}`}
                fill="none"
                stroke={isLight ? '#475569' : '#0F172A'}
                strokeWidth={1.5}
                strokeDasharray="5 3"
                opacity={0.48}
              />

              {/* Door top header plate (sloped cleanly along top bezel, clear of Slot 1-2 captions) */}
              <g transform="translate(-214, 44) rotate(-5.2)">
                <rect
                  x={-110}
                  y={-10}
                  width={220}
                  height={18}
                  rx={5}
                  fill={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(15,23,42,0.55)'}
                  stroke={isLight ? '#94A3B8' : '#475569'}
                  strokeWidth={0.9}
                />
                <text
                  x={0}
                  y={2}
                  textAnchor="middle"
                  fill={isLight ? '#334155' : '#CBD5E1'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={7.8}
                  fontWeight={800}
                  letterSpacing="0.05em"
                >
                  {locale === 'en' ? 'DOOR PANEL · 8 MODULAR SLOTS' : 'PINTU PANEL · 8 SLOT MODULAR'}
                </text>
              </g>

              {/* 8 Modular Punch-Out Cutout Slots (Sheared flush with the parallelogram door plane!) */}
              <g transform="translate(10, 0) skewY(-5.12) translate(-10, 0)">
              {DOOR_SLOTS.map((slot) => {
                const isOccupied = occupiedDoorSlotIndices.has(slot.idx)
                const isActive = activeDoorSlotIdx === slot.idx
                if (isOccupied) return null
                const sw = 128
                const sh = 104
                const sx = slot.cx - sw / 2
                const sy = slot.cy - sh / 2
                return (
                  <g
                    key={`door-slot-${slot.idx}`}
                    id={`door-slot-${slot.idx}`}
                    className="panel-door-slot"
                    pointerEvents="all"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      selectComponent(null)
                      setSelectedWireId(null)
                      setActiveDoorSlotIdx((prev) => (prev === slot.idx ? null : slot.idx))
                    }}
                  >
                    <title>
                      {locale === 'en'
                        ? `Door Slot ${slot.idx + 1} — Click to install Push Button, Pilot Lamp, E-Stop, or Meter`
                        : `Slot Pintu ${slot.idx + 1} — Klik untuk pasang Tombol, Lampu Indikator, E-Stop, atau Meter`}
                    </title>
                    <rect
                      x={sx}
                      y={sy}
                      width={sw}
                      height={sh}
                      rx={12}
                      fill={
                        isActive
                          ? isLight
                            ? 'rgba(37, 99, 235, 0.12)'
                            : 'rgba(59, 130, 246, 0.22)'
                          : isLight
                            ? 'rgba(255, 255, 255, 0.42)'
                            : 'rgba(15, 23, 42, 0.34)'
                      }
                      stroke={
                        isActive
                          ? '#2563EB'
                          : isLight
                            ? '#94A3B8'
                            : '#475569'
                      }
                      strokeWidth={isActive ? 2 : 1.3}
                      strokeDasharray={isActive ? undefined : '5 4'}
                    />
                    {/* Subtle circular knockout ring hint */}
                    <circle
                      cx={slot.cx}
                      cy={slot.cy - 10}
                      r={18}
                      fill={isLight ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.12)'}
                      stroke={isActive ? '#2563EB' : isLight ? '#64748B' : '#94A3B8'}
                      strokeWidth={1.2}
                    />
                    <line
                      x1={slot.cx - 7}
                      y1={slot.cy - 10}
                      x2={slot.cx + 7}
                      y2={slot.cy - 10}
                      stroke={isActive ? '#2563EB' : isLight ? '#475569' : '#CBD5E1'}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                    <line
                      x1={slot.cx}
                      y1={slot.cy - 17}
                      x2={slot.cx}
                      y2={slot.cy - 3}
                      stroke={isActive ? '#2563EB' : isLight ? '#475569' : '#CBD5E1'}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                    <text
                      x={slot.cx}
                      y={slot.cy + 26}
                      textAnchor="middle"
                      fill={isActive ? '#2563EB' : isLight ? '#475569' : '#94A3B8'}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={8.5}
                      fontWeight={700}
                    >
                      {locale === 'en' ? `SLOT ${slot.idx + 1} · ADD` : `SLOT ${slot.idx + 1} · ISI`}
                    </text>
                  </g>
                )
              })}
              </g>

              {/* Vertical mounting rail strip inside the door gap (between door & main panel) */}
              <rect
                x={-8}
                y={56}
                width={20}
                height={BOARD_H - 112}
                rx={3}
                fill={isLight ? '#CBD5E1' : '#0F172A'}
                stroke={isLight ? '#64748B' : '#334155'}
                strokeWidth={1}
                opacity={0.85}
              />
              {Array.from({ length: Math.floor((BOARD_H - 136) / 22) }, (_, s) => (
                <rect
                  key={`hinge-rail-slot-${s}`}
                  x={-2}
                  y={68 + s * 22}
                  width={8}
                  height={10}
                  rx={2}
                  fill={isLight ? '#94A3B8' : '#1E293B'}
                />
              ))}

              {/* Flexible Spiral Cable Looms bridging Door Hinge Duct <-> Main Panel Left Duct */}
              {[188, 388].map((by, idx) => (
                <g key={`hinge-loom-${idx}`}>
                  <path
                    d={`M -16 ${by} C -4 ${by - 10}, 12 ${by - 10}, 26 ${by}`}
                    fill="none"
                    stroke={isLight ? '#64748B' : '#475569'}
                    strokeWidth={12}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M -16 ${by} C -4 ${by - 10}, 12 ${by - 10}, 26 ${by}`}
                    fill="none"
                    stroke={isLight ? '#CBD5E1' : '#94A3B8'}
                    strokeWidth={9}
                    strokeDasharray="3.5 3.5"
                    strokeLinecap="butt"
                  />
                </g>
              ))}

              {/* High-Voltage 400V Warning Triangle Decal (clean bottom-center edge, clear of Slot 8) */}
              <g transform={`translate(-244, ${BOARD_H - 6})`}>
                <polygon points="0,-13 13,10 -13,10" fill="#FACC15" stroke="#111827" strokeWidth={1.6} strokeLinejoin="round" />
                <path d="M 0.6 -5.5 L -2.8 1.2 L 0.6 1.2 L -1.2 6.5 L 3.2 -1.2 L 0 -1.2 Z" fill="#111827" />
                <text x={20} y={4} textAnchor="start" fontFamily="JetBrains Mono, monospace" fontSize={8.2} fontWeight={900} fill={isLight ? '#111827' : '#FACC15'}>
                  400V
                </text>
              </g>

              {/* Green-Yellow PE Grounding Bonding Strap connecting door to cabinet body */}
              <path
                d={`M -54 ${BOARD_H - 72} C -26 ${BOARD_H - 40}, 4 ${BOARD_H - 36}, 26 ${BOARD_H - 50}`}
                fill="none"
                stroke="#16A34A"
                strokeWidth={4.2}
                strokeLinecap="round"
              />
              <path
                d={`M -54 ${BOARD_H - 72} C -26 ${BOARD_H - 40}, 4 ${BOARD_H - 36}, 26 ${BOARD_H - 50}`}
                fill="none"
                stroke="#FACC15"
                strokeWidth={2}
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              <circle cx={-54} cy={BOARD_H - 72} r={4} fill="#CBD5E1" stroke="#334155" strokeWidth={1.2} />
              <circle cx={26} cy={BOARD_H - 50} r={4} fill="#CBD5E1" stroke="#334155" strokeWidth={1.2} />
            </g>

            {/* Left industrial steel door hinges */}
            {[118, BOARD_H * 0.5 - 24, BOARD_H - 166].map((hy, idx) => (
              <g key={`hinge-${idx}`} transform={`translate(5, ${hy})`}>
                <rect
                  x={0}
                  y={0}
                  width={12}
                  height={48}
                  rx={3}
                  fill={isLight ? '#475569' : '#334155'}
                  stroke={isLight ? '#334155' : '#64748B'}
                  strokeWidth={1}
                />
                <line x1={3.5} y1={14} x2={8.5} y2={14} stroke="#94A3B8" strokeWidth={1.2} />
                <line x1={3.5} y1={34} x2={8.5} y2={34} stroke="#94A3B8" strokeWidth={1.2} />
              </g>
            ))}

            {/* Right industrial cam-lock latches */}
            {[200, BOARD_H - 236].map((ly, idx) => (
              <g key={`latch-${idx}`} transform={`translate(${panelRightX - 5}, ${ly})`}>
                <rect
                  x={0}
                  y={0}
                  width={12}
                  height={36}
                  rx={3}
                  fill={isLight ? '#334155' : '#1E293B'}
                  stroke="#64748B"
                  strokeWidth={1}
                />
                <circle cx={6} cy={18} r={3.2} fill="#CBD5E1" />
                <line x1={4.2} y1={18} x2={7.8} y2={18} stroke="#0F172A" strokeWidth={1.1} />
              </g>
            ))}

            {/* Bottom PG Cable Gland Knockouts */}
            {[120, 176, 232, panelRightX - 216, panelRightX - 160, panelRightX - 104].map((gx) => (
              <g key={`gland-${gx}`} transform={`translate(${gx}, ${BOARD_H - 16})`}>
                <rect x={-14} y={0} width={28} height={11} rx={3} fill={isLight ? '#475569' : '#334155'} stroke="#1E293B" strokeWidth={1} />
                <rect x={-9} y={9} width={18} height={6} rx={2} fill="#64748B" />
              </g>
            ))}

            {/* Bottom subtle zone legend strip inside panel */}
            <g transform={`translate(${Math.max(40, panelCenterX - 260)}, ${BOARD_H - 46})`}>
              <rect
                x={0}
                y={0}
                width={Math.min(520, panelBodyW - 60)}
                height={19}
                rx={9.5}
                fill={isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(248, 250, 252, 0.07)'}
                stroke={isLight ? 'rgba(100, 116, 139, 0.22)' : 'rgba(148, 163, 184, 0.22)'}
                strokeWidth={0.9}
              />
              <text
                x={Math.min(520, panelBodyW - 60) / 2}
                y={12.8}
                textAnchor="middle"
                fill={isLight ? '#475569' : '#CBD5E1'}
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize={8.8}
                fontWeight={700}
              >
                {locale === 'en'
                  ? 'OPEN BOX PANEL · 400V R/S/T POWER  |  230V CONTROL & LIGHTING ALLOWED'
                  : 'PANEL TERBUKA · DAYA 400V (R/S/T)  |  KONTROL 230V & PENERANGAN BISA DIGABUNG'}
              </text>
            </g>
          </g>
        )}
        {view3dMode && (
          <rect
            x={14}
            y={14}
            width={panelBodyW}
            height={BOARD_H - 28}
            rx={20}
            fill="url(#panelSpecular3D)"
            pointerEvents="none"
          />
        )}

        {/* Reactive Ambient Room Light Pools (amplified volumetric bounce in 3D + Night mode) */}
        {ambientLightPools.length > 0 && (
          <g clipPath="url(#panelBackplateClip)" pointerEvents="none">
            {ambientLightPools.map((pool) => (
              <circle
                key={`pool-${pool.id}`}
                cx={pool.cx}
                cy={pool.cy}
                r={
                  roomNightMode
                    ? view3dMode
                      ? pool.radius * 1.18
                      : pool.radius
                    : view3dMode
                      ? pool.radius * 0.72
                      : pool.radius * 0.58
                }
                fill={`url(#${pool.gradientId})`}
                opacity={roomNightMode ? (view3dMode ? 1 : 0.95) : view3dMode ? 0.32 : 0.24}
              />
            ))}
          </g>
        )}

        {/* Night Room Live Illuminance (Lux) Readout Badge */}
        {roomNightMode && (
          <g transform="translate(56, 26)" pointerEvents="none">
            <rect
              x={0}
              y={0}
              width={estimatedRoomLux > 0 ? 186 : 158}
              height={24}
              rx={12}
              fill="rgba(15, 23, 42, 0.85)"
              stroke={estimatedRoomLux > 0 ? '#FACC15' : '#475569'}
              strokeWidth={1.2}
            />
            <text
              x={12}
              y={15.5}
              fill={estimatedRoomLux > 0 ? '#FEF08A' : '#94A3B8'}
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={700}
            >
              {estimatedRoomLux > 0
                ? `🌙 ROOM · ~${estimatedRoomLux} lx (${sim.loadWatts}W)`
                : '🌙 DARK ROOM · 0 lx'}
            </text>
          </g>
        )}

        {/* Corner mounting bolts */}
        {[
          [36, 36],
          [panelRightX - 22, 36],
          [36, BOARD_H - 36],
          [panelRightX - 22, BOARD_H - 36],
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
              stroke="#64748B"
              strokeWidth={1.2}
            />
          </g>
        ))}

        {/* 3D Industrial 35mm Top-Hat DIN Support Rails (EN 60715) */}
        {[
          { y: 134, h: 28, opacity: 1, key: 'rail-top' },
          { y: 388, h: 26, opacity: 0.96, key: 'rail-mid' },
          { y: 566, h: 24, opacity: 0.88, key: 'rail-low' },
          ...Array.from({ length: extraRails }, (_, i) => ({
            y: 566 + (i + 1) * EXTRA_RAIL_STEP,
            h: 24,
            opacity: 0.88,
            key: `rail-extra-${i + 4}`,
          })),
        ].map((rail) => {
          const tiltLift = view3dMode
            ? Math.round((4.5 + Math.sin((Math.max(6, tiltDeg) * Math.PI) / 180) * 9.5) * 10) / 10
            : 0
          const slots = [90, 180, 270, 360, 450, 540, 630, 720, 810, 900, 990, 1050].filter(
            (sx) => sx < panelRailW - 42,
          )
          return (
            <g
              key={rail.key}
              transform={`translate(36, ${rail.y})`}
              opacity={rail.opacity}
              className="din-rail-3d"
            >
              {/* Soft cast shadow on panel backplate */}
              <rect
                x={2}
                y={view3dMode ? 8 + tiltLift * 0.35 : 7}
                width={panelRailW - 4}
                height={rail.h}
                rx={3}
                fill={isLight ? 'rgba(15, 23, 42, 0.19)' : 'rgba(0, 0, 0, 0.56)'}
                filter={view3dMode ? 'url(#compShadow)' : undefined}
              />

              {view3dMode && (
                <>
                  {/* Base steel back-flange anchored flat onto panel board */}
                  <rect
                    x={0}
                    y={0}
                    width={panelRailW}
                    height={rail.h}
                    rx={2.5}
                    fill={isLight ? '#475569' : '#1E293B'}
                  />
                  {/* Extruded 3D front vertical steel wall rising from panel to top-hat flange */}
                  <rect
                    x={0}
                    y={rail.h - tiltLift - 2}
                    width={panelRailW}
                    height={tiltLift + 2}
                    rx={2}
                    fill={isLight ? '#64748B' : '#334155'}
                    stroke={isLight ? '#475569' : '#0F172A'}
                    strokeWidth={0.8}
                  />
                  {/* Lower steel bevel crease along front extrusion wall */}
                  <line
                    x1={4}
                    y1={rail.h - tiltLift * 0.45}
                    x2={panelRailW - 4}
                    y2={rail.h - tiltLift * 0.45}
                    stroke="#0F172A"
                    strokeOpacity={0.32}
                    strokeWidth={1.1}
                  />
                  {/* Left & Right 3D open steel U-channel end caps showing rail thickness */}
                  <polygon
                    points={`0,${-tiltLift + 1} 6,${-tiltLift + 1} 6,${rail.h} 0,${rail.h}`}
                    fill={isLight ? '#334155' : '#0F172A'}
                  />
                  <polygon
                    points={`${panelRailW - 6},${-tiltLift + 1} ${panelRailW},${-tiltLift + 1} ${panelRailW},${rail.h} ${panelRailW - 6},${rail.h}`}
                    fill={isLight ? '#334155' : '#0F172A'}
                  />
                </>
              )}

              {/* Elevated Top-Hat Brushed Aluminum Crown */}
              <g transform={view3dMode ? `translate(0, ${-tiltLift})` : undefined}>
                <rect
                  x={0}
                  y={0}
                  width={panelRailW}
                  height={rail.h}
                  rx={3}
                  fill="url(#dinRailMetal)"
                  stroke={isLight ? '#64748B' : '#334155'}
                  strokeWidth={0.8}
                />
                {/* Recessed central DIN channel groove */}
                <rect
                  x={14}
                  y={5}
                  width={panelRailW - 28}
                  height={rail.h - 10}
                  rx={1.5}
                  fill={isLight ? '#94A3B8' : '#1E293B'}
                  fillOpacity={isLight ? 0.45 : 0.72}
                  stroke={isLight ? '#64748B' : '#0F172A'}
                  strokeOpacity={0.45}
                  strokeWidth={0.7}
                />
                {/* Authentic EN 60715 punched oblong mounting slots */}
                {slots.map((sx) => (
                  <rect
                    key={sx}
                    x={sx}
                    y={rail.h / 2 - 2.6}
                    width={22}
                    height={5.2}
                    rx={2.6}
                    fill={isLight ? '#475569' : '#090D14'}
                    fillOpacity={isLight ? 0.55 : 0.85}
                    stroke="#FFFFFF"
                    strokeOpacity={0.22}
                    strokeWidth={0.5}
                  />
                ))}
                {/* Bright metallic top-lip highlight, brushed sheen & lower lip bevel */}
                <line
                  x1={6}
                  y1={2.5}
                  x2={panelRailW - 6}
                  y2={2.5}
                  stroke="#FFFFFF"
                  strokeOpacity={0.82}
                  strokeWidth={1.4}
                />
                <line
                  x1={10}
                  y1={4.6}
                  x2={panelRailW - 10}
                  y2={4.6}
                  stroke={isLight ? '#FFFFFF' : '#CBD5E1'}
                  strokeOpacity={0.32}
                  strokeWidth={0.75}
                />
                <line
                  x1={10}
                  y1={rail.h - 5}
                  x2={panelRailW - 10}
                  y2={rail.h - 5}
                  stroke={isLight ? '#F8FAFC' : '#94A3B8'}
                  strokeOpacity={0.28}
                  strokeWidth={0.75}
                />
                <line
                  x1={6}
                  y1={rail.h - 2.5}
                  x2={panelRailW - 6}
                  y2={rail.h - 2.5}
                  stroke="#0F172A"
                  strokeOpacity={0.38}
                  strokeWidth={1.3}
                />
                {/* Left & Right 3D Steel End-Clamp Mounting Brackets with hex bolts */}
                {[12, panelRailW - 12].map((bx) => (
                  <g key={bx} transform={`translate(${bx}, ${rail.h / 2})`}>
                    <rect
                      x={-9}
                      y={-(rail.h / 2) - 1.5}
                      width={18}
                      height={rail.h + 3}
                      rx={2.5}
                      fill={isLight ? '#64748B' : '#334155'}
                      stroke={isLight ? '#334155' : '#0F172A'}
                      strokeWidth={0.9}
                    />
                    <circle
                      r={4.2}
                      fill={isLight ? '#E2E8F0' : '#94A3B8'}
                      stroke="#334155"
                      strokeWidth={0.9}
                    />
                    <line x1={-2.3} y1={-2.3} x2={2.3} y2={2.3} stroke="#475569" strokeWidth={1.1} />
                  </g>
                ))}
              </g>
            </g>
          )
        })}

        {/* Wiring Conduit Channel (Expanded 74px height + 3D recessed top inner lip; replaced by PVC ducts in 3P Panel mode) */}
        {!(isPanel3P && ductMode !== 'off') && (
          <>
            <rect
              data-board-bg="true"
              x={42}
              y={240}
              width={1116}
              height={74}
              rx={10}
              fill={roomNightMode ? 'rgba(9, 14, 26, 0.72)' : isLight ? '#F8FAFC' : '#0B0F16'}
              stroke={roomNightMode ? '#1E293B' : isLight ? '#CBD5E1' : '#1E293B'}
              strokeDasharray="6 6"
            />
            {view3dMode && (
              <rect
                x={44}
                y={241}
                width={1112}
                height={11}
                rx={8}
                fill={isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(0, 0, 0, 0.35)'}
                pointerEvents="none"
              />
            )}
            <text
              x={1016}
              y={256}
              textAnchor="end"
              fill={isLight ? '#94A3B8' : '#475569'}
              fillOpacity={0.78}
              fontFamily="JetBrains Mono, monospace"
              fontSize={9.5}
              fontWeight={600}
              letterSpacing="0.14em"
              pointerEvents="none"
            >
              {locale === 'en' ? 'CABLE CONDUIT CHANNEL' : 'JALUR PIPA KABEL'}
            </text>
          </>
        )}

        {/* Volumetric 3D / 2.5D Hardware Components (Splice nodes render above wire-layer) */}
        {effectiveComponents
          .filter((comp) => comp.kind !== 'splice-node')
          .map((comp) => {
            const isBreakerKind =
              comp.kind === 'mcb' ||
              comp.kind === 'mcb-3p' ||
              comp.kind === 'rcbo' ||
              comp.kind === 'fuse-box'
            const isThisMcbClosed = isBreakerKind
              ? (mcbStates[comp.id] ?? mcbClosed)
              : mcbClosed
            const isThisMcbTripped =
              comp.kind === 'fuse-box'
                ? blownFuseIds.includes(comp.id) ||
                  sim.trippedMcbIds.includes(comp.id) ||
                  (sim.shortCircuit && isThisMcbClosed)
                : isBreakerKind
                  ? sim.trippedMcbIds.includes(comp.id) || (sim.shortCircuit && isThisMcbClosed)
                  : sim.mcbTripped
            const compNode = (
              <Component25D
                key={comp.id}
                component={comp}
                locale={locale}
                theme={roomNightMode ? 'dark' : theme}
                standardSpec={standardSpec}
                view3d={view3dState}
                mcbClosed={isThisMcbClosed}
                mcbTripped={isThisMcbTripped}
                torTripped={torTripped}
                elcbTripped={sim.elcbTripped}
                ldrNightMode={ldrNightMode}
                contactorLatched={sim.contactorLatched}
                isThisContactorLatched={sim.latchedContactorIds.includes(comp.id)}
                motorRunning={sim.motorRunning}
                motorDirection={sim.motorDirection}
                motorPhaseLoss={sim.motorPhaseLoss}
                motorStarDeltaMode={sim.motorStarDeltaMode}
                phaseLive={
                  comp.kind === 'pfr-3p' ||
                  comp.kind === 'pilot-rst' ||
                  comp.kind === 'busbar-3p' ||
                  comp.kind === 'panel-meter-3p'
                    ? {
                        L1:
                          anyLiveBreaker &&
                          !sim.mcbTripped &&
                          sim.livePhaseNodes.includes(
                            `${comp.id}:${
                              comp.kind === 'pilot-rst'
                                ? 'R'
                                : comp.kind === 'busbar-3p'
                                  ? 'R1'
                                  : 'L1'
                            }`,
                          ),
                        L2:
                          anyLiveBreaker &&
                          !sim.mcbTripped &&
                          sim.livePhaseNodes.includes(
                            `${comp.id}:${
                              comp.kind === 'pilot-rst'
                                ? 'S'
                                : comp.kind === 'busbar-3p'
                                  ? 'S1'
                                  : 'L2'
                            }`,
                          ),
                        L3:
                          anyLiveBreaker &&
                          !sim.mcbTripped &&
                          sim.livePhaseNodes.includes(
                            `${comp.id}:${
                              comp.kind === 'pilot-rst'
                                ? 'T'
                                : comp.kind === 'busbar-3p'
                                  ? 'T1'
                                  : 'L3'
                            }`,
                          ),
                        N: sim.liveNeutralNodes.includes(`${comp.id}:N`),
                      }
                    : undefined
                }
                loadWatts={sim.loadWatts}
                loadAmps={sim.loadAmps}
                kwhTamperAlert={sim.kwhTamperAlert}
                impulseLatched={Boolean(impulseStates[comp.id])}
                impulseCoilLive={sim.impulseCoilEnergizedIds.includes(comp.id)}
                switchStates={switchStates}
                pendingPin={pendingPin}
                isSelected={selectedComponentId === comp.id}
                isEnergized={sim.energizedLampIds.includes(comp.id)}
                isPhaseLive={
                  anyLiveBreaker &&
                  !sim.mcbTripped &&
                  comp.pins.some((p) =>
                    sim.livePhaseNodes.includes(`${comp.id}:${p.id}`),
                  )
                }
                isCoilLive={
                  comp.kind === 'timer-h3cr'
                    ? anyLiveBreaker &&
                      !sim.mcbTripped &&
                      sim.livePhaseNodes.includes(`${comp.id}:2`) &&
                      sim.liveNeutralNodes.includes(`${comp.id}:7`)
                    : false
                }
                brightnessFactor={sim.dimmerBrightnessMap[comp.id] ?? 1}
                dimmerLevel={dimmerLevels[comp.id]}
                hasWires={connectedCompIds.has(comp.id)}
                isSocketLive={sim.energizedSocketIds.includes(comp.id)}
                isSocketGrounded={sim.groundedSocketIds.includes(comp.id)}
                pluggedAppliance={socketAppliances[comp.id] ?? 'none'}
                faultPins={faultPins}
                guidedPins={guidedPins}
                editLayoutMode={editLayoutMode}
                isCustom={customCompIds.has(comp.id)}
                onPinClick={onBoardPinClick}
                onPinHover={(compId, pinId) =>
                  setHoveredPin(pinId ? { componentId: compId, pinId } : null)
                }
                onToggleMcb={() => toggleMcbById(comp.id, allMcbIds)}
                onToggleTorTrip={toggleTorTrip}
                onToggleElcbTrip={toggleElcbTrip}
                onToggleLdrNightMode={toggleLdrNightMode}
                onToggleImpulse={() => toggleImpulseRelay(comp.id)}
                onToggleSwitch={toggleSwitch}
                onMomentarySwitch={setMomentarySwitch}
                onCycleDimmer={cycleDimmer}
                onSelectComponent={selectComponent}
                onStartDrag={handleStartDrag}
                onRemoveCustom={removeCustomComponent}
              />
            )
            if (isPanel3P && comp.x < 0) {
              return (
                <g
                  key={comp.id}
                  transform="translate(10, 0) skewY(-5.12) translate(-10, 0)"
                >
                  {compNode}
                </g>
              )
            }
            return compNode
          })}

        {/* Connected 2.5D/3D Multi-Layer Wires */}
        <g
          className="wire-layer"
          pointerEvents={
            testpenMode || multimeterMode || editLayoutMode || pendingPin
              ? 'none'
              : undefined
          }
        >
          {(() => {
            const seenPinSlot = new Map<string, number>()
            return wires.map((wire, idx) => {
              const p1 = getPinCoords(
                effectiveComponents,
                wire.fromComponentId,
                wire.fromPinId,
                view3dState,
              )
              const p2 = getPinCoords(
                effectiveComponents,
                wire.toComponentId,
                wire.toPinId,
                view3dState,
              )
              if (!p1 || !p2) return null

              const fromKey = `${wire.fromComponentId}:${wire.fromPinId}`
              const slotIdx = seenPinSlot.get(fromKey) ?? 0
              seenPinSlot.set(fromKey, slotIdx + 1)
              const totalOnFromPin = pinWireCounts.get(fromKey) ?? 1
              const pinFanX =
                totalOnFromPin > 1
                  ? (slotIdx - (totalOnFromPin - 1) / 2) * 8.5
                  : 0

              const row1Boxes: Row1Box[] = effectiveComponents
                .filter((c) => c.y < 200)
                .map((c) => ({ left: c.x, right: c.x + c.width }))

              const d = buildWirePath(
                p1.x,
                p1.y,
                p2.x,
                p2.y,
                idx,
                wireRoutingStyle,
                wire.waypoints,
                pinFanX,
                row1Boxes,
                { x: p1.baseX, y: p1.baseY },
                { x: p2.baseX, y: p2.baseY },
                panelDuctConfig,
              )
              const wireShadowDx = view3dMode
                ? Math.round((Math.sin((yawDeg * Math.PI) / 180) * -4.2 + 2.0) * 10) / 10
                : 0
              const wireShadowDy = view3dMode
                ? Math.round((3.4 + Math.sin((Math.max(6, tiltDeg) * Math.PI) / 180) * 5.2) * 10) / 10
                : 0
              // Never fall back to live wireColorOverrides so changing Wire Color Studio
              // only affects newly drawn wires (and Paint mode), never existing wires.
              const color =
                wire.customColor ??
                standardSpec.wireColors[wire.wireType] ??
                WIRE_COLORS[wire.wireType]
              const isHovered = hoveredWireId === wire.id
              const isWireSelected = selectedWireId === wire.id
              const isDimmedByHover = Boolean(hoveredWireId && hoveredWireId !== wire.id)
              const isLiveCurrent = sim.activeWireIds.includes(wire.id)
              const activePaintColor = wireColorOverrides[selectedWireType]
              const wireGauge = classifyWireGauge(wire, effectiveComponents)
              const gaugeMetrics = WIRE_GAUGE_METRICS[wireGauge]
              const gaugeBadge =
                wireGauge !== 'standard'
                  ? ` [${locale === 'en' ? gaugeMetrics.labelEn : gaugeMetrics.labelId}]`
                  : ''

              return (
                <g
                  key={wire.id}
                  data-wire-gauge={wireGauge}
                  opacity={isDimmedByHover ? 0.26 : 1}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (paintMode) {
                      recolorWire(wire.id, activePaintColor)
                    } else if (!testpenMode && !multimeterMode) {
                      selectComponent(null)
                      const clickedPt = getSvgCoords(e)
                      setLastWireClickPos(
                        clickedPt ?? { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
                      )
                      setSelectedWireId((prev) => (prev === wire.id ? null : wire.id))
                    }
                  }}
                  onPointerEnter={() => setHoveredWireId(wire.id)}
                  onPointerLeave={() => setHoveredWireId(null)}
                  style={{ cursor: paintMode ? 'copy' : 'pointer', transition: 'opacity 140ms ease' }}
                >
                  <title>
                    {paintMode
                      ? locale === 'en'
                        ? 'Click wire to repaint with selected color'
                        : 'Klik kabel untuk mengganti warnanya'
                      : locale === 'en'
                        ? `${formatWireLabel(wire)}${gaugeBadge} — Click to inspect, recolor, or delete`
                        : `${formatWireLabel(wire)}${gaugeBadge} — Klik untuk inspeksi, ganti warna, atau hapus`}
                  </title>

                  {/* 0. Directional 3D Cast Shadow on Panel Backplate (moves smoothly with Tilt & Yaw) */}
                  {view3dMode && (
                    <path
                      d={d}
                      transform={`translate(${wireShadowDx}, ${wireShadowDy})`}
                      fill="none"
                      stroke={roomNightMode || !isLight ? 'rgba(0, 0, 0, 0.5)' : 'rgba(15, 23, 42, 0.2)'}
                      strokeWidth={gaugeMetrics.shadowWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pointerEvents="none"
                    />
                  )}

                  {/* 1. Soft blurred contact shadow + 2. Darker insulation edge rim (replaces cartoonish white sticker halo) */}
                  <g filter="url(#wireContactShadow)">
                    {/* Hover / Selected halo */}
                    {(isHovered || isWireSelected) && !testpenMode && (
                      <path
                        d={d}
                        fill="none"
                        stroke={paintMode ? activePaintColor : '#3B82F6'}
                        strokeWidth={
                          isWireSelected
                            ? gaugeMetrics.selectedHaloWidth
                            : gaugeMetrics.hoverHaloWidth
                        }
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={isWireSelected ? 0.45 : 0.28}
                      />
                    )}

                    {/* Edge rim (28% darker insulation tone for realistic cylindrical edge depth) */}
                    <path
                      d={d}
                      fill="none"
                      stroke={darkenWireHex(color, 0.7)}
                      strokeWidth={gaugeMetrics.edgeRimWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity={0.9}
                    />

                    {/* 3. Matte-Satin PVC Core (or 45° Helical PE Stripe Pattern) */}
                    <path
                      d={d}
                      fill="none"
                      stroke={
                        wire.wireType === 'PE' &&
                        standardSpec.usePeStripe &&
                        (!wire.customColor ||
                          wire.customColor === '#1F8A4C' ||
                          wire.customColor === '#16A34A' ||
                          wire.customColor === '#84CC16')
                          ? 'url(#peHelicalStripe)'
                          : color
                      }
                      strokeWidth={gaugeMetrics.coreWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* 4. Offset Cylindrical Specular Highlight (top-left light edge) */}
                  <path
                    d={d}
                    transform="translate(-0.7, -0.9)"
                    fill="none"
                    stroke={
                      roomNightMode || !isLight
                        ? 'rgba(255,255,255,0.22)'
                        : 'rgba(255,255,255,0.28)'
                    }
                    strokeWidth={gaugeMetrics.specularWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />

                  {/* 5. Refined Color-Matched Current Micro-Glint (silent on PE unless earth fault) */}
                  {isLiveCurrent && wire.wireType !== 'PE' && (
                    <>
                      {thermalState !== 'normal' && (
                        <path
                          d={d}
                          fill="none"
                          stroke={thermalState === 'critical' ? '#EF4444' : '#F97316'}
                          strokeWidth={gaugeMetrics.thermalHaloWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeOpacity={0.32}
                          className="wire-thermal-halo"
                          pointerEvents="none"
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke={
                          thermalState === 'critical'
                            ? '#FCA5A5'
                            : thermalState === 'warm'
                              ? '#FDBA74'
                              : wire.wireType === 'N'
                                ? '#E0F2FE'
                                : '#FEF08A'
                        }
                        strokeWidth={
                          thermalState !== 'normal'
                            ? 2.8
                            : wire.wireType === 'N'
                              ? 2.1
                              : 2.3
                        }
                        strokeOpacity={
                          thermalState !== 'normal'
                            ? 0.95
                            : wire.wireType === 'N'
                              ? 0.9
                              : 0.95
                        }
                        strokeDasharray="6 14"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={
                          wire.wireType === 'N'
                            ? 'wire-current-flow-neutral'
                            : 'wire-current-flow'
                        }
                        style={{
                          animationDuration: `${Math.max(
                            0.36,
                            Math.min(1.1, 1.0 - sim.loadAmps * 0.08),
                          ).toFixed(2)}s`,
                        }}
                        pointerEvents="none"
                      />
                    </>
                  )}

                  {/* Metallic bootlace crimp ferrules seated cleanly into terminal screws */}
                  <rect
                    x={p1.x - 2.2}
                    y={p1.y - 3.4}
                    width={4.4}
                    height={6.8}
                    rx={1.5}
                    fill="url(#ferruleMetalGrad)"
                    stroke="#78350F"
                    strokeWidth={0.65}
                    pointerEvents="none"
                  />
                  <rect
                    x={p2.x - 2.2}
                    y={p2.y - 3.4}
                    width={4.4}
                    height={6.8}
                    rx={1.5}
                    fill="url(#ferruleMetalGrad)"
                    stroke="#78350F"
                    strokeWidth={0.65}
                    pointerEvents="none"
                  />

                  {/* Wide invisible click hitbox */}
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={16}
                    strokeLinecap="round"
                  />
                </g>
              )
            })
          })()}

          {/* PR #83: Snap-On PVC Duct Cover Lids rendered ABOVE wires in Cover mode (Hover = X-Ray Peek, Click = Open) */}
          {isPanel3P && ductMode === 'cover' && (
            <g className="panel-duct-covers-top">
              {panelDuctRects.map((d, idx) => (
                <g
                  key={`duct-cover-${idx}`}
                  className="panel-duct-cover-lid"
                  opacity={hoveredWireId ? 0.34 : 0.96}
                  onClick={(e) => {
                    e.stopPropagation()
                    setDuctMode('open')
                  }}
                >
                  <title>
                    {locale === 'en'
                      ? 'PVC Duct Cover — Hover to X-Ray peek wires, click to open for maintenance'
                      : 'Penutup Duct PVC — Arahkan kursor untuk intip kabel, klik untuk buka saat maintenance'}
                  </title>
                  <rect
                    x={d.x - 0.5}
                    y={d.y - 0.5}
                    width={d.w + 1}
                    height={d.h + 1}
                    rx={3.5}
                    fill={isLight ? '#CBD5E1' : '#334155'}
                    stroke={isLight ? '#64748B' : '#64748B'}
                    strokeWidth={1.3}
                  />
                  {/* Subtle snap-lid bevel highlight & center seam */}
                  {!d.vert ? (
                    <>
                      <line
                        x1={d.x + 6}
                        y1={d.y + 3}
                        x2={d.x + d.w - 6}
                        y2={d.y + 3}
                        stroke={isLight ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.16)'}
                        strokeWidth={1.2}
                      />
                      <line
                        x1={d.x + 12}
                        y1={d.y + d.h / 2}
                        x2={d.x + d.w - 12}
                        y2={d.y + d.h / 2}
                        stroke={isLight ? '#94A3B8' : '#475569'}
                        strokeWidth={0.9}
                        strokeDasharray="18 12"
                        opacity={0.7}
                      />
                    </>
                  ) : (
                    <>
                      <line
                        x1={d.x + 3}
                        y1={d.y + 6}
                        x2={d.x + 3}
                        y2={d.y + d.h - 6}
                        stroke={isLight ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.15)'}
                        strokeWidth={1.1}
                      />
                      <line
                        x1={d.x + d.w / 2}
                        y1={d.y + 12}
                        x2={d.x + d.w / 2}
                        y2={d.y + d.h - 12}
                        stroke={isLight ? '#94A3B8' : '#475569'}
                        strokeWidth={0.9}
                        strokeDasharray="14 10"
                        opacity={0.65}
                      />
                    </>
                  )}
                </g>
              ))}
              {/* Spiral flexible cable looms over the hinge gap */}
              {[188, 388].map((by, idx) => (
                <g key={`hinge-loom-cover-${idx}`} pointerEvents="none" opacity={hoveredWireId ? 0.35 : 0.96}>
                  <path
                    d={`M -16 ${by} C -4 ${by - 10}, 12 ${by - 10}, 26 ${by}`}
                    fill="none"
                    stroke={isLight ? '#64748B' : '#475569'}
                    strokeWidth={13}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M -16 ${by} C -4 ${by - 10}, 12 ${by - 10}, 26 ${by}`}
                    fill="none"
                    stroke={isLight ? '#CBD5E1' : '#94A3B8'}
                    strokeWidth={9.5}
                    strokeDasharray="3.5 3.5"
                    strokeLinecap="butt"
                  />
                </g>
              ))}
            </g>
          )}

          {/* Socratic Ghost-Wire Temporary Visual Guide (auto-clears, never auto-wires) */}
          {ghostHint && (() => {
            const p1 = getPinCoords(
              effectiveComponents,
              ghostHint.fromComponentId,
              ghostHint.fromPinId,
              view3dState,
            )
            const p2 = getPinCoords(
              effectiveComponents,
              ghostHint.toComponentId,
              ghostHint.toPinId,
              view3dState,
            )
            if (!p1 || !p2) return null
            const ghostColor =
              standardSpec.wireColors[ghostHint.wireType] ??
              WIRE_COLORS[ghostHint.wireType]
            const midX = (p1.x + p2.x) / 2
            const midY = Math.min(p1.y, p2.y) - 24
            const d = `M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`
            const rawLabel =
              locale === 'en' ? ghostHint.labelEn : ghostHint.labelId
            const labelText =
              rawLabel.length > 34
                ? `${ghostHint.fromComponentId.toUpperCase()} (${ghostHint.fromPinId}) › ${ghostHint.toComponentId.toUpperCase()} (${ghostHint.toPinId})`
                : rawLabel
            const badgeW = Math.min(240, Math.max(128, labelText.length * 6.8 + 30))
            const badgeX = Math.max(
              badgeW / 2 + 12,
              Math.min(camW - badgeW / 2 - 12, midX),
            )
            const badgeY = Math.max(20, midY + 4)
            return (
              <g id="ghost-wire-hint-overlay" pointerEvents="none">
                <path
                  d={d}
                  fill="none"
                  stroke={ghostColor}
                  strokeWidth={10}
                  strokeOpacity={0.18}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={ghostColor}
                  strokeWidth={3.6}
                  strokeDasharray="10 7"
                  strokeLinecap="round"
                  className="ghost-wire-path"
                />
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={11}
                  fill="none"
                  stroke={ghostColor}
                  strokeWidth={2.5}
                  className="ghost-pin-ring"
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={11}
                  fill="none"
                  stroke={ghostColor}
                  strokeWidth={2.5}
                  className="ghost-pin-ring"
                />
                <g transform={`translate(${badgeX}, ${badgeY})`}>
                  <rect
                    x={-badgeW / 2}
                    y={-13}
                    width={badgeW}
                    height={24}
                    rx={12}
                    fill="#0F172A"
                    fillOpacity={0.94}
                    stroke={ghostColor}
                    strokeWidth={1.4}
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={700}
                    fill="#F8FAFC"
                  >
                    👻 {labelText}
                  </text>
                </g>
              </g>
            )
          })()}

          {/* Live rubber-band preview wire with magnetic pin snap & manual bend waypoints */}
          {pendingCoords && cursorPos && (
            <>
              <path
                d={buildWirePath(
                  pendingCoords.x,
                  pendingCoords.y,
                  snappedPin ? snappedPin.x : cursorPos.x,
                  snappedPin ? snappedPin.y : cursorPos.y,
                  0,
                  wireRoutingStyle,
                  pendingWaypoints,
                  0,
                  [],
                  { x: pendingCoords.baseX, y: pendingCoords.baseY },
                )}
                fill="none"
                stroke={wireColorOverrides[selectedWireType]}
                strokeWidth={snappedPin ? 5.5 : 4.5}
                strokeDasharray={snappedPin ? undefined : '8 6'}
                strokeLinecap="round"
                pointerEvents="none"
              />
              {snappedPin && (() => {
                const isLightSurface = isLight && !roomNightMode
                const tagText = snappedPin.tag
                const pinText = snappedPin.pinLabel
                const pillH = 28
                const pillW = Math.max(82, (tagText.length + pinText.length + 3) * 7.2 + 30)
                const minX = camX + 10
                const maxX = camX + camW - pillW - 10
                const minY = camY + 10
                const maxY = camY + camH - pillH - 10

                const compLeft = snappedPin.compX
                const compRight = snappedPin.compX + snappedPin.compW
                const compTop = snappedPin.compY
                const compBottom = snappedPin.compY + snappedPin.compH

                const preferRight = snappedPin.pinDx >= snappedPin.compW / 2
                const rightCandidateX = Math.max(snappedPin.x + 20, compRight + 12)
                const leftCandidateX = Math.min(snappedPin.x - 20, compLeft - 12) - pillW
                const canFitRight = rightCandidateX <= maxX
                const canFitLeft = leftCandidateX >= minX

                let pillX = rightCandidateX
                let pillY = Math.max(minY, Math.min(maxY, snappedPin.y - pillH / 2))
                let connX1 = snappedPin.x + 13
                let connY1 = snappedPin.y
                let connX2 = pillX
                let connY2 = pillY + pillH / 2

                if (preferRight && canFitRight) {
                  pillX = rightCandidateX
                  connX1 = snappedPin.x + 13
                  connX2 = pillX
                } else if (!preferRight && canFitLeft) {
                  pillX = leftCandidateX
                  connX1 = snappedPin.x - 13
                  connX2 = pillX + pillW
                } else if (canFitRight) {
                  pillX = rightCandidateX
                  connX1 = snappedPin.x + 13
                  connX2 = pillX
                } else if (canFitLeft) {
                  pillX = leftCandidateX
                  connX1 = snappedPin.x - 13
                  connX2 = pillX + pillW
                } else {
                  pillX = Math.max(minX, Math.min(maxX, snappedPin.x - pillW / 2))
                  const placeBelow = snappedPin.pinDy >= snappedPin.compH / 2
                  pillY = placeBelow
                    ? Math.min(maxY, Math.max(snappedPin.y + 18, compBottom + 8))
                    : Math.max(minY, Math.min(snappedPin.y - 18, compTop - 8) - pillH)
                  connX1 = snappedPin.x
                  connY1 = placeBelow ? snappedPin.y + 13 : snappedPin.y - 13
                  connX2 = pillX + pillW / 2
                  connY2 = placeBelow ? pillY : pillY + pillH
                }

                const centerY = pillY + pillH / 2
                return (
                  <g id="magnetic-snap-popover" pointerEvents="none">
                    <circle
                      cx={snappedPin.x}
                      cy={snappedPin.y}
                      r={13}
                      fill="rgba(16, 185, 129, 0.14)"
                      stroke="#10B981"
                      strokeWidth={2}
                      className="magnetic-snap-ring"
                    />
                    <line
                      x1={connX1}
                      y1={connY1}
                      x2={connX2}
                      y2={connY2}
                      stroke="#10B981"
                      strokeWidth={1.4}
                      strokeOpacity={0.7}
                      strokeDasharray="3 3"
                      strokeLinecap="round"
                    />
                    <g filter="url(#snapPopoverShadow)">
                      <rect
                        x={pillX}
                        y={pillY}
                        width={pillW}
                        height={pillH}
                        rx={14}
                        fill={isLightSurface ? '#FFFFFF' : '#0F172A'}
                        fillOpacity={isLightSurface ? 0.97 : 0.95}
                        stroke={isLightSurface ? '#10B981' : '#34D399'}
                        strokeWidth={1.3}
                      />
                      <circle
                        cx={pillX + 14}
                        cy={centerY}
                        r={6}
                        fill={
                          isLightSurface
                            ? 'rgba(16, 185, 129, 0.16)'
                            : 'rgba(52, 211, 153, 0.22)'
                        }
                      />
                      <circle
                        cx={pillX + 14}
                        cy={centerY}
                        r={3.2}
                        fill={isLightSurface ? '#10B981' : '#34D399'}
                      />
                      <text
                        x={pillX + 25}
                        y={centerY + 3.8}
                        textAnchor="start"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fontSize={10.5}
                        fontWeight={700}
                        letterSpacing="0.01em"
                      >
                        <tspan fill={isLightSurface ? '#0F172A' : '#F8FAFC'}>
                          {tagText}
                        </tspan>
                        <tspan fill={isLightSurface ? '#94A3B8' : '#64748B'}>
                          {' · '}
                        </tspan>
                        <tspan
                          fill={isLightSurface ? '#059669' : '#6EE7B7'}
                          fontWeight={800}
                        >
                          {pinText}
                        </tspan>
                      </text>
                    </g>
                  </g>
                )
              })()}
              {pendingWaypoints.map((pt, i) => (
                <circle
                  key={`${pt.x}-${pt.y}-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={5}
                  fill="#FACC15"
                  stroke="#0F172A"
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              ))}
            </>
          )}

          {/* MCB trip state is shown cleanly on the breaker handle, status pill, and AI Mentor */}

          {/* Floating 2.5D/3D Neon Testpen Probe Readout (dynamically tracks 3D tilt/rotate & live power state) */}
          {activeTestedPin &&
            (() => {
              const livePos =
                getPinCoords(
                  effectiveComponents,
                  activeTestedPin.componentId,
                  activeTestedPin.pinId,
                  view3dState,
                ) ?? { x: activeTestedPin.x, y: activeTestedPin.y }
              const pinIdKey = `${activeTestedPin.componentId}:${activeTestedPin.pinId}`
              const isPhaseLive =
                sim.livePhaseNodes.includes(pinIdKey) && !sim.shortCircuit
              const isOpenNeutralLive =
                !isPhaseLive &&
                sim.openNeutralLiveNodes.includes(pinIdKey) &&
                !sim.shortCircuit
              const isLiveNow = isPhaseLive || isOpenNeutralLive
              const badgeW = isOpenNeutralLive ? 186 : 144
              return (
                <g
                  transform={`translate(${Math.min(1090, Math.max(96, livePos.x))}, ${
                    livePos.y > 220 ? livePos.y - 54 : livePos.y + 42
                  })`}
                  pointerEvents="none"
                >
                  <rect
                    x={-badgeW / 2}
                    y={-20}
                    width={badgeW}
                    height={36}
                    rx={10}
                    fill={isOpenNeutralLive ? '#B45309' : isLiveNow ? '#991B1B' : '#14532D'}
                    stroke={isOpenNeutralLive ? '#FDE047' : isLiveNow ? '#FCA5A5' : '#86EFAC'}
                    strokeWidth={1.8}
                  />
                  <circle
                    cx={-badgeW / 2 + 18}
                    cy={-2}
                    r={6}
                    fill={isOpenNeutralLive ? '#FACC15' : isLiveNow ? '#FF4500' : '#22C55E'}
                    className={isLiveNow ? 'trip-flash' : undefined}
                  />
                  <text
                    x={8}
                    y={2}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={10.5}
                    fontWeight={700}
                  >
                    {isOpenNeutralLive
                      ? `⚡ ${standardSpec.voltage}V LIVE (OPEN N)`
                      : isPhaseLive
                        ? `⚡ ${standardSpec.voltage}V LIVE`
                        : '✓ 0V SAFE'}
                  </text>
                </g>
              )
            })()}

          {/* 2-Probe Digital Multimeter Markers (dynamically locked to 3D elevated pins) */}
          {multimeterMode &&
            activeRedProbe &&
            (() => {
              const pos =
                getPinCoords(
                  effectiveComponents,
                  activeRedProbe.componentId,
                  activeRedProbe.pinId,
                  view3dState,
                ) ?? { x: activeRedProbe.x, y: activeRedProbe.y }
              return (
                <g transform={`translate(${pos.x}, ${pos.y})`} pointerEvents="none">
                  <circle r={12} fill="rgba(220, 38, 38, 0.25)" stroke="#DC2626" strokeWidth={2.2} />
                  <text x={0} y={-16} textAnchor="middle" fill="#DC2626" fontFamily="JetBrains Mono, monospace" fontSize={10} fontWeight={700}>
                    + RED
                  </text>
                </g>
              )
            })()}
          {multimeterMode &&
            activeBlackProbe &&
            (() => {
              const pos =
                getPinCoords(
                  effectiveComponents,
                  activeBlackProbe.componentId,
                  activeBlackProbe.pinId,
                  view3dState,
                ) ?? { x: activeBlackProbe.x, y: activeBlackProbe.y }
              return (
                <g transform={`translate(${pos.x}, ${pos.y})`} pointerEvents="none">
                  <circle r={12} fill="rgba(15, 23, 42, 0.25)" stroke="#0F172A" strokeWidth={2.2} />
                  <text x={0} y={-16} textAnchor="middle" fill="#0F172A" fontFamily="JetBrains Mono, monospace" fontSize={10} fontWeight={700}>
                    − COM
                  </text>
                </g>
              )
            })()}
          {multimeterMode && (
            <g transform="translate(996, 26)" pointerEvents="none">
              <rect
                x={0}
                y={0}
                width={176}
                height={66}
                rx={10}
                fill="#0F172A"
                stroke="#F59E0B"
                strokeWidth={2}
              />
              <rect x={8} y={8} width={160} height={36} rx={5} fill="#14532D" stroke="#22C55E" strokeWidth={1} />
              <text
                x={88}
                y={31}
                textAnchor="middle"
                fill="#BBF7D0"
                fontFamily="JetBrains Mono, monospace"
                fontSize={14}
                fontWeight={700}
              >
                {multimeterReading
                  ? multimeterReading.value
                  : activeRedProbe
                    ? 'PICK COM (−)'
                    : 'PICK RED (+)'}
              </text>
              <text
                x={88}
                y={57}
                textAnchor="middle"
                fill="#FACC15"
                fontFamily="JetBrains Mono, monospace"
                fontSize={8.5}
                fontWeight={700}
              >
                {multimeterReading
                  ? `${multimeterReading.mode} · ${multimeterReading.pins}`
                  : 'DIGITAL AVO METER'}
              </text>
            </g>
          )}
          {/* Guided Mode Animated Dashed Wire Preview */}
          {guidedMode && guidedFromCoords && guidedToCoords && (
            <path
              d={buildWirePath(
                guidedFromCoords.x,
                guidedFromCoords.y,
                guidedToCoords.x,
                guidedToCoords.y,
                0,
                wireRoutingStyle,
                undefined,
                0,
                [],
                { x: guidedFromCoords.baseX, y: guidedFromCoords.baseY },
                { x: guidedToCoords.baseX, y: guidedToCoords.baseY },
              )}
              fill="none"
              stroke="#10B981"
              strokeWidth={4}
              strokeDasharray="10 8"
              strokeLinecap="round"
              className="guided-wire-dash"
              pointerEvents="none"
            />
          )}
        </g>

        {/* Interactive Cable Splice Nodes Layer (rendered over wires for realistic copper/tape/lasdop/Wago joints) */}
        <g className="splice-node-layer">
          {effectiveComponents
            .filter((comp) => comp.kind === 'splice-node')
            .map((comp) => (
              <Component25D
                key={comp.id}
                component={comp}
                locale={locale}
                theme={roomNightMode ? 'dark' : theme}
                standardSpec={standardSpec}
                view3d={view3dState}
                mcbClosed={mcbClosed}
                switchStates={switchStates}
                pendingPin={pendingPin}
                isSelected={selectedComponentId === comp.id}
                isPhaseLive={
                  anyLiveBreaker &&
                  !sim.mcbTripped &&
                  comp.pins.some((p) =>
                    sim.livePhaseNodes.includes(`${comp.id}:${p.id}`),
                  )
                }
                faultPins={faultPins}
                guidedPins={guidedPins}
                editLayoutMode={editLayoutMode}
                isCustom={customCompIds.has(comp.id)}
                onPinClick={onBoardPinClick}
                onPinHover={(compId, pinId) =>
                  setHoveredPin(pinId ? { componentId: compId, pinId } : null)
                }
                onToggleMcb={toggleMcb}
                onToggleSwitch={toggleSwitch}
                onSelectComponent={(compId) => {
                  setSelectedWireId(null)
                  selectComponent(compId)
                }}
                onStartDrag={handleStartDrag}
                onRemoveCustom={removeSpliceNode}
              />
            ))}
        </g>

        {/* Top-most Interactive Pin Hit-Target Layer (ensures occupied pins can always be coupled/looped without hitting existing wires) */}
        {!editLayoutMode && (
          <g className="pin-hit-layer">
            {effectiveComponents
              .filter(
                (comp) =>
                  comp.kind !== 'splice-node' ||
                  Boolean(pendingPin) ||
                  testpenMode ||
                  multimeterMode,
              )
              .map((comp) => {
              const lift = getPinLiftOffset(comp.kind, view3dState, comp.x + comp.width / 2)
              return comp.pins.map((pin) => {
                const cx = comp.x + pin.dx + lift.dx
                const cy = comp.y + pin.dy + lift.dy
                const wireCount = pinWireCounts.get(`${comp.id}:${pin.id}`) ?? 0
                const isPendingThis =
                  pendingPin?.componentId === comp.id &&
                  pendingPin?.pinId === pin.id
                const isHoveredThis =
                  hoveredPin?.componentId === comp.id &&
                  hoveredPin?.pinId === pin.id

                return (
                  <g key={`pin-top-${comp.id}-${pin.id}`}>
                    {/* Coupled multi-wire terminal indicator ring */}
                    {wireCount >= 2 && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={8}
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth={1.6}
                        strokeDasharray="3 2"
                        pointerEvents="none"
                      />
                    )}
                    {/* Subtle hover halo when pointing at an occupied or free pin */}
                    {isHoveredThis && !isPendingThis && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={11}
                        fill="rgba(59, 130, 246, 0.16)"
                        stroke="#3B82F6"
                        strokeWidth={1.5}
                        pointerEvents="none"
                      />
                    )}
                    {/* Always-reachable pin hit target on top of wire layer */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={12}
                      fill="transparent"
                      style={{
                        cursor: testpenMode
                          ? getTestpenCursorCss()
                          : multimeterMode
                            ? 'crosshair'
                            : 'pointer',
                      }}
                      data-pin-top={`${comp.id}:${pin.id}`}
                      onPointerEnter={() =>
                        setHoveredPin({ componentId: comp.id, pinId: pin.id })
                      }
                      onPointerLeave={() => setHoveredPin(null)}
                      onClick={(e) => {
                        e.stopPropagation()
                        onBoardPinClick(comp.id, pin.id)
                      }}
                    />
                  </g>
                )
              })
            })}
          </g>
        )}

        {/* Canva-Style Magnetic Smart Alignment Guides & Spacing Ruler Overlay (shown while dragging or nudging in Move Mode) */}
        {visibleSnap &&
          (() => {
            const activeId = dragging?.id ?? selectedComponentId
            const draggedComp = activeId
              ? effectiveComponents.find((c) => c.id === activeId)
              : undefined
            const formatGuideLabel = (raw: string) => {
              if (locale === 'en') return raw
              if (raw === 'CENTER Y') return 'SEJAJAR H'
              if (raw === 'CENTER X') return 'SEJAJAR V'
              if (raw === 'TOP ALIGN') return 'RATA ATAS'
              if (raw === 'BOTTOM ALIGN') return 'RATA BAWAH'
              if (raw === 'LEFT ALIGN') return 'RATA KIRI'
              if (raw === 'RIGHT ALIGN') return 'RATA KANAN'
              return raw.replace('DIN RAIL', 'REL DIN')
            }
            return (
              <g
                id="smart-alignment-guides"
                className="smart-guides-layer"
                pointerEvents="none"
              >
                {visibleSnap.guides.map((guide, i) => {
                  const isHoriz = guide.axis === 'y'
                  const x1 = isHoriz ? guide.start : guide.pos
                  const y1 = isHoriz ? guide.pos : guide.start
                  const x2 = isHoriz ? guide.end : guide.pos
                  const y2 = isHoriz ? guide.pos : guide.end
                  const displayLabel = formatGuideLabel(guide.label)
                  const pillW = Math.max(70, displayLabel.length * 6.5 + 16)
                  const pillX = isHoriz
                    ? Math.min(1150 - pillW / 2, Math.max(46 + pillW / 2, (x1 + x2) / 2))
                    : Math.min(1150 - pillW / 2, Math.max(46 + pillW / 2, x1 + pillW / 2 + 8))
                  const pillY = isHoriz
                    ? y1 < 105
                      ? y1 + 15
                      : Math.max(30, y1 - 15)
                    : Math.max(36, Math.min(620, (y1 + y2) / 2))

                  return (
                    <g key={`guide-${guide.axis}-${guide.pos}-${i}`} data-guide-label={guide.label}>
                      {/* Crisp white halo for dark & light theme contrast */}
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#FFFFFF"
                        strokeOpacity={0.92}
                        strokeWidth={4.6}
                      />
                      {/* Canva-style crimson red dashed alignment ruler line */}
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#EF4444"
                        strokeWidth={2.2}
                        strokeDasharray="7 4"
                      />
                      {/* End anchor dots */}
                      <circle cx={x1} cy={y1} r={3.8} fill="#EF4444" stroke="#FFFFFF" strokeWidth={1.3} />
                      <circle cx={x2} cy={y2} r={3.8} fill="#EF4444" stroke="#FFFFFF" strokeWidth={1.3} />
                      {/* Red alignment label pill */}
                      <rect
                        x={pillX - pillW / 2}
                        y={pillY - 9.5}
                        width={pillW}
                        height={18}
                        rx={9}
                        fill="#DC2626"
                        stroke="#FFFFFF"
                        strokeWidth={1.2}
                      />
                      <text
                        x={pillX}
                        y={pillY + 3}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize={8.5}
                        fontWeight={800}
                        letterSpacing={0.3}
                      >
                        {displayLabel}
                      </text>
                    </g>
                  )
                })}

                {/* Canva-Style Horizontal / Vertical Spacing Gap Pills */}
                {visibleSnap.spacings.map((sp, i) => {
                  const isHoriz = sp.axis === 'x'
                  const x1 = isHoriz ? sp.from : sp.crossPos
                  const y1 = isHoriz ? sp.crossPos : sp.from
                  const x2 = isHoriz ? sp.to : sp.crossPos
                  const y2 = isHoriz ? sp.crossPos : sp.to
                  const midX = (x1 + x2) / 2
                  const midY = (y1 + y2) / 2
                  const text = isHoriz ? `↔ ${sp.distance}px` : `↕ ${sp.distance}px`
                  const badgeW = Math.max(54, text.length * 6.3 + 12)
                  return (
                    <g key={`spacing-${sp.axis}-${i}`}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#EF4444" strokeWidth={1.5} />
                      {isHoriz ? (
                        <>
                          <line x1={x1} y1={y1 - 6} x2={x1} y2={y1 + 6} stroke="#EF4444" strokeWidth={1.5} />
                          <line x1={x2} y1={y2 - 6} x2={x2} y2={y2 + 6} stroke="#EF4444" strokeWidth={1.5} />
                        </>
                      ) : (
                        <>
                          <line x1={x1 - 6} y1={y1} x2={x1 + 6} y2={y1} stroke="#EF4444" strokeWidth={1.5} />
                          <line x1={x2 - 6} y1={y2} x2={x2 + 6} y2={y2} stroke="#EF4444" strokeWidth={1.5} />
                        </>
                      )}
                      <rect
                        x={midX - badgeW / 2}
                        y={midY - 9.5}
                        width={badgeW}
                        height={18}
                        rx={9}
                        fill="#FFFFFF"
                        stroke="#EF4444"
                        strokeWidth={1.4}
                      />
                      <text
                        x={midX}
                        y={midY + 3}
                        textAnchor="middle"
                        fill="#DC2626"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize={8.5}
                        fontWeight={800}
                      >
                        {text}
                      </text>
                    </g>
                  )
                })}

                {/* Compact Live X / Y Coordinate Chip positioned away from component caption */}
                {draggedComp && (
                  <g
                    transform={`translate(${Math.min(1120, Math.max(80, visibleSnap.x + draggedComp.width / 2))}, ${visibleSnap.y < 180 ? visibleSnap.y + draggedComp.height + 18 : Math.max(28, visibleSnap.y - 16)})`}
                  >
                    <rect
                      x={-54}
                      y={-11}
                      width={108}
                      height={20}
                      rx={10}
                      fill="#0F172A"
                      stroke={visibleSnap.snappedX || visibleSnap.snappedY ? '#EF4444' : '#64748B'}
                      strokeWidth={1.4}
                    />
                    <text
                      x={0}
                      y={2.5}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={9}
                      fontWeight={700}
                    >
                      X:{Math.round(visibleSnap.x)} · Y:{Math.round(visibleSnap.y)}
                    </text>
                  </g>
                )}
              </g>
            )
          })()}
          {/* Short-Circuit Arc Flash Spark & Fault Pin Marker Overlay */}
          {sim.shortCircuit && (() => {
            const scViolation = sim.violations.find((v) => v.code === 'SHORT_CIRCUIT')
            const pinKeys = (scViolation?.affectedPins ?? []).slice(0, 3)
            const sparkPts = pinKeys
              .map((pk) => {
                const [compId, pinId] = pk.split(':')
                if (!compId || !pinId) return null
                const pt = getPinCoords(effectiveComponents, compId, pinId, view3dState)
                return pt ? { key: pk, x: pt.x, y: pt.y } : null
              })
              .filter((pt): pt is { key: string; x: number; y: number } => pt !== null)

            if (sparkPts.length === 0) return null
            return (
              <g id="arc-flash-overlay" pointerEvents="none">
                {sparkPts.map((sp) => (
                  <g key={`spark-${sp.key}`} transform={`translate(${sp.x}, ${sp.y})`}>
                    {/* Expanding electric shockwave ring */}
                    <circle
                      r={18}
                      fill="rgba(250, 204, 21, 0.22)"
                      stroke="#F59E0B"
                      strokeWidth={2.2}
                      className="arc-flash-ring"
                    />
                    {/* Jagged golden-cyan electric arc starburst */}
                    <g className="arc-flash-star">
                      <polygon
                        points="0,-24 5,-8 22,-14 9,-2 24,8 7,6 12,23 0,10 -12,22 -7,6 -24,8 -9,-2 -21,-15 -5,-8"
                        fill="#FACC15"
                        stroke="#EA580C"
                        strokeWidth={1.2}
                        strokeLinejoin="round"
                      />
                      <polygon
                        points="0,-14 3,-5 13,-8 5,-1 14,5 4,3 7,13 0,6 -7,13 -4,3 -14,5 -5,-1 -13,-8 -3,-5"
                        fill="#FFFFFF"
                        stroke="#38BDF8"
                        strokeWidth={1.1}
                      />
                    </g>
                    <circle r={4.5} fill="#FFFFFF" />
                  </g>
                ))}
              </g>
            )
          })()}
        </svg>
      </div>
      </div>

      {/* Short-Circuit K3 Quick Reset Pill */}
      {sim.shortCircuit && (
        <div
          id="short-circuit-reset-bar"
          className="short-circuit-reset-bar"
          role="alert"
        >
          <span className="sc-reset-badge">
            <Flame size={14} />
            <span>
              {locale === 'en'
                ? 'Short Circuit! MCB Auto-Tripped'
                : 'Korsleting! MCB Trip Otomatis'}
            </span>
          </span>
          <button
            id="btn-quick-reset-mcb"
            type="button"
            className="sc-reset-btn"
            onClick={() => {
              if (mcbClosed) toggleMcb()
              pushToast(
                locale === 'en'
                  ? '✓ MCB switched OFF — remove or fix the shorted wire, then press Start.'
                  : '✓ MCB dimatikan — perbaiki/hapus kabel yang korslet lalu tekan Mulai.',
                'info',
              )
            }}
          >
            <RotateCcw size={13} />
            <span>{locale === 'en' ? 'Reset MCB (OFF)' : 'Reset MCB (OFF)'}</span>
          </button>
        </div>
      )}

      {/* Floating Semi-3D Orientation Controller Pill (shown when 3D Desk View is active) */}
      {view3dMode && (
        <div
          id="board-3d-controls"
          className="board-3d-pill"
          role="region"
          aria-label={locale === 'en' ? '3D Workbench orientation controls' : 'Kontrol orientasi meja 3D'}
        >
          <button
            id="btn-3d-orbit"
            type="button"
            className={`board-3d-orbit-btn ${orbitDragMode ? 'is-active' : ''}`}
            disabled={orientationLocked}
            aria-pressed={orbitDragMode}
            onClick={() => setOrbitDragMode((prev) => !prev)}
            title={
              locale === 'en'
                ? 'Toggle 3D Orbit Drag (or hold Right-Click / Alt + Drag anywhere)'
                : 'Aktifkan Geser Orbit 3D (atau tahan Klik Kanan / Alt + Geser di papan)'
            }
          >
            <Compass size={13} />
            <span>{locale === 'en' ? 'Orbit' : 'Orbit'}</span>
          </button>
          <div className="board-3d-presets" role="group" aria-label="3D camera presets">
            {[
              { id: 'iso', labelEn: 'Iso', labelId: 'Iso', tilt: 26, yaw: -14 },
              { id: 'front', labelEn: 'Front', labelId: 'Depan', tilt: 20, yaw: 0 },
              { id: 'low', labelEn: 'Low', labelId: 'Rendah', tilt: 34, yaw: 8 },
              { id: 'top', labelEn: 'Top', labelId: 'Atas', tilt: 8, yaw: 0 },
            ].map((p) => {
              const isPresetActive =
                Math.abs(tiltDeg - p.tilt) <= 1 && Math.abs(yawDeg - p.yaw) <= 1
              return (
                <button
                  key={p.id}
                  id={`btn-3d-preset-${p.id}`}
                  type="button"
                  className={`board-3d-preset-btn ${isPresetActive ? 'is-active' : ''}`}
                  disabled={orientationLocked}
                  onClick={() => {
                    setTiltDeg(p.tilt)
                    setYawDeg(p.yaw)
                  }}
                >
                  {locale === 'en' ? p.labelEn : p.labelId}
                </button>
              )
            })}
          </div>
          <span className="board-3d-label">
            {orientationLocked ? <Lock size={13} /> : <Box size={13} />}
            <span>{locale === 'en' ? 'Tilt' : 'Miring'} {tiltDeg}°</span>
          </span>
          <input
            id="input-3d-tilt"
            type="range"
            className="board-3d-slider"
            min={6}
            max={34}
            step={1}
            value={tiltDeg}
            disabled={orientationLocked}
            onChange={(e) => setTiltDeg(Number(e.target.value))}
            aria-label="3D tabletop tilt angle"
          />
          <button
            id="btn-3d-rot-left"
            type="button"
            className="board-3d-btn"
            disabled={orientationLocked}
            onClick={() => setYawDeg((y) => Math.max(-28, y - 6))}
            title={
              orientationLocked
                ? locale === 'en'
                  ? 'Orientation locked'
                  : 'Orientasi dikunci'
                : locale === 'en'
                  ? 'Rotate board left'
                  : 'Putar papan ke kiri'
            }
          >
            <RotateCcw size={13} />
          </button>
          <button
            id="btn-3d-rot-reset"
            type="button"
            className="board-3d-btn"
            disabled={orientationLocked}
            onClick={() => {
              setTiltDeg(20)
              setYawDeg(0)
            }}
            title={locale === 'en' ? 'Reset 3D angle' : 'Reset sudut 3D'}
          >
            <span>{yawDeg}°</span>
          </button>
          <button
            id="btn-3d-rot-right"
            type="button"
            className="board-3d-btn"
            disabled={orientationLocked}
            onClick={() => setYawDeg((y) => Math.min(28, y + 6))}
            title={
              orientationLocked
                ? locale === 'en'
                  ? 'Orientation locked'
                  : 'Orientasi dikunci'
                : locale === 'en'
                  ? 'Rotate board right'
                  : 'Putar papan ke kanan'
            }
          >
            <RotateCw size={13} />
          </button>
        </div>
      )}

      {/* Top-Center Floating Contextual Bar (Drawing Wire / Safe Wire Inspector / Component Quick Actions) */}
      {pendingPin && (
        <div
          id="drawing-wire-pill"
          className="board-floating-bar board-floating-wire"
          role="status"
        >
          <span
            className="wire-dot-indicator"
            style={{ backgroundColor: wireColorOverrides[selectedWireType] }}
          />
          <span className="floating-bar-title">
            {locale === 'en'
              ? `Wiring from ${pendingSourceLabel ?? 'Pin'}`
              : `Menarik dari ${pendingSourceLabel ?? 'Pin'}`}
          </span>
          <span className="floating-bar-hint">
            {snappedPin
              ? locale === 'en'
                ? `Target ${snappedPin.tag} · ${snappedPin.pinLabel} (Click to connect)`
                : `Target ${snappedPin.tag} · ${snappedPin.pinLabel} (Klik untuk sambung)`
              : locale === 'en'
                ? 'Click target pin · Click board to bend · Right-click/Esc to cancel'
                : 'Klik pin tujuan · Klik papan untuk tekuk · Klik kanan/Esc batal'}
          </span>
          <button
            id="btn-cancel-wire"
            type="button"
            className="ctx-btn ctx-btn-danger"
            onClick={cancelPendingPin}
          >
            <X size={12} />
            <span>{locale === 'en' ? 'Cancel' : 'Batal'}</span>
          </button>
        </div>
      )}

      {!pendingPin && selectedWire && (
        <div
          id="wire-action-popover"
          className="board-floating-bar"
          role="region"
          aria-label={locale === 'en' ? 'Selected Wire Inspector' : 'Inspektor Kabel Terpilih'}
        >
          <span
            className="wire-dot-indicator"
            style={{
              backgroundColor:
                selectedWire.customColor ??
                wireColorOverrides[selectedWire.wireType] ??
                WIRE_COLORS[selectedWire.wireType],
            }}
          />
          <span className="floating-bar-title">{formatWireLabel(selectedWire)}</span>
          <span
            className={
              sim.activeWireIds.includes(selectedWire.id)
                ? 'floating-volt-badge floating-volt-live'
                : 'floating-volt-badge'
            }
          >
            {sim.activeWireIds.includes(selectedWire.id)
              ? `⚡ ${standardSpec.voltage}V`
              : '0V'}
          </span>
          <button
            id="btn-splice-selected-wire"
            type="button"
            className="ctx-btn ctx-btn-primary"
            title={
              locale === 'en'
                ? 'Insert a cable splice / branch node (T-Joint, Pig Tail, Western Union, or Wago) on this wire'
                : 'Buat titik sambungan / cabang kabel (Sambungan T, Ekor Babi, Puntir Lurus, atau Wago)'
            }
            onClick={() => {
              const p1 = getPinCoords(
                effectiveComponents,
                selectedWire.fromComponentId,
                selectedWire.fromPinId,
                view3dState,
              )
              const p2 = getPinCoords(
                effectiveComponents,
                selectedWire.toComponentId,
                selectedWire.toPinId,
                view3dState,
              )
              const pt =
                lastWireClickPos ??
                (p1 && p2
                  ? { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
                  : { x: 420, y: 240 })
              const newId = spliceWire(selectedWire.id, pt, 't-joint', 'tape')
              setSelectedWireId(null)
              if (newId) {
                pushToast(
                  locale === 'en'
                    ? '✓ Splice node created! Pick splice type or pull a new branch wire.'
                    : '✓ Titik sambungan dibuat! Pilih jenis sambungan atau tarik kabel cabang.',
                  'success',
                )
              }
            }}
          >
            <GitBranch size={12} />
            <span>{locale === 'en' ? 'Branch / Splice' : 'Cabang / Splice'}</span>
          </button>
          <div
            className="wire-swatch-group"
            aria-label={locale === 'en' ? 'Quick wire recolor' : 'Ganti warna kabel cepat'}
          >
            {MARKET_WIRE_COLORS.slice(0, 7).map((sw) => (
              <button
                key={sw.hex}
                type="button"
                className="wire-swatch-dot"
                style={
                  sw.stripeHex
                    ? {
                        backgroundImage: `repeating-linear-gradient(135deg, ${sw.hex} 0 4px, ${sw.stripeHex} 4px 8px)`,
                      }
                    : { backgroundColor: sw.hex }
                }
                title={locale === 'en' ? `${sw.nameEn} (${sw.code})` : `${sw.nameId} (${sw.code})`}
                aria-label={sw.nameEn}
                onClick={() => recolorWire(selectedWire.id, sw.hex)}
              />
            ))}
          </div>
          <button
            id="btn-delete-selected-wire"
            type="button"
            className="ctx-btn ctx-btn-danger"
            title={
              locale === 'en'
                ? 'Delete selected wire (Shortcut: Delete / Backspace)'
                : 'Hapus kabel terpilih (Shortcut: Delete / Backspace)'
            }
            onClick={() => {
              removeWire(selectedWire.id)
              setSelectedWireId(null)
              if (anyLiveBreaker) {
                pushToast(
                  locale === 'en'
                    ? `⚠️ K3 Safety: Wire removed under live ${standardSpec.voltage}V! Shut off MCB next time.`
                    : `⚠️ Peringatan K3: Kabel dilepas saat panel ${standardSpec.voltage}V aktif! Matikan MCB dulu.`,
                  'danger',
                )
              } else {
                pushToast(
                  locale === 'en' ? '✓ Wire removed' : '✓ Kabel dilepas',
                  'info',
                )
              }
            }}
          >
            <Trash2 size={12} />
            <span>{locale === 'en' ? 'Delete Wire' : 'Hapus Kabel'}</span>
            <kbd className="shortcut-kbd shortcut-kbd-danger">Del</kbd>
          </button>
          <button
            type="button"
            className="ctx-icon-close"
            onClick={() => setSelectedWireId(null)}
            aria-label="Close wire inspector"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {!pendingPin && !selectedWire && selectedComp && selectedComp.kind === 'splice-node' && (() => {
        const activeSpliceType: SpliceType = selectedComp.spliceType ?? 't-joint'
        const activeSpliceCover: SpliceCover = selectedComp.spliceCover ?? 'tape'
        const isSpliceLive =
          anyLiveBreaker &&
          !sim.mcbTripped &&
          sim.livePhaseNodes.includes(`${selectedComp.id}:J`)
        const spliceOptions: {
          id: SpliceType
          titleEn: string
          titleId: string
          subEn: string
          subId: string
        }[] = [
          {
            id: 't-joint',
            titleEn: 'T-Joint',
            titleId: 'Sambungan T',
            subEn: 'Branch off main line',
            subId: 'Cabang tengah kabel',
          },
          {
            id: 'pig-tail',
            titleEn: 'Pig Tail',
            titleId: 'Ekor Babi',
            subEn: 'Twist 2–3 ends + Lasdop',
            subId: 'Puntir ujung + Lasdop',
          },
          {
            id: 'western-union',
            titleEn: 'Western Union',
            titleId: 'Puntir Lurus',
            subEn: 'Strong inline splice',
            subId: 'Sambung lurus kuat',
          },
          {
            id: 'wago',
            titleEn: 'Wago Connector',
            titleId: 'Konektor Wago',
            subEn: '3-Port lever clamp',
            subId: 'Klip tuas 3-Port',
          },
        ]
        const coverOptions: { id: SpliceCover; labelEn: string; labelId: string }[] = [
          { id: 'tape', labelEn: 'Tape', labelId: 'Isolasi' },
          { id: 'lasdop', labelEn: 'Lasdop', labelId: 'Lasdop' },
          { id: 'bare', labelEn: 'Bare Copper', labelId: 'Tembaga' },
        ]

        return (
          <div
            id="splice-config-popover"
            className="splice-config-popover"
            role="dialog"
            aria-label={locale === 'en' ? 'Cable Splice Options' : 'Pilihan Sambungan Kabel'}
          >
            <div className="splice-popover-head">
              <div className="splice-popover-title-wrap">
                <span className="splice-popover-title">
                  {locale === 'en' ? 'Cable Splice' : 'Sambungan Kabel (Splice)'}
                </span>
                <span
                  className={
                    isSpliceLive
                      ? 'floating-volt-badge floating-volt-live'
                      : 'floating-volt-badge'
                  }
                >
                  {isSpliceLive ? `⚡ ${standardSpec.voltage}V` : '0V'}
                </span>
              </div>
              <button
                type="button"
                className="ctx-icon-close"
                onClick={() => selectComponent(null)}
                aria-label={locale === 'en' ? 'Close splice popover' : 'Tutup pilihan sambungan'}
              >
                <X size={14} />
              </button>
            </div>

            <p className="splice-popover-subtitle">
              {locale === 'en'
                ? 'Choose real-world splice style:'
                : 'Pilih jenis sambungan kabel:'}
            </p>

            <div className="splice-type-grid" role="radiogroup" aria-label="Splice type">
              {spliceOptions.map((opt) => {
                const isActive = activeSpliceType === opt.id
                return (
                  <button
                    key={opt.id}
                    id={`btn-splice-type-${opt.id}`}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`splice-type-card ${isActive ? 'is-active' : ''}`}
                    onClick={() =>
                      updateSpliceConfig(selectedComp.id, { spliceType: opt.id })
                    }
                  >
                    {isActive && (
                      <span className="splice-type-check" aria-hidden="true">
                        <Check size={10} />
                      </span>
                    )}
                    <div className="splice-type-icon">
                      <SpliceCardIconSvg type={opt.id} />
                    </div>
                    <span className="splice-type-name">
                      {locale === 'en' ? opt.titleEn : opt.titleId}
                    </span>
                    <span className="splice-type-sub">
                      {locale === 'en' ? opt.subEn : opt.subId}
                    </span>
                  </button>
                )
              })}
            </div>

            {activeSpliceType === 'wago' ? (
              <div className="splice-wago-note">
                {locale === 'en'
                  ? '✓ Pre-insulated translucent housing (IEC safe)'
                  : '✓ Rumah polikarbonat terisolasi otomatis (aman IEC)'}
              </div>
            ) : (
              <div className="splice-cover-segmented" role="radiogroup" aria-label="Splice insulation">
                {coverOptions.map((cov) => {
                  const isActive = activeSpliceCover === cov.id
                  return (
                    <button
                      key={cov.id}
                      id={`btn-splice-cover-${cov.id}`}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={`splice-cover-btn ${isActive ? 'is-active' : ''} ${cov.id === 'bare' ? 'is-bare' : ''}`}
                      onClick={() =>
                        updateSpliceConfig(selectedComp.id, { spliceCover: cov.id })
                      }
                    >
                      {locale === 'en' ? cov.labelEn : cov.labelId}
                    </button>
                  )
                })}
              </div>
            )}

            <div className="splice-popover-footer">
              <button
                id="btn-splice-branch"
                type="button"
                className="ctx-btn ctx-btn-primary splice-branch-cta"
                onClick={() => {
                  startBranchFromSplice(selectedComp.id)
                  pushToast(
                    locale === 'en'
                      ? `⚡ Click any target terminal (e.g. Wall Socket L) to complete branch from ${selectedComp.tag}`
                      : `⚡ Klik pin tujuan (mis. Stop Kontak L) untuk menyelesaikan cabang dari ${selectedComp.tag}`,
                    'info',
                  )
                }}
              >
                <GitBranch size={13} />
                <span>
                  {locale === 'en' ? 'Pull Branch Wire' : 'Tarik Kabel Cabang'}
                </span>
              </button>
              <button
                id="btn-splice-remove"
                type="button"
                className="ctx-btn ctx-btn-danger"
                title={
                  locale === 'en'
                    ? 'Remove splice (automatically reconnects 2-wire inline joints)'
                    : 'Hapus sambungan (otomatis menyambung kembali jika hanya 2 segmen)'
                }
                onClick={() => {
                  removeSpliceNode(selectedComp.id)
                  pushToast(
                    locale === 'en' ? '✓ Splice removed' : '✓ Sambungan dihapus',
                    'info',
                  )
                }}
              >
                <Trash2 size={12} />
                <span>{locale === 'en' ? 'Remove' : 'Hapus'}</span>
              </button>
            </div>
          </div>
        )
      })()}

      {!pendingPin && !selectedWire && selectedComp && selectedComp.kind !== 'splice-node' && (
        <div
          id="component-action-bar"
          className="board-floating-bar"
          role="region"
          aria-label={locale === 'en' ? 'Selected Component Actions' : 'Aksi Komponen Terpilih'}
        >
          {getHardwareStudioPreview(selectedComp.kind) &&
            brokenStudioCompId !== selectedComp.id && (
            <div className="floating-studio-wrap">
              <button
                ref={studioZoomBtnRef}
                id="btn-studio-photo-zoom"
                type="button"
                className="floating-studio-btn"
                onClick={() => {
                  setShowStudioZoom((prev) => {
                    const next = !prev
                    if (next && studioZoomBtnRef.current) {
                      const rect = studioZoomBtnRef.current.getBoundingClientRect()
                      const cardW = 216
                      const cardH = 264
                      const pad = 12
                      const topSafe = 74
                      const belowTop = rect.bottom + 10
                      const aboveTop = rect.top - cardH - 10
                      const preferredTop =
                        belowTop + cardH <= window.innerHeight - pad
                          ? belowTop
                          : aboveTop >= topSafe
                            ? aboveTop
                            : belowTop
                      const clampedTop = Math.max(
                        topSafe,
                        Math.min(preferredTop, window.innerHeight - cardH - pad),
                      )
                      const clampedLeft = Math.max(
                        pad,
                        Math.min(rect.left, window.innerWidth - cardW - pad),
                      )
                      setStudioZoomPos({ top: clampedTop, left: clampedLeft })
                    }
                    return next
                  })
                }}
                aria-expanded={showStudioZoom}
                title={
                  locale === 'en'
                    ? 'Click to inspect real-world hardware photo'
                    : 'Klik untuk memperbesar foto alat asli'
                }
              >
                <img
                  src={getHardwareStudioPreview(selectedComp.kind)}
                  alt=""
                  className="floating-studio-thumb"
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    setBrokenStudioCompId(selectedComp.id)
                    setShowStudioZoom(false)
                  }}
                />
              </button>
              {showStudioZoom && (
                <div
                  id="studio-photo-zoom-card"
                  className="studio-photo-zoom-card"
                  style={
                    studioZoomPos
                      ? {
                          position: 'fixed',
                          top: `${studioZoomPos.top}px`,
                          left: `${studioZoomPos.left}px`,
                          bottom: 'auto',
                        }
                      : undefined
                  }
                  role="dialog"
                  aria-label={locale === 'en' ? 'Real-world hardware photo' : 'Foto alat listrik asli'}
                >
                  <img
                    src={getHardwareStudioPreview(selectedComp.kind)}
                    alt={locale === 'en' ? selectedComp.labelEn : selectedComp.labelId}
                    className="studio-photo-zoom-img"
                    decoding="async"
                    onError={() => {
                      setBrokenStudioCompId(selectedComp.id)
                      setShowStudioZoom(false)
                    }}
                  />
                  <div className="studio-photo-zoom-caption">
                    <span>{locale === 'en' ? selectedComp.labelEn : selectedComp.labelId}</span>
                    <button
                      type="button"
                      className="ctx-icon-close"
                      onClick={() => setShowStudioZoom(false)}
                      aria-label="Close photo preview"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          <span className="floating-comp-tag">{selectedComp.tag}</span>
          {renamingCompId === selectedComp.id ? (
            <form
              className="inline-rename-form"
              onSubmit={(e) => {
                e.preventDefault()
                setComponentLabel(selectedComp.id, renameDraft)
                setRenamingCompId(null)
              }}
            >
              <input
                id="input-rename-component"
                type="text"
                className="inline-rename-input"
                autoFocus
                maxLength={28}
                value={renameDraft}
                placeholder={locale === 'en' ? 'e.g. Porch Lamp' : 'mis. Lampu Teras'}
                onChange={(e) => setRenameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setRenamingCompId(null)
                  }
                }}
              />
              <button
                type="submit"
                className="ctx-btn ctx-btn-primary"
                title={locale === 'en' ? 'Save name' : 'Simpan nama'}
              >
                {locale === 'en' ? 'Save' : 'Simpan'}
              </button>
            </form>
          ) : (
            <>
              <span className="floating-bar-title">
                {locale === 'en' ? selectedComp.labelEn : selectedComp.labelId}
              </span>
              <button
                id="btn-rename-component"
                type="button"
                className="ctx-btn"
                onClick={() => {
                  setRenameDraft(
                    labelOverrides[selectedComp.id] ??
                      (locale === 'en' ? selectedComp.labelEn : selectedComp.labelId),
                  )
                  setRenamingCompId(selectedComp.id)
                }}
                title={
                  locale === 'en'
                    ? 'Rename component / room label'
                    : 'Ubah nama komponen / ruang'
                }
              >
                <Pencil size={12} />
                <span>{locale === 'en' ? 'Rename' : 'Nama'}</span>
              </button>
            </>
          )}
          <button
            id="btn-action-move"
            type="button"
            className={editLayoutMode ? 'ctx-btn ctx-btn-mode-active' : 'ctx-btn'}
            onClick={toggleEditLayoutMode}
            aria-pressed={editLayoutMode}
            title={
              locale === 'en'
                ? 'Toggle Move / Drag mode (Shortcut: M)'
                : 'Aktifkan mode Geser / Move (Shortcut: M)'
            }
          >
            <Move size={12} />
            <span>{locale === 'en' ? 'Move' : 'Geser'}</span>
            <kbd className="shortcut-kbd">M</kbd>
          </button>
          {canSwapSelected && (
            <button
              id="btn-swap-component"
              type="button"
              className="ctx-btn ctx-btn-primary"
              onClick={() => setPickerMode('swap')}
              title={locale === 'en' ? 'Swap hardware model (Shortcut: S)' : 'Ganti model alat (Shortcut: S)'}
            >
              <ArrowLeftRight size={12} />
              <span>{locale === 'en' ? 'Swap' : 'Ganti'}</span>
              <kbd className="shortcut-kbd shortcut-kbd-primary">S</kbd>
            </button>
          )}
          {selectedWattOptions.length > 0 && (
            <select
              id="select-lamp-watts"
              className="board-watt-select"
              aria-label={
                selectedComp.kind === 'ceiling-fan' ||
                selectedComp.kind === 'exhaust-fan'
                  ? locale === 'en'
                    ? 'Fan Wattage'
                    : 'Daya Kipas'
                  : locale === 'en'
                    ? 'Lamp Wattage'
                    : 'Daya Watt Lampu'
              }
              value={selectedComp.watts ?? getDefaultWattsForKind(selectedComp.kind)}
              onChange={(e) =>
                setComponentWatts(selectedComp.id, Number(e.target.value))
              }
            >
              {selectedWattOptions.map((w) => (
                <option key={w} value={w}>
                  ⚡ {w}W
                </option>
              ))}
            </select>
          )}
          {(selectedComp.kind === 'socket' ||
            selectedComp.kind === 'socket-double' ||
            selectedComp.kind === 'socket-usb' ||
            selectedComp.kind === 'socket-ip66' ||
            selectedComp.kind === 'switch-combo') && (
            <select
              id="select-socket-appliance"
              className="board-watt-select"
              aria-label={
                locale === 'en'
                  ? 'Plug in household appliance'
                  : 'Colok alat elektronik ke stop kontak'
              }
              title={
                locale === 'en'
                  ? 'Plug an electrical appliance into this wall socket to test live load & MCB trip'
                  : 'Colok alat elektronik ke stop kontak ini untuk uji beban Watt & trip MCB'
              }
              value={socketAppliances[selectedComp.id] ?? 'none'}
              onChange={(e) => {
                const nextApp = e.target.value as PlugApplianceId
                setSocketAppliance(selectedComp.id, nextApp)
                const spec = PLUG_APPLIANCES.find((a) => a.id === nextApp)
                if (spec) {
                  pushToast(
                    nextApp === 'none'
                      ? locale === 'en'
                        ? `🔌 Unplugged appliance from ${selectedComp.tag}`
                        : `🔌 Steker dicabut dari ${selectedComp.tag}`
                      : locale === 'en'
                        ? `${spec.emoji} Plugged ${spec.nameEn} into ${selectedComp.tag}`
                        : `${spec.emoji} ${spec.nameId} dicolok ke ${selectedComp.tag}`,
                    'info',
                  )
                }
              }}
            >
              {PLUG_APPLIANCES.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.emoji} {locale === 'en' ? app.nameEn : app.nameId}
                </option>
              ))}
            </select>
          )}
          {selectedComp.kind === 'junction-box' && (() => {
            const curTdosStyle: TdosStyle = selectedComp.tdosStyle ?? 'pig-tail'
            const curTdosXray = selectedComp.tdosXray ?? true
            return (
              <div className="tdos-inline-controls">
                <div className="tdos-style-pills" role="radiogroup" aria-label="T-Dos internal splice style">
                  <button
                    id="btn-tdos-style-pigtail"
                    type="button"
                    role="radio"
                    aria-checked={curTdosStyle === 'pig-tail'}
                    className={`ctx-btn ${curTdosStyle === 'pig-tail' ? 'ctx-btn-primary' : ''}`}
                    onClick={() =>
                      updateTdosConfig(selectedComp.id, { tdosStyle: 'pig-tail' })
                    }
                  >
                    <span>Pig Tail + Lasdop</span>
                  </button>
                  <button
                    id="btn-tdos-style-wago"
                    type="button"
                    role="radio"
                    aria-checked={curTdosStyle === 'wago'}
                    className={`ctx-btn ${curTdosStyle === 'wago' ? 'ctx-btn-primary' : ''}`}
                    onClick={() =>
                      updateTdosConfig(selectedComp.id, { tdosStyle: 'wago' })
                    }
                  >
                    <span>Wago 3-Port</span>
                  </button>
                </div>
                <button
                  id="btn-tdos-xray"
                  type="button"
                  className={curTdosXray ? 'ctx-btn ctx-btn-mode-active' : 'ctx-btn'}
                  aria-pressed={curTdosXray}
                  onClick={() =>
                    updateTdosConfig(selectedComp.id, { tdosXray: !curTdosXray })
                  }
                  title={
                    locale === 'en'
                      ? 'Toggle X-Ray translucent cover to inspect internal splices'
                      : 'Buka/tutup penutup transparan (X-Ray) untuk melihat sambungan di dalam T-Dos'
                  }
                >
                  {curTdosXray ? <Eye size={12} /> : <EyeOff size={12} />}
                  <span>
                    {locale === 'en'
                      ? curTdosXray
                        ? 'X-Ray Open'
                        : 'Cover Closed'
                      : curTdosXray
                        ? 'Tutup X-Ray'
                        : 'Buka X-Ray'}
                  </span>
                </button>
              </div>
            )
          })()}
          {selectedComp.kind === 'fuse-box' && blownFuseIds.includes(selectedComp.id) && (
            <button
              id="btn-replace-fuse"
              type="button"
              className="ctx-btn ctx-btn-primary"
              onClick={() => {
                replaceFuse(selectedComp.id)
                pushToast(
                  locale === 'en'
                    ? `✓ Replaced ${selectedComp.tag} with a fresh 10A ceramic fuse cartridge!`
                    : `✓ Sekering ${selectedComp.tag} diganti dengan patron 10A baru!`,
                  'success',
                )
              }}
              title={
                locale === 'en'
                  ? 'Install a new 10A fuse cartridge after fixing the short/overload'
                  : 'Pasang patron sekering 10A baru setelah memperbaiki gangguan'
              }
            >
              <Zap size={12} />
              <span>{locale === 'en' ? 'Replace Fuse' : 'Ganti Sekering'}</span>
            </button>
          )}
          {canSwapSelected && (
            <button
              id="btn-duplicate-component"
              type="button"
              className="ctx-btn"
              onClick={() => {
                const catalogMatch = LIGHTING_HARDWARE_CATALOG.find(
                  (i) => i.kind === selectedComp.kind,
                )
                if (!catalogMatch) return
                addCatalogComponent(
                  catalogMatch.id,
                  selectedComp.watts,
                  {
                    x: Math.min(1020, selectedComp.x + 42),
                    y: Math.min(540 + extraRails * 180, selectedComp.y + 24),
                  },
                )
                pushToast(
                  locale === 'en'
                    ? `✓ Duplicated ${selectedComp.tag}`
                    : `✓ Berhasil duplikat ${selectedComp.tag}`,
                  'success',
                )
              }}
              title={locale === 'en' ? 'Duplicate component (Shortcut: D)' : 'Duplikat komponen (Shortcut: D)'}
            >
              <Copy size={12} />
              <span>{locale === 'en' ? 'Duplicate' : 'Duplikat'}</span>
              <kbd className="shortcut-kbd">D</kbd>
            </button>
          )}
          {customCompIds.has(selectedComp.id) && (
            <button
              id="btn-delete-component"
              type="button"
              className="ctx-btn ctx-btn-danger"
              onClick={() => {
                removeCustomComponent(selectedComp.id)
                pushToast(
                  locale === 'en' ? '✓ Component removed' : '✓ Komponen dihapus',
                  'info',
                )
              }}
              title={locale === 'en' ? 'Remove custom component (Shortcut: Del)' : 'Hapus komponen custom (Shortcut: Del)'}
            >
              <Trash2 size={12} />
              <span>{locale === 'en' ? 'Delete' : 'Hapus'}</span>
              <kbd className="shortcut-kbd shortcut-kbd-danger">Del</kbd>
            </button>
          )}
          <button
            type="button"
            className="ctx-icon-close"
            onClick={() => selectComponent(null)}
            aria-label="Deselect component"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Bottom Active Tool Mode Indicator Pill (always visible when Move / Testpen / AVO / Paint is active) */}
      {(editLayoutMode || testpenMode || multimeterMode || paintMode) && (
        <div
          id="active-mode-bar"
          className={
            selectedComp && !pendingPin && !selectedWire
              ? 'board-mode-indicator board-mode-indicator-left'
              : 'board-mode-indicator'
          }
          role="status"
          aria-live="polite"
        >
          <span className="mode-live-dot" aria-hidden="true" />
          {editLayoutMode && (
            <>
              <Move size={13} />
              <strong>{locale === 'en' ? 'MOVE MODE' : 'MODE GESER'}</strong>
              <span className="mode-indicator-hint">
                {snapRulerEnabled
                  ? locale === 'en'
                    ? 'Alt = free'
                    : 'Alt = bebas'
                  : locale === 'en'
                    ? 'Free drag'
                    : 'Geser bebas'}
              </span>
              <button
                id="btn-toggle-snap-ruler"
                type="button"
                className={snapRulerEnabled ? 'mode-ruler-btn mode-ruler-on' : 'mode-ruler-btn'}
                aria-pressed={snapRulerEnabled}
                onClick={toggleSnapRuler}
                title={
                  locale === 'en'
                    ? 'Toggle Canva-style Smart Alignment Ruler & Magnetic Snap (Shortcut: R)'
                    : 'Aktif/nonaktifkan Penggaris Sejajar Otomatis ala Canva (Shortcut: R)'
                }
              >
                <Ruler size={12} />
                <span>{snapRulerEnabled ? 'Snap ON' : 'Snap OFF'}</span>
                <kbd className="shortcut-kbd">R</kbd>
              </button>
              <kbd className="shortcut-kbd">M</kbd>
              <button
                type="button"
                className="mode-exit-btn"
                onClick={toggleEditLayoutMode}
              >
                {locale === 'en' ? 'Done' : 'Selesai'}
              </button>
            </>
          )}
          {!editLayoutMode && testpenMode && (
            <>
              <Zap size={13} />
              <strong>{locale === 'en' ? 'TESTPEN MODE' : 'MODE TESPEN'}</strong>
              <span className="mode-indicator-hint">
                {locale === 'en' ? 'Click pin to probe' : 'Klik pin untuk cek fasa'}
              </span>
              <kbd className="shortcut-kbd">T</kbd>
              <button
                type="button"
                className="mode-exit-btn"
                onClick={toggleTestpenMode}
              >
                {locale === 'en' ? 'Done' : 'Selesai'}
              </button>
            </>
          )}
          {!editLayoutMode && !testpenMode && multimeterMode && (
            <>
              <Gauge size={13} />
              <strong>{locale === 'en' ? 'AVO METER' : 'MODE AVO'}</strong>
              <span className="mode-indicator-hint">
                {locale === 'en' ? 'Pick Red (+) & Black (−)' : 'Pilih pin Merah & Hitam'}
              </span>
              <kbd className="shortcut-kbd">A</kbd>
              <button
                type="button"
                className="mode-exit-btn"
                onClick={toggleMultimeterMode}
              >
                {locale === 'en' ? 'Done' : 'Selesai'}
              </button>
            </>
          )}
          {!editLayoutMode && !testpenMode && !multimeterMode && paintMode && (
            <>
              <Paintbrush size={13} />
              <strong>{locale === 'en' ? 'PAINT WIRE' : 'MODE WARNA'}</strong>
              <span className="mode-indicator-hint">
                {locale === 'en' ? 'Click any wire to recolor' : 'Klik kabel untuk warnai'}
              </span>
              <kbd className="shortcut-kbd">P</kbd>
              <button
                type="button"
                className="mode-exit-btn"
                onClick={togglePaintMode}
              >
                {locale === 'en' ? 'Done' : 'Selesai'}
              </button>
            </>
          )}
        </div>
      )}

      {/* Micro-Toast Feedback Pill (bottom-left, non-intrusive) */}
      {toast && (
        <div
          id="board-micro-toast"
          key={toast.id}
          className={`board-micro-toast board-micro-toast-${toast.tone}`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}

      {/* Bottom Floating Canvas Overlays: Pin/Wire Hover Tooltip & Zoom/Fit Pill */}
      {(hoveredPinText || hoveredWireText) && (
        <div className="pin-hover-tooltip" role="tooltip">
          {hoveredPinText ?? hoveredWireText}
        </div>
      )}

      {/* Bottom Controls Row: Live Focus Pill + Floating Action Dock (Start centered) + Horizontal Zoom Bar */}
      <div className="board-bottom-controls-row">
        <LiveFocusPill
          sim={sim}
          is3Phase={effectiveComponents.some((c) => c.kind === 'supply-3p')}
          onOpenMentor={onOpenMentor}
        />
        {bottomDock}
        <aside
          ref={zoomRailRef}
          id="canvas-zoom-rail"
          className={zoomLocked ? 'canvas-zoom-rail canvas-zoom-locked' : 'canvas-zoom-rail'}
          aria-label={locale === 'en' ? 'Canvas zoom controls' : 'Kontrol zoom papan'}
          title={
            locale === 'en'
              ? 'Scroll mouse wheel here or on the board to zoom in/out'
              : 'Scroll mouse di sini atau di papan untuk zoom in / zoom out'
          }
        >
        <button
          id="btn-zoom-out"
          type="button"
          className="zoom-rail-btn"
          disabled={zoomLocked}
          onPointerDown={() => startZoomHold(-1)}
          onPointerUp={stopZoomHold}
          onPointerLeave={stopZoomHold}
          onPointerCancel={stopZoomHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              stepZoomByOnePercent(-1)
            }
          }}
          title={locale === 'en' ? 'Zoom Out −1% (hold or scroll wheel)' : 'Perkecil −1% (tahan atau scroll mouse)'}
          aria-label="Zoom out 1%"
        >
          <ZoomOut size={15} />
        </button>

        <div className="zoom-slider-wrap">
          <input
            id="input-zoom-slider"
            type="range"
            className="zoom-rail-slider"
            min={0.5}
            max={2.2}
            step={0.01}
            value={zoomLevel}
            disabled={zoomLocked}
            style={{
              background: `linear-gradient(to right, var(--accent-primary) 0%, var(--accent-primary) ${((zoomLevel - 0.5) / 1.7) * 100}%, var(--border-strong) ${((zoomLevel - 0.5) / 1.7) * 100}%, var(--border-strong) 100%)`,
            }}
            onChange={(e) => applyZoom(Number(e.target.value))}
            aria-label={locale === 'en' ? 'Zoom level slider (50% to 220%)' : 'Slider tingkat zoom (50% hingga 220%)'}
          />
        </div>

        <button
          id="btn-zoom-in"
          type="button"
          className="zoom-rail-btn"
          disabled={zoomLocked}
          onPointerDown={() => startZoomHold(1)}
          onPointerUp={stopZoomHold}
          onPointerLeave={stopZoomHold}
          onPointerCancel={stopZoomHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              stepZoomByOnePercent(1)
            }
          }}
          title={locale === 'en' ? 'Zoom In +1% (hold or scroll wheel)' : 'Perbesar +1% (tahan atau scroll mouse)'}
          aria-label="Zoom in 1%"
        >
          <ZoomIn size={15} />
        </button>

        <div className="zoom-rail-divider" />

        <button
          id="btn-zoom-fit"
          type="button"
          disabled={zoomLocked}
          className={
            zoomLevel !== 1 || pan.x !== 0 || pan.y !== 0
              ? 'zoom-rail-pct zoom-rail-pct-active'
              : 'zoom-rail-pct'
          }
          onClick={resetCamera}
          title={locale === 'en' ? 'Reset to 100% Fit' : 'Paskan 100%'}
        >
          <span>{Math.round(zoomLevel * 100)}%</span>
          {(zoomLevel !== 1 || pan.x !== 0 || pan.y !== 0) && (
            <Maximize2 size={12} />
          )}
        </button>

        <button
          id="btn-zoom-lock"
          type="button"
          className={
            zoomLocked
              ? 'zoom-rail-pill zoom-rail-lock-active'
              : 'zoom-rail-pill'
          }
          aria-pressed={zoomLocked}
          onClick={handleToggleZoomLock}
          title={
            zoomLocked
              ? locale === 'en'
                ? 'Zoom Locked — click to unlock scroll & slider zoom'
                : 'Zoom Terkunci — klik untuk membuka scroll & slider zoom'
              : locale === 'en'
                ? 'Lock Zoom (prevent accidental scroll/slider zoom)'
                : 'Kunci Zoom (cegah zoom tidak sengaja saat scroll)'
          }
          aria-label={locale === 'en' ? 'Lock zoom' : 'Kunci zoom'}
        >
          {zoomLocked ? <Lock size={13} /> : <Unlock size={13} />}
          <span>{locale === 'en' ? 'Lock' : 'Kunci'}</span>
        </button>

        <div className="zoom-rail-divider" />

        <button
          id="btn-board-rotate"
          type="button"
          className={
            boardOrientation === 'horizontal'
              ? 'zoom-rail-pill zoom-rail-btn-active'
              : 'zoom-rail-pill'
          }
          aria-pressed={boardOrientation === 'horizontal'}
          onClick={handleRotateBoard}
          title={
            boardOrientation === 'horizontal'
              ? locale === 'en'
                ? 'Return board to normal orientation (0°)'
                : 'Kembalikan orientasi normal (0°)'
              : locale === 'en'
                ? 'Rotate board horizontal (90°)'
                : 'Putar papan horizontal (90°)'
          }
          aria-label={
            locale === 'en' ? 'Rotate board horizontal' : 'Putar papan horizontal'
          }
        >
          <RotateCw size={13} />
          <span>{locale === 'en' ? 'Rotate' : 'Putar'}</span>
        </button>
      </aside>
      </div>
      <ChunkErrorBoundary locale={locale}>
      <Suspense fallback={null}>
        {pickerMode !== null && (
          <HardwarePickerModal
            open={pickerMode !== null}
            mode={pickerMode}
            isPanel3P={isPanel3P}
            swapTargetLabel={
              selectedComp
                ? locale === 'en'
                  ? selectedComp.labelEn
                  : selectedComp.labelId
                : undefined
            }
            locale={locale}
            onSelect={(catalogId, watts) => {
              if (pickerMode === 'swap' && selectedComponentId) {
                swapComponent(selectedComponentId, catalogId, watts)
              } else {
                addCatalogComponent(catalogId, watts)
              }
            }}
            onClose={() => setPickerMode(null)}
          />
        )}
        {academyOpen && (
          <ThreePhaseGuideModal
            open={academyOpen}
            locale={locale}
            activeExercise={activeExercise}
            activeScenarioId={activeScenarioId}
            completedScenarioIds={completedScenarioIds}
            onStartTutorial={handleStartThreePhaseTutorial}
            onStartScenario={handleStartBeginnerScenario}
            onClose={() => setAcademyOpen(false)}
          />
        )}
        {blueprintOpen && (
          <BlueprintImportModal
            open={blueprintOpen}
            locale={locale}
            onApplyLoadout={handleApplyBlueprint}
            onClose={() => setBlueprintOpen(false)}
          />
        )}
        {guidebookOpen && (
          <LightingGuidebookModal
            open={guidebookOpen}
            activeTab={guidebookTab}
            onTabChange={setGuidebookTab}
            locale={locale}
            activeScenarioId={activeScenarioId}
            completedScenarioIds={completedScenarioIds}
            onStartScenario={handleStartBeginnerScenario}
            onClose={() => setGuidebookOpen(false)}
          />
        )}
        {schematicOpen && (
          <IecSchematicModal
            open={schematicOpen}
            locale={locale}
            exerciseTitle={
              activeScenario
                ? locale === 'en'
                  ? `Ex #${activeScenario.number}: ${activeScenario.titleEn}`
                  : `Soal #${activeScenario.number}: ${activeScenario.titleId}`
                : locale === 'en'
                  ? EXERCISES.find((ex) => ex.id === activeExercise)?.titleEn ?? 'Circuit'
                  : EXERCISES.find((ex) => ex.id === activeExercise)?.titleId ?? 'Rangkaian'
            }
            supplyVoltage={standardSpec.voltage}
            components={effectiveComponents}
            wires={wires}
            sim={sim}
            mcbClosed={mcbClosed}
            mcbStates={mcbStates}
            switchStates={switchStates}
            dimmerLevels={dimmerLevels}
            ldrNightMode={ldrNightMode}
            wireColorOverrides={wireColorOverrides}
            onToggleMcb={toggleMcb}
            onToggleSwitch={toggleSwitch}
            onToggleLdr={toggleLdrNightMode}
            onCycleDimmer={cycleDimmer}
            onClose={() => setSchematicOpen(false)}
          />
        )}
        {bomOpen && (
          <BomEstimatorModal
            open={bomOpen}
            onClose={() => setBomOpen(false)}
            components={effectiveComponents}
            wires={wires}
            socketAppliances={socketAppliances}
            voltage={standardSpec.voltage}
            locale={locale}
          />
        )}
      </Suspense>
      </ChunkErrorBoundary>
    </div>
  )
}
