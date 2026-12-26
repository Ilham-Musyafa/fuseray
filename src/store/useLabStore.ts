import { create } from 'zustand'
import {
  createCustomComponent,
  LIGHTING_LAYOUTS,
  type SpawnableComponentKind,
} from '../data/lightingExercises'
import {
  REGIONAL_STANDARDS,
  type RegionalStandardId,
} from '../data/regionalStandards'
import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  MentorTabId,
  ModuleId,
  PinRef,
  PresetKind,
  ThemeMode,
  WireConnection,
  WirePoint,
  WireRoutingStyle,
  WireType,
} from '../types/circuit'
import { playMcbSnap, playSwitchClick } from '../utils/soundFx'

interface LabState {
  locale: Locale
  theme: ThemeMode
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
  soundEnabled: boolean
  activeMentorTab: MentorTabId
  mcbClosed: boolean
  wires: WireConnection[]
  positionOverrides: Record<string, WirePoint>
  customComponents: BoardComponentDef[]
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
  moveComponent: (componentId: string, x: number, y: number) => void
  addCustomComponent: (kind: SpawnableComponentKind) => void
  removeCustomComponent: (componentId: string) => void
  resetLayout: () => void
  toggleSound: () => void
  recolorWire: (wireId: string, hex: string) => void
  setActiveMentorTab: (tab: MentorTabId) => void
  toggleMcb: () => void
  toggleSwitch: (switchKey: string) => void
  toggleTorTrip: () => void
  toggleElcbTrip: () => void
  toggleLdrNightMode: () => void
  handlePinClick: (componentId: string, pinId: string) => void
  addPendingWaypoint: (pt: WirePoint) => void
  cancelPendingPin: () => void
  removeWire: (wireId: string) => void
  clearWires: () => void
  loadPreset: (kind: PresetKind) => void
  loadCustomLoadout: (
    exerciseId: ExerciseId,
    moduleId: ModuleId,
    wires: Omit<WireConnection, 'id'>[],
    mcbClosed?: boolean,
    positionOverrides?: Record<string, WirePoint>,
    customComponents?: BoardComponentDef[],
  ) => void
  selectComponent: (componentId: string | null) => void
  setHighlightedPins: (pins: string[]) => void
}

export const DEFAULT_WIRE_COLORS: Record<WireType, string> = {
  ...REGIONAL_STANDARDS['iec-puil'].wireColors,
}

function makeWireKey(aComp: string, aPin: string, bComp: string, bPin: string) {
  const p1 = `${aComp}:${aPin}`
  const p2 = `${bComp}:${bPin}`
  return p1 < p2 ? `${p1}--${p2}` : `${p2}--${p1}`
}

let wireCounter = 1
let customCompCounter = 1

export const useLabStore = create<LabState>((set, get) => ({
  locale: 'en',
  theme: 'light',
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
  soundEnabled: true,
  activeMentorTab: 'inspector',
  mcbClosed: false,
  wires: [],
  positionOverrides: {},
  customComponents: [],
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

  setRegionalStandard: (regionalStandard) =>
    set({
      regionalStandard,
      wireColorOverrides: { ...REGIONAL_STANDARDS[regionalStandard].wireColors },
    }),

  setActiveExercise: (activeExercise, activeModule) =>
    set({
      activeExercise,
      activeModule,
      mcbClosed: false,
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      wires: [],
      positionOverrides: {},
      customComponents: [],
      pendingPin: null,
      pendingWaypoints: [],
      selectedComponentId: null,
      highlightedPins: [],
      editLayoutMode: activeExercise === 'lighting-sandbox',
    }),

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

  moveComponent: (componentId, rawX, rawY) =>
    set((state) => {
      const snappedX = Math.max(24, Math.min(760, Math.round(rawX / 10) * 10))
      const snappedY = Math.max(46, Math.min(370, Math.round(rawY / 10) * 10))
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
        customComponents: [...state.customComponents, comp],
      }
    }),

  removeCustomComponent: (componentId) =>
    set((state) => ({
      customComponents: state.customComponents.filter((c) => c.id !== componentId),
      wires: state.wires.filter(
        (w) =>
          w.fromComponentId !== componentId && w.toComponentId !== componentId,
      ),
    })),

  resetLayout: () =>
    set({
      positionOverrides: {},
      customComponents: [],
    }),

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
      return { mcbClosed: next }
    }),

  toggleSwitch: (switchKey) =>
    set((state) => {
      playSwitchClick(state.soundEnabled)
      if (switchKey === 'pb-start') {
        return {
          switchStates: {
            ...state.switchStates,
            'pb-start': true,
            'pb-rev': false,
            'pb-stop': false,
          },
        }
      }
      if (switchKey === 'pb-rev') {
        return {
          switchStates: {
            ...state.switchStates,
            'pb-rev': true,
            'pb-start': false,
            'pb-stop': false,
          },
        }
      }
      if (switchKey === 'pb-stop') {
        return {
          switchStates: {
            ...state.switchStates,
            'pb-start': false,
            'pb-rev': false,
            'pb-stop': true,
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

  toggleTorTrip: () =>
    set((state) => {
      playMcbSnap(state.soundEnabled, state.torTripped)
      return {
        torTripped: !state.torTripped,
        switchStates: !state.torTripped
          ? { ...state.switchStates, 'pb-start': false, 'pb-rev': false }
          : state.switchStates,
      }
    }),

  toggleElcbTrip: () =>
    set((state) => {
      playMcbSnap(state.soundEnabled, state.elcbTripped)
      return { elcbTripped: !state.elcbTripped }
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

    const activeColor = wireColorOverrides[selectedWireType]
    const nextWire: WireConnection = {
      id: `wire-${wireCounter++}`,
      fromComponentId: pendingPin.componentId,
      fromPinId: pendingPin.pinId,
      toComponentId: componentId,
      toPinId: pinId,
      wireType: selectedWireType,
      customColor:
        activeColor !== DEFAULT_WIRE_COLORS[selectedWireType]
          ? activeColor
          : undefined,
      waypoints: pendingWaypoints.length > 0 ? pendingWaypoints : undefined,
    }

    playSwitchClick(soundEnabled)
    set({
      wires: [...wires, nextWire],
      pendingPin: null,
      pendingWaypoints: [],
    })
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
      wires: state.wires.filter((w) => w.id !== wireId),
    })),

  clearWires: () =>
    set({
      wires: [],
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed: false,
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      highlightedPins: [],
    }),

  loadPreset: (kind) => {
    const { activeExercise } = get()
    const layout = LIGHTING_LAYOUTS[activeExercise]
    if (!layout) return
    const presetWires = layout.presets[kind].map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    set((state) => ({
      wires: presetWires,
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed: true,
      torTripped: false,
      elcbTripped: false,
      ldrNightMode: true,
      highlightedPins: [],
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'pb-start': true,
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
    set((state) => ({
      activeExercise: exerciseId,
      activeModule: moduleId,
      wires: loadedWires,
      positionOverrides,
      customComponents,
      pendingPin: null,
      pendingWaypoints: [],
      mcbClosed,
      torTripped: false,
      highlightedPins: [],
      selectedComponentId: null,
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'sw-cross': false,
        'pb-start': true,
        'pb-stop': false,
      },
    }))
  },

  selectComponent: (selectedComponentId) =>
    set((state) => ({
      selectedComponentId,
      activeMentorTab: selectedComponentId ? 'coach' : state.activeMentorTab,
    })),

  setHighlightedPins: (highlightedPins) => set({ highlightedPins }),
}))
