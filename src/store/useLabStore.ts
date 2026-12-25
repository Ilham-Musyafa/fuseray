import { create } from 'zustand'
import { LIGHTING_LAYOUTS } from '../data/lightingExercises'
import type {
  ExerciseId,
  Locale,
  MentorTabId,
  ModuleId,
  PinRef,
  PresetKind,
  ThemeMode,
  WireConnection,
  WireType,
} from '../types/circuit'

interface LabState {
  locale: Locale
  theme: ThemeMode
  activeModule: ModuleId
  activeExercise: ExerciseId
  selectedWireType: WireType
  wireColorOverrides: Record<WireType, string>
  paintMode: boolean
  activeMentorTab: MentorTabId
  mcbClosed: boolean
  wires: WireConnection[]
  pendingPin: PinRef | null
  switchStates: Record<string, boolean>
  torTripped: boolean
  selectedComponentId: string | null
  highlightedPins: string[]
  setLocale: (locale: Locale) => void
  toggleTheme: () => void
  setActiveExercise: (exerciseId: ExerciseId, moduleId: ModuleId) => void
  setSelectedWireType: (wireType: WireType) => void
  setWireColor: (wireType: WireType, hex: string) => void
  resetWireColors: () => void
  togglePaintMode: () => void
  recolorWire: (wireId: string, hex: string) => void
  setActiveMentorTab: (tab: MentorTabId) => void
  toggleMcb: () => void
  toggleSwitch: (switchKey: string) => void
  toggleTorTrip: () => void
  handlePinClick: (componentId: string, pinId: string) => void
  cancelPendingPin: () => void
  removeWire: (wireId: string) => void
  clearWires: () => void
  loadPreset: (kind: PresetKind) => void
  loadCustomLoadout: (
    exerciseId: ExerciseId,
    moduleId: ModuleId,
    wires: Omit<WireConnection, 'id'>[],
    mcbClosed?: boolean,
  ) => void
  selectComponent: (componentId: string | null) => void
  setHighlightedPins: (pins: string[]) => void
}

export const DEFAULT_WIRE_COLORS: Record<WireType, string> = {
  L1: '#D97706',
  L2: '#374151',
  L3: '#94A3B8',
  N: '#38BDF8',
  PE: '#84CC16',
}

function makeWireKey(aComp: string, aPin: string, bComp: string, bPin: string) {
  const p1 = `${aComp}:${aPin}`
  const p2 = `${bComp}:${bPin}`
  return p1 < p2 ? `${p1}--${p2}` : `${p2}--${p1}`
}

let wireCounter = 1

export const useLabStore = create<LabState>((set, get) => ({
  locale: 'en',
  theme: 'light',
  activeModule: 'lighting',
  activeExercise: 'lighting-single',
  selectedWireType: 'L1',
  wireColorOverrides: { ...DEFAULT_WIRE_COLORS },
  paintMode: false,
  activeMentorTab: 'inspector',
  mcbClosed: false,
  wires: [],
  pendingPin: null,
  switchStates: {
    sw1: false,
    'sw-ser:1': false,
    'sw-ser:2': false,
    'sw-h1': false,
    'sw-h2': false,
    'sw-cross': false,
    'pb-start': false,
    'pb-stop': false,
  },
  torTripped: false,
  selectedComponentId: null,
  highlightedPins: [],

  setLocale: (locale) => set({ locale }),

  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

  setActiveExercise: (activeExercise, activeModule) =>
    set({
      activeExercise,
      activeModule,
      mcbClosed: false,
      torTripped: false,
      wires: [],
      pendingPin: null,
      selectedComponentId: null,
      highlightedPins: [],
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
    set({
      wireColorOverrides: { ...DEFAULT_WIRE_COLORS },
    }),

  togglePaintMode: () => set((state) => ({ paintMode: !state.paintMode })),

  recolorWire: (wireId, hex) =>
    set((state) => ({
      wires: state.wires.map((w) =>
        w.id === wireId ? { ...w, customColor: hex } : w,
      ),
    })),

  setActiveMentorTab: (activeMentorTab) => set({ activeMentorTab }),

  toggleMcb: () => set((state) => ({ mcbClosed: !state.mcbClosed })),

  toggleSwitch: (switchKey) =>
    set((state) => {
      if (switchKey === 'pb-start') {
        return {
          switchStates: {
            ...state.switchStates,
            'pb-start': true,
            'pb-stop': false,
          },
        }
      }
      if (switchKey === 'pb-stop') {
        return {
          switchStates: {
            ...state.switchStates,
            'pb-start': false,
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
    set((state) => ({
      torTripped: !state.torTripped,
      switchStates: !state.torTripped
        ? { ...state.switchStates, 'pb-start': false }
        : state.switchStates,
    })),

  handlePinClick: (componentId, pinId) => {
    const { pendingPin, wires, selectedWireType, wireColorOverrides } = get()
    if (!pendingPin) {
      set({ pendingPin: { componentId, pinId } })
      return
    }

    if (
      pendingPin.componentId === componentId &&
      pendingPin.pinId === pinId
    ) {
      set({ pendingPin: null })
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
      set({ pendingPin: null })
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
    }

    set({
      wires: [...wires, nextWire],
      pendingPin: null,
    })
  },

  cancelPendingPin: () => set({ pendingPin: null }),

  removeWire: (wireId) =>
    set((state) => ({
      wires: state.wires.filter((w) => w.id !== wireId),
    })),

  clearWires: () =>
    set({
      wires: [],
      pendingPin: null,
      mcbClosed: false,
      torTripped: false,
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
      mcbClosed: true,
      torTripped: false,
      highlightedPins: [],
      switchStates: {
        ...state.switchStates,
        sw1: true,
        'sw-ser:1': true,
        'sw-ser:2': true,
        'pb-start': true,
        'pb-stop': false,
      },
    }))
  },

  loadCustomLoadout: (exerciseId, moduleId, rawWires, mcbClosed = true) => {
    const loadedWires = rawWires.map((w) => ({
      ...w,
      id: `wire-${wireCounter++}`,
    }))
    set((state) => ({
      activeExercise: exerciseId,
      activeModule: moduleId,
      wires: loadedWires,
      pendingPin: null,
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
