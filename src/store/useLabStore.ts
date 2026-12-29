import { create } from 'zustand'
import {
  instantiateCatalogComponent,
  swapComponentWithCatalog,
} from '../data/lightingCatalog'
import {
  createCustomComponent,
  LIGHTING_LAYOUTS,
  type SpawnableComponentKind,
} from '../data/lightingExercises'
import {
  REGIONAL_STANDARDS,
  type RegionalStandardId,
} from '../data/regionalStandards'
import type { PlugApplianceId } from '../data/plugAppliances'
import { computeAutoTidyWires } from '../utils/autoTidyWires'
import type { SavedProject } from '../utils/projectStorage'
import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  MentorTabId,
  ModuleId,
  PinRef,
  PinRole,
  PresetKind,
  SkillTier,
  SpliceCover,
  SpliceType,
  TdosStyle,
  ThemeMode,
  WireConnection,
  WirePoint,
  WireRoutingStyle,
  WireType,
} from '../types/circuit'
import { pickExamFaultPreset } from '../utils/examChallenge'
import { playMcbSnap, playSwitchClick } from '../utils/soundFx'

interface HistorySnapshot {
  wires: WireConnection[]
  positionOverrides: Record<string, WirePoint>
  customComponents: BoardComponentDef[]
  componentSwaps: Record<string, string>
}

const COMPLETED_STORAGE_KEY = 'fuseray_completed_v1'
const SKILL_TIER_STORAGE_KEY = 'fuseray_skill_tier_v1'
const SCENARIOS_STORAGE_KEY = 'fuseray_beginner_scenarios_v1'

function loadCompletedScenarios(): string[] {
  try {
    const raw = window.localStorage.getItem(SCENARIOS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as string[]) : []
  } catch {
    return []
  }
}

function saveCompletedScenarios(list: string[]) {
  try {
    window.localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota / SSR errors
  }
}

function loadCompletedExercises(): ExerciseId[] {
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ExerciseId[]) : []
  } catch {
    return []
  }
}

function saveCompletedExercises(list: ExerciseId[]) {
  try {
    window.localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota / SSR errors
  }
}

function loadSavedSkillTier(): SkillTier | null {
  try {
    const raw = window.localStorage.getItem(SKILL_TIER_STORAGE_KEY)
    if (raw === 'beginner' || raw === 'student' || raw === 'technician') {
      return raw
    }
    return null
  } catch {
    return null
  }
}

function saveSkillTier(tier: SkillTier) {
  try {
    window.localStorage.setItem(SKILL_TIER_STORAGE_KEY, tier)
  } catch {
    // Ignore storage quota / SSR errors
  }
}

function takeSnapshot(state: {
  wires: WireConnection[]
  positionOverrides: Record<string, WirePoint>
  customComponents: BoardComponentDef[]
  componentSwaps: Record<string, string>
}): HistorySnapshot {
  return {
    wires: state.wires,
    positionOverrides: state.positionOverrides,
    customComponents: state.customComponents,
    componentSwaps: state.componentSwaps,
  }
}

interface LabState {
  locale: Locale
  theme: ThemeMode
  skillTier: SkillTier
  showOnboarding: boolean
  snapRulerEnabled: boolean
  regionalStandard: RegionalStandardId
  activeModule: ModuleId
  activeExercise: ExerciseId
  selectedWireType: WireType
  wireColorOverrides: Record<WireType, string>
  wireRoutingStyle: WireRoutingStyle
  paintMode: boolean
  testpenMode: boolean
  multimeterMode: boolean
  editLayoutMode: boolean
  guidedMode: boolean
  examMode: boolean
  examAttempt: number
  examStartedAt: number | null
  examPassedSeconds: number | null
  soundEnabled: boolean
  activeMentorTab: MentorTabId
  mcbClosed: boolean
  mcbStates: Record<string, boolean>
  latchedContactorIds: string[]
  impulseStates: Record<string, boolean>
  prevImpulseCoilIds: string[]
  dimmerLevels: Record<string, number>
  wires: WireConnection[]
  positionOverrides: Record<string, WirePoint>
  customComponents: BoardComponentDef[]
  componentSwaps: Record<string, string>
  wattageOverrides: Record<string, number>
  labelOverrides: Record<string, string>
  socketAppliances: Record<string, PlugApplianceId>
  tdosOverrides: Record<string, { tdosStyle?: TdosStyle; tdosXray?: boolean }>
  blownFuseIds: string[]
  extraRails: number
  historyPast: HistorySnapshot[]
  historyFuture: HistorySnapshot[]
  completedExercises: ExerciseId[]
  boardOrientation: 'normal' | 'horizontal'
  orientationLocked: boolean
  activeScenarioId: string | null
  completedScenarioIds: string[]
  pendingPin: PinRef | null
  pendingWaypoints: WirePoint[]
  switchStates: Record<string, boolean>
  torTripped: boolean
  elcbTripped: boolean
  ldrNightMode: boolean
  selectedComponentId: string | null
  highlightedPins: string[]
  setLocale: (locale: Locale) => void
  toggleTheme: () => void
  selectSkillTier: (tier: SkillTier | 'skip') => void
  setShowOnboarding: (open: boolean) => void
  toggleSnapRuler: () => void
  toggleBoardOrientation: () => boolean
  toggleOrientationLock: () => void
  setActiveScenario: (scenarioId: string | null) => void
  markScenarioCompleted: (scenarioId: string) => void
  setRegionalStandard: (standard: RegionalStandardId) => void
  setActiveExercise: (exerciseId: ExerciseId, moduleId: ModuleId) => void
  setSelectedWireType: (wireType: WireType) => void
  setWireColor: (wireType: WireType, hex: string) => void
  resetWireColors: () => void
  setWireRoutingStyle: (style: WireRoutingStyle) => void
  togglePaintMode: () => void
  toggleTestpenMode: () => void
  toggleMultimeterMode: () => void
  toggleEditLayoutMode: () => void
  toggleGuidedMode: () => void
  startExamMode: (nextAttempt?: boolean) => void
  exitExamMode: () => void
  completeExam: (elapsedSeconds: number) => void
  undo: () => void
  redo: () => void
  markExerciseCompleted: (exerciseId: ExerciseId) => void
  moveComponent: (componentId: string, x: number, y: number, exact?: boolean) => void
  addCustomComponent: (kind: SpawnableComponentKind) => void
  addCatalogComponent: (catalogId: string, watts?: number, overridePos?: WirePoint) => void
  swapComponent: (componentId: string, catalogId: string, watts?: number) => void
  setComponentWatts: (componentId: string, watts: number) => void
  setComponentLabel: (componentId: string, label: string) => void
  autoTidyWires: (components: BoardComponentDef[]) => void
  removeCustomComponent: (componentId: string) => void
  resetLayout: () => void
  toggleSound: () => void
  recolorWire: (wireId: string, hex: string) => void
  setActiveMentorTab: (tab: MentorTabId) => void
  toggleMcb: () => void
  toggleMcbById: (componentId: string, allMcbIds: string[]) => void
  toggleSwitch: (switchKey: string) => void
  setMomentarySwitch: (switchKey: string, pressed: boolean) => void
  cycleDimmer: (componentId: string) => void
  syncLatchedContactors: (ids: string[]) => void
  toggleImpulseRelay: (componentId: string) => void
  syncImpulsePulses: (energizedIds: string[]) => void
  toggleTorTrip: () => void
  toggleElcbTrip: () => void
  toggleLdrNightMode: () => void
  handlePinClick: (componentId: string, pinId: string) => void
  addPendingWaypoint: (pt: WirePoint) => void
  cancelPendingPin: () => void
  removeWire: (wireId: string) => void
  spliceWire: (
    wireId: string,
    splicePoint: WirePoint,
    spliceType?: SpliceType,
    spliceCover?: SpliceCover,
  ) => string | null
  updateSpliceConfig: (
    componentId: string,
    updates: { spliceType?: SpliceType; spliceCover?: SpliceCover },
  ) => void
  startBranchFromSplice: (componentId: string) => void
  removeSpliceNode: (componentId: string) => void
  updateTdosConfig: (
    componentId: string,
    updates: { tdosStyle?: TdosStyle; tdosXray?: boolean },
  ) => void
  clearWires: () => void
  clearWiresByGroup: (group: 'phase' | 'neutral' | 'earth') => void
  loadPreset: (kind: PresetKind) => void
  loadCustomLoadout: (
    exerciseId: ExerciseId,
    moduleId: ModuleId,
    wires: Omit<WireConnection, 'id'>[],
    mcbClosed?: boolean,
    positionOverrides?: Record<string, WirePoint>,
    customComponents?: BoardComponentDef[],
  ) => void
  loadSavedProject: (project: SavedProject) => void
  selectComponent: (componentId: string | null) => void
  setHighlightedPins: (pins: string[]) => void
  setSocketAppliance: (componentId: string, applianceId: PlugApplianceId) => void
  syncBlownFuses: (ids: string[]) => void
  replaceFuse: (componentId: string) => void
  setExtraRails: (next: number) => void
}

export const DEFAULT_WIRE_COLORS: Record<WireType, string> = {
  ...REGIONAL_STANDARDS['iec-puil'].wireColors,
}

function loadInitialExtraRails(): number {
  if (typeof window === 'undefined') return 0
  try {
    const saved = Number.parseInt(window.localStorage.getItem('fuseray-extra-rails') ?? '0', 10)
    return Number.isFinite(saved) ? Math.max(0, Math.min(4, saved)) : 0
  } catch {
    return 0
  }
}

function makeWireKey(aComp: string, aPin: string, bComp: string, bPin: string) {
  const p1 = `${aComp}:${aPin}`
  const p2 = `${bComp}:${bPin}`
  return p1 < p2 ? `${p1}--${p2}` : `${p2}--${p1}`
}

function roleFromWireType(wireType: WireType): PinRole {
  if (wireType === 'N') return 'neutral'
  if (wireType === 'PE') return 'earth'
  return 'phase'
}

export function getSpliceMeta(spliceType: SpliceType): {
  labelEn: string
  labelId: string
  coachEn: string
  coachId: string
} {
  switch (spliceType) {
    case 'pig-tail':
      return {
        labelEn: 'Pig Tail Splice',
        labelId: 'Sambungan Ekor Babi',
        coachEn:
          'Pig Tail (Ekor Babi) twists 2–3 parallel wire ends together and caps them with a Lasdop twist nut — standard inside residential T-Dos junction boxes.',
        coachId:
          'Sambungan Ekor Babi (Pig Tail) memuntir 2–3 ujung kabel sejajar lalu ditutup Lasdop — standar paling umum di dalam T-Dos rumah tangga.',
      }
    case 'western-union':
      return {
        labelEn: 'Western Union Splice',
        labelId: 'Sambungan Puntir Lurus',
        coachEn:
          'Western Union (Puntir Lurus) joins conductors inline with high tensile strength for straight cable extensions.',
        coachId:
          'Sambungan Puntir Lurus (Western Union) menyambung kabel secara lurus dengan daya tarik kuat untuk perpanjangan jalur.',
      }
    case 'wago':
      return {
        labelEn: 'Wago 3-Port Connector',
        labelId: 'Konektor Wago 3-Port',
        coachEn:
          'WAGO 221-style lever connector clamps up to 3 conductors safely in a transparent insulated housing — fast, tool-free, and IEC compliant.',
        coachId:
          'Konektor tuas Wago 3-port menjepit hingga 3 kabel secara aman dalam rumah berisolasi transparan — cepat, rapi, dan sesuai standar IEC.',
      }
    case 't-joint':
    default:
      return {
        labelEn: 'T-Joint Splice',
        labelId: 'Sambungan T (Cabang)',
        coachEn:
          'T-Joint (Sambungan T) taps a branch off a main live/neutral wire without cutting the feeder — ideal for branching Phase to a wall socket before the light switch.',
        coachId:
          'Sambungan T mencabang jalur dari tengah kabel utama tanpa memutus kabel induk — cocok untuk mencabang Fasa ke Stop Kontak sebelum Saklar.',
      }
  }
}

let wireCounter = 1
let customCompCounter = 1

const initialSavedTier = loadSavedSkillTier()

export const useLabStore = create<LabState>((set, get) => ({
  locale: 'en',
  theme: 'light',
  skillTier: initialSavedTier ?? 'student',
  showOnboarding: initialSavedTier === null,
  snapRulerEnabled: true,
  boardOrientation: 'normal',
  orientationLocked: false,
  activeScenarioId: null,
  completedScenarioIds: loadCompletedScenarios(),
  regionalStandard: 'iec-puil',
  activeModule: 'lighting',
  activeExercise: 'lighting-single',
  selectedWireType: 'L1',
  wireColorOverrides: { ...DEFAULT_WIRE_COLORS },
  wireRoutingStyle: 'duct90',
  paintMode: false,
  testpenMode: false,
  multimeterMode: false,
  editLayoutMode: false,
  guidedMode: initialSavedTier === 'beginner',
  examMode: false,
  examAttempt: 0,
  examStartedAt: null,
  examPassedSeconds: null,
  soundEnabled: true,
  activeMentorTab: 'inspector',
  mcbClosed: false,
  mcbStates: {},
  latchedContactorIds: [],
  impulseStates: {},
  prevImpulseCoilIds: [],
  dimmerLevels: {},
  wires: [],
  positionOverrides: {},
  customComponents: [],
  componentSwaps: {},
  wattageOverrides: {},
  labelOverrides: {},
  socketAppliances: {},
  tdosOverrides: {},
  blownFuseIds: [],
  extraRails: loadInitialExtraRails(),
  historyPast: [],
  historyFuture: [],
  completedExercises: loadCompletedExercises(),
  pendingPin: null,
  pendingWaypoints: [],
  switchStates: {
    sw1: false,
    'sw-ser:1': false,
    'sw-ser:2': false,
    'sw-h1': false,
    'sw-h2': false,
    'sw-cross': false,
    'pb-start': false,
    'pb-rev': false,
    'pb-stop': false,
  },
  torTripped: false,
  elcbTripped: false,
  ldrNightMode: true,
  selectedComponentId: null,
  highlightedPins: [],

  setLocale: (locale) => set({ locale }),

  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

  selectSkillTier: (choice) =>
    set((state) => {
      const resolved: SkillTier = choice === 'skip' ? 'student' : choice
      saveSkillTier(resolved)
      playSwitchClick(state.soundEnabled)
      if (choice === 'beginner') {
        return {
          skillTier: 'beginner',
          showOnboarding: false,
          activeModule: 'lighting',
          activeExercise: 'lighting-single',
          guidedMode: true,
          examMode: false,
        }
      }
      if (choice === 'technician') {
        return {
          skillTier: 'technician',
          showOnboarding: false,
          guidedMode: false,
        }
      }
      return {
        skillTier: resolved,
        showOnboarding: false,
        guidedMode: false,
      }
    }),

  setShowOnboarding: (showOnboarding) => set({ showOnboarding }),

  toggleSnapRuler: () =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      return { snapRulerEnabled: !state.snapRulerEnabled }
    }),

  toggleBoardOrientation: () => {
    const state = get()
    if (state.orientationLocked) {
      return false
    }
    const next = state.boardOrientation === 'horizontal' ? 'normal' : 'horizontal'
    playSwitchClick(state.soundEnabled)
    set({ boardOrientation: next })
    return true
  },

  toggleOrientationLock: () =>
    set((state) => {
      const nextLocked = !state.orientationLocked
      playSwitchClick(state.soundEnabled)
      try {
        const orientationApi = window.screen?.orientation as
          | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
          | undefined
        if (orientationApi) {
          if (nextLocked && state.boardOrientation === 'horizontal') {
            void orientationApi.lock?.('landscape').catch(() => {})
          } else if (!nextLocked) {
            orientationApi.unlock?.()
          }
        }
      } catch {
        // Screen Orientation API unsupported in some desktop/embedded browsers
      }
      return { orientationLocked: nextLocked }
    }),

  setActiveScenario: (activeScenarioId) => set({ activeScenarioId }),

  markScenarioCompleted: (scenarioId) =>
    set((state) => {
      if (state.completedScenarioIds.includes(scenarioId)) return state
      const next = [...state.completedScenarioIds, scenarioId]
      saveCompletedScenarios(next)
      return { completedScenarioIds: next }
    }),

  setRegionalStandard: (regionalStandard) =>
    set({
      regionalStandard,
      wireColorOverrides: { ...REGIONAL_STANDARDS[regionalStandard].wireColors },
    }),

  setActiveExercise: (activeExercise, activeModule) =>
    set((state) => ({
      activeExercise,
      activeModule,
      activeScenarioId: null,
      mcbClosed: false,
      mcbStates: {},
      blownFuseIds: [],
      latchedContactorIds: [],
      impulseStates: {},
      prevImpulseCoilIds: [],
      dimmerLevels: {},
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      wires: [],
      positionOverrides: {},
      customComponents: [],
      componentSwaps: {},
      wattageOverrides: {},
      labelOverrides: {},
      historyPast: [],
      historyFuture: [],
      pendingPin: null,
      pendingWaypoints: [],
      selectedComponentId: null,
      highlightedPins: [],
      editLayoutMode: activeExercise === 'lighting-sandbox',
      selectedWireType:
        activeModule !== 'motor3p' &&
        (state.selectedWireType === 'L2' || state.selectedWireType === 'L3')
          ? 'L1'
          : state.selectedWireType,
      examMode: false,
      examStartedAt: null,
      examPassedSeconds: null,
      switchStates: {
        ...state.switchStates,
        'pb-start': false,
        'pb-rev': false,
        'pb-stop': false,
      },
    })),

  setSelectedWireType: (selectedWireType) => set({ selectedWireType }),

  setWireColor: (wireType, hex) =>
    set((state) => ({
      wireColorOverrides: {
        ...state.wireColorOverrides,
        [wireType]: hex,
      },
    })),

  resetWireColors: () =>
    set((state) => ({
      wireColorOverrides: {
        ...REGIONAL_STANDARDS[state.regionalStandard].wireColors,
      },
    })),

  setWireRoutingStyle: (wireRoutingStyle) => set({ wireRoutingStyle }),

  togglePaintMode: () =>
    set((state) => ({
      paintMode: !state.paintMode,
      testpenMode: false,
      multimeterMode: false,
      editLayoutMode: false,
    })),

  toggleTestpenMode: () =>
    set((state) => ({
      testpenMode: !state.testpenMode,
      paintMode: false,
      multimeterMode: false,
      editLayoutMode: false,
      pendingPin: null,
      pendingWaypoints: [],
    })),

  toggleMultimeterMode: () =>
    set((state) => ({
      multimeterMode: !state.multimeterMode,
      paintMode: false,
      testpenMode: false,
      editLayoutMode: false,
      pendingPin: null,
      pendingWaypoints: [],
    })),

  toggleEditLayoutMode: () =>
    set((state) => ({
      editLayoutMode: !state.editLayoutMode,
      paintMode: false,
      testpenMode: false,
      multimeterMode: false,
      pendingPin: null,
      pendingWaypoints: [],
    })),

  toggleGuidedMode: () =>
    set((state) => ({
      guidedMode: !state.guidedMode,
      examMode: false,
      paintMode: false,
      testpenMode: false,
      multimeterMode: false,
      editLayoutMode: false,
    })),

  startExamMode: (nextAttempt = false) => {
    const state = get()
    const nextIdx = nextAttempt ? state.examAttempt + 1 : state.examAttempt
    const briefing = pickExamFaultPreset(state.activeExercise, nextIdx)
    const layout = LIGHTING_LAYOUTS[state.activeExercise]
    if (!layout) return
    const faultWires = layout.presets[briefing.preset].map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    playSwitchClick(state.soundEnabled)
    set({
      historyPast:
        state.wires.length > 0
          ? [...state.historyPast, takeSnapshot(state)].slice(-40)
          : state.historyPast,
      historyFuture: [],
      examMode: true,
      examAttempt: nextIdx,
      examStartedAt: Date.now(),
      examPassedSeconds: null,
      guidedMode: false,
      paintMode: false,
      editLayoutMode: false,
      wires: faultWires,
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed: true,
      mcbStates: {},
      latchedContactorIds: [],
      dimmerLevels: {},
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      highlightedPins: [],
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'pb-start': false,
        'pb-rev': false,
        'pb-stop': false,
      },
    })
  },

  exitExamMode: () =>
    set({
      examMode: false,
      examStartedAt: null,
      examPassedSeconds: null,
    }),

  completeExam: (elapsedSeconds) =>
    set((state) => {
      if (!state.examMode || state.examPassedSeconds !== null) return state
      return { examPassedSeconds: elapsedSeconds }
    }),

  undo: () =>
    set((state) => {
      if (state.historyPast.length === 0) return state
      const previous = state.historyPast[state.historyPast.length - 1]
      const nextPast = state.historyPast.slice(0, -1)
      return {
        wires: previous.wires,
        positionOverrides: previous.positionOverrides,
        customComponents: previous.customComponents,
        componentSwaps: previous.componentSwaps,
        historyPast: nextPast,
        historyFuture: [takeSnapshot(state), ...state.historyFuture].slice(0, 40),
        pendingPin: null,
        pendingWaypoints: [],
      }
    }),

  redo: () =>
    set((state) => {
      if (state.historyFuture.length === 0) return state
      const next = state.historyFuture[0]
      const remainingFuture = state.historyFuture.slice(1)
      return {
        wires: next.wires,
        positionOverrides: next.positionOverrides,
        customComponents: next.customComponents,
        componentSwaps: next.componentSwaps,
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: remainingFuture,
        pendingPin: null,
        pendingWaypoints: [],
      }
    }),

  markExerciseCompleted: (exerciseId) =>
    set((state) => {
      if (state.completedExercises.includes(exerciseId)) return state
      const updated = [...state.completedExercises, exerciseId]
      saveCompletedExercises(updated)
      return { completedExercises: updated }
    }),

  moveComponent: (componentId, rawX, rawY, exact = false) =>
    set((state) => {
      const snappedX = Math.max(
        24,
        Math.min(1120, exact ? Math.round(rawX) : Math.round(rawX / 10) * 10),
      )
      const snappedY = Math.max(
        46,
        Math.min(1360, exact ? Math.round(rawY) : Math.round(rawY / 10) * 10),
      )
      return {
        positionOverrides: {
          ...state.positionOverrides,
          [componentId]: { x: snappedX, y: snappedY },
        },
      }
    }),

  addCustomComponent: (kind) =>
    set((state) => {
      const comp = createCustomComponent(kind, customCompCounter++)
      playSwitchClick(state.soundEnabled)
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        customComponents: [...state.customComponents, comp],
      }
    }),

  addCatalogComponent: (catalogId, watts, overridePos) =>
    set((state) => {
      const probe = instantiateCatalogComponent(
        catalogId,
        customCompCounter,
        overridePos,
        watts,
      )
      if (!probe) return state

      let resolvedPos = overridePos
      if (!resolvedPos) {
        const baseComps = LIGHTING_LAYOUTS[state.activeExercise]?.components ?? []
        const occupied = [
          ...baseComps.map((c) => {
            const ov = state.positionOverrides[c.id]
            return {
              x: ov?.x ?? c.x,
              y: ov?.y ?? c.y,
              w: c.width,
              h: c.height,
            }
          }),
          ...state.customComponents.map((c) => {
            const ov = state.positionOverrides[c.id]
            return {
              x: ov?.x ?? c.x,
              y: ov?.y ?? c.y,
              w: c.width,
              h: c.height,
            }
          }),
        ]
        const pad = 18
        const overlapsAny = (cx: number, cy: number) =>
          occupied.some(
            (o) =>
              cx < o.x + o.w + pad &&
              cx + probe.width + pad > o.x &&
              cy < o.y + o.h + pad &&
              cy + probe.height + pad > o.y,
          )

        // Try default position first, then scan Rails 1..3 + active extra rails for an open slot
        if (!overlapsAny(probe.x, probe.y)) {
          resolvedPos = { x: probe.x, y: probe.y }
        } else {
          const railYs = [
            92,
            316,
            516,
            ...Array.from({ length: state.extraRails }, (_, i) => 700 + i * 180),
          ]
          // Order candidate rails starting near the component's preferred default Y
          const sortedRails = [...railYs].sort(
            (a, b) => Math.abs(a - probe.y) - Math.abs(b - probe.y),
          )
          const maxX = Math.max(80, 1140 - probe.width)
          outer: for (const ry of sortedRails) {
            for (let rx = 70; rx <= maxX; rx += 50) {
              if (!overlapsAny(rx, ry)) {
                resolvedPos = { x: rx, y: ry }
                break outer
              }
            }
          }
          if (!resolvedPos) {
            const idx = state.customComponents.length
            resolvedPos = {
              x: Math.min(maxX, 80 + ((idx * 150) % 900)),
              y: Math.min(540 + state.extraRails * 180, 516),
            }
          }
        }
      }

      const comp = instantiateCatalogComponent(
        catalogId,
        customCompCounter++,
        resolvedPos,
        watts,
      )
      if (!comp) return state
      playSwitchClick(state.soundEnabled)
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        customComponents: [...state.customComponents, comp],
        selectedComponentId: comp.id,
      }
    }),

  swapComponent: (componentId, catalogId, watts) =>
    set((state) => {
      const customTarget = state.customComponents.find((c) => c.id === componentId)
      const baseTarget = LIGHTING_LAYOUTS[state.activeExercise]?.components.find(
        (c) => c.id === componentId,
      )
      const target = customTarget ?? baseTarget
      if (!target) return state
      const swapped = swapComponentWithCatalog(target, catalogId, watts)
      if (!swapped) return state
      const validPinIds = new Set(swapped.pins.map((p) => p.id))
      const prunedWires = state.wires.filter((w) => {
        if (w.fromComponentId === componentId && !validPinIds.has(w.fromPinId)) {
          return false
        }
        if (w.toComponentId === componentId && !validPinIds.has(w.toPinId)) {
          return false
        }
        return true
      })
      playSwitchClick(state.soundEnabled)
      const nextWatts = { ...state.wattageOverrides }
      if (watts !== undefined) {
        nextWatts[componentId] = watts
      } else {
        delete nextWatts[componentId]
      }
      if (customTarget) {
        return {
          historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
          historyFuture: [],
          customComponents: state.customComponents.map((c) =>
            c.id === componentId ? swapped : c,
          ),
          wattageOverrides: nextWatts,
          wires: prunedWires,
        }
      }
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        componentSwaps: {
          ...state.componentSwaps,
          [componentId]: catalogId,
        },
        wattageOverrides: nextWatts,
        wires: prunedWires,
      }
    }),

  setComponentWatts: (componentId, watts) =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      const isCustom = state.customComponents.some((c) => c.id === componentId)
      if (isCustom) {
        return {
          customComponents: state.customComponents.map((c) =>
            c.id === componentId ? { ...c, watts } : c,
          ),
        }
      }
      return {
        wattageOverrides: {
          ...state.wattageOverrides,
          [componentId]: watts,
        },
      }
    }),

  setComponentLabel: (componentId, label) =>
    set((state) => {
      const trimmed = label.trim()
      const next = { ...state.labelOverrides }
      if (!trimmed) {
        delete next[componentId]
      } else {
        next[componentId] = trimmed
      }
      return { labelOverrides: next }
    }),

  autoTidyWires: (components) =>
    set((state) => {
      if (state.wires.length === 0) return state
      playSwitchClick(state.soundEnabled)
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        wireRoutingStyle: 'duct90',
        wires: computeAutoTidyWires(state.wires, components),
      }
    }),

  setSocketAppliance: (componentId, applianceId) =>
    set((state) => {
      const next = { ...state.socketAppliances }
      if (applianceId === 'none') {
        delete next[componentId]
      } else {
        next[componentId] = applianceId
      }
      return { socketAppliances: next }
    }),

  removeCustomComponent: (componentId) =>
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      customComponents: state.customComponents.filter((c) => c.id !== componentId),
      wires: state.wires.filter(
        (w) =>
          w.fromComponentId !== componentId && w.toComponentId !== componentId,
      ),
    })),

  resetLayout: () =>
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      positionOverrides: {},
      customComponents: [],
      componentSwaps: {},
      wattageOverrides: {},
      labelOverrides: {},
    })),

  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  recolorWire: (wireId, hex) =>
    set((state) => ({
      wires: state.wires.map((w) =>
        w.id === wireId ? { ...w, customColor: hex } : w,
      ),
    })),

  setActiveMentorTab: (activeMentorTab) => set({ activeMentorTab }),

  toggleMcb: () =>
    set((state) => {
      const next = !state.mcbClosed
      playMcbSnap(state.soundEnabled, next)
      return {
        mcbClosed: next,
        mcbStates: {},
        ...(!next ? { latchedContactorIds: [] } : {}),
      }
    }),

  toggleMcbById: (componentId, allMcbIds) =>
    set((state) => {
      const nextStates: Record<string, boolean> = { ...state.mcbStates }
      const idsToSync = allMcbIds.length > 0 ? allMcbIds : [componentId]
      for (const id of idsToSync) {
        if (typeof nextStates[id] !== 'boolean') {
          nextStates[id] = state.mcbClosed
        }
      }
      const nextVal = !nextStates[componentId]
      nextStates[componentId] = nextVal
      playMcbSnap(state.soundEnabled, nextVal)
      const anyClosed = idsToSync.some((id) => nextStates[id])
      return {
        mcbStates: nextStates,
        mcbClosed: anyClosed,
        ...(!anyClosed ? { latchedContactorIds: [] } : {}),
      }
    }),

  toggleSwitch: (switchKey) =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      if (switchKey.endsWith(':cycle-moa')) {
        const baseId = switchKey.slice(0, -':cycle-moa'.length)
        const isMan = Boolean(state.switchStates[`${baseId}:MAN`])
        const isAuto = Boolean(state.switchStates[`${baseId}:AUTO`])
        // Cycle: 0 -> MAN -> AUTO -> 0
        const nextMan = !isMan && !isAuto
        const nextAuto = isMan && !isAuto
        return {
          switchStates: {
            ...state.switchStates,
            [`${baseId}:MAN`]: nextMan,
            [`${baseId}:AUTO`]: nextAuto,
          },
        }
      }
      return {
        switchStates: {
          ...state.switchStates,
          [switchKey]: !state.switchStates[switchKey],
        },
      }
    }),

  setMomentarySwitch: (switchKey, pressed) =>
    set((state) => {
      if (Boolean(state.switchStates[switchKey]) === pressed) return state
      playSwitchClick(state.soundEnabled)
      return {
        switchStates: {
          ...state.switchStates,
          [switchKey]: pressed,
        },
      }
    }),

  cycleDimmer: (componentId) =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      const current =
        typeof state.dimmerLevels[componentId] === 'number'
          ? state.dimmerLevels[componentId]
          : state.switchStates[componentId]
            ? 100
            : 0
      const steps = [0, 35, 70, 100]
      const nextIdx = (steps.findIndex((v) => v >= current) + 1) % steps.length
      const nextVal = current === 100 ? 0 : steps[nextIdx]
      return {
        dimmerLevels: {
          ...state.dimmerLevels,
          [componentId]: nextVal,
        },
        switchStates: {
          ...state.switchStates,
          [componentId]: nextVal > 0,
        },
      }
    }),

  syncLatchedContactors: (ids) =>
    set((state) => {
      const prevKey = [...state.latchedContactorIds].sort().join(',')
      const nextKey = [...ids].sort().join(',')
      if (prevKey === nextKey) return state
      return { latchedContactorIds: ids }
    }),

  toggleImpulseRelay: (componentId) =>
    set((state) => {
      playMcbSnap(state.soundEnabled, !state.impulseStates[componentId])
      return {
        impulseStates: {
          ...state.impulseStates,
          [componentId]: !state.impulseStates[componentId],
        },
      }
    }),

  syncImpulsePulses: (energizedIds) =>
    set((state) => {
      const prevSet = new Set(state.prevImpulseCoilIds)
      const nextKey = [...energizedIds].sort().join(',')
      const prevKey = [...state.prevImpulseCoilIds].sort().join(',')
      if (nextKey === prevKey) return state
      const nextImpulseStates = { ...state.impulseStates }
      let toggledAny = false
      for (const id of energizedIds) {
        if (!prevSet.has(id)) {
          nextImpulseStates[id] = !nextImpulseStates[id]
          toggledAny = true
        }
      }
      if (toggledAny) {
        playMcbSnap(state.soundEnabled, true)
      }
      return {
        prevImpulseCoilIds: energizedIds,
        ...(toggledAny ? { impulseStates: nextImpulseStates } : {}),
      }
    }),

  toggleTorTrip: () =>
    set((state) => {
      playMcbSnap(state.soundEnabled, state.torTripped)
      const nextTripped = !state.torTripped
      return {
        torTripped: nextTripped,
        ...(nextTripped ? { latchedContactorIds: [] } : {}),
        switchStates: nextTripped
          ? { ...state.switchStates, 'pb-start': false, 'pb-rev': false }
          : state.switchStates,
      }
    }),

  toggleElcbTrip: () =>
    set((state) => {
      playMcbSnap(state.soundEnabled, state.elcbTripped)
      const nextTripped = !state.elcbTripped
      return {
        elcbTripped: nextTripped,
        ...(nextTripped ? { latchedContactorIds: [] } : {}),
      }
    }),

  toggleLdrNightMode: () =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      return { ldrNightMode: !state.ldrNightMode }
    }),

  handlePinClick: (componentId, pinId) => {
    const {
      pendingPin,
      pendingWaypoints,
      wires,
      selectedWireType,
      wireColorOverrides,
      soundEnabled,
    } = get()
    if (!pendingPin) {
      playSwitchClick(soundEnabled)
      set({ pendingPin: { componentId, pinId }, pendingWaypoints: [] })
      return
    }

    if (
      pendingPin.componentId === componentId &&
      pendingPin.pinId === pinId
    ) {
      set({ pendingPin: null, pendingWaypoints: [] })
      return
    }

    const candidateKey = makeWireKey(
      pendingPin.componentId,
      pendingPin.pinId,
      componentId,
      pinId,
    )

    const exists = wires.some(
      (w) =>
        makeWireKey(
          w.fromComponentId,
          w.fromPinId,
          w.toComponentId,
          w.toPinId,
        ) === candidateKey,
    )

    if (exists) {
      set({ pendingPin: null, pendingWaypoints: [] })
      return
    }

    // Stamp the chosen brush color permanently on this new wire so changing Wire Color Studio
    // later only affects future wires and never retroactively repaints existing wires.
    const activeColor = wireColorOverrides[selectedWireType]
    const nextWire: WireConnection = {
      id: `wire-${wireCounter++}`,
      fromComponentId: pendingPin.componentId,
      fromPinId: pendingPin.pinId,
      toComponentId: componentId,
      toPinId: pinId,
      wireType: selectedWireType,
      customColor: activeColor,
      waypoints: pendingWaypoints.length > 0 ? pendingWaypoints : undefined,
    }

    playSwitchClick(soundEnabled)
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      wires: [...state.wires, nextWire],
      pendingPin: null,
      pendingWaypoints: [],
    }))
  },

  addPendingWaypoint: (pt) =>
    set((state) => {
      if (!state.pendingPin) return state
      const snapped = {
        x: Math.round(pt.x / 10) * 10,
        y: Math.round(pt.y / 10) * 10,
      }
      return {
        pendingWaypoints: [...state.pendingWaypoints, snapped],
      }
    }),

  cancelPendingPin: () => set({ pendingPin: null, pendingWaypoints: [] }),

  removeWire: (wireId) =>
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      wires: state.wires.filter((w) => w.id !== wireId),
    })),

  spliceWire: (wireId, splicePoint, spliceType = 't-joint', spliceCover = 'tape') => {
    const state = get()
    const targetWire = state.wires.find((w) => w.id === wireId)
    if (!targetWire) return null

    const spliceIndex =
      state.customComponents.filter((c) => c.kind === 'splice-node').length + 1
    const spliceId = `splice-${customCompCounter++}`
    const snappedX = Math.max(30, Math.min(1100, Math.round((splicePoint.x - 24) / 10) * 10))
    const snappedY = Math.max(50, Math.min(1340, Math.round((splicePoint.y - 24) / 10) * 10))
    const meta = getSpliceMeta(spliceType)
    const effectiveCover: SpliceCover = spliceType === 'wago' ? 'lasdop' : spliceCover

    const spliceComp: BoardComponentDef = {
      id: spliceId,
      kind: 'splice-node',
      tag: `SP${spliceIndex}`,
      labelEn: meta.labelEn,
      labelId: meta.labelId,
      x: snappedX,
      y: snappedY,
      width: 48,
      height: 48,
      pins: [
        {
          id: 'J',
          label: 'J',
          dx: 24,
          dy: 24,
          role: roleFromWireType(targetWire.wireType),
        },
      ],
      coachEn: meta.coachEn,
      coachId: meta.coachId,
      spliceType,
      spliceCover: effectiveCover,
      spliceWireType: targetWire.wireType,
    }

    const segA: WireConnection = {
      id: `wire-${wireCounter++}`,
      fromComponentId: targetWire.fromComponentId,
      fromPinId: targetWire.fromPinId,
      toComponentId: spliceId,
      toPinId: 'J',
      wireType: targetWire.wireType,
      customColor: targetWire.customColor,
    }
    const segB: WireConnection = {
      id: `wire-${wireCounter++}`,
      fromComponentId: spliceId,
      fromPinId: 'J',
      toComponentId: targetWire.toComponentId,
      toPinId: targetWire.toPinId,
      wireType: targetWire.wireType,
      customColor: targetWire.customColor,
    }

    playSwitchClick(state.soundEnabled)
    set((prev) => ({
      historyPast: [...prev.historyPast, takeSnapshot(prev)].slice(-40),
      historyFuture: [],
      customComponents: [...prev.customComponents, spliceComp],
      wires: [
        ...prev.wires.filter((w) => w.id !== wireId),
        segA,
        segB,
      ],
      selectedComponentId: spliceId,
      pendingPin: null,
      pendingWaypoints: [],
    }))
    return spliceId
  },

  updateSpliceConfig: (componentId, updates) =>
    set((state) => {
      const target = state.customComponents.find(
        (c) => c.id === componentId && c.kind === 'splice-node',
      )
      if (!target) return state
      const nextType = updates.spliceType ?? target.spliceType ?? 't-joint'
      const nextCover =
        updates.spliceCover ??
        (nextType === 'wago' ? 'lasdop' : target.spliceCover ?? 'tape')
      const meta = getSpliceMeta(nextType)
      playSwitchClick(state.soundEnabled)
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        customComponents: state.customComponents.map((c) =>
          c.id === componentId
            ? {
                ...c,
                spliceType: nextType,
                spliceCover: nextCover,
                labelEn: meta.labelEn,
                labelId: meta.labelId,
                coachEn: meta.coachEn,
                coachId: meta.coachId,
              }
            : c,
        ),
      }
    }),

  startBranchFromSplice: (componentId) =>
    set((state) => {
      const target = state.customComponents.find(
        (c) => c.id === componentId && c.kind === 'splice-node',
      )
      if (!target) return state
      playSwitchClick(state.soundEnabled)
      return {
        selectedWireType: target.spliceWireType ?? state.selectedWireType,
        pendingPin: { componentId, pinId: 'J' },
        pendingWaypoints: [],
        selectedComponentId: null,
      }
    }),

  removeSpliceNode: (componentId) =>
    set((state) => {
      const target = state.customComponents.find(
        (c) => c.id === componentId && c.kind === 'splice-node',
      )
      if (!target) return state
      const attached = state.wires.filter(
        (w) => w.fromComponentId === componentId || w.toComponentId === componentId,
      )
      const untouched = state.wires.filter(
        (w) => w.fromComponentId !== componentId && w.toComponentId !== componentId,
      )

      let nextWires = untouched
      // Smart heal: if exactly 2 segments meet at this splice, reconnect them cleanly
      if (attached.length === 2) {
        const [w1, w2] = attached
        const endA =
          w1.fromComponentId === componentId
            ? { comp: w1.toComponentId, pin: w1.toPinId }
            : { comp: w1.fromComponentId, pin: w1.fromPinId }
        const endB =
          w2.fromComponentId === componentId
            ? { comp: w2.toComponentId, pin: w2.toPinId }
            : { comp: w2.fromComponentId, pin: w2.fromPinId }
        if (endA.comp !== endB.comp || endA.pin !== endB.pin) {
          const healedKey = makeWireKey(endA.comp, endA.pin, endB.comp, endB.pin)
          const dup = untouched.some(
            (w) =>
              makeWireKey(w.fromComponentId, w.fromPinId, w.toComponentId, w.toPinId) ===
              healedKey,
          )
          if (!dup) {
            nextWires = [
              ...untouched,
              {
                id: `wire-${wireCounter++}`,
                fromComponentId: endA.comp,
                fromPinId: endA.pin,
                toComponentId: endB.comp,
                toPinId: endB.pin,
                wireType: w1.wireType,
                customColor: w1.customColor,
              },
            ]
          }
        }
      }

      playSwitchClick(state.soundEnabled)
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        customComponents: state.customComponents.filter((c) => c.id !== componentId),
        wires: nextWires,
        selectedComponentId:
          state.selectedComponentId === componentId ? null : state.selectedComponentId,
      }
    }),

  updateTdosConfig: (componentId, updates) =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      const prevOv = state.tdosOverrides[componentId] ?? {}
      const nextOv = { ...prevOv, ...updates }
      return {
        tdosOverrides: {
          ...state.tdosOverrides,
          [componentId]: nextOv,
        },
        customComponents: state.customComponents.map((c) =>
          c.id === componentId && c.kind === 'junction-box'
            ? {
                ...c,
                ...(updates.tdosStyle !== undefined ? { tdosStyle: updates.tdosStyle } : {}),
                ...(updates.tdosXray !== undefined ? { tdosXray: updates.tdosXray } : {}),
              }
            : c,
        ),
      }
    }),

  clearWires: () =>
    set((state) => ({
      historyPast:
        state.wires.length > 0
          ? [...state.historyPast, takeSnapshot(state)].slice(-40)
          : state.historyPast,
      historyFuture: [],
      wires: [],
      customComponents: state.customComponents.filter((c) => c.kind !== 'splice-node'),
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed: false,
      mcbStates: {},
      blownFuseIds: [],
      latchedContactorIds: [],
      dimmerLevels: {},
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      highlightedPins: [],
      selectedComponentId: state.customComponents.some(
        (c) => c.id === state.selectedComponentId && c.kind === 'splice-node',
      )
        ? null
        : state.selectedComponentId,
    })),

  clearWiresByGroup: (group) =>
    set((state) => {
      const matchesGroup = (wireType: WireType) =>
        group === 'phase'
          ? wireType === 'L1' || wireType === 'L2' || wireType === 'L3'
          : group === 'neutral'
            ? wireType === 'N'
            : wireType === 'PE'

      const remaining = state.wires.filter((w) => !matchesGroup(w.wireType))
      if (remaining.length === state.wires.length) return state
      const remainingCustom = state.customComponents.filter(
        (c) =>
          c.kind !== 'splice-node' ||
          remaining.some(
            (w) => w.fromComponentId === c.id || w.toComponentId === c.id,
          ),
      )
      return {
        historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
        historyFuture: [],
        wires: remaining,
        customComponents: remainingCustom,
        pendingPin: null,
        pendingWaypoints: [],
        highlightedPins: [],
        ...(remaining.length === 0
          ? {
              mcbClosed: false,
              mcbStates: {},
              latchedContactorIds: [],
              torTripped: false,
              elcbTripped: false,
            }
          : {}),
      }
    }),

  loadPreset: (kind) => {
    const { activeExercise } = get()
    const layout = LIGHTING_LAYOUTS[activeExercise]
    if (!layout) return
    const presetWires = layout.presets[kind].map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    const isMotorExercise =
      activeExercise === 'motor-dol' || activeExercise === 'motor-fwd-rev'
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      wires: presetWires,
      customComponents: state.customComponents.filter((c) => c.kind !== 'splice-node'),
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed: true,
      mcbStates: {},
      blownFuseIds: [],
      latchedContactorIds: isMotorExercise && kind === 'correct' ? ['km1'] : [],
      dimmerLevels: {},
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      highlightedPins: [],
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'pb-start': false,
        'pb-rev': false,
        'pb-stop': false,
      },
    }))
  },

  loadCustomLoadout: (
    exerciseId,
    moduleId,
    rawWires,
    mcbClosed = true,
    positionOverrides = {},
    customComponents = [],
  ) => {
    const loadedWires = rawWires.map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    const isMotorExercise =
      exerciseId === 'motor-dol' || exerciseId === 'motor-fwd-rev'
    const customSwitchDefaults: Record<string, boolean> = {}
    for (const comp of customComponents) {
      if (comp.kind === 'switch-series') {
        customSwitchDefaults[`${comp.id}:1`] = true
        customSwitchDefaults[`${comp.id}:2`] = true
      } else if (comp.kind === 'switch-triple') {
        customSwitchDefaults[`${comp.id}:1`] = true
        customSwitchDefaults[`${comp.id}:2`] = true
        customSwitchDefaults[`${comp.id}:3`] = true
      } else if (comp.kind === 'switch-hotel' || comp.kind === 'switch-cross') {
        customSwitchDefaults[comp.id] = false
      } else if (comp.kind.startsWith('switch-')) {
        customSwitchDefaults[comp.id] = true
      }
    }
    const hasLdr = customComponents.some((c) => c.kind === 'ldr')
    set((state) => ({
      activeExercise: exerciseId,
      activeModule: moduleId,
      wires: loadedWires,
      positionOverrides,
      customComponents,
      componentSwaps: {},
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed,
      mcbStates: {},
      blownFuseIds: [],
      latchedContactorIds: isMotorExercise && mcbClosed ? ['km1'] : [],
      dimmerLevels: {},
      torTripped: false,
      elcbTripped: false,
      ...(hasLdr ? { ldrNightMode: true } : {}),
      highlightedPins: [],
      selectedComponentId: null,
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'sw-cross': false,
        'pb-start': false,
        'pb-rev': false,
        'pb-stop': false,
        ...customSwitchDefaults,
      },
    }))
  },

  loadSavedProject: (project) => {
    const loadedWires = project.wires.map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    set((state) => ({
      historyPast: [...state.historyPast, takeSnapshot(state)].slice(-40),
      historyFuture: [],
      activeExercise: project.exerciseId,
      activeModule: project.moduleId,
      wires: loadedWires,
      positionOverrides: { ...project.positionOverrides },
      customComponents: project.customComponents.map((c) => ({ ...c })),
      componentSwaps: { ...project.componentSwaps },
      wattageOverrides: { ...project.wattageOverrides },
      wireColorOverrides: {
        ...DEFAULT_WIRE_COLORS,
        ...project.wireColorOverrides,
      },
      wireRoutingStyle: project.wireRoutingStyle,
      mcbClosed: project.mcbClosed,
      mcbStates: project.mcbStates ? { ...project.mcbStates } : {},
      dimmerLevels: project.dimmerLevels ? { ...project.dimmerLevels } : {},
      impulseStates: project.impulseStates ? { ...project.impulseStates } : {},
      socketAppliances: project.socketAppliances
        ? { ...project.socketAppliances }
        : {},
      tdosOverrides: project.tdosOverrides ? { ...project.tdosOverrides } : {},
      ...(typeof project.extraRails === 'number'
        ? {
            extraRails: Math.max(0, Math.min(4, Math.round(project.extraRails))),
          }
        : {}),
      latchedContactorIds: [],
      ...(project.switchStates
        ? { switchStates: { ...state.switchStates, ...project.switchStates } }
        : {}),
      torTripped: project.torTripped ?? false,
      elcbTripped: project.elcbTripped ?? false,
      ...(typeof project.ldrNightMode === 'boolean'
        ? { ldrNightMode: project.ldrNightMode }
        : {}),
      examMode: false,
      examStartedAt: null,
      examPassedSeconds: null,
      pendingPin: null,
      pendingWaypoints: [],
      highlightedPins: [],
      selectedComponentId: null,
    }))
    if (typeof project.extraRails === 'number' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          'fuseray-extra-rails',
          String(Math.max(0, Math.min(4, Math.round(project.extraRails)))),
        )
      } catch {
        // ignore storage quota errors
      }
    }
  },

  syncBlownFuses: (ids) =>
    set((state) => {
      if (ids.length === 0) return state
      const merged = Array.from(new Set([...state.blownFuseIds, ...ids]))
      if (merged.length === state.blownFuseIds.length) return state
      return { blownFuseIds: merged }
    }),

  replaceFuse: (componentId) =>
    set((state) => {
      playMcbSnap(state.soundEnabled, true)
      return {
        blownFuseIds: state.blownFuseIds.filter((id) => id !== componentId),
      }
    }),

  setExtraRails: (next) => {
    const clamped = Math.max(0, Math.min(4, Math.round(next)))
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('fuseray-extra-rails', String(clamped))
      } catch {
        // ignore storage quota errors
      }
    }
    set({ extraRails: clamped })
  },

  selectComponent: (selectedComponentId) =>
    set((state) => ({
      selectedComponentId,
      activeMentorTab: selectedComponentId ? 'coach' : state.activeMentorTab,
    })),

  setHighlightedPins: (highlightedPins) => set({ highlightedPins }),
}))
