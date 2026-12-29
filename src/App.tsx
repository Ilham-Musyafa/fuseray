import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  MoreHorizontal,
  Palette,
  PanelRightOpen,
  Play,
  Printer,
  RotateCcw,
  Save,
  Settings,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import {
  type ActiveScenarioContext,
  type MentorPipelineResult,
  runMentorPipeline,
} from './agents/mentorPipeline'
import { WiringBoard25D } from './components/board/WiringBoard25D'
import { ChunkErrorBoundary } from './components/common/ChunkErrorBoundary'
import { MentorPanel } from './components/mentor/MentorPanel'
import { LabReportPrint } from './components/report/LabReportPrint'
import { ExercisePickerPopover } from './components/topbar/ExercisePickerPopover'
import {
  buildShareableCircuitUrl,
  decodeCircuitShareHash,
} from './utils/shareLink'

const SaveProjectsModal = lazy(() =>
  import('./components/board/SaveProjectsModal').then((m) => ({
    default: m.SaveProjectsModal,
  })),
)
const AgenticWebModal = lazy(() =>
  import('./components/mentor/AgenticWebModal').then((m) => ({
    default: m.AgenticWebModal,
  })),
)
const SkillTierModal = lazy(() =>
  import('./components/onboarding/SkillTierModal').then((m) => ({
    default: m.SkillTierModal,
  })),
)
const LabReportPreviewModal = lazy(() =>
  import('./components/report/LabReportPreviewModal').then((m) => ({
    default: m.LabReportPreviewModal,
  })),
)
const SettingsModal = lazy(() =>
  import('./components/settings/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
)
import { BEGINNER_SCENARIOS } from './data/beginnerScenarios'
import { THREE_PHASE_SCENARIOS } from './data/threePhaseScenarios'
import { swapComponentWithCatalog } from './data/lightingCatalog'
import { LIGHTING_LAYOUTS } from './data/lightingExercises'
import {
  MARKET_WIRE_COLORS,
  REGIONAL_STANDARDS,
} from './data/regionalStandards'
import { solveCircuit } from './engine/circuitSolver'
import { EXERCISES, TRANSLATIONS, WIRE_SPECS } from './i18n/translations'
import { DEFAULT_WIRE_COLORS, useLabStore } from './store/useLabStore'
import type { BoardComponentDef, CircuitLoadoutJson } from './types/circuit'
import {
  deleteSavedProject,
  listSavedProjects,
  renameSavedProject,
  type SavedProject,
  saveProjectSnapshot,
} from './utils/projectStorage'

export function App() {
  const {
    locale,
    theme,
    regionalStandard,
    skillTier,
    showOnboarding,
    activeModule,
    activeExercise,
    activeScenarioId,
    selectedWireType,
    wireColorOverrides,
    wireRoutingStyle,
    mcbClosed,
    mcbStates,
    latchedContactorIds,
    dimmerLevels,
    impulseStates,
    torTripped,
    elcbTripped,
    ldrNightMode,
    wires,
    positionOverrides,
    customComponents,
    componentSwaps,
    wattageOverrides,
    socketAppliances,
    tdosOverrides,
    blownFuseIds,
    extraRails,
    switchStates,
    selectedComponentId,
    completedExercises,
    examPassedSeconds,
    setLocale,
    selectSkillTier,
    setActiveExercise,
    setSelectedWireType,
    setWireColor,
    resetWireColors,
    setWireRoutingStyle,
    toggleMcb,
    syncLatchedContactors,
    syncImpulsePulses,
    syncBlownFuses,
    loadPreset,
    loadCustomLoadout,
    loadSavedProject,
    clearWires,
    clearWiresByGroup,
    markExerciseCompleted,
    undo,
    redo,
  } = useLabStore()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const dockClearBtnRef = useRef<HTMLButtonElement | null>(null)
  const dockClearMenuRef = useRef<HTMLDivElement | null>(null)
  const [dockClearMenuOpen, setDockClearMenuOpen] = useState(false)
  const dockColorBtnRef = useRef<HTMLButtonElement | null>(null)
  const dockColorMenuRef = useRef<HTMLDivElement | null>(null)
  const [dockColorOpen, setDockColorOpen] = useState(false)
  const dockMoreBtnRef = useRef<HTMLButtonElement | null>(null)
  const dockMenuRef = useRef<HTMLDivElement | null>(null)
  const [dockMenuOpen, setDockMenuOpen] = useState(false)
  const mobilePresetsBtnRef = useRef<HTMLButtonElement | null>(null)
  const mobilePresetsMenuRef = useRef<HTMLDivElement | null>(null)
  const [mobilePresetsOpen, setMobilePresetsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mentorReport, setMentorReport] = useState<MentorPipelineResult | null>(
    null,
  )
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [mentorCollapsed, setMentorCollapsed] = useState(false)
  const [mobileView, setMobileView] = useState<'board' | 'mentor' | 'tools'>(
    'board',
  )
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() =>
    listSavedProjects(),
  )
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [saveFeedback, setSaveFeedback] = useState(false)

  // Prevent Mobile "Tools & Wire" tab state from leaking into Desktop AI Mentor sidebar
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(min-width: 961px)')
    const onDesktopChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        setMobileView('board')
      }
    }
    onDesktopChange(mq)
    mq.addEventListener('change', onDesktopChange)
    return () => mq.removeEventListener('change', onDesktopChange)
  }, [])

  useEffect(() => {
    const pairs: Array<{
      menu: HTMLDivElement | null
      trigger: HTMLButtonElement | null
      setOpen: (v: boolean) => void
    }> = [
      {
        menu: dockMenuRef.current,
        trigger: dockMoreBtnRef.current,
        setOpen: setDockMenuOpen,
      },
      {
        menu: dockClearMenuRef.current,
        trigger: dockClearBtnRef.current,
        setOpen: setDockClearMenuOpen,
      },
      {
        menu: dockColorMenuRef.current,
        trigger: dockColorBtnRef.current,
        setOpen: setDockColorOpen,
      },
    ]

    const cleanups: Array<() => void> = []
    for (const { menu, trigger, setOpen } of pairs) {
      if (!menu) continue
      const onToggle = (event: Event) => {
        const toggleEvent = event as Event & { newState?: string }
        const isOpen = toggleEvent.newState === 'open'
        setOpen(isOpen)
        if (!isOpen) return

        const supportsAnchor =
          typeof CSS !== 'undefined' &&
          typeof CSS.supports === 'function' &&
          CSS.supports('position-area', 'block-start')

        if (!supportsAnchor && trigger) {
          const rect = trigger.getBoundingClientRect()
          menu.style.position = 'fixed'
          menu.style.top = 'auto'
          menu.style.left = 'auto'
          menu.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`
          menu.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 8)}px`
        } else {
          menu.style.top = ''
          menu.style.left = ''
          menu.style.right = ''
          menu.style.bottom = ''
        }

        const firstItem = menu.querySelector<HTMLButtonElement>(
          '[role="menuitem"]:not(:disabled)',
        )
        firstItem?.focus()
      }

      menu.addEventListener('toggle', onToggle)
      cleanups.push(() => menu.removeEventListener('toggle', onToggle))
    }

    return () => {
      for (const cleanup of cleanups) cleanup()
    }
  }, [])

  useEffect(() => {
    const menu = mobilePresetsMenuRef.current
    const trigger = mobilePresetsBtnRef.current
    if (!menu) return
    const onToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string }
      const isOpen = toggleEvent.newState === 'open'
      setMobilePresetsOpen(isOpen)
      if (!isOpen) return

      const supportsAnchor =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('position-area', 'block-end')

      if (!supportsAnchor && trigger) {
        const rect = trigger.getBoundingClientRect()
        menu.style.position = 'fixed'
        menu.style.top = `${Math.min(window.innerHeight - 160, rect.bottom + 6)}px`
        menu.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, rect.left))}px`
        menu.style.right = 'auto'
        menu.style.bottom = 'auto'
      } else {
        menu.style.top = ''
        menu.style.left = ''
        menu.style.right = ''
        menu.style.bottom = ''
      }
    }
    menu.addEventListener('toggle', onToggle)
    return () => menu.removeEventListener('toggle', onToggle)
  }, [])

  const handleDockMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const menuEl = dockMenuRef.current
    if (!menuEl) return
    const items = Array.from(
      menuEl.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ),
    )
    if (items.length === 0) return

    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    )
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(currentIndex + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(currentIndex - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  const buildCurrentProjectInput = useCallback(
    (name: string) => ({
      name,
      exerciseId: activeExercise,
      moduleId: activeModule,
      mcbClosed,
      mcbStates,
      dimmerLevels,
      impulseStates,
      socketAppliances,
      tdosOverrides,
      extraRails,
      switchStates,
      torTripped,
      elcbTripped,
      ldrNightMode,
      wires,
      positionOverrides,
      customComponents,
      componentSwaps,
      wattageOverrides,
      wireColorOverrides,
      wireRoutingStyle,
    }),
    [
      activeExercise,
      activeModule,
      mcbClosed,
      mcbStates,
      dimmerLevels,
      impulseStates,
      socketAppliances,
      tdosOverrides,
      extraRails,
      switchStates,
      torTripped,
      elcbTripped,
      ldrNightMode,
      wires,
      positionOverrides,
      customComponents,
      componentSwaps,
      wattageOverrides,
      wireColorOverrides,
      wireRoutingStyle,
    ],
  )

  const flashSaveFeedback = useCallback(() => {
    setSaveFeedback(true)
    window.setTimeout(() => setSaveFeedback(false), 1800)
  }, [])

  const handleSaveNewProject = useCallback(
    (name: string) => {
      const saved = saveProjectSnapshot(buildCurrentProjectInput(name))
      setSavedProjects(listSavedProjects())
      setActiveProjectId(saved.id)
      flashSaveFeedback()
    },
    [buildCurrentProjectInput, flashSaveFeedback],
  )

  const handleUpdateActiveProject = useCallback(
    (id: string, name: string) => {
      const saved = saveProjectSnapshot(buildCurrentProjectInput(name), id)
      setSavedProjects(listSavedProjects())
      setActiveProjectId(saved.id)
      flashSaveFeedback()
    },
    [buildCurrentProjectInput, flashSaveFeedback],
  )

  const handleLoadSavedProject = (project: SavedProject) => {
    loadSavedProject(project)
    setActiveProjectId(project.id)
    setSaveModalOpen(false)
  }

  const handleRenameSavedProject = (id: string, newName: string) => {
    renameSavedProject(id, newName)
    setSavedProjects(listSavedProjects())
  }

  const handleDeleteSavedProject = (id: string) => {
    deleteSavedProject(id)
    setSavedProjects(listSavedProjects())
    if (activeProjectId === id) {
      setActiveProjectId(null)
    }
  }

  const [shareToast, setShareToast] = useState<string | null>(null)
  const shareToastTimerRef = useRef<number | null>(null)

  const showShareToast = useCallback((msg: string) => {
    setShareToast(msg)
    if (shareToastTimerRef.current) {
      window.clearTimeout(shareToastTimerRef.current)
    }
    shareToastTimerRef.current = window.setTimeout(() => {
      setShareToast(null)
    }, 3400)
  }, [])

  // Hydrate circuit snapshot automatically when opening a shared `#circuit=...` link
  useEffect(() => {
    const validIds = new Set(Object.keys(LIGHTING_LAYOUTS))
    const decoded = decodeCircuitShareHash(window.location.hash, validIds)
    if (!decoded) return
    const meta = EXERCISES.find((ex) => ex.id === decoded.exerciseId)
    if (!meta) return
    loadCustomLoadout(
      meta.id,
      meta.moduleId,
      decoded.wires,
      decoded.mcbClosed,
      decoded.positionOverrides ?? {},
      decoded.customComponents ?? [],
    )
    const notifyTimer = window.setTimeout(() => {
      showShareToast(
        locale === 'en'
          ? '🔗 Shared circuit loaded from link!'
          : '🔗 Rangkaian dari tautan berhasil dimuat!',
      )
    }, 50)
    return () => window.clearTimeout(notifyTimer)
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const buildCurrentLoadout = (): CircuitLoadoutJson => ({
    schemaVersion: 'fuseray-loadout/v1',
    exportedAt: new Date().toISOString(),
    exerciseId: activeExercise,
    mcbClosed,
    wires: wires.map(
      ({
        fromComponentId,
        fromPinId,
        toComponentId,
        toPinId,
        wireType,
        customColor,
        waypoints,
      }) => ({
        fromComponentId,
        fromPinId,
        toComponentId,
        toPinId,
        wireType,
        ...(customColor ? { customColor } : {}),
        ...(waypoints && waypoints.length > 0 ? { waypoints } : {}),
      }),
    ),
    ...(Object.keys(positionOverrides).length > 0 ? { positionOverrides } : {}),
    ...(customComponents.length > 0 ? { customComponents } : {}),
  })

  const handleShareCircuitLink = async () => {
    const payload = buildCurrentLoadout()
    const shareUrl = buildShareableCircuitUrl(payload, window.location.href)
    try {
      window.history.replaceState(null, '', shareUrl)
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      showShareToast(
        locale === 'en'
          ? '🔗 Shareable circuit link copied to clipboard!'
          : '🔗 Tautan rangkaian berhasil disalin ke clipboard!',
      )
    } catch {
      showShareToast(
        locale === 'en'
          ? '🔗 Circuit link updated in browser address bar!'
          : '🔗 Tautan rangkaian siap disalin dari address bar!',
      )
    }
  }

  const handleExportLoadout = () => {
    const payload = buildCurrentLoadout()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fuseray-${activeExercise}-loadout.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportLoadout = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<CircuitLoadoutJson>
        if (
          parsed.exerciseId &&
          Array.isArray(parsed.wires) &&
          parsed.exerciseId in LIGHTING_LAYOUTS
        ) {
          const meta = EXERCISES.find((ex) => ex.id === parsed.exerciseId)
          if (meta) {
            loadCustomLoadout(
              meta.id,
              meta.moduleId,
              parsed.wires,
              parsed.mcbClosed ?? true,
              parsed.positionOverrides ?? {},
              Array.isArray(parsed.customComponents)
                ? parsed.customComponents
                : [],
            )
          }
        }
      } catch {
        // Ignore malformed JSON silently
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const t = TRANSLATIONS[locale]
  const currentLayout = LIGHTING_LAYOUTS[activeExercise]
  const activeComponents = useMemo(() => {
    const applyTdos = (c: BoardComponentDef): BoardComponentDef => {
      const ov = tdosOverrides[c.id]
      if (!ov || c.kind !== 'junction-box') return c
      return {
        ...c,
        ...(ov.tdosStyle !== undefined ? { tdosStyle: ov.tdosStyle } : {}),
        ...(ov.tdosXray !== undefined ? { tdosXray: ov.tdosXray } : {}),
      }
    }
    const isFullCustomBoard = customComponents.some(
      (c) => c.kind === 'supply' || c.kind === 'supply-3p',
    )
    if (isFullCustomBoard) {
      return customComponents.map((c) => {
        const w = wattageOverrides[c.id]
        return applyTdos(w !== undefined ? { ...c, watts: w } : c)
      })
    }
    const base = currentLayout.components.map((c) => {
      const swapId = componentSwaps[c.id]
      const swapped = swapId ? (swapComponentWithCatalog(c, swapId) ?? c) : c
      const w = wattageOverrides[c.id]
      return applyTdos(w !== undefined ? { ...swapped, watts: w } : swapped)
    })
    return [...base, ...customComponents.map(applyTdos)]
  }, [currentLayout.components, componentSwaps, wattageOverrides, customComponents, tdosOverrides])

  const supplyVoltage = REGIONAL_STANDARDS[regionalStandard].voltage

  const sim = useMemo(
    () =>
      solveCircuit(
        activeComponents,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
        elcbTripped,
        ldrNightMode,
        {
          mcbStates,
          prevLatchedContactorIds: latchedContactorIds,
          supplyVoltage,
          dimmerLevels,
          impulseStates,
          socketAppliances,
          blownFuseIds,
        },
      ),
    [
      activeComponents,
      wires,
      mcbClosed,
      mcbStates,
      latchedContactorIds,
      supplyVoltage,
      dimmerLevels,
      impulseStates,
      socketAppliances,
      blownFuseIds,
      switchStates,
      torTripped,
      elcbTripped,
      ldrNightMode,
    ],
  )

  useEffect(() => {
    const fuseIds = activeComponents
      .filter((c) => c.kind === 'fuse-box')
      .map((c) => c.id)
    if (fuseIds.length === 0) return
    const newlyBlown = fuseIds.filter(
      (id) =>
        sim.trippedMcbIds.includes(id) ||
        (sim.shortCircuit && (mcbStates[id] ?? mcbClosed)),
    )
    if (newlyBlown.length > 0) {
      syncBlownFuses(newlyBlown)
    }
  }, [activeComponents, sim.trippedMcbIds, sim.shortCircuit, mcbStates, mcbClosed, syncBlownFuses])

  useEffect(() => {
    syncLatchedContactors(sim.latchedContactorIds)
  }, [sim.latchedContactorIds, syncLatchedContactors])

  useEffect(() => {
    syncImpulsePulses(sim.impulseCoilEnergizedIds)
  }, [sim.impulseCoilEnergizedIds, syncImpulsePulses])

  useEffect(() => {
    if (sim.isSafePass) {
      markExerciseCompleted(activeExercise)
    }
  }, [sim.isSafePass, activeExercise, markExerciseCompleted])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const target = e.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      if (isEditable) return

      const key = e.key.toLowerCase()
      const code = e.code
      if ((key === 'z' || code === 'KeyZ') && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (
        key === 'y' ||
        code === 'KeyY' ||
        ((key === 'z' || code === 'KeyZ') && e.shiftKey)
      ) {
        e.preventDefault()
        redo()
      } else if (key === 's' || code === 'KeyS') {
        e.preventDefault()
        const activeSaved = activeProjectId
          ? savedProjects.find((p) => p.id === activeProjectId)
          : null
        if (activeSaved) {
          handleUpdateActiveProject(activeSaved.id, activeSaved.name)
        } else {
          setSaveModalOpen(true)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo, activeProjectId, savedProjects, handleUpdateActiveProject])

  const activeScenarioContext = useMemo<ActiveScenarioContext | null>(() => {
    if (!activeScenarioId) return null
    const scn =
      BEGINNER_SCENARIOS.find((s) => s.id === activeScenarioId) ??
      THREE_PHASE_SCENARIOS.find((s) => s.id === activeScenarioId)
    if (!scn) return null
    const evalRes = scn.evaluate(activeComponents, wires, sim, mcbClosed)
    const remaining = evalRes.checks.filter((c) => !c.passed)
    return {
      id: scn.id,
      number: scn.number,
      titleId: scn.titleId,
      titleEn: scn.titleEn,
      briefId: scn.briefId,
      briefEn: scn.briefEn,
      hintId: scn.hintId,
      hintEn: scn.hintEn,
      passed: evalRes.passed,
      passedCount: evalRes.checks.filter((c) => c.passed).length,
      totalCount: evalRes.checks.length,
      remainingChecksId: remaining.map((c) => c.labelId),
      remainingChecksEn: remaining.map((c) => c.labelEn),
    }
  }, [activeScenarioId, activeComponents, wires, sim, mcbClosed])

  const handleManualAnalyze = useCallback(async () => {
    setIsAnalyzing(true)
    try {
      const result = await runMentorPipeline({
        exerciseId: activeExercise,
        locale,
        skillTier,
        supplyVoltage,
        components: activeComponents,
        wires,
        mcbClosed,
        sim,
        selectedComponentId,
        activeScenario: activeScenarioContext,
        useLiveAdaption: true,
      })
      setMentorReport(result)
    } finally {
      setIsAnalyzing(false)
    }
  }, [
    activeExercise,
    locale,
    skillTier,
    supplyVoltage,
    activeComponents,
    wires,
    mcbClosed,
    sim,
    selectedComponentId,
    activeScenarioContext,
  ])

  useEffect(() => {
    let cancelled = false
    void runMentorPipeline({
      exerciseId: activeExercise,
      locale,
      skillTier,
      supplyVoltage,
      components: activeComponents,
      wires,
      mcbClosed,
      sim,
      selectedComponentId,
      activeScenario: activeScenarioContext,
      useLiveAdaption: false,
    }).then((result) => {
      if (!cancelled) {
        setMentorReport(result)
      }
    })
    return () => {
      cancelled = true
    }
  }, [
    activeExercise,
    locale,
    skillTier,
    supplyVoltage,
    activeComponents,
    wires,
    mcbClosed,
    sim,
    selectedComponentId,
    activeScenarioContext,
  ])

  const [agenticWebOpen, setAgenticWebOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    const p = new URLSearchParams(window.location.search)
    return Boolean(p.has('code') && (p.has('state') || p.has('iss')))
  })
  const [reportPreviewOpen, setReportPreviewOpen] = useState(false)

  // Live Open Agentic Web site-actions bridge for public/site-actions.js
  useEffect(() => {
    const win = window as Window & {
      __FUSERAY_AGENT_BRIDGE__?: {
        getCircuitState: () => Record<string, unknown>
        loadPreset: (
          preset: 'correct' | 'short' | 'neutral',
          exerciseId?: string,
        ) => Record<string, unknown>
        setSimulationLive: (live: boolean) => Record<string, unknown>
        clearWires: () => Record<string, unknown>
      }
    }

    const resolvePinLabel = (compId: string, pinId: string) => {
      const comp = activeComponents.find((c) => c.id === compId)
      const pin = comp?.pins.find((p) => p.id === pinId)
      const compName = comp ? (locale === 'en' ? comp.labelEn : comp.labelId) : compId
      return `${compName} (${pin?.label ?? pinId})`
    }

    win.__FUSERAY_AGENT_BRIDGE__ = {
      getCircuitState: () => ({
        ok: true,
        exerciseId: activeExercise,
        moduleId: activeModule,
        regionalStandard,
        supplyVoltage,
        mcbClosed,
        wireCount: wires.length,
        wires: wires.map((w) => ({
          from: `${w.fromComponentId}:${w.fromPinId}`,
          to: `${w.toComponentId}:${w.toPinId}`,
          fromLabel: resolvePinLabel(w.fromComponentId, w.fromPinId),
          toLabel: resolvePinLabel(w.toComponentId, w.toPinId),
          type: w.wireType,
        })),
        components: activeComponents.map((c) => ({
          id: c.id,
          tag: c.tag,
          label: locale === 'en' ? c.labelEn : c.labelId,
          kind: c.kind,
          watts: c.watts ?? null,
          amps: c.ratingAmps ?? null,
          pins: c.pins.map((p) => ({ id: p.id, label: p.label, role: p.role })),
        })),
        simulation: {
          loadWatts: sim.loadWatts,
          loadAmps: Number(sim.loadAmps.toFixed(2)),
          shortCircuit: sim.shortCircuit,
          mcbTripped: sim.mcbTripped,
          elcbTripped: sim.elcbTripped,
          motorRunning: sim.motorRunning,
          energizedLampIds: sim.energizedLampIds,
          isSafePass: sim.isSafePass,
          violations: sim.violations.map((v) => ({
            code: v.code,
            severity: v.severity,
            title: v.titleEn,
          })),
          diagnostics: sim.diagnostics.map((d) => ({
            code: d.code,
            componentId: d.componentId,
            title: d.titleEn,
          })),
        },
        complianceScore: mentorReport?.inspector.complianceScore ?? null,
        riskLevel: mentorReport?.inspector.riskLevel ?? null,
      }),
      loadPreset: (preset, exerciseId) => {
        if (exerciseId && exerciseId in LIGHTING_LAYOUTS) {
          const target = EXERCISES.find((ex) => ex.id === exerciseId)
          if (target) {
            setActiveExercise(target.id, target.moduleId)
          }
        }
        const mappedPreset = preset === 'neutral' ? 'neutral-switch' : preset
        loadPreset(mappedPreset)
        return {
          ok: true,
          preset,
          exerciseId: exerciseId ?? activeExercise,
          message: `Loaded '${preset}' wiring preset on the FuseRay board.`,
        }
      },
      setSimulationLive: (live) => {
        if (mcbClosed !== live) {
          toggleMcb()
        }
        return {
          ok: true,
          mcbClosed: live,
          message: live
            ? 'Live simulation energized (Main MCB ON).'
            : 'Live simulation turned OFF (Main MCB safe).',
        }
      },
      clearWires: () => {
        clearWires()
        return {
          ok: true,
          wireCount: 0,
          message: 'All wires cleared from the FuseRay board (Undo available via Ctrl+Z).',
        }
      },
    }

    return () => {
      delete win.__FUSERAY_AGENT_BRIDGE__
    }
  }, [
    activeExercise,
    activeModule,
    regionalStandard,
    supplyVoltage,
    mcbClosed,
    wires,
    activeComponents,
    sim,
    mentorReport,
    setActiveExercise,
    loadPreset,
    toggleMcb,
    clearWires,
    locale,
  ])

  const thirdPresetShort =
    activeExercise === 'motor-phb-3p'
      ? locale === 'en'
        ? 'Unbalanced'
        : 'Beban R Saja'
      : activeExercise === 'motor-dol'
        ? locale === 'en'
          ? 'No 13–14'
          : 'Lupa 13–14'
        : activeExercise === 'motor-fwd-rev'
          ? locale === 'en'
            ? 'No Interlock'
            : 'No Interlock'
          : locale === 'en'
            ? 'Neutral Fault'
            : 'Salah Netral'

  const visibleWireSpecs = WIRE_SPECS.filter(
    (wire) => activeModule === 'motor3p' || wire.availableInLighting,
  )

  // Style 3 Floating Bottom Conductor, Custom Color & Power Dock
  const floatingDockNode = (
    <footer className="floating-dock" aria-label="Wiring controls">
          {visibleWireSpecs.map((wire) => {
            const activeHex = wireColorOverrides[wire.id] ?? wire.colorHex
            const isDefaultPe = wire.id === 'PE' && activeHex === DEFAULT_WIRE_COLORS.PE
            const swatchStyle =
              isDefaultPe && wire.stripeHex
                ? {
                    backgroundImage: `repeating-linear-gradient(135deg, ${activeHex} 0 5px, ${wire.stripeHex} 5px 10px)`,
                  }
                : { backgroundColor: activeHex }
  
            const wireLabel =
              activeModule === 'motor3p'
                ? wire.id === 'L1'
                  ? 'L1 (R)'
                  : wire.id === 'L2'
                    ? 'L2 (S)'
                    : wire.id === 'L3'
                      ? 'L3 (T)'
                      : wire.id === 'N'
                        ? 'N'
                        : 'PE'
                : locale === 'en'
                  ? wire.labelEn
                  : wire.labelId
  
            const wireTooltip =
              wire.id === 'L1'
                ? locale === 'en'
                  ? 'Phase (L1) — Live power input (230V)'
                  : 'Fasa (L1) — Kabel listrik masuk bertegangan 230V'
                : wire.id === 'N'
                  ? locale === 'en'
                    ? 'Neutral (N) — Return path (0V)'
                    : 'Netral (N) — Jalur balik arus (0V)'
                  : wire.id === 'PE'
                    ? locale === 'en'
                      ? 'Ground (PE) — Anti-shock safety earth'
                      : 'Ground (PE) — Kabel pengaman anti-setrum'
                    : locale === 'en'
                      ? `${wire.labelEn} · ${wire.iecCode}`
                      : `${wire.labelId} · ${wire.iecCode}`
  
            return (
              <button
                key={wire.id}
                id={`wire-${wire.id}`}
                type="button"
                className="wire-pill"
                aria-pressed={selectedWireType === wire.id}
                title={wireTooltip}
                onClick={() => setSelectedWireType(wire.id)}
              >
                <span
                  className="wire-swatch"
                  style={swatchStyle}
                  aria-hidden="true"
                />
                <span className="wire-label-full">{wireLabel}</span>
                <span className="wire-label-short" aria-hidden="true">
                  {wire.id}
                </span>
              </button>
            )
          })}
  
          <button
            ref={dockColorBtnRef}
            id="btn-dock-wire-colors"
            type="button"
            className="dock-color-trigger-btn desktop-only-control"
            popoverTarget="dock-wire-color-menu"
            popoverTargetAction="toggle"
            aria-haspopup="menu"
            aria-expanded={dockColorOpen}
            aria-controls="dock-wire-color-menu"
            title={
              locale === 'en'
                ? 'Customize wire color & routing style (90° / Curved)'
                : 'Atur warna kabel & gaya jalur (Siku 90° / Lengkung)'
            }
            aria-label={
              locale === 'en' ? 'Wire color & style' : 'Warna & gaya kabel'
            }
          >
            <Palette size={14} />
          </button>
  
          <div
            ref={dockColorMenuRef}
            id="dock-wire-color-menu"
            popover="auto"
            role="menu"
            aria-labelledby="btn-dock-wire-colors"
            className="dock-popover-menu dock-color-popover"
          >
            <div className="dock-color-pop-head">
              <strong>
                {locale === 'en'
                  ? `Cable Style (${selectedWireType})`
                  : `Gaya Kabel (${selectedWireType})`}
              </strong>
              <button
                type="button"
                className="dock-color-reset-btn"
                onClick={resetWireColors}
                title={locale === 'en' ? 'Reset standard colors' : 'Reset warna standar'}
              >
                <RotateCcw size={11} />
                <span>{locale === 'en' ? 'Reset' : 'Reset'}</span>
              </button>
            </div>
            <div className="dock-color-routing-row">
              <button
                type="button"
                aria-pressed={wireRoutingStyle === 'duct90'}
                className={
                  wireRoutingStyle === 'duct90'
                    ? 'dock-routing-chip active'
                    : 'dock-routing-chip'
                }
                onClick={() => setWireRoutingStyle('duct90')}
              >
                {locale === 'en' ? '90° Panel' : 'Siku 90°'}
              </button>
              <button
                type="button"
                aria-pressed={wireRoutingStyle === 'curved'}
                className={
                  wireRoutingStyle === 'curved'
                    ? 'dock-routing-chip active'
                    : 'dock-routing-chip'
                }
                onClick={() => setWireRoutingStyle('curved')}
              >
                {locale === 'en' ? 'Curved' : 'Lengkung'}
              </button>
            </div>
            <div className="dock-color-swatch-grid">
              {MARKET_WIRE_COLORS.map((sw) => {
                const activeHex =
                  wireColorOverrides[selectedWireType] ??
                  DEFAULT_WIRE_COLORS[selectedWireType]
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    className={
                      activeHex.toLowerCase() === sw.hex.toLowerCase()
                        ? 'dock-color-swatch active'
                        : 'dock-color-swatch'
                    }
                    style={{ backgroundColor: sw.hex }}
                    title={locale === 'en' ? sw.nameEn : sw.nameId}
                    aria-label={locale === 'en' ? sw.nameEn : sw.nameId}
                    onClick={() => setWireColor(selectedWireType, sw.hex)}
                  />
                )
              })}
            </div>
          </div>
  
          <span className="dock-divider" aria-hidden="true" />
  
          <button
            id="mcb-main-toggle"
            type="button"
            className={sim.mcbTripped ? 'mcb-dock-btn mcb-dock-tripped' : 'mcb-dock-btn'}
            aria-pressed={mcbClosed}
            onClick={toggleMcb}
            title={
              sim.mcbTripped
                ? locale === 'en'
                  ? 'MCB Tripped — click to reset breaker'
                  : 'MCB Trip — klik untuk reset pengaman'
                : mcbClosed
                  ? locale === 'en'
                    ? 'Live Simulation ON — click to shut off MCB safely before wiring'
                    : 'Simulasi Aktif — klik untuk matikan MCB sebelum merangkai kabel'
                  : locale === 'en'
                    ? 'Safe Wiring State (0V) — click to energize MCB & start live simulation'
                    : 'Aman Merangkai (0V) — klik untuk menyalakan MCB & mulai simulasi'
            }
          >
            {sim.mcbTripped ? (
              <Zap size={14} />
            ) : mcbClosed ? (
              <Square size={12} fill="currentColor" />
            ) : (
              <Play size={14} fill="currentColor" />
            )}
            <span className="dock-label-full">
              {sim.mcbTripped
                ? 'Reset'
                : mcbClosed
                  ? 'Stop'
                  : locale === 'en'
                    ? 'Start'
                    : 'Mulai'}
            </span>
            <span className="dock-label-short" aria-hidden="true">
              {sim.mcbTripped
                ? 'Reset'
                : mcbClosed
                  ? 'Stop'
                  : locale === 'en'
                    ? 'Start'
                    : 'Mulai'}
            </span>
          </button>
  
          {(() => {
            const phaseCount = wires.filter(
              (w) =>
                w.wireType === 'L1' || w.wireType === 'L2' || w.wireType === 'L3',
            ).length
            const neutralCount = wires.filter((w) => w.wireType === 'N').length
            const peCount = wires.filter((w) => w.wireType === 'PE').length
  
            return (
              <>
                <button
                  ref={dockClearBtnRef}
                  id="btn-clear-wires"
                  type="button"
                  className="clear-dock-btn"
                  disabled={wires.length === 0}
                  aria-haspopup="menu"
                  aria-expanded={dockClearMenuOpen}
                  aria-controls="dock-clear-menu"
                  onClick={() => dockClearMenuRef.current?.togglePopover()}
                  aria-label={t.clearWires}
                  title={
                    locale === 'en'
                      ? 'Delete Phase only, Neutral only, PE only, or All wires'
                      : 'Hapus semua Fasa saja, Netral saja, Ground saja, atau Semua kabel'
                  }
                >
                  <Trash2 size={14} />
                  <span className="dock-action-label">{t.clearWires}</span>
                  <ChevronDown size={12} aria-hidden="true" />
                </button>
  
                <div
                  ref={dockClearMenuRef}
                  id="dock-clear-menu"
                  popover="auto"
                  role="menu"
                  aria-labelledby="btn-clear-wires"
                  className="dock-more-menu dock-clear-menu"
                >
                  <button
                    id="btn-clear-phase"
                    type="button"
                    role="menuitem"
                    className="dock-menu-item"
                    disabled={phaseCount === 0}
                    onClick={() => {
                      dockClearMenuRef.current?.hidePopover()
                      clearWiresByGroup('phase')
                    }}
                  >
                    <span
                      className="clear-wire-dot"
                      style={{ backgroundColor: wireColorOverrides.L1 }}
                      aria-hidden="true"
                    />
                    <span>
                      {locale === 'en'
                        ? 'Delete All Phase Only'
                        : 'Hapus Semua Fasa Saja'}
                    </span>
                    <span className="clear-wire-count">{phaseCount}</span>
                  </button>
  
                  <button
                    id="btn-clear-neutral"
                    type="button"
                    role="menuitem"
                    className="dock-menu-item"
                    disabled={neutralCount === 0}
                    onClick={() => {
                      dockClearMenuRef.current?.hidePopover()
                      clearWiresByGroup('neutral')
                    }}
                  >
                    <span
                      className="clear-wire-dot"
                      style={{ backgroundColor: wireColorOverrides.N }}
                      aria-hidden="true"
                    />
                    <span>
                      {locale === 'en'
                        ? 'Delete All Neutral Only'
                        : 'Hapus Semua Netral Saja'}
                    </span>
                    <span className="clear-wire-count">{neutralCount}</span>
                  </button>
  
                  <button
                    id="btn-clear-pe"
                    type="button"
                    role="menuitem"
                    className="dock-menu-item"
                    disabled={peCount === 0}
                    onClick={() => {
                      dockClearMenuRef.current?.hidePopover()
                      clearWiresByGroup('earth')
                    }}
                  >
                    <span
                      className="clear-wire-dot"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(135deg, #16A34A 0 4px, #FACC15 4px 8px)',
                      }}
                      aria-hidden="true"
                    />
                    <span>
                      {locale === 'en'
                        ? 'Delete All Ground (PE)'
                        : 'Hapus Semua Ground (PE)'}
                    </span>
                    <span className="clear-wire-count">{peCount}</span>
                  </button>
  
                  <div className="dock-menu-divider" role="separator" />
  
                  <button
                    id="btn-clear-all-wires"
                    type="button"
                    role="menuitem"
                    className="dock-menu-item dock-menu-item-danger"
                    disabled={wires.length === 0}
                    onClick={() => {
                      dockClearMenuRef.current?.hidePopover()
                      clearWires()
                    }}
                  >
                    <Trash2 size={14} />
                    <span>
                      {locale === 'en'
                        ? 'Delete All Wires'
                        : 'Hapus Semua Kabel'}
                    </span>
                    <span className="clear-wire-count">{wires.length}</span>
                  </button>
                </div>
              </>
            )
          })()}
  
          <span className="dock-divider" aria-hidden="true" />
  
          <button
            id="btn-save-project"
            type="button"
            className={saveFeedback ? 'wire-pill save-dock-btn save-dock-saved' : 'wire-pill save-dock-btn'}
            onClick={() => setSaveModalOpen(true)}
            aria-label={
              locale === 'en'
                ? 'Save or load circuit projects'
                : 'Simpan atau muat proyek rangkaian'
            }
            title={
              locale === 'en'
                ? 'Save or Load your circuit projects (Ctrl+S)'
                : 'Simpan atau Muat proyek rangkaian Anda (Ctrl+S)'
            }
          >
            <Save size={14} />
            <span className="dock-action-label">
              {saveFeedback
                ? locale === 'en'
                  ? 'Saved!'
                  : 'Tersimpan!'
                : savedProjects.length > 0
                  ? locale === 'en'
                    ? `Save (${savedProjects.length})`
                    : `Simpan (${savedProjects.length})`
                  : locale === 'en'
                    ? 'Save'
                    : 'Simpan'}
            </span>
          </button>
  
          <button
            ref={dockMoreBtnRef}
            id="btn-dock-more"
            type="button"
            className="wire-pill dock-more-btn"
            aria-haspopup="menu"
            aria-expanded={dockMenuOpen}
            aria-controls="dock-more-menu"
            aria-label={
              locale === 'en'
                ? 'More actions: Export, Import, Report'
                : 'Menu lainnya: Ekspor, Impor, Laporan'
            }
            title={
              locale === 'en'
                ? 'Export JSON, Import JSON, or Print Lab Report'
                : 'Ekspor JSON, Impor JSON, atau Cetak Laporan Praktikum'
            }
            onClick={() => dockMenuRef.current?.togglePopover()}
          >
            <MoreHorizontal size={15} />
            <span className="dock-action-label">
              {locale === 'en' ? 'More' : 'Menu'}
            </span>
          </button>
  
          <div
            ref={dockMenuRef}
            id="dock-more-menu"
            popover="auto"
            role="menu"
            aria-labelledby="btn-dock-more"
            className="dock-more-menu"
            onKeyDown={handleDockMenuKeyDown}
          >
            <button
              id="btn-share-link"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                dockMenuRef.current?.hidePopover()
                void handleShareCircuitLink()
              }}
              title={
                locale === 'en'
                  ? 'Copy a 1-click URL snapshot of this circuit to share'
                  : 'Salin tautan URL rangkaian saat ini untuk dibagikan'
              }
            >
              <Share2 size={14} />
              <span>{locale === 'en' ? 'Share Link' : 'Bagikan Link'}</span>
            </button>
  
            <button
              id="btn-export-json"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              disabled={wires.length === 0}
              onClick={() => {
                dockMenuRef.current?.hidePopover()
                handleExportLoadout()
              }}
              title={
                locale === 'en'
                  ? 'Export current wiring as JSON loadout'
                  : 'Unduh rangkaian saat ini sebagai file JSON'
              }
            >
              <Download size={14} />
              <span>{locale === 'en' ? 'Export JSON' : 'Ekspor JSON'}</span>
            </button>
  
            <button
              id="btn-import-json"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                dockMenuRef.current?.hidePopover()
                fileInputRef.current?.click()
              }}
              title={
                locale === 'en'
                  ? 'Load a saved FuseRay JSON circuit file'
                  : 'Muat file soal rangkaian JSON FuseRay'
              }
            >
              <Upload size={14} />
              <span>{locale === 'en' ? 'Import JSON' : 'Impor JSON'}</span>
            </button>
  
            <button
              id="btn-print-report"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                dockMenuRef.current?.hidePopover()
                setReportPreviewOpen(true)
              }}
              title={
                locale === 'en'
                  ? 'Preview, Print, or Save PDF Lab Report'
                  : 'Pratinjau, Cetak, atau Simpan PDF Laporan Praktikum'
              }
            >
              <Printer size={14} />
              <span>{locale === 'en' ? 'Lab Report (PDF)' : 'Laporan Praktikum'}</span>
            </button>
          </div>
  
          {shareToast && (
            <div id="share-link-toast" className="share-link-toast" role="status" aria-live="polite">
              {shareToast}
            </div>
          )}
  
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportLoadout}
            style={{ display: 'none' }}
            aria-label="Import FuseRay JSON Loadout"
          />
        </footer>
  )

  return (
    <div className="pro-shell" data-theme={theme} data-mobile-view={mobileView}>
      {/* Style 3 Floating Top Toolbar (Crisp 1-Row on Desktop, 2-Row Compact on Mobile) */}
      <header className="floating-topbar">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <Zap size={17} strokeWidth={2.5} />
          </div>
          <h1 className="brand-title">
            Fuse<span className="brand-title-accent">Ray</span>
          </h1>
        </div>

        <div className="topbar-center">
          <ExercisePickerPopover
            locale={locale}
            activeExercise={activeExercise}
            completedExercises={completedExercises}
            ariaLabel={t.modulesHeading}
            comingSoonLabel={t.comingSoon}
            onSelect={(id, moduleId) => setActiveExercise(id, moduleId)}
          />

          <button
            ref={mobilePresetsBtnRef}
            id="btn-mobile-presets"
            type="button"
            className="preset-chip unified-presets-trigger"
            popoverTarget="mobile-presets-menu"
            popoverTargetAction="toggle"
            aria-haspopup="menu"
            aria-expanded={mobilePresetsOpen}
            aria-controls="mobile-presets-menu"
            title={t.presetsHeading}
          >
            <CheckCircle2 size={14} color="#16A34A" />
            <span>{locale === 'en' ? 'Examples' : 'Contoh'}</span>
            <ChevronDown size={13} />
          </button>

          <div
            ref={mobilePresetsMenuRef}
            id="mobile-presets-menu"
            popover="auto"
            role="menu"
            aria-labelledby="btn-mobile-presets"
            className="top-popover-menu mobile-presets-menu"
          >
            <button
              id="preset-correct"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                mobilePresetsMenuRef.current?.hidePopover()
                loadPreset('correct')
              }}
            >
              <CheckCircle2 size={15} color="#16A34A" />
              <span>{locale === 'en' ? 'Correct Example' : 'Contoh Benar'}</span>
            </button>
            <button
              id="preset-short"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                mobilePresetsMenuRef.current?.hidePopover()
                loadPreset('short')
              }}
            >
              <AlertTriangle size={15} color="#DC2626" />
              <span>{locale === 'en' ? 'Short-Circuit Demo' : 'Simulasi Korslet'}</span>
            </button>
            <button
              id="preset-neutral"
              type="button"
              role="menuitem"
              className="dock-menu-item"
              onClick={() => {
                mobilePresetsMenuRef.current?.hidePopover()
                loadPreset('neutral-switch')
              }}
            >
              <ShieldAlert size={15} color="#D97706" />
              <span>{thirdPresetShort}</span>
            </button>
          </div>

          {/* Unified Calm Safety & Load Telemetry Pill */}
          <div
            id="topbar-status-pill"
            className={`topbar-status-pill desktop-only-control ${
              sim.shortCircuit || sim.mcbTripped
                ? 'status-critical'
                : sim.violations.length > 0
                  ? 'status-warning'
                  : sim.isSafePass
                    ? 'status-safe'
                    : 'status-idle'
            }`}
            title={
              locale === 'en'
                ? `Active standard: ${REGIONAL_STANDARDS[regionalStandard].shortLabel}`
                : `Standar aktif: ${REGIONAL_STANDARDS[regionalStandard].shortLabel}`
            }
          >
            <span className="topbar-status-dot" aria-hidden="true" />
            <span>
              {sim.shortCircuit || sim.mcbTripped
                ? locale === 'en'
                  ? 'MCB Trip'
                  : 'MCB Trip'
                : sim.violations.length > 0
                  ? locale === 'en'
                    ? `${sim.violations.length} Issue${sim.violations.length > 1 ? 's' : ''}`
                    : `${sim.violations.length} Perlu Cek`
                  : sim.isSafePass
                    ? locale === 'en'
                      ? `Safe · ${sim.loadWatts}W`
                      : `Aman · ${sim.loadWatts}W`
                    : `${sim.loadWatts}W · ${wires.length} ${locale === 'en' ? 'wires' : 'kabel'}`}
            </span>
          </div>
        </div>

        <div className="topbar-right">
          <div
            className="locale-switcher"
            role="group"
            aria-label="Language selector"
          >
            <button
              id="locale-btn-en"
              type="button"
              className="locale-btn"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
            <button
              id="locale-btn-id"
              type="button"
              className="locale-btn"
              aria-pressed={locale === 'id'}
              onClick={() => setLocale('id')}
            >
              ID
            </button>
          </div>

          <button
            id="btn-open-settings"
            type="button"
            className="preset-chip settings-topbar-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label={locale === 'en' ? 'Open Settings' : 'Buka Pengaturan'}
            title={locale === 'en' ? 'Settings & Preferences' : 'Pengaturan & Preferensi'}
          >
            <Settings size={15} />
            <span className="desktop-only-control">
              {locale === 'en' ? 'Settings' : 'Pengaturan'}
            </span>
          </button>
        </div>
      </header>

      {/* Expansive Center 2.5D Canvas + Floating Right 3-Agent AI Mentor Card */}
      <main
        className="pro-workspace"
        data-mobile-view={mobileView}
        data-mentor-collapsed={mentorCollapsed ? 'true' : 'false'}
      >
        <section className="canvas-column" aria-label={t.workbenchTitle}>
          <WiringBoard25D
            sim={sim}
            bottomDock={floatingDockNode}
            onOpenMentor={() => {
              setMentorCollapsed(false)
              setMobileView('mentor')
            }}
          />
        </section>

        <MentorPanel
          sim={sim}
          components={activeComponents}
          report={mentorReport}
          isRunning={isAnalyzing}
          onRunAnalysis={() => void handleManualAnalyze()}
          mobileView={mobileView}
          activeScenario={activeScenarioContext}
          isCollapsed={mentorCollapsed}
          onToggleCollapse={() => setMentorCollapsed((v) => !v)}
          onOpenAgenticWeb={() => setAgenticWebOpen(true)}
          onJumpToBoard={() => setMobileView('board')}
        />

        <ChunkErrorBoundary locale={locale}>
          <Suspense fallback={null}>
            <AgenticWebModal
              open={agenticWebOpen}
              locale={locale}
              onClose={() => setAgenticWebOpen(false)}
            />
          </Suspense>
        </ChunkErrorBoundary>

        {mentorCollapsed && (
          <button
            id="btn-expand-mentor"
            type="button"
            className="mentor-expand-rail"
            onClick={() => setMentorCollapsed(false)}
            aria-label={
              locale === 'en' ? 'Open AI Mentor panel' : 'Buka panel Mentor AI'
            }
            title={
              locale === 'en' ? 'Open AI Mentor panel' : 'Buka panel Mentor AI'
            }
          >
            <PanelRightOpen size={16} />
            <Bot size={16} color="var(--accent-primary)" aria-hidden="true" />
            <span className="mentor-expand-label">
              {locale === 'en' ? 'AI Mentor' : 'Mentor AI'}
            </span>
            {mentorReport && (
              <span
                className={`mentor-expand-score ${
                  mentorReport.inspector.riskLevel === 'CRITICAL'
                    ? 'score-critical'
                    : mentorReport.inspector.riskLevel === 'WARNING'
                      ? 'score-warning'
                      : 'score-safe'
                }`}
              >
                {mentorReport.inspector.complianceScore}
              </span>
            )}
          </button>
        )}
      </main>


      <ChunkErrorBoundary locale={locale}>
      <Suspense fallback={null}>
        {showOnboarding && (
          <SkillTierModal
            open={showOnboarding}
            locale={locale}
            currentTier={skillTier}
            onSelect={selectSkillTier}
          />
        )}

        {saveModalOpen && (
          <SaveProjectsModal
            open={saveModalOpen}
            locale={locale}
            projects={savedProjects}
            activeProjectId={activeProjectId}
            defaultTitle={
              locale === 'en'
                ? EXERCISES.find((ex) => ex.id === activeExercise)?.titleEn ?? 'My Circuit'
                : EXERCISES.find((ex) => ex.id === activeExercise)?.titleId ?? 'Rangkaian Saya'
            }
            currentWireCount={wires.length}
            currentComponentCount={activeComponents.length}
            onSaveNew={handleSaveNewProject}
            onUpdateActive={handleUpdateActiveProject}
            onLoad={handleLoadSavedProject}
            onRename={handleRenameSavedProject}
            onDelete={handleDeleteSavedProject}
            onClose={() => setSaveModalOpen(false)}
          />
        )}

        {reportPreviewOpen && (
          <LabReportPreviewModal
            open={reportPreviewOpen}
            locale={locale}
            exerciseId={activeExercise}
            regionalStandard={regionalStandard}
            components={activeComponents}
            wires={wires}
            sim={sim}
            mentorReport={mentorReport}
            completedCount={completedExercises.length}
            onPrint={() => {
              setReportPreviewOpen(false)
              window.setTimeout(() => window.print(), 120)
            }}
            onClose={() => setReportPreviewOpen(false)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            onOpenAgenticWeb={() => setAgenticWebOpen(true)}
            onOpenSaveModal={() => setSaveModalOpen(true)}
            onExportJson={handleExportLoadout}
            onImportJson={() => fileInputRef.current?.click()}
            savedProjectsCount={savedProjects.length}
          />
        )}
      </Suspense>
      </ChunkErrorBoundary>

      <LabReportPrint
        locale={locale}
        exerciseId={activeExercise}
        regionalStandard={regionalStandard}
        components={activeComponents}
        wires={wires}
        sim={sim}
        mentorReport={mentorReport}
        completedCount={completedExercises.length}
        examPassedSeconds={examPassedSeconds}
      />

      {/* Native-App Mobile Bottom Tab Navigation (visible <= 768px) */}
      <nav className="mobile-tab-bar" aria-label="Mobile workspace views">
        <button
          id="mobile-tab-board"
          type="button"
          className="mobile-tab-item"
          aria-current={mobileView === 'board' ? 'page' : undefined}
          onClick={() => setMobileView('board')}
        >
          <Cpu size={18} />
          <span>{locale === 'en' ? 'Board' : 'Papan'}</span>
        </button>
        <button
          id="mobile-tab-mentor"
          type="button"
          className="mobile-tab-item"
          aria-current={mobileView === 'mentor' ? 'page' : undefined}
          onClick={() => setMobileView('mentor')}
        >
          <span className="mobile-tab-icon-wrap">
            <Bot size={18} />
            {sim.violations.length > 0 && (
              <span className="mobile-fault-dot" aria-hidden="true" />
            )}
          </span>
          <span>{locale === 'en' ? 'AI Mentor' : 'Mentor AI'}</span>
        </button>
        <button
          id="mobile-tab-tools"
          type="button"
          className="mobile-tab-item"
          aria-current={mobileView === 'tools' ? 'page' : undefined}
          onClick={() => setMobileView('tools')}
        >
          <SlidersHorizontal size={18} />
          <span>{locale === 'en' ? 'Tools & Wire' : 'Alat & Kabel'}</span>
        </button>
      </nav>
    </div>
  )
}

export default App
