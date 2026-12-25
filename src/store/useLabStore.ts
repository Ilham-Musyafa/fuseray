import { create } from 'zustand'
import type {
  ExerciseId,
  Locale,
  MentorTabId,
  ModuleId,
  WireType,
} from '../types/circuit'

interface LabState {
  locale: Locale
  activeModule: ModuleId
  activeExercise: ExerciseId
  selectedWireType: WireType
  activeMentorTab: MentorTabId
  mcbClosed: boolean
  setLocale: (locale: Locale) => void
  setActiveExercise: (exerciseId: ExerciseId, moduleId: ModuleId) => void
  setSelectedWireType: (wireType: WireType) => void
  setActiveMentorTab: (tab: MentorTabId) => void
  toggleMcb: () => void
}

export const useLabStore = create<LabState>((set) => ({
  locale: 'en',
  activeModule: 'lighting',
  activeExercise: 'lighting-single',
  selectedWireType: 'L1',
  activeMentorTab: 'inspector',
  mcbClosed: false,
  setLocale: (locale) => set({ locale }),
  setActiveExercise: (activeExercise, activeModule) =>
    set({ activeExercise, activeModule, mcbClosed: false }),
  setSelectedWireType: (selectedWireType) => set({ selectedWireType }),
  setActiveMentorTab: (activeMentorTab) => set({ activeMentorTab }),
  toggleMcb: () => set((state) => ({ mcbClosed: !state.mcbClosed })),
}))
