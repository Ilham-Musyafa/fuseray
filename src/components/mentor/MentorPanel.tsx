import { useRef, useState } from 'react'
import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Download,
  Gauge,
  Globe,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  Paintbrush,
  Palette,
  PanelRightClose,
  Power,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react'
import {
  type ActiveScenarioContext,
  getDiagnosticFocusPins,
  type MentorPipelineResult,
} from '../../agents/mentorPipeline'
import {
  askSocraticMentor,
  buildQuickPromptChips,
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
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [wireStudioOverride, setWireStudioOverride] = useState<{
    tab: MentorTabId
    open: boolean
  } | null>(null)
  const [expandedIssueIds, setExpandedIssueIds] = useState<string[]>([])
  const [activeRepairStepId, setActiveRepairStepId] = useState<string | null>(
    null,
  )
  const [rootCauseExpanded, setRootCauseExpanded] = useState(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  const toggleIssueCard = (key: string) => {
    setExpandedIssueIds((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  const issueKeys =
    sim.violations.length > 0
      ? sim.violations.map((v) => v.code)
      : sim.diagnostics.map((d, idx) => `${d.code}-${d.componentId}-${idx}`)
  const allIssuesExpanded =
    issueKeys.length > 0 &&
    issueKeys.every((key) => expandedIssueIds.includes(key))
  const toggleAllIssues = () => {
    setExpandedIssueIds(allIssuesExpanded ? [] : issueKeys)
  }

  const errorCount = sim.violations.filter((v) => v.severity === 'error').length
  const warnCount = sim.violations.filter(
    (v) => v.severity !== 'error',
  ).length

  const t = TRANSLATIONS[locale]
  const standardSpec = REGIONAL_STANDARDS[regionalStandard]
  const quickChips = buildQuickPromptChips(
    components,
    sim,
    selectedComponentId,
    wires.length,
    activeScenario,
  )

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
    if (tool === 'testpen') return locale === 'en' ? 'Open Testpen' : 'Aktifkan Testpen'
    if (tool === 'avo') return locale === 'en' ? 'Open AVO Meter' : 'Buka AVO Meter'
    if (tool === 'guide') return locale === 'en' ? 'Start Step Guide' : 'Nyalakan Panduan'
    return locale === 'en' ? 'Toggle Main MCB' : 'Ubah Saklar MCB'
  }

  const toggleFocusPins = (pins: string[]) => {
    if (pins.length === 0) return
    const alreadyFocused = pins.every((p) => highlightedPins.includes(p))
    setHighlightedPins(alreadyFocused ? [] : pins)
  }

  const issueCount = sim.violations.length + sim.diagnostics.length
  const primaryTabs: { id: MentorTabId; label: string; badge?: number }[] = [
    { id: 'inspector', label: t.tabInspector },
    {
      id: 'troubleshooter',
      label: t.tabTroubleshooter,
      badge: issueCount > 0 ? issueCount : undefined,
    },
    { id: 'coach', label: locale === 'en' ? 'Ask AI' : 'Tanya AI' },
  ]

  const score = report?.inspector.complianceScore ?? 0
  const risk = report?.inspector.riskLevel ?? 'SAFE'

  const scoreColor =
    risk === 'CRITICAL'
      ? 'var(--status-danger)'
      : risk === 'WARNING'
        ? 'var(--accent-ray)'
        : 'var(--status-safe)'

  const riskLabel =
    locale === 'en'
      ? risk
      : risk === 'CRITICAL'
        ? 'BAHAYA'
        : risk === 'WARNING'
          ? 'PERINGATAN'
          : 'AMAN'

  const formatHumanPinList = (pinKeys: string[], separator = ' · '): string =>
    pinKeys
      .map((key) => {
        const [compId, pinId] = key.split(':')
        if (!compId || !pinId) return key
        const comp = components.find((c) => c.id === compId)
        if (!comp) return key
        const pin = comp.pins.find((p) => p.id === pinId)
        const compName = (locale === 'en' ? comp.labelEn : comp.labelId)
          .replace(/\s*\([^)]*\)/g, '')
          .trim()
        const pinLabel = pin?.label ?? (pinId === 'COM' ? 'IN' : pinId)
        return `${compName} (${pinLabel})`
      })
      .join(separator)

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

  return (
    <aside
      className="floating-mentor"
      data-mobile-view={mobileView}
      data-collapsed={isCollapsed ? 'true' : 'false'}
      aria-label={t.mentorHeading}
    >
      <div className="mentor-core-wrap">
        <div className="mentor-header-block mentor-header-calm">
          <div className="mentor-head">
            <h2 className="mentor-title">
              <Bot size={16} color="var(--accent-primary)" aria-hidden="true" />
              <span>{t.mentorHeading}</span>
            </h2>
            <div className="mentor-head-actions">
              {report && (
                <span
                  className="mentor-inline-score"
                  style={{
                    color: scoreColor,
                    borderColor: `color-mix(in srgb, ${scoreColor} 32%, transparent)`,
                    backgroundColor: `color-mix(in srgb, ${scoreColor} 10%, transparent)`,
                  }}
                  title={locale === 'en' ? 'Safety Compliance Score' : 'Skor Keamanan Listrik'}
                >
                  {score} · {riskLabel}
                </span>
              )}
              <div className="mentor-more-wrap">
                <button
                  id="btn-mentor-more"
                  type="button"
                  className="mentor-icon-btn"
                  aria-haspopup="menu"
                  aria-expanded={devMenuOpen}
                  onClick={() => setDevMenuOpen((v) => !v)}
                  title={locale === 'en' ? 'More AI & Developer tools' : 'Opsi AI & Pengembang'}
                  aria-label={locale === 'en' ? 'More AI options' : 'Opsi AI lainnya'}
                >
                  <MoreHorizontal size={14} />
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
                            ? 'Re-analyze Circuit'
                            : 'Analisis Ulang'}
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
                  className="mentor-hide-btn mentor-collapse-desktop"
                  onClick={onToggleCollapse}
                  title={
                    locale === 'en'
                      ? 'Hide AI Mentor panel for a wider board'
                      : 'Sembunyikan panel Mentor AI agar papan lebih lega'
                  }
                  aria-label={
                    locale === 'en'
                      ? 'Hide AI Mentor panel'
                      : 'Sembunyikan panel Mentor AI'
                  }
                >
                  <PanelRightClose size={13} />
                  <span>{locale === 'en' ? 'Hide' : 'Tutup'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3 Clean Primary Tabs */}
        <div
          className="mentor-tabs mentor-tabs-3"
          role="tablist"
          aria-label={t.mentorHeading}
        >
          {primaryTabs.map((tab) => (
            <button
              key={tab.id}
              id={`mentor-tab-${tab.id}`}
              type="button"
              role="tab"
              className="mentor-tab"
              aria-selected={activeMentorTab === tab.id}
              onClick={() => setActiveMentorTab(tab.id)}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="mentor-tab-badge" aria-hidden="true">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: INSPECTOR */}
        {activeMentorTab === 'inspector' && report && (
          <div className="agent-stack" role="tabpanel">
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
                    className="diag-pin-btn"
                    onClick={() => {
                      setActiveMentorTab('coach')
                      void sendSocraticQuestion(
                        locale === 'en'
                          ? `Guide me on the next requirement for Exercise #${activeScenario.number} (${activeScenario.titleEn}).`
                          : `Bimbing saya menyelesaikan syarat berikutnya pada Soal #${activeScenario.number} (${activeScenario.titleId}).`,
                      )
                    }}
                  >
                    <MessageSquare size={11} />
                    <span>
                      {locale === 'en'
                        ? 'Ask AI about this exercise'
                        : 'Tanya AI soal ini'}
                    </span>
                  </button>
                )}
              </div>
            )}

            <div
              className="mentor-summary-strip"
              style={{ borderInlineStartColor: scoreColor }}
            >
              <span className="mentor-summary-left">
                <ShieldAlert size={14} color={scoreColor} aria-hidden="true" />
                <span>
                  {sim.violations.length > 0
                    ? [
                        errorCount > 0
                          ? locale === 'en'
                            ? `${errorCount} Danger`
                            : `${errorCount} Bahaya`
                          : null,
                        warnCount > 0
                          ? locale === 'en'
                            ? `${warnCount} Check`
                            : `${warnCount} Periksa`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : sim.diagnostics.length > 0
                      ? locale === 'en'
                        ? `Safe · ${sim.diagnostics.length} Hint`
                        : `Aman · ${sim.diagnostics.length} Saran`
                      : locale === 'en'
                        ? 'Circuit Safe · 0 Issues'
                        : 'Rangkaian Aman · 0 Masalah'}
                </span>
              </span>
              {issueKeys.length > 0 && (
                <button
                  id="btn-toggle-all-issues"
                  type="button"
                  className="mentor-expand-all-btn"
                  onClick={toggleAllIssues}
                >
                  {allIssuesExpanded
                    ? locale === 'en'
                      ? 'Hide all'
                      : 'Lipat semua'
                    : locale === 'en'
                      ? 'Show all'
                      : 'Buka semua'}
                </button>
              )}
            </div>

            {sim.violations.map((v) => {
              const isOpen = expandedIssueIds.includes(v.code)
              const isFocused =
                v.affectedPins.length > 0 &&
                v.affectedPins.every((p) => highlightedPins.includes(p))
              const fullPinsText = formatHumanPinList(v.affectedPins, ', ')
              return (
                <article
                  key={v.code}
                  className={`mentor-issue-card mentor-accordion-card ${
                    v.severity === 'error'
                      ? 'mentor-issue-error'
                      : 'mentor-issue-warning'
                  } ${isOpen ? 'is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="mentor-accordion-trigger"
                    aria-expanded={isOpen}
                    onClick={() => toggleIssueCard(v.code)}
                  >
                    <span className="mentor-accordion-head-main">
                      <span
                        className={`mentor-severity-tag ${
                          v.severity === 'error' ? 'sev-error' : 'sev-warn'
                        }`}
                      >
                        {v.severity === 'error'
                          ? locale === 'en'
                            ? 'Danger'
                            : 'Bahaya'
                          : locale === 'en'
                            ? 'Check'
                            : 'Periksa'}
                      </span>
                      <span className="mentor-issue-title">
                        {locale === 'en' ? v.titleEn : v.titleId}
                      </span>
                    </span>
                    <ChevronDown
                      size={14}
                      className={`mentor-accordion-chevron ${isOpen ? 'is-rotated' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="mentor-accordion-body">
                      <p className="mentor-issue-desc">
                        {locale === 'en' ? v.detailEn : v.detailId}
                      </p>
                      {v.affectedPins.length > 0 && (
                        <button
                          type="button"
                          className={`mentor-pin-pill ${isFocused ? 'mentor-pin-pill-active' : ''}`}
                          onClick={() => toggleFocusPins(v.affectedPins)}
                          title={fullPinsText}
                        >
                          <Crosshair size={13} className="mentor-pin-icon" />
                          <span>
                            {locale === 'en'
                              ? `Highlight Pins (${v.affectedPins.length})`
                              : `Sorot Pin (${v.affectedPins.length})`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })}

            {sim.violations.length === 0 &&
              sim.diagnostics.map((d, idx) => {
                const itemKey = `${d.code}-${d.componentId}-${idx}`
                const isOpen = expandedIssueIds.includes(itemKey)
                const focusPins = getDiagnosticFocusPins(d, components)
                const isFocused =
                  focusPins.length > 0 &&
                  focusPins.every((p) => highlightedPins.includes(p))
                const fullPinsText = formatHumanPinList(focusPins, ', ')
                return (
                  <article
                    key={itemKey}
                    className={`mentor-issue-card mentor-accordion-card ${
                      d.severity === 'warning'
                        ? 'mentor-issue-warning'
                        : 'mentor-issue-info'
                    } ${isOpen ? 'is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="mentor-accordion-trigger"
                      aria-expanded={isOpen}
                      onClick={() => toggleIssueCard(itemKey)}
                    >
                      <span className="mentor-accordion-head-main">
                        <span
                          className={`mentor-severity-tag ${
                            d.severity === 'warning' ? 'sev-warn' : 'sev-info'
                          }`}
                        >
                          {d.severity === 'warning'
                            ? locale === 'en'
                              ? 'Hint'
                              : 'Saran'
                            : 'Info'}
                        </span>
                        <span className="mentor-issue-title">
                          {locale === 'en' ? d.titleEn : d.titleId}
                        </span>
                      </span>
                      <ChevronDown
                        size={14}
                        className={`mentor-accordion-chevron ${isOpen ? 'is-rotated' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="mentor-accordion-body">
                        <p className="mentor-issue-desc">
                          {locale === 'en' ? d.detailEn : d.detailId}
                        </p>
                        {focusPins.length > 0 && (
                          <button
                            type="button"
                            className={`mentor-pin-pill ${isFocused ? 'mentor-pin-pill-active' : ''}`}
                            onClick={() => toggleFocusPins(focusPins)}
                            title={fullPinsText}
                          >
                            <Crosshair size={13} className="mentor-pin-icon" />
                            <span>
                              {locale === 'en'
                                ? `Highlight Pins (${focusPins.length})`
                                : `Sorot Pin (${focusPins.length})`}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}

            {(sim.violations.length > 0 || sim.diagnostics.length > 0) && (
              <button
                type="button"
                className="next-action-btn"
                onClick={() => setActiveMentorTab('troubleshooter')}
              >
                <span>
                  {locale === 'en'
                    ? 'Open Step-by-Step Fix Plan'
                    : 'Lihat Langkah Perbaikan Pin'}
                </span>
                <ChevronRight size={15} />
              </button>
            )}
          </div>
        )}

        {/* TAB 2: FAULT TROUBLESHOOTER */}
        {activeMentorTab === 'troubleshooter' && report && (
          <div className="agent-stack" role="tabpanel">
            <article
              className={`mentor-issue-card mentor-accordion-card mentor-calm-fix ${rootCauseExpanded ? 'is-open' : ''}`}
            >
              <button
                type="button"
                className="mentor-accordion-trigger"
                aria-expanded={rootCauseExpanded}
                onClick={() => setRootCauseExpanded((v) => !v)}
              >
                <span className="mentor-accordion-head-main">
                  <Wrench
                    size={13}
                    color="var(--accent-primary)"
                    className="mentor-pin-icon"
                    aria-hidden="true"
                  />
                  <span className="mentor-issue-title">
                    {locale === 'en' ? 'Root Cause Summary' : 'Ringkasan Penyebab'}
                  </span>
                </span>
                <span className="mentor-accordion-right">
                  <span
                    className={
                      troubleshooterBadge.isLive
                        ? 'provider-badge provider-badge-live'
                        : 'provider-badge'
                    }
                  >
                    {troubleshooterBadge.label}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`mentor-accordion-chevron ${rootCauseExpanded ? 'is-rotated' : ''}`}
                    aria-hidden="true"
                  />
                </span>
              </button>
              {rootCauseExpanded && (
                <div className="mentor-accordion-body">
                  <p className="mentor-issue-desc">
                    {locale === 'en'
                      ? report.troubleshooter.rootCauseEn
                      : report.troubleshooter.rootCauseId}
                  </p>
                </div>
              )}
            </article>

            <div className="repair-list">
              {report.troubleshooter.steps.map((step, idx) => {
                const defaultOpenId =
                  report.troubleshooter.steps[0]?.id ?? null
                const isOpen =
                  activeRepairStepId === null
                    ? step.id === defaultOpenId
                    : activeRepairStepId === step.id
                const isFocused =
                  step.focusPins.length > 0 &&
                  step.focusPins.every((p) => highlightedPins.includes(p))
                const stepText = locale === 'en' ? step.actionEn : step.actionId
                const fullPinsText = formatHumanPinList(step.focusPins, ', ')

                return (
                  <div
                    key={step.id}
                    className={`repair-step-card ${isOpen ? 'is-open' : ''} ${isFocused ? 'repair-step-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="repair-step-trigger"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setActiveRepairStepId(isOpen ? '__none__' : step.id)
                      }
                    >
                      <span className="repair-step-num">{idx + 1}</span>
                      <span
                        className={`repair-step-preview ${isOpen ? 'is-expanded' : ''}`}
                      >
                        {stepText}
                      </span>
                      <ChevronDown
                        size={14}
                        className={`mentor-accordion-chevron ${isOpen ? 'is-rotated' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && step.focusPins.length > 0 && (
                      <div className="repair-step-actions">
                        <button
                          type="button"
                          className={`mentor-pin-pill ${isFocused ? 'mentor-pin-pill-active' : ''}`}
                          onClick={() => toggleFocusPins(step.focusPins)}
                          title={fullPinsText}
                        >
                          <Crosshair size={13} className="mentor-pin-icon" />
                          <span>
                            {locale === 'en'
                              ? `Highlight Pins (${step.focusPins.length})`
                              : `Sorot Pin (${step.focusPins.length})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 3: INTERACTIVE SOCRATIC AI ELECTRICIAN & LAB COACH */}
        {activeMentorTab === 'coach' && report && (
          <div className="agent-stack agent-stack-chat" role="tabpanel">
            <section
              id="socratic-chat-section"
              className="socratic-chat-section"
              aria-label={
                locale === 'en' ? 'Ask AI Electrician' : 'Tanya Teknisi AI'
              }
            >
              <div className="socratic-head">
                <div className="socratic-head-title">
                  <GraduationCap
                    size={15}
                    color="#16A34A"
                    aria-hidden="true"
                  />
                  <strong>
                    {locale === 'en'
                      ? 'Ask AI Electrician'
                      : 'Tanya Teknisi AI'}
                  </strong>
                </div>
                {chatMessages.length > 0 && (
                  <button
                    id="btn-clear-socratic-chat"
                    type="button"
                    className="socratic-clear-btn"
                    onClick={() => setChatMessages([])}
                    title={locale === 'en' ? 'Clear chat' : 'Bersihkan obrolan'}
                  >
                    <Trash2 size={11} />
                    <span>{locale === 'en' ? 'Clear' : 'Hapus'}</span>
                  </button>
                )}
              </div>

              {/* Context-Aware Lighting Quick-Ask Prompt Chips */}
              <div className="socratic-chips-row">
                {quickChips.map((chip) => (
                  <button
                    key={chip.id}
                    id={chip.id}
                    type="button"
                    className="socratic-chip"
                    disabled={isChatLoading}
                    onClick={() =>
                      void sendSocraticQuestion(
                        locale === 'en' ? chip.questionEn : chip.questionId,
                      )
                    }
                  >
                    <HelpCircle size={11} />
                    <span>{locale === 'en' ? chip.labelEn : chip.labelId}</span>
                  </button>
                ))}
              </div>

              {/* Live Circuit-Grounded Socratic Conversation Thread */}
              <div id="socratic-chat-messages" className="socratic-thread">
                {chatMessages.length === 0 ? (
                  <div className="socratic-empty-tip">
                    <p>
                      {locale === 'en' ? report.coach.tipEn : report.coach.tipId}
                    </p>
                    <span>
                      {locale === 'en'
                        ? 'Tap a question above or type anything — I inspect your live lighting board, MCB Watt limit, and highlight pins.'
                        : 'Klik pertanyaan cepat di atas atau ketik apa saja — saya membaca rangkaian penerangan, batas Watt MCB, dan menyorot pin langsung.'}
                    </span>
                  </div>
                ) : (
                  chatMessages.map((msg) =>
                    msg.role === 'user' ? (
                      <div key={msg.id} className="socratic-msg-user">
                        {msg.text}
                      </div>
                    ) : (
                      <div key={msg.id} className="socratic-msg-ai">
                        <div className="socratic-msg-meta">
                          <span
                            className={
                              msg.provider === 'adaption-api' ||
                              msg.provider === 'gemini-live'
                                ? 'provider-badge provider-badge-live'
                                : 'provider-badge'
                            }
                          >
                            {msg.provider === 'adaption-api'
                              ? 'Adaption Live'
                              : msg.provider === 'gemini-live'
                                ? 'Gemini Live'
                                : locale === 'en'
                                  ? 'Local Mentor'
                                  : 'Mentor Lokal'}
                          </span>
                          {msg.referencedRule && (
                            <span className="socratic-rule-pill">
                              {msg.referencedRule}
                            </span>
                          )}
                        </div>
                        <p className="socratic-answer-text">{msg.text}</p>
                        {msg.socraticQuestion && (
                          <div className="socratic-question-box">
                            <strong>💡 </strong>
                            <span>{msg.socraticQuestion}</span>
                          </div>
                        )}
                        {((msg.focusPins && msg.focusPins.length > 0) ||
                          msg.suggestedTool) && (
                          <div className="socratic-actions-row">
                            {msg.focusPins && msg.focusPins.length > 0 && (
                              <button
                                type="button"
                                className="socratic-pin-btn"
                                onClick={() => toggleFocusPins(msg.focusPins!)}
                              >
                                <Crosshair size={11} />
                                <span>
                                  {locale === 'en'
                                    ? `Highlight (${msg.focusPins.join(', ')})`
                                    : `Sorot (${msg.focusPins.join(', ')})`}
                                </span>
                              </button>
                            )}
                            {msg.suggestedTool && (
                              <button
                                type="button"
                                className="socratic-tool-btn"
                                onClick={() =>
                                  triggerSuggestedTool(msg.suggestedTool!)
                                }
                              >
                                {msg.suggestedTool === 'testpen' && (
                                  <Zap size={11} />
                                )}
                                {msg.suggestedTool === 'avo' && (
                                  <Gauge size={11} />
                                )}
                                {msg.suggestedTool === 'guide' && (
                                  <Compass size={11} />
                                )}
                                {msg.suggestedTool === 'mcb' && (
                                  <Power size={11} />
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
                      : 'Memeriksa rangkaian live...'}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                className="socratic-input-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  void sendSocraticQuestion(chatInput)
                }}
              >
                <input
                  id="socratic-chat-input"
                  type="text"
                  className="socratic-input"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    locale === 'en'
                      ? 'Ask about wiring, MCB, or lamps...'
                      : 'Tanya soal kabel, MCB, atau lampu...'
                  }
                  disabled={isChatLoading}
                />
                <button
                  id="socratic-chat-send"
                  type="submit"
                  className="socratic-send-btn"
                  disabled={isChatLoading || chatInput.trim().length === 0}
                  aria-label={
                    locale === 'en' ? 'Send question' : 'Kirim pertanyaan'
                  }
                >
                  <Send size={13} />
                </button>
              </form>
            </section>

            {report.coach.nextExerciseId && (
              <article className="agent-card">
                <h3 className="agent-card-title">
                  <Sparkles
                    size={14}
                    color="var(--accent-ray)"
                    aria-hidden="true"
                  />
                  {locale === 'en' ? 'Next Challenge' : 'Tantangan Berikutnya'}
                </h3>
                <p className="agent-card-desc">
                  {locale === 'en'
                    ? report.coach.nextChallengeEn
                    : report.coach.nextChallengeId}
                </p>
                <button
                  type="button"
                  className="next-action-btn"
                  onClick={() => {
                    const nextId = report.coach.nextExerciseId!
                    const meta = EXERCISES.find((ex) => ex.id === nextId)
                    setActiveExercise(nextId, meta?.moduleId ?? 'lighting')
                  }}
                >
                  <span>
                    {locale === 'en'
                      ? 'Start Next Module'
                      : 'Mulai Latihan Berikutnya'}
                  </span>
                  <ChevronRight size={15} />
                </button>
              </article>
            )}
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

      {/* Permanent Quick-Ask AI Input at Bottom of Sidebar (Always ready without switching tabs) */}
      {mobileView !== 'tools' && activeMentorTab !== 'coach' && (
        <div className="mentor-quick-ask-dock">
          <div className="mentor-quick-ask-chips">
            <button
              type="button"
              className="mentor-quick-chip"
              onClick={() => {
                setActiveMentorTab('coach')
                void sendSocraticQuestion(
                  locale === 'en'
                    ? 'Why does an MCB trip?'
                    : 'Kenapa MCB bisa trip?',
                )
              }}
            >
              {locale === 'en' ? 'Why did MCB trip?' : 'Kenapa MCB trip?'}
            </button>
            <button
              type="button"
              className="mentor-quick-chip"
              onClick={() => {
                setActiveMentorTab('coach')
                void sendSocraticQuestion(
                  locale === 'en'
                    ? 'What is the purpose of Ground (PE)?'
                    : 'Apa fungsi kabel Ground (PE)?',
                )
              }}
            >
              {locale === 'en' ? 'Role of Ground?' : 'Fungsi Ground?'}
            </button>
          </div>
          <form
            className="mentor-quick-ask-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!chatInput.trim()) return
              setActiveMentorTab('coach')
              void sendSocraticQuestion(chatInput)
            }}
          >
            <input
              id="mentor-quick-ask-input"
              type="text"
              className="mentor-quick-ask-input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                locale === 'en'
                  ? 'Ask AI Electrician...'
                  : 'Tanya Teknisi AI...'
              }
              aria-label={locale === 'en' ? 'Ask AI Electrician' : 'Tanya Teknisi AI'}
            />
            <button
              type="submit"
              className="mentor-quick-ask-send"
              disabled={isChatLoading || chatInput.trim().length === 0}
              aria-label={locale === 'en' ? 'Send question' : 'Kirim pertanyaan'}
            >
              <Send size={13} />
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
