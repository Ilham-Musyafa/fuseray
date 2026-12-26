import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REGIONAL_STANDARDS } from '../data/regionalStandards'
import {
  deleteSavedProject,
  listSavedProjects,
  renameSavedProject,
  SAVED_PROJECTS_STORAGE_KEY,
  saveProjectSnapshot,
  type SavedProjectInput,
} from './projectStorage'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

function makeSampleInput(
  overrides: Partial<SavedProjectInput> = {},
): SavedProjectInput {
  return {
    name: 'Bedroom Single Switch Lab',
    exerciseId: 'lighting-single',
    moduleId: 'lighting',
    mcbClosed: true,
    wires: [
      {
        id: 'w-1',
        fromComponentId: 'pln',
        fromPinId: 'L',
        toComponentId: 'mcb1',
        toPinId: 'IN',
        wireType: 'L1',
      },
    ],
    positionOverrides: { sw1: { x: 290, y: 340 } },
    customComponents: [],
    componentSwaps: {},
    wattageOverrides: { lamp1: 18 },
    wireColorOverrides: { ...REGIONAL_STANDARDS['iec-puil'].wireColors },
    wireRoutingStyle: 'duct90',
    ...overrides,
  }
}

describe('projectStorage localStorage persistence', () => {
  let mockStorage: Storage

  beforeEach(() => {
    mockStorage = createMemoryStorage()
    vi.stubGlobal('localStorage', mockStorage)
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-26T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('saves snapshots under fuseray_saved_projects_v1 and lists newest first', () => {
    const first = saveProjectSnapshot(
      makeSampleInput({ name: 'First Wiring Practice' }),
    )
    vi.advanceTimersByTime(5000)
    const second = saveProjectSnapshot(
      makeSampleInput({
        name: 'Motor DOL Control Panel',
        exerciseId: 'motor-dol',
        moduleId: 'motor3p',
      }),
    )

    expect(mockStorage.getItem(SAVED_PROJECTS_STORAGE_KEY)).toBeTruthy()
    const listed = listSavedProjects()
    expect(listed).toHaveLength(2)
    expect(listed[0].id).toBe(second.id)
    expect(listed[0].name).toBe('Motor DOL Control Panel')
    expect(listed[1].id).toBe(first.id)
    expect(listed[1].wattageOverrides).toEqual({ lamp1: 18 })
  })

  it('overwrites an existing saved project in place and bumps it to the top', () => {
    const first = saveProjectSnapshot(makeSampleInput({ name: 'Draft v1' }))
    vi.advanceTimersByTime(3000)
    const second = saveProjectSnapshot(makeSampleInput({ name: 'Second Lab' }))

    vi.advanceTimersByTime(3000)
    const updated = saveProjectSnapshot(
      makeSampleInput({
        name: 'Draft v2 (Grounded)',
        wireRoutingStyle: 'curved',
        mcbClosed: false,
      }),
      first.id,
    )

    expect(updated.id).toBe(first.id)
    expect(updated.name).toBe('Draft v2 (Grounded)')
    expect(updated.wireRoutingStyle).toBe('curved')

    const listed = listSavedProjects()
    expect(listed).toHaveLength(2)
    expect(listed[0].id).toBe(first.id)
    expect(listed[1].id).toBe(second.id)
  })

  it('renames a saved project cleanly and rejects blank names', () => {
    const saved = saveProjectSnapshot(makeSampleInput({ name: 'Old Name' }))
    vi.advanceTimersByTime(2000)

    expect(renameSavedProject(saved.id, '   ')).toBeNull()
    expect(renameSavedProject('non-existent-id', 'Valid')).toBeNull()

    const renamed = renameSavedProject(saved.id, '  Hotel Corridor Wiring  ')
    expect(renamed).not.toBeNull()
    expect(renamed?.name).toBe('Hotel Corridor Wiring')

    const listed = listSavedProjects()
    expect(listed).toHaveLength(1)
    expect(listed[0].name).toBe('Hotel Corridor Wiring')
  })

  it('deletes a saved project and handles corrupt localStorage safely', () => {
    const p1 = saveProjectSnapshot(makeSampleInput({ name: 'Keep Me' }))
    const p2 = saveProjectSnapshot(makeSampleInput({ name: 'Delete Me' }))

    const remaining = deleteSavedProject(p2.id)
    expect(remaining).toHaveLength(1)
    expect(remaining[0].id).toBe(p1.id)
    expect(listSavedProjects()).toHaveLength(1)

    // Corrupt storage should not crash listSavedProjects
    mockStorage.setItem(SAVED_PROJECTS_STORAGE_KEY, '{not-valid-json')
    expect(listSavedProjects()).toEqual([])
  })

  it('persists live switchStates, elcbTripped, torTripped, and ldrNightMode snapshots', () => {
    const saved = saveProjectSnapshot(
      makeSampleInput({
        name: 'Live State Lab',
        switchStates: { sw1: true, 'sw-ser:1': true, 'sw-ser:2': false },
        elcbTripped: true,
        torTripped: false,
        ldrNightMode: false,
      }),
    )

    const loaded = listSavedProjects()[0]
    expect(loaded.id).toBe(saved.id)
    expect(loaded.switchStates).toEqual({
      sw1: true,
      'sw-ser:1': true,
      'sw-ser:2': false,
    })
    expect(loaded.elcbTripped).toBe(true)
    expect(loaded.torTripped).toBe(false)
    expect(loaded.ldrNightMode).toBe(false)
  })
})
