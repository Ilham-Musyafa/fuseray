import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Download,
  Gauge,
  Globe,
  KeyRound,
  MessageSquare,
  MoreHorizontal,
  Paintbrush,
  Palette,
  Power,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import {
  type ActiveScenarioContext,
  getDiagnosticFocusPins,
  type MentorPipelineResult,
} from '../../agents/mentorPipeline'
import {
  askSocraticMentor,
  type SocraticChatMessage,
  type SocraticToolSuggestion,
} from '../../agents/socraticMentor'
import {
  MARKET_WIRE_COLORS,
  REGIONAL_STANDARDS,
} from '../../data/regionalStandards'
import { EXERCISES, TRANSLATIONS } from '../../i18n/translations'
import { DEFAULT_WIRE_COLORS, useLabStore } from '../../store/useLabStore'
import type {
  BoardComponentDef,
  MentorTabId,
  SimulationResult,
} from '../../types/circuit'
import {
  buildUnifiedIssueCards,
  getContextualMentorChips,
} from './mentorCopy'
import { SocketSeriesCompareSvg } from '../board/SpliceVisualSvg'

interface MentorPanelProps {
  sim: SimulationResult
  components: BoardComponentDef[]
  report: MentorPipelineResult | null
  isRunning: boolean
  onRunAnalysis: () => void
  mobileView?: 'board' | 'mentor' | 'tools'
  activeScenario?: ActiveScenarioContext | null
  isCollapsed?: boolean
  onToggleCollapse?: () => void
  onOpenAgenticWeb?: () => void
  onJumpToBoard?: () => void
}

export function MentorPanel({
  sim,
  components,
  report,
  isRunning,
  onRunAnalysis,
  mobileView = 'board',
  activeScenario = null,
  isCollapsed = false,
  onToggleCollapse,
  onOpenAgenticWeb,
  onJumpToBoard,
}: MentorPanelProps) {
  const {
    locale,
    regionalStandard,
    skillTier,
    activeExercise,
    activeMentorTab,
    highlightedPins,
    selectedWireType,
    wireColorOverrides,
    wireRoutingStyle,
    wires,
    mcbClosed,
    switchStates,
    selectedComponentId,
    paintMode,
    testpenMode,
    multimeterMode,
    editLayoutMode,
    guidedMode,
    setActiveMentorTab,
    setHighlightedPins,
    setActiveExercise,
    setWireColor,
    resetWireColors,
    setWireRoutingStyle,
    togglePaintMode,
    toggleTestpenMode,
    toggleMultimeterMode,
    toggleEditLayoutMode,
    toggleGuidedMode,
    toggleMcb,
  } = useLabStore()

  const [chatMessages, setChatMessages] = useState<SocraticChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [devMenuOpen, setDevMenuOpen] = useState(false)
  const [showTechDetail, setShowTechDetail] = useState(false)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [oawKeyInput, setOawKeyInput] = useState('')
  const [oawKeyReady, setOawKeyReady] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      const k = window.sessionStorage.getItem('nsweb-byok-tab-key') || ''
      return Boolean(k && k !== 'demo')
    } catch {
      return false
    }
  })
  const [oawKeySaving, setOawKeySaving] = useState(false)
  const [wireStudioOverride, setWireStudioOverride] = useState<{
    tab: MentorTabId
    open: boolean
  } | null>(null)
  const [activeIssueId, setActiveIssueId] = useState<string | null>(null)
  const [openStepsCardId, setOpenStepsCardId] = useState<string | null>(null)
  const [openPuilCardId, setOpenPuilCardId] = useState<string | null>(null)
  const [showKeyPopover, setShowKeyPopover] = useState(false)
  const [peakTracker, setPeakTracker] = useState<{
    exercise: string
    peak: number
  }>({ exercise: activeExercise, peak: 0 })
  const [mobileSheetSnap, setMobileSheetSnap] = useState<'mini' | 'half' | 'full'>('half')
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onOawReady = (e: Event) => {
      const detail = (e as CustomEvent<{ hasKey?: boolean }>).detail
      if (detail?.hasKey) setOawKeyReady(true)
    }
    window.addEventListener('fuseray-oaw-ready', onOawReady)
    return () => window.removeEventListener('fuseray-oaw-ready', onOawReady)
  }, [])

  const applyOawApiKey = async () => {
    const key = oawKeyInput.trim()
    if (!key) return
    setOawKeySaving(true)
    try {
      let router = ''
      if (key.startsWith('sk-or-')) router = 'https://openrouter.ai/api/v1'
      else if (key.startsWith('otk_eu_')) router = 'https://eu.api.otari.ai/api/v1'
      else if (key.startsWith('otk_')) router = 'https://api.otari.ai/api/v1'
      else if (key.startsWith('sk-ant-')) router = 'https://api.anthropic.com/v1'
      else if (key.startsWith('AIza')) router = 'https://generativelanguage.googleapis.com/v1beta/openai'
      else if (key.startsWith('sk-')) router = 'https://api.openai.com/v1'

      try {
        window.sessionStorage.setItem('nsweb-byok-tab-key', key)
        if (router) window.sessionStorage.setItem('nsweb-byok-router', router)
      } catch {
        // ignore sessionStorage restrictions
      }

      const nsKeyEl = document.getElementById('ns-key') as HTMLInputElement | null
      if (nsKeyEl) {
        nsKeyEl.value = key
        nsKeyEl.dispatchEvent(new Event('input', { bubbles: true }))
      }

      const win = window as Window & {
        __nsweb?: {
          engine?: {
            byokKey?: string
            routerOverride?: string
            loadTop?: () => Promise<unknown>
          }
        }
      }
      if (win.__nsweb?.engine) {
        win.__nsweb.engine.byokKey = key
        if (router) win.__nsweb.engine.routerOverride = router
        if (typeof win.__nsweb.engine.loadTop === 'function') {
          await win.__nsweb.engine.loadTop()
        }
      }
      setOawKeyReady(true)
      setOawKeyInput('')
    } finally {
      setOawKeySaving(false)
    }
  }

  const t = TRANSLATIONS[locale]
  const standardSpec = REGIONAL_STANDARDS[regionalStandard]

  const issueCards = buildUnifiedIssueCards(
    sim,
    report?.troubleshooter.steps ?? [],
    components,
    getDiagnosticFocusPins,
    locale,
  )
  const contextualChips = getContextualMentorChips(sim, locale)

  // Render-time derived peak tracker (React Compiler clean, zero cascading effects)
  if (peakTracker.exercise !== activeExercise) {
    setPeakTracker({ exercise: activeExercise, peak: issueCards.length })
    setActiveIssueId(null)
    setOpenPuilCardId(null)
  } else if (issueCards.length > peakTracker.peak) {
    setPeakTracker({ exercise: activeExercise, peak: issueCards.length })
  }
  const peakIssueCount =
    peakTracker.exercise === activeExercise
      ? Math.max(peakTracker.peak, issueCards.length)
      : issueCards.length

  const sendSocraticQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim()
    if (!trimmed || isChatLoading) return

    const userMsg: SocraticChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    }
    const nextHistory = [...chatMessages, userMsg]
    setChatMessages(nextHistory)
    setChatInput('')
    setIsChatLoading(true)

    try {
      const win = window as Window & {
        __nsweb?: {
          engine?: {
            byokKey?: string
            streamTurn?: (
              text: string,
            ) => AsyncIterable<{ type?: string; result?: { text?: string } }>
          }
        }
      }
      const oawEngine = win.__nsweb?.engine
      const hasLiveOawKey = Boolean(
        oawEngine?.byokKey &&
          oawEngine.byokKey !== 'demo' &&
          typeof oawEngine.streamTurn === 'function',
      )

      if (hasLiveOawKey && oawEngine?.streamTurn) {
        let finalAnswer = ''
        try {
          for await (const ev of oawEngine.streamTurn(trimmed)) {
            if (ev.type === 'turn.completed' && ev.result?.text) {
              finalAnswer = ev.result.text
            }
          }
        } catch (err) {
          finalAnswer =
            err instanceof Error
              ? err.message
              : locale === 'en'
                ? 'Open Agentic Web model call failed. Check your API key or model.'
                : 'Panggilan model Open Agentic Web gagal. Periksa kunci API atau model Anda.'
        }

        const aiMsg: SocraticChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text:
            finalAnswer ||
            (locale === 'en'
              ? '3-Agent network completed the turn.'
              : 'Jaringan 3-Agent menyelesaikan permintaan.'),
          focusPins: [],
          provider: 'open-agentic-web',
          timestamp: new Date().toISOString(),
        }
        setChatMessages((prev) => [...prev, aiMsg])
        window.setTimeout(() => {
          chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }, 40)
        return
      }

      const reply = await askSocraticMentor({
        question: trimmed,
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        exerciseId: activeExercise,
        locale,
        skillTier,
        supplyVoltage: standardSpec.voltage,
        regionalLabel: standardSpec.shortLabel,
        components,
        wires,
        mcbClosed,
        switchStates,
        sim,
        selectedComponentId,
        activeScenario,
        useLiveApi: true,
      })

      const aiMsg: SocraticChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: reply.answer,
        socraticQuestion: reply.socraticQuestion,
        focusPins: reply.focusPins,
        suggestedTool: reply.suggestedTool,
        referencedRule: reply.referencedRule,
        provider: reply.provider,
        timestamp: new Date().toISOString(),
      }
      setChatMessages((prev) => [...prev, aiMsg])
      if (reply.focusPins.length > 0) {
        setHighlightedPins(reply.focusPins)
      }
      window.setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 40)
    } finally {
      setIsChatLoading(false)
    }
  }

  const triggerSuggestedTool = (tool: SocraticToolSuggestion) => {
    if (tool === 'testpen' && !testpenMode) toggleTestpenMode()
    if (tool === 'avo' && !multimeterMode) toggleMultimeterMode()
    if (tool === 'guide' && !guidedMode) toggleGuidedMode()
    if (tool === 'mcb') toggleMcb()
  }

  const getSuggestedToolLabel = (tool: SocraticToolSuggestion) => {
    if (tool === 'testpen') return locale === 'en' ? 'Open Testpen' : 'Aktifkan Tespen'
    if (tool === 'avo') return locale === 'en' ? 'Open Multimeter' : 'Buka Multimeter'
    if (tool === 'guide') return locale === 'en' ? 'Start Step Guide' : 'Nyalakan Panduan'
    return locale === 'en' ? 'Toggle Main MCB' : 'Ubah Saklar MCB'
  }

  const toggleFocusPins = (pins: string[]) => {
    if (pins.length === 0) return
    const alreadyFocused = pins.every((p) => highlightedPins.includes(p))
    setHighlightedPins(alreadyFocused ? [] : pins)
  }

  // Unified 2-tab architecture: Masalah (inspector/troubleshooter) | Percakapan (coach)
  const effectiveTab: 'issues' | 'chat' | 'trace' =
    activeMentorTab === 'trace'
      ? 'trace'
      : activeMentorTab === 'coach'
        ? 'chat'
        : 'issues'

  const score = report?.inspector.complianceScore ?? 0
  const statusTone: 'amber' | 'blue' | 'green' =
    score < 50 ? 'amber' : score < 90 ? 'blue' : 'green'

  const statusPillText =
    statusTone === 'amber'
      ? locale === 'en'
        ? `Score ${score} · Needs fix`
        : `Skor ${score} · Perlu diperbaiki`
      : statusTone === 'blue'
        ? locale === 'en'
          ? `Score ${score} · Almost there`
          : `Skor ${score} · Hampir benar`
        : locale === 'en'
          ? `Score ${score} · Safe`
          : `Skor ${score} · Aman`

  const totalTracked = Math.max(peakIssueCount, issueCards.length)
  const fixedCount = Math.max(0, totalTracked - issueCards.length)
  const progressPct =
    totalTracked > 0
      ? Math.round((fixedCount / totalTracked) * 100)
      : score >= 90
        ? 100
        : 0

  const isAllSafe =
    Boolean(report) &&
    score >= 90 &&
    sim.violations.length === 0 &&
    wires.length > 0

  const troubleshooterBadge =
    report?.troubleshooter.provider === 'adaption-api'
      ? { label: 'Adaption Live', isLive: true }
      : report?.troubleshooter.provider === 'gemini-live'
        ? { label: 'Gemini Live', isLive: true }
        : {
            label: locale === 'en' ? 'Local Solver' : 'Analisis Lokal',
            isLive: false,
          }

  const effectiveWireStudioOpen =
    mobileView === 'tools'
      ? true
      : wireStudioOverride && wireStudioOverride.tab === activeMentorTab
        ? wireStudioOverride.open
        : false

  const cycleMobileSheet = () => {
    setMobileSheetSnap((prev) =>
      prev === 'mini' ? 'half' : prev === 'half' ? 'full' : 'mini',
    )
  }

  return (
    <aside
      className="floating-mentor mentor-editorial"
      data-mobile-view={mobileView}
      data-collapsed={isCollapsed ? 'true' : 'false'}
      data-sheet-snap={mobileSheetSnap}
      aria-label={t.mentorHeading}
    >
      <div className="mentor-core-wrap">
        {/* Mobile 3-Position Bottom Sheet Handle (<768px) */}
        <button
          type="button"
          className="mentor-sheet-handle"
          onClick={cycleMobileSheet}
          aria-label={
            locale === 'en' ? 'Resize Mentor AI panel' : 'Ubah tinggi panel Mentor AI'
          }
        >
          <span className="mentor-sheet-pill" aria-hidden="true" />
        </button>

        {/* Style A Borderless Editorial Header (Single Compact Row) */}
        <div className="mentor-header-block mentor-editorial-header">
          <div className="mentor-head">
            <h2 className="mentor-title">
              <Sparkles
                size={16}
                color="var(--accent-primary)"
                aria-hidden="true"
              />
              <span>Mentor AI</span>
            </h2>
            <div className="mentor-head-actions">
              {report && (
                <span
                  className={`mentor-score-chip tone-${statusTone}`}
                  aria-live="polite"
                  title={statusPillText}
                >
                  {statusTone === 'green' ? (
                    <Check size={11} strokeWidth={2.7} aria-hidden="true" />
                  ) : (
                    <span className="mentor-status-dot" aria-hidden="true" />
                  )}
                  <span>{score}</span>
                </span>
              )}
              <div className="mentor-more-wrap">
                <button
                  id="btn-mentor-more"
                  type="button"
                  className="mentor-icon-btn mentor-header-icon-btn"
                  aria-haspopup="menu"
                  aria-expanded={devMenuOpen}
                  onClick={() => setDevMenuOpen((v) => !v)}
                  title={locale === 'en' ? 'More options' : 'Opsi lainnya'}
                  aria-label={locale === 'en' ? 'More options' : 'Opsi lainnya'}
                >
                  <MoreHorizontal size={16} />
                </button>
                {devMenuOpen && (
                  <div
                    className="mentor-more-popover"
                    role="menu"
                    onMouseLeave={() => setDevMenuOpen(false)}
                  >
                    <button
                      id="btn-run-3agent"
                      type="button"
                      role="menuitem"
                      className="dock-menu-item"
                      disabled={isRunning}
                      onClick={() => {
                        setDevMenuOpen(false)
                        onRunAnalysis()
                      }}
                    >
                      <Sparkles size={13} color="var(--accent-primary)" />
                      <span>
                        {isRunning
                          ? '...'
                          : locale === 'en'
                            ? 'Re-check Circuit'
                            : 'Cek Ulang Rangkaian'}
                      </span>
                    </button>
                    <button
                      id="btn-toggle-tech-detail"
                      type="button"
                      role="menuitem"
                      className="dock-menu-item"
                      onClick={() => {
                        setDevMenuOpen(false)
                        setShowTechDetail((v) => !v)
                        if (effectiveTab !== 'issues') {
                          setActiveMentorTab('inspector')
                        }
                      }}
                    >
                      <Wrench size={13} />
                      <span>
                        {showTechDetail
                          ? locale === 'en'
                            ? 'Hide Technical Detail'
                            : 'Sembunyikan Detail Teknis'
                          : locale === 'en'
                            ? 'Technical Detail'
                            : 'Detail Teknis'}
                      </span>
                    </button>
                    <button
                      id="mentor-tab-trace"
                      type="button"
                      role="menuitem"
                      className="dock-menu-item"
                      onClick={() => {
                        setDevMenuOpen(false)
                        setActiveMentorTab(
                          activeMentorTab === 'trace' ? 'inspector' : 'trace',
                        )
                      }}
                    >
                      <Activity size={13} />
                      <span>
                        {locale === 'en'
                          ? 'Developer Trace (3-Agent)'
                          : 'Trace Pengembang (3-Agent)'}
                      </span>
                    </button>
                    {onOpenAgenticWeb && (
                      <button
                        id="btn-agentic-web"
                        type="button"
                        role="menuitem"
                        className="dock-menu-item"
                        onClick={() => {
                          setDevMenuOpen(false)
                          onOpenAgenticWeb()
                        }}
                      >
                        <Globe size={13} color="var(--accent-primary)" />
                        <span>
                          {locale === 'en'
                            ? '3-Agent Network (Agentic Web)'
                            : 'Jaringan 3-Agent (Agentic Web)'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              {onToggleCollapse && (
                <button
                  id="btn-collapse-mentor"
                  type="button"
                  className="mentor-icon-btn mentor-header-icon-btn mentor-collapse-desktop"
                  onClick={onToggleCollapse}
                  title={locale === 'en' ? 'Close Mentor' : 'Tutup Mentor'}
                  aria-label={locale === 'en' ? 'Close Mentor' : 'Tutup Mentor'}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Style A: Soft Segmented Pill Switch + Hairline Progress */}
        <div className="mentor-seg-wrap">
          <div
            className="mentor-seg-tabs"
            role="tablist"
            aria-label={t.mentorHeading}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault()
                setActiveMentorTab(effectiveTab === 'issues' ? 'coach' : 'inspector')
              }
            }}
          >
            <button
              id="mentor-tab-inspector"
              type="button"
              role="tab"
              className="mentor-seg-tab"
              aria-selected={effectiveTab === 'issues'}
              onClick={() => setActiveMentorTab('inspector')}
            >
              <span>{locale === 'en' ? 'Issues' : 'Masalah'}</span>
              {issueCards.length > 0 && (
                <span className="mentor-seg-count">{issueCards.length}</span>
              )}
            </button>
            <button
              id="mentor-tab-coach"
              type="button"
              role="tab"
              className="mentor-seg-tab"
              aria-selected={effectiveTab === 'chat'}
              onClick={() => setActiveMentorTab('coach')}
            >
              <span>{locale === 'en' ? 'Chat' : 'Percakapan'}</span>
              {chatMessages.length > 0 && (
                <span className="mentor-chat-dot" aria-hidden="true" />
              )}
            </button>
          </div>
          {report && totalTracked > 0 && !isAllSafe && (
            <div
              className="mentor-hairline-progress"
              title={
                locale === 'en'
                  ? `${fixedCount} of ${totalTracked} issues fixed`
                  : `${fixedCount} dari ${totalTracked} masalah diperbaiki`
              }
              aria-hidden="true"
            >
              <div
                className="mentor-hairline-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>

        {/* TAB 1: MASALAH (Unified Problem + Fix Cards) */}
        {effectiveTab === 'issues' && (
          <div className="agent-stack mentor-issues-stack" role="tabpanel">
            {activeScenario && (
              <div
                className={`mentor-scenario-card ${activeScenario.passed ? 'mentor-scenario-passed' : ''}`}
              >
                <div className="mentor-scenario-head">
                  <span className="mentor-scenario-title">
                    {activeScenario.passed ? (
                      <CheckCircle2 size={14} color="var(--status-safe)" />
                    ) : (
                      <Target size={14} color="var(--accent-primary)" />
                    )}
                    <span>
                      {locale === 'en'
                        ? `Exercise #${activeScenario.number}: ${activeScenario.titleEn}`
                        : `Soal #${activeScenario.number}: ${activeScenario.titleId}`}
                    </span>
                  </span>
                  <span className="mentor-scenario-pill">
                    {activeScenario.passedCount}/{activeScenario.totalCount}
                  </span>
                </div>
                {!activeScenario.passed &&
                  activeScenario.remainingChecksId.length > 0 && (
                    <p className="mentor-scenario-next">
                      {locale === 'en'
                        ? `Next: ${activeScenario.remainingChecksEn[0]}`
                        : `Berikutnya: ${activeScenario.remainingChecksId[0]}`}
                    </p>
                  )}
                {!activeScenario.passed && (
                  <button
                    type="button"
                    className="mentor-btn-outline mentor-btn-sm"
                    onClick={() => {
                      setActiveMentorTab('coach')
                      void sendSocraticQuestion(
                        locale === 'en'
                          ? `Guide me on the next requirement for Exercise #${activeScenario.number} (${activeScenario.titleEn}).`
                          : `Bimbing saya menyelesaikan syarat berikutnya pada Soal #${activeScenario.number} (${activeScenario.titleId}).`,
                      )
                    }}
                  >
                    <MessageSquare size={12} />
                    <span>
                      {locale === 'en'
                        ? 'Ask about this exercise'
                        : 'Tanya soal ini'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Optional Technical Detail (tucked under ⋯ menu so Analisis Lokal never clutters main UI) */}
            {showTechDetail && report && (
              <div className="mentor-tech-drawer">
                <div className="mentor-tech-head">
                  <span>
                    {locale === 'en' ? 'Why did this happen?' : 'Kenapa ini terjadi?'}
                  </span>
                  <span
                    className={
                      troubleshooterBadge.isLive
                        ? 'provider-badge provider-badge-live'
                        : 'provider-badge'
                    }
                  >
                    {troubleshooterBadge.label}
                  </span>
                </div>
                <p className="mentor-tech-body">
                  {locale === 'en'
                    ? report.troubleshooter.rootCauseEn
                    : report.troubleshooter.rootCauseId}
                </p>
              </div>
            )}

            {/* Loading Skeleton State */}
            {isRunning && (
              <div className="mentor-skeleton-stack" aria-busy="true">
                <div className="mentor-skeleton-card" />
                <div className="mentor-skeleton-card" />
                <div className="mentor-skeleton-card" />
              </div>
            )}

            {/* All Safe Success Card */}
            {!isRunning && isAllSafe && (
              <div className="mentor-success-card" role="status">
                <div className="mentor-success-title">
                  <CheckCircle2 size={18} color="#16A34A" aria-hidden="true" />
                  <span>
                    {locale === 'en'
                      ? `Circuit safe! Score ${score}`
                      : `Rangkaian aman! Skor ${score}`}
                  </span>
                </div>
                <p className="mentor-success-desc">
                  {locale === 'en'
                    ? 'All Phase, Neutral, and Ground connections meet electrical safety standards.'
                    : 'Semua jalur Kabel Fasa, Netral, dan Arde sudah sesuai standar keselamatan.'}
                </p>
                {report?.coach.nextExerciseId && (
                  <button
                    type="button"
                    className="mentor-btn-primary"
                    onClick={() => {
                      const nextId = report.coach.nextExerciseId!
                      const meta = EXERCISES.find((ex) => ex.id === nextId)
                      setActiveExercise(nextId, meta?.moduleId ?? 'lighting')
                    }}
                  >
                    <span>
                      {locale === 'en'
                        ? 'Try next challenge'
                        : 'Coba tantangan berikutnya'}
                    </span>
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
            )}

            {/* Empty Board / Ready to Wire State */}
            {!isRunning && !isAllSafe && issueCards.length === 0 && (
              <div className="mentor-empty-state">
                <p className="mentor-empty-title">
                  {wires.length === 0
                    ? locale === 'en'
                      ? 'Start by connecting wires from the MCB'
                      : 'Mulai dengan menyambungkan kabel dari MCB'
                    : locale === 'en'
                      ? 'Press Start Simulation to check your circuit'
                      : 'Tekan Mulai Simulasi untuk mengecek rangkaianmu'}
                </p>
                <p className="mentor-empty-sub">
                  {locale === 'en'
                    ? 'Any wiring mistakes and step-by-step fixes will appear right here.'
                    : 'Setiap kesalahan jalur kabel beserta langkah perbaikannya akan muncul di sini.'}
                </p>
              </div>
            )}

            {/* Style A Borderless Editorial Issue List (Active focus issue + 1-line hairline rows) */}
            {!isRunning &&
              issueCards.map((card, idx) => {
                const defaultOpenId = issueCards[0]?.id ?? null
                const isOpen =
                  activeIssueId === null
                    ? idx === 0 && card.id === defaultOpenId
                    : activeIssueId === card.id
                const isFocused =
                  card.focusPins.length > 0 &&
                  card.focusPins.every((p) => highlightedPins.includes(p))
                const isStepsOpen = openStepsCardId === card.id
                const isPuilOpen = openPuilCardId === card.id
                const panelId = `mentor-card-body-${idx}`

                if (!isOpen) {
                  return (
                    <article
                      key={card.id}
                      className="mentor-editorial-row"
                    >
                      <button
                        type="button"
                        className="mentor-editorial-row-btn"
                        aria-expanded={false}
                        aria-controls={panelId}
                        onClick={() => setActiveIssueId(card.id)}
                      >
                        <span
                          className={`mentor-sev-dot dot-${card.severity}`}
                          aria-hidden="true"
                        />
                        <span className="mentor-editorial-row-title">
                          {card.title}
                        </span>
                        <ChevronRight
                          size={15}
                          className="mentor-editorial-row-chevron"
                          aria-hidden="true"
                        />
                      </button>
                    </article>
                  )
                }

                return (
                  <article
                    key={card.id}
                    className="mentor-editorial-active"
                  >
                    <div className="mentor-editorial-meta-row">
                      <span className={`mentor-sev-pill sev-${card.severity}`}>
                        {card.severityLabel}
                      </span>
                      <button
                        type="button"
                        className="mentor-puil-inline-btn"
                        aria-expanded={isPuilOpen}
                        onClick={() =>
                          setOpenPuilCardId(isPuilOpen ? null : card.id)
                        }
                      >
                        <span>
                          {locale === 'en' ? 'PUIL / IEC' : 'Aturan PUIL'}
                        </span>
                        <ChevronRight
                          size={11}
                          className={isPuilOpen ? 'is-rotated-90' : ''}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="mentor-editorial-title-btn"
                      aria-expanded={true}
                      aria-controls={panelId}
                      onClick={() => setActiveIssueId('__none__')}
                    >
                      <span className="mentor-editorial-heading">
                        {card.title}
                      </span>
                    </button>

                    <div id={panelId} className="mentor-editorial-body">
                      <p className="mentor-editorial-summary">
                        {card.whyDetail}
                      </p>

                      {isPuilOpen && (
                        <p className="mentor-puil-note">{card.puilRule}</p>
                      )}

                      {card.id === 'SOCKET_SWITCHED_SERIES' && (
                        <div className="mentor-socket-compare-wrap">
                          <SocketSeriesCompareSvg locale={locale} />
                        </div>
                      )}

                      {card.steps.length > 0 && (
                        <div className="mentor-editorial-steps-wrap">
                          <button
                            type="button"
                            className={`mentor-steps-pill-toggle ${isStepsOpen ? 'is-open' : ''}`}
                            aria-expanded={isStepsOpen}
                            onClick={() =>
                              setOpenStepsCardId(isStepsOpen ? null : card.id)
                            }
                          >
                            <span>
                              {locale === 'en'
                                ? `How to fix (${card.steps.length} ${card.steps.length === 1 ? 'step' : 'steps'})`
                                : `Cara memperbaiki (${card.steps.length} langkah)`}
                            </span>
                            <ChevronDown
                              size={15}
                              className={`mentor-accordion-chevron ${isStepsOpen ? 'is-rotated' : ''}`}
                              aria-hidden="true"
                            />
                          </button>

                          {isStepsOpen && (
                            <ol className="mentor-editorial-steps-list">
                              {card.steps.map((step, sIdx) => (
                                <li
                                  key={`${card.id}-step-${sIdx}`}
                                  className="mentor-step-item"
                                  onMouseEnter={() => {
                                    if (step.focusPins.length > 0) {
                                      setHighlightedPins(step.focusPins)
                                    }
                                  }}
                                >
                                  <span className="mentor-step-index">
                                    {sIdx + 1}.
                                  </span>
                                  <span>{step.text}</span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      )}

                      <div className="mentor-editorial-actions">
                        {card.focusPins.length > 0 && (
                          <button
                            id={
                              card.id === 'SOCKET_SWITCHED_SERIES'
                                ? 'btn-mentor-show-branch-point'
                                : undefined
                            }
                            type="button"
                            className={`mentor-pill-primary ${isFocused ? 'is-focused' : ''}`}
                            onClick={() => {
                              toggleFocusPins(card.focusPins)
                              if (mobileView === 'mentor' && onJumpToBoard) {
                                onJumpToBoard()
                              }
                            }}
                          >
                            <Crosshair size={13} aria-hidden="true" />
                            <span>
                              {card.id === 'SOCKET_SWITCHED_SERIES'
                                ? locale === 'en'
                                  ? 'Show branch point'
                                  : 'Titik cabang'
                                : locale === 'en'
                                  ? 'Show on board'
                                  : 'Lihat di papan'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="mentor-pill-ghost"
                          disabled={isRunning}
                          onClick={onRunAnalysis}
                        >
                          <span>
                            {locale === 'en' ? 'Re-check' : 'Cek ulang'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
          </div>
        )}

        {/* TAB 2: PERCAKAPAN (Clean Chat History — uses single sticky bottom composer) */}
        {effectiveTab === 'chat' && (
          <div className="agent-stack agent-stack-chat" role="tabpanel">
            <div className="mentor-chat-header-row">
              <span className="mentor-chat-caption">
                {locale === 'en'
                  ? 'Circuit-aware Q&A'
                  : 'Tanya jawab seputar rangkaianmu'}
              </span>
              {chatMessages.length > 0 && (
                <button
                  id="btn-clear-socratic-chat"
                  type="button"
                  className="socratic-clear-btn"
                  onClick={() => setChatMessages([])}
                  title={locale === 'en' ? 'Clear chat' : 'Hapus percakapan'}
                >
                  <Trash2 size={12} />
                  <span>{locale === 'en' ? 'Clear' : 'Hapus'}</span>
                </button>
              )}
            </div>

            <div id="socratic-chat-messages" className="socratic-thread">
              {chatMessages.length === 0 ? (
                <div className="mentor-empty-state">
                  <p className="mentor-empty-title">
                    {locale === 'en'
                      ? 'Ask anything about your circuit'
                      : 'Ada yang bikin bingung soal rangkaian ini?'}
                  </p>
                  <p className="mentor-empty-sub">
                    {locale === 'en'
                      ? 'Pick a quick question below or type your own. I read your live wires and highlight pins automatically.'
                      : 'Pilih pertanyaan cepat di bawah atau ketik langsung. Saya membaca kabel di papan dan bisa langsung menyorot pinnya.'}
                  </p>
                </div>
              ) : (
                chatMessages.map((msg) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="socratic-msg-user">
                      {msg.text}
                    </div>
                  ) : (
                    <div key={msg.id} className="socratic-msg-ai">
                      <p className="socratic-answer-text">{msg.text}</p>
                      {msg.socraticQuestion && (
                        <div className="socratic-question-box">
                          <span>{msg.socraticQuestion}</span>
                        </div>
                      )}
                      {((msg.focusPins && msg.focusPins.length > 0) ||
                        msg.suggestedTool) && (
                        <div className="socratic-actions-row">
                          {msg.focusPins && msg.focusPins.length > 0 && (
                            <button
                              type="button"
                              className="mentor-btn-outline mentor-btn-sm"
                              onClick={() => toggleFocusPins(msg.focusPins!)}
                            >
                              <Crosshair size={12} />
                              <span>
                                {locale === 'en'
                                  ? 'Show on board'
                                  : 'Tunjukkan di papan'}
                              </span>
                            </button>
                          )}
                          {msg.suggestedTool && (
                            <button
                              type="button"
                              className="mentor-btn-outline mentor-btn-sm"
                              onClick={() =>
                                triggerSuggestedTool(msg.suggestedTool!)
                              }
                            >
                              {msg.suggestedTool === 'testpen' && (
                                <Zap size={12} />
                              )}
                              {msg.suggestedTool === 'avo' && (
                                <Gauge size={12} />
                              )}
                              {msg.suggestedTool === 'guide' && (
                                <Compass size={12} />
                              )}
                              {msg.suggestedTool === 'mcb' && (
                                <Power size={12} />
                              )}
                              <span>
                                {getSuggestedToolLabel(msg.suggestedTool)}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ),
                )
              )}
              {isChatLoading && (
                <div className="socratic-typing">
                  {locale === 'en'
                    ? 'Checking your live circuit...'
                    : 'Sedang memeriksa rangkaianmu...'}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>
        )}

        {/* SECONDARY TECHNICAL AUDIT VIEW: 3-AGENT TRACE & TELEMETRY INSPECTOR */}
        {activeMentorTab === 'trace' && report && (
          <div className="agent-stack" role="tabpanel">
            <div className="trace-box">
              <div className="trace-header trace-header-spread">
                <span className="trace-header-title">
                  <Activity size={14} />
                  <span>
                    {locale === 'en' ? '3-AGENT TELEMETRY' : 'TELEMETRI 3-AGENT'} ·{' '}
                    {report.totalDurationMs}ms
                  </span>
                </span>
                <button
                  id="btn-export-agent-trace"
                  type="button"
                  className="trace-export-btn"
                  onClick={() => {
                    const telemetry = {
                      schemaVersion: 'fuseray-agent-trace/v1',
                      exportedAt: new Date().toISOString(),
                      exerciseId: activeExercise,
                      totalDurationMs: report.totalDurationMs,
                      complianceScore: report.inspector.complianceScore,
                      riskLevel: report.inspector.riskLevel,
                      circuitMetrics: {
                        wireCount: wires.length,
                        loadWatts: sim.loadWatts,
                        loadAmps: Number(sim.loadAmps.toFixed(2)),
                        shortCircuit: sim.shortCircuit,
                        mcbTripped: sim.mcbTripped,
                        violations: sim.violations.map((v) => v.code),
                      },
                      pipeline: report.trace,
                    }
                    const blob = new Blob([JSON.stringify(telemetry, null, 2)], {
                      type: 'application/json',
                    })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `fuseray-agent-trace-${activeExercise}.json`
                    a.click()
                    URL.revokeObjectURL(url)
                  }}
                  title={
                    locale === 'en'
                      ? 'Export 3-Agent Trace Telemetry as JSON'
                      : 'Ekspor Telemetri Trace 3-Agent sebagai JSON'
                  }
                >
                  <Download size={12} />
                  <span>JSON</span>
                </button>
              </div>

              {/* Visual 3-Stage Pipeline Flow */}
              <div className="trace-pipeline-strip" aria-label="3-Agent orchestration pipeline">
                {report.trace.map((step, idx) => (
                  <div key={step.step} className="trace-pipeline-node-wrap">
                    <div className={`trace-pipeline-node trace-node-${step.status}`}>
                      <span className="trace-node-num">A{step.step}</span>
                      <span className="trace-node-ms">{step.durationMs}ms</span>
                    </div>
                    {idx < report.trace.length - 1 && (
                      <ChevronRight size={12} className="trace-pipeline-arrow" />
                    )}
                  </div>
                ))}
              </div>

              {/* Telemetry Summary Strip */}
              <div className="trace-metrics-row">
                <span className="trace-metric-chip">
                  {locale === 'en' ? 'Score' : 'Skor'}:{' '}
                  <strong>{report.inspector.complianceScore}/100</strong>
                </span>
                <span className="trace-metric-chip">
                  {locale === 'en' ? 'Load' : 'Beban'}:{' '}
                  <strong>{sim.loadWatts}W ({sim.loadAmps.toFixed(2)}A)</strong>
                </span>
                <span className="trace-metric-chip">
                  {locale === 'en' ? 'Wires' : 'Kabel'}:{' '}
                  <strong>{wires.length}</strong>
                </span>
              </div>

              <div className="trace-timeline">
                {report.trace.map((step) => {
                  const totalMs = Math.max(report.totalDurationMs, 1)
                  const barPct = Math.max(
                    8,
                    Math.min(100, Math.round((step.durationMs / totalMs) * 100)),
                  )
                  const localizedAgentName =
                    locale === 'en'
                      ? step.agentName
                      : step.step === 1
                        ? 'Inspektor Keamanan & Jalur'
                        : step.step === 2
                          ? 'Diagnosa Gangguan'
                          : 'Pelatih Praktikum'
                  return (
                    <div key={step.step} className="trace-row">
                      <div className="trace-row-head">
                        <strong>
                          {step.step}. {localizedAgentName}
                        </strong>
                        <span className={`trace-dot trace-${step.status}`}>
                          {step.durationMs}ms
                        </span>
                      </div>
                      <div className="trace-bar-track" aria-hidden="true">
                        <div
                          className={`trace-bar-fill trace-bar-${step.status}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <div className="trace-meta">{step.provider}</div>
                      <div className="trace-io">IN: {step.inputSummary}</div>
                      <div className="trace-io">OUT: {step.outputSummary}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Tools Tab Quick Instruments & Tips (eliminates 60% empty void on 390x844) */}
      {mobileView === 'tools' && (
        <div className="mobile-tools-quick-card">
          <div className="mobile-tools-quick-title">
            {locale === 'en' ? 'Quick Electrical Tools' : 'Alat Ukur & Papan Cepat'}
          </div>
          <div className="mobile-tools-quick-grid">
            <button
              type="button"
              className={`mobile-tool-tile ${testpenMode ? 'mobile-tool-tile-active' : ''}`}
              onClick={toggleTestpenMode}
            >
              <Zap size={16} />
              <strong>{locale === 'en' ? 'Testpen' : 'Tespen'}</strong>
              <span>{locale === 'en' ? 'Check live 230V' : 'Cek arus 230V'}</span>
            </button>
            <button
              type="button"
              className={`mobile-tool-tile ${multimeterMode ? 'mobile-tool-tile-active' : ''}`}
              onClick={toggleMultimeterMode}
            >
              <Gauge size={16} />
              <strong>{locale === 'en' ? 'Multimeter' : 'Multimeter (AVO)'}</strong>
              <span>{locale === 'en' ? 'Measure Volts' : 'Ukur tegangan'}</span>
            </button>
            <button
              type="button"
              className={`mobile-tool-tile ${editLayoutMode ? 'mobile-tool-tile-active' : ''}`}
              onClick={toggleEditLayoutMode}
            >
              <Compass size={16} />
              <strong>{locale === 'en' ? 'Move Parts' : 'Geser Alat'}</strong>
              <span>{locale === 'en' ? 'Drag & align' : 'Atur posisi'}</span>
            </button>
            <button
              type="button"
              className={`mobile-tool-tile ${paintMode ? 'mobile-tool-tile-active' : ''}`}
              onClick={togglePaintMode}
            >
              <Paintbrush size={16} />
              <strong>{locale === 'en' ? 'Repaint Wire' : 'Cat Kabel'}</strong>
              <span>{locale === 'en' ? 'Change color' : 'Ganti warna'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Single Sticky Bottom Chat Composer (Always pinned across Masalah & Percakapan) */}
      {mobileView !== 'tools' && (
        <div className="mentor-quick-ask-dock mentor-editorial-composer">
          {effectiveTab === 'chat' && (
            <div className="mentor-quick-ask-chips">
              {contextualChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className="mentor-quick-chip"
                  disabled={isChatLoading}
                  onClick={() => {
                    setActiveMentorTab('coach')
                    void sendSocraticQuestion(chip.question)
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {showKeyPopover && (
            <div className="oaw-key-strip oaw-key-popover">
              <input
                id="oaw-inline-api-key"
                type="password"
                autoComplete="off"
                className="oaw-key-input"
                data-agent-check="key"
                value={oawKeyInput}
                onChange={(e) => setOawKeyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void applyOawApiKey()
                  }
                }}
                placeholder={
                  oawKeyReady
                    ? locale === 'en'
                      ? '3-Agent Key active · paste to change'
                      : 'Kunci 3-Agent aktif · tempel untuk ganti'
                    : locale === 'en'
                      ? 'BYOK / Otari API key…'
                      : 'Kunci API Otari / BYOK…'
                }
                aria-label={
                  locale === 'en'
                    ? 'API key for Open Agentic Web 3-Agent network'
                    : 'Kunci API jaringan 3-Agent Open Agentic Web'
                }
              />
              <button
                id="oaw-inline-api-save"
                type="button"
                className={
                  oawKeyReady
                    ? 'oaw-key-save-btn oaw-key-save-ready'
                    : 'oaw-key-save-btn'
                }
                data-agent-check="key-save"
                disabled={oawKeySaving || !oawKeyInput.trim()}
                onClick={() => void applyOawApiKey()}
              >
                {oawKeyReady
                  ? locale === 'en'
                    ? 'Saved'
                    : 'Aktif'
                  : locale === 'en'
                    ? 'Save'
                    : 'Simpan'}
              </button>
              {onOpenAgenticWeb && (
                <button
                  type="button"
                  className="oaw-otari-launch-btn"
                  onClick={onOpenAgenticWeb}
                  title={
                    locale === 'en'
                      ? 'Open 3-Agent Network & Connect with Mozilla Otari'
                      : 'Buka Jaringan 3-Agent & Hubungkan Mozilla Otari'
                  }
                >
                  <Globe size={12} />
                  <span>Otari</span>
                </button>
              )}
            </div>
          )}

          <form
            className="mentor-capsule-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!chatInput.trim()) return
              setActiveMentorTab('coach')
              void sendSocraticQuestion(chatInput)
            }}
          >
            <button
              id="btn-mentor-key-toggle"
              type="button"
              className={`mentor-capsule-key-btn ${showKeyPopover ? 'is-open' : ''} ${oawKeyReady ? 'is-ready' : ''}`}
              aria-expanded={showKeyPopover}
              onClick={() => setShowKeyPopover((v) => !v)}
              title={
                locale === 'en'
                  ? 'BYOK / Otari 3-Agent API Key'
                  : 'Kunci API BYOK / Otari 3-Agent'
              }
              aria-label={
                locale === 'en'
                  ? 'Toggle BYOK / Otari API key settings'
                  : 'Buka pengaturan kunci API BYOK / Otari'
              }
            >
              <KeyRound size={14} aria-hidden="true" />
              {oawKeyReady && <span className="mentor-key-ready-dot" aria-hidden="true" />}
            </button>
            <input
              id="mentor-quick-ask-input"
              type="text"
              className="mentor-capsule-input"
              data-agent-check="input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                locale === 'en'
                  ? 'Ask Mentor AI…'
                  : 'Tanya Mentor AI…'
              }
              aria-label={
                locale === 'en'
                  ? 'Ask anything about your circuit'
                  : 'Tanya apa saja tentang rangkaian'
              }
              disabled={isChatLoading}
            />
            <button
              type="submit"
              className="mentor-capsule-send"
              data-agent-check="send"
              disabled={isChatLoading || chatInput.trim().length === 0}
              aria-label={locale === 'en' ? 'Send question' : 'Kirim pertanyaan'}
            >
              <ArrowUp size={15} strokeWidth={2.4} />
            </button>
          </form>
        </div>
      )}

      {/* Wire Color Studio inside MentorPanel is Mobile "Tools & Wire" tab ONLY (Desktop uses Dock Popover & Settings) */}
      {mobileView === 'tools' && (
      <details
        className="wire-color-panel wire-color-accordion"
        open={effectiveWireStudioOpen}
        onToggle={(e) => {
          if (mobileView !== 'tools') {
            setWireStudioOverride({
              tab: activeMentorTab,
              open: e.currentTarget.open,
            })
          }
        }}
      >
        <summary className="wire-color-summary">
          <span className="wire-summary-left">
            <Palette
              size={14}
              color="var(--accent-primary)"
              aria-hidden="true"
            />
            <span className="wire-summary-title">
              {locale === 'en'
                ? 'Wire Color Studio'
                : 'Warna Kabel'}
            </span>
          </span>
          <span className="wire-color-head-right">
            <span className="wire-type-chip">
              <span
                className="wire-type-dot"
                style={{
                  backgroundColor: wireColorOverrides[selectedWireType],
                }}
                aria-hidden="true"
              />
              {selectedWireType}
            </span>
          </span>
        </summary>

        <div className="wire-accordion-body">
          <div className="wire-color-row">
            <div
              className="color-picker-group"
              role="group"
              aria-label="Real-world cable color standards"
            >
              {MARKET_WIRE_COLORS.map((sw) => {
                const isActive =
                  wireColorOverrides[selectedWireType].toLowerCase() ===
                  sw.hex.toLowerCase()
                const label =
                  locale === 'en'
                    ? `${sw.nameEn} (${sw.code}) — ${sw.usageEn}`
                    : `${sw.nameId} (${sw.code}) — ${sw.usageId}`
                const style = sw.stripeHex
                  ? {
                      backgroundImage: `repeating-linear-gradient(135deg, ${sw.hex} 0 4px, ${sw.stripeHex} 4px 8px)`,
                    }
                  : { backgroundColor: sw.hex }
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    className="color-dot-btn"
                    aria-label={label}
                    aria-pressed={isActive}
                    title={label}
                    style={style}
                    onClick={() => setWireColor(selectedWireType, sw.hex)}
                  />
                )
              })}
            </div>

            <div className="wire-color-right-tools">
              <label
                className="custom-color-wheel"
                title={
                  locale === 'en'
                    ? 'Pick any custom wire color'
                    : 'Pilih warna kabel bebas'
                }
              >
                <input
                  id="wire-color-input"
                  type="color"
                  value={wireColorOverrides[selectedWireType]}
                  onChange={(e) =>
                    setWireColor(selectedWireType, e.target.value)
                  }
                  aria-label={
                    locale === 'en'
                      ? 'Custom wire color picker'
                      : 'Pemilih warna kabel kustom'
                  }
                />
              </label>

              {wireColorOverrides[selectedWireType] !==
                DEFAULT_WIRE_COLORS[selectedWireType] && (
                <button
                  id="btn-reset-wire-colors"
                  type="button"
                  className="color-reset-btn"
                  onClick={resetWireColors}
                  title={
                    locale === 'en'
                      ? 'Reset to IEC/PUIL standard colors'
                      : 'Kembalikan ke warna standar PUIL'
                  }
                  aria-label="Reset wire colors to PUIL"
                >
                  <RotateCcw size={12} />
                </button>
              )}
            </div>
          </div>

          <p className="wire-market-caption">
            {(() => {
              const matched = MARKET_WIRE_COLORS.find(
                (c) =>
                  c.hex.toLowerCase() ===
                  wireColorOverrides[selectedWireType].toLowerCase(),
              )
              if (matched) {
                return locale === 'en'
                  ? `${matched.nameEn} · ${matched.usageEn}`
                  : `${matched.nameId} — ${matched.usageId}`
              }
              return locale === 'en'
                ? `Custom cable color (${wireColorOverrides[selectedWireType].toUpperCase()})`
                : `Warna kabel kustom (${wireColorOverrides[selectedWireType].toUpperCase()})`
            })()}
          </p>

          <div
            className="route-toggle-row"
            role="group"
            aria-label="Wire routing style"
          >
            <button
              id="btn-route-duct90"
              type="button"
              className="route-toggle-btn"
              aria-pressed={wireRoutingStyle === 'duct90'}
              onClick={() => setWireRoutingStyle('duct90')}
            >
              {locale === 'en' ? '90° Neat Duct' : 'Kabel Rapi Siku (90°)'}
            </button>
            <button
              id="btn-route-curved"
              type="button"
              className="route-toggle-btn"
              aria-pressed={wireRoutingStyle === 'curved'}
              onClick={() => setWireRoutingStyle('curved')}
            >
              {locale === 'en' ? 'Curved Wire' : 'Kabel Lengkung'}
            </button>
          </div>

          <button
            id="btn-paint-mode"
            type="button"
            className="paint-mode-full-btn"
            aria-pressed={paintMode}
            onClick={togglePaintMode}
          >
            <Paintbrush size={13} />
            <span>
              {locale === 'en'
                ? 'Paint Existing Wire Color'
                : 'Cat Warna Kabel Terpasang'}
            </span>
          </button>
        </div>
      </details>
      )}
    </aside>
  )
}
