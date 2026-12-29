import type { PlugApplianceId } from '../data/plugAppliances'
import type {
  BoardComponentDef,
  ExerciseId,
  ModuleId,
  TdosStyle,
  WireConnection,
  WirePoint,
  WireRoutingStyle,
  WireType,
} from '../types/circuit'

export const SAVED_PROJECTS_STORAGE_KEY = 'fuseray_saved_projects_v1'

export interface SavedProject {
  id: string
  name: string
  updatedAt: string
  exerciseId: ExerciseId
  moduleId: ModuleId
  mcbClosed: boolean
  mcbStates?: Record<string, boolean>
  dimmerLevels?: Record<string, number>
  impulseStates?: Record<string, boolean>
  socketAppliances?: Record<string, PlugApplianceId>
  tdosOverrides?: Record<string, { tdosStyle?: TdosStyle; tdosXray?: boolean }>
  extraRails?: number
  switchStates?: Record<string, boolean>
  torTripped?: boolean
  elcbTripped?: boolean
  ldrNightMode?: boolean
  wires: WireConnection[]
  positionOverrides: Record<string, WirePoint>
  customComponents: BoardComponentDef[]
  componentSwaps: Record<string, string>
  wattageOverrides: Record<string, number>
  wireColorOverrides: Record<WireType, string>
  wireRoutingStyle: WireRoutingStyle
}

export type SavedProjectInput = Omit<SavedProject, 'id' | 'updatedAt'>

let memoryFallbackRaw: string | null = null

function getStorage(): Storage | null {
  try {
    if (
      typeof globalThis !== 'undefined' &&
      'localStorage' in globalThis &&
      globalThis.localStorage &&
      typeof globalThis.localStorage.getItem === 'function' &&
      typeof globalThis.localStorage.setItem === 'function'
    ) {
      return globalThis.localStorage
    }
  } catch {
    // Ignore SSR / sandboxed storage errors
  }
  return null
}

function readRaw(): string | null {
  const storage = getStorage()
  if (!storage) return memoryFallbackRaw
  try {
    return storage.getItem(SAVED_PROJECTS_STORAGE_KEY)
  } catch {
    return memoryFallbackRaw
  }
}

function writeRaw(raw: string): void {
  const storage = getStorage()
  if (!storage) {
    memoryFallbackRaw = raw
    return
  }
  try {
    storage.setItem(SAVED_PROJECTS_STORAGE_KEY, raw)
  } catch {
    memoryFallbackRaw = raw
  }
}

function cloneSnapshot<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value)) as T
  } catch {
    return value
  }
}

function sortByRecent(projects: SavedProject[]): SavedProject[] {
  return [...projects].sort((a, b) => {
    const tA = Date.parse(a.updatedAt)
    const tB = Date.parse(b.updatedAt)
    if (Number.isNaN(tA) || Number.isNaN(tB)) {
      return b.updatedAt.localeCompare(a.updatedAt)
    }
    return tB - tA
  })
}

function isValidProject(item: unknown): item is SavedProject {
  if (!item || typeof item !== 'object') return false
  const rec = item as Record<string, unknown>
  return (
    typeof rec.id === 'string' &&
    typeof rec.name === 'string' &&
    typeof rec.updatedAt === 'string' &&
    typeof rec.exerciseId === 'string' &&
    typeof rec.moduleId === 'string' &&
    Array.isArray(rec.wires)
  )
}

function persistProjects(projects: SavedProject[]): void {
  try {
    writeRaw(JSON.stringify(projects))
  } catch {
    // Ignore serialization/storage errors
  }
}

function generateProjectId(): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `proj-${Date.now()}-${rand}`
}

export function listSavedProjects(): SavedProject[] {
  try {
    const raw = readRaw()
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return sortByRecent(parsed.filter(isValidProject))
  } catch {
    return []
  }
}

export function saveProjectSnapshot(
  input: SavedProjectInput,
  existingId?: string,
): SavedProject {
  const existingList = listSavedProjects()
  const trimmedName = input.name.trim() || 'Untitled Project'
  const nowIso = new Date().toISOString()

  const matchIdx = existingId
    ? existingList.findIndex((p) => p.id === existingId)
    : -1

  const snapshot: SavedProject = {
    id: matchIdx >= 0 ? existingList[matchIdx].id : generateProjectId(),
    name: trimmedName,
    updatedAt: nowIso,
    exerciseId: input.exerciseId,
    moduleId: input.moduleId,
    mcbClosed: input.mcbClosed,
    ...(input.mcbStates ? { mcbStates: cloneSnapshot(input.mcbStates) } : {}),
    ...(input.dimmerLevels ? { dimmerLevels: cloneSnapshot(input.dimmerLevels) } : {}),
    ...(input.switchStates ? { switchStates: cloneSnapshot(input.switchStates) } : {}),
    ...(typeof input.torTripped === 'boolean' ? { torTripped: input.torTripped } : {}),
    ...(typeof input.elcbTripped === 'boolean' ? { elcbTripped: input.elcbTripped } : {}),
    ...(typeof input.ldrNightMode === 'boolean' ? { ldrNightMode: input.ldrNightMode } : {}),
    wires: cloneSnapshot(input.wires),
    positionOverrides: cloneSnapshot(input.positionOverrides),
    customComponents: cloneSnapshot(input.customComponents),
    componentSwaps: cloneSnapshot(input.componentSwaps),
    wattageOverrides: cloneSnapshot(input.wattageOverrides),
    wireColorOverrides: cloneSnapshot(input.wireColorOverrides),
    wireRoutingStyle: input.wireRoutingStyle,
  }

  const remaining =
    matchIdx >= 0
      ? existingList.filter((p) => p.id !== snapshot.id)
      : existingList

  const nextList = [snapshot, ...remaining]
  persistProjects(nextList)
  return cloneSnapshot(snapshot)
}

export function deleteSavedProject(id: string): SavedProject[] {
  const existingList = listSavedProjects()
  const nextList = existingList.filter((p) => p.id !== id)
  persistProjects(nextList)
  return nextList
}

export function renameSavedProject(
  id: string,
  newName: string,
): SavedProject | null {
  const trimmed = newName.trim()
  if (!trimmed) return null

  const existingList = listSavedProjects()
  const target = existingList.find((p) => p.id === id)
  if (!target) return null

  const updated: SavedProject = {
    ...target,
    name: trimmed,
    updatedAt: new Date().toISOString(),
  }
  const nextList = [updated, ...existingList.filter((p) => p.id !== id)]
  persistProjects(nextList)
  return cloneSnapshot(updated)
}
