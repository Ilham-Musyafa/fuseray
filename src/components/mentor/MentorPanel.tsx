import {
  Activity,
  ArrowRight,
  Bot,
  Crosshair,
  Gauge,
  GraduationCap,
  Move,
  Paintbrush,
  Palette,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react'
import type { MentorPipelineResult } from '../../agents/mentorPipeline'
import { MARKET_WIRE_COLORS } from '../../data/regionalStandards'
import { EXERCISES, TRANSLATIONS } from '../../i18n/translations'
import { DEFAULT_WIRE_COLORS, useLabStore } from '../../store/useLabStore'
import type { MentorTabId, SimulationResult } from '../../types/circuit'

interface MentorPanelProps {
  sim: SimulationResult
  report: MentorPipelineResult | null
  isRunning: boolean
  onRunAnalysis: () => void
  mobileView?: 'board' | 'mentor' | 'tools'
}

export function MentorPanel({
  sim,
  report,
  isRunning,
  onRunAnalysis,
  mobileView = 'board',
}: MentorPanelProps) {
  const {
    locale,
    activeMentorTab,
    highlightedPins,
    selectedWireType,
    wireColorOverrides,
    wireRoutingStyle,
    paintMode,
    testpenMode,
    multimeterMode,
    editLayoutMode,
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
  } = useLabStore()

  const t = TRANSLATIONS[locale]

  const mentorTabs: { id: MentorTabId; label: string }[] = [
    { id: 'inspector', label: t.tabInspector },
    { id: 'troubleshooter', label: t.tabTroubleshooter },
    { id: 'coach', label: t.tabCoach },
    { id: 'trace', label: t.tabTrace },
  ]

  const score = report?.inspector.complianceScore ?? 0
  const risk = report?.inspector.riskLevel ?? 'SAFE'

  const scoreColor =
    risk === 'CRITICAL'
      ? 'var(--status-danger)'
      : risk === 'WARNING'
        ? 'var(--accent-ray)'
        : 'var(--status-safe)'

  return (
    <aside
      className="floating-mentor"
      data-mobile-view={mobileView}
      aria-label={t.mentorHeading}
    >
      <div className="mentor-core-wrap">
        <div>
          <div className="mentor-head">
          <h2 className="mentor-title">
            <Bot size={17} color="var(--accent-primary)" aria-hidden="true" />
            {t.mentorHeading}
          </h2>
          <button
            id="btn-run-3agent"
            type="button"
            className="run-ai-btn"
            onClick={onRunAnalysis}
            disabled={isRunning}
          >
            <Sparkles size={12} />
            <span>
              {isRunning
                ? '...'
                : locale === 'en'
                  ? 'Re-Analyze'
                  : 'Analisis Ulang'}
            </span>
          </button>
        </div>
        <p className="mentor-subtitle">{t.mentorSubtitle}</p>
      </div>

      {/* Compliance Score Bar */}
      {report && (
        <div className="score-strip">
          <div className="score-row">
            <span className="score-label">
              {locale === 'en' ? 'PUIL / IEC Score' : 'Skor Standar PUIL'}
            </span>
            <span className="score-value" style={{ color: scoreColor }}>
              {score}/100 · {risk}
            </span>
          </div>
          <div className="score-track" aria-hidden="true">
            <div
              className="score-fill"
              style={{ width: `${score}%`, backgroundColor: scoreColor }}
            />
          </div>
        </div>
      )}

      <div className="mentor-tabs" role="tablist" aria-label={t.mentorHeading}>
        {mentorTabs.map((tab) => (
          <button
            key={tab.id}
            id={`mentor-tab-${tab.id}`}
            type="button"
            role="tab"
            className="mentor-tab"
            aria-selected={activeMentorTab === tab.id}
            onClick={() => setActiveMentorTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: INSPECTOR */}
      {activeMentorTab === 'inspector' && report && (
        <div className="agent-stack" role="tabpanel">
          <article className="agent-card agent-card-active">
            <h3 className="agent-card-title">
              <ShieldAlert size={15} color={scoreColor} aria-hidden="true" />
              {t.agent1Title}
            </h3>
            <p className="agent-card-desc">
              {locale === 'en'
                ? report.inspector.summaryEn
                : report.inspector.summaryId}
            </p>
          </article>

          {sim.violations.map((v) => (
            <div
              key={v.code}
              className={`violation-item ${
                v.severity === 'error' ? 'violation-error' : 'violation-warning'
              }`}
            >
              <span className="violation-title">
                {locale === 'en' ? v.titleEn : v.titleId}
              </span>
              <span>{locale === 'en' ? v.detailEn : v.detailId}</span>
            </div>
          ))}

          {sim.violations.length > 0 && (
            <button
              type="button"
              className="next-action-btn"
              onClick={() => setActiveMentorTab('troubleshooter')}
            >
              <span>
                {locale === 'en'
                  ? 'Open Pin-by-Pin Fix Plan'
                  : 'Lihat Langkah Perbaikan Pin'}
              </span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {/* TAB 2: FAULT TROUBLESHOOTER (ADAPTION LAYER) */}
      {activeMentorTab === 'troubleshooter' && report && (
        <div className="agent-stack" role="tabpanel">
          <article className="agent-card agent-card-active">
            <div className="mentor-head">
              <h3 className="agent-card-title">
                <Wrench size={15} color="#2563EB" aria-hidden="true" />
                {t.agent2Title}
              </h3>
              <span className="provider-badge">
                {report.troubleshooter.provider === 'adaption-api'
                  ? 'Adaption Live'
                  : 'Adaption Local'}
              </span>
            </div>
            <p className="agent-card-desc">
              {locale === 'en'
                ? report.troubleshooter.rootCauseEn
                : report.troubleshooter.rootCauseId}
            </p>
          </article>

          <div className="repair-list">
            {report.troubleshooter.steps.map((step, idx) => {
              const isFocused =
                step.focusPins.length > 0 &&
                step.focusPins.every((p) => highlightedPins.includes(p))

              return (
                <button
                  key={step.id}
                  type="button"
                  className={`repair-step-btn ${isFocused ? 'repair-step-active' : ''}`}
                  onClick={() =>
                    setHighlightedPins(isFocused ? [] : step.focusPins)
                  }
                >
                  <span className="repair-step-num">{idx + 1}</span>
                  <span className="repair-step-body">
                    <span>
                      {locale === 'en' ? step.actionEn : step.actionId}
                    </span>
                    <span className="repair-pin-hint">
                      <Crosshair size={11} />
                      {step.focusPins.join(' · ')}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LAB COACH */}
      {activeMentorTab === 'coach' && report && (
        <div className="agent-stack" role="tabpanel">
          <article className="agent-card agent-card-active">
            <h3 className="agent-card-title">
              <GraduationCap size={15} color="#16A34A" aria-hidden="true" />
              {t.agent3Title}
            </h3>
            <p className="agent-card-desc">
              {locale === 'en' ? report.coach.tipEn : report.coach.tipId}
            </p>
          </article>

          <article className="agent-card">
            <h3 className="agent-card-title">
              <Sparkles size={14} color="var(--accent-ray)" aria-hidden="true" />
              {locale === 'en' ? 'Next Challenge' : 'Tantangan Berikutnya'}
            </h3>
            <p className="agent-card-desc">
              {locale === 'en'
                ? report.coach.nextChallengeEn
                : report.coach.nextChallengeId}
            </p>
            {report.coach.nextExerciseId && (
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
                  {locale === 'en' ? 'Start Next Module' : 'Mulai Latihan Berikutnya'}
                </span>
                <ArrowRight size={14} />
              </button>
            )}
          </article>
        </div>
      )}

      {/* TAB 4: MULTI-AGENT EXECUTION TRACE (VIXENTIO) */}
      {activeMentorTab === 'trace' && report && (
        <div className="agent-stack" role="tabpanel">
          <div className="trace-box">
            <div className="trace-header">
              <Activity size={14} />
              <span>
                3-AGENT TRACE · {report.totalDurationMs}ms
              </span>
            </div>

            <div className="trace-timeline">
              {report.trace.map((step) => (
                <div key={step.step} className="trace-row">
                  <div className="trace-row-head">
                    <strong>
                      {step.step}. {step.agentName}
                    </strong>
                    <span className={`trace-dot trace-${step.status}`}>
                      {step.durationMs}ms
                    </span>
                  </div>
                  <div className="trace-meta">{step.provider}</div>
                  <div className="trace-io">IN: {step.inputSummary}</div>
                  <div className="trace-io">OUT: {step.outputSummary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Docked Wire Color Studio inside right panel */}
      <section
        className="wire-color-panel"
        aria-label={locale === 'en' ? 'Wire Color Settings' : 'Pengaturan Warna Kabel'}
      >
        <div className="wire-color-head">
          <h3 className="agent-card-title">
            <Palette size={14} color="var(--accent-primary)" aria-hidden="true" />
            {locale === 'en' ? 'Wire Color Studio' : 'Pengaturan Warna Kabel'}
          </h3>
          <div className="wire-color-head-right">
            <span className="wire-type-chip">
              <span
                className="wire-type-dot"
                style={{ backgroundColor: wireColorOverrides[selectedWireType] }}
                aria-hidden="true"
              />
              {selectedWireType}
            </span>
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

        <div className="wire-color-row">
          <div className="color-picker-group" role="group" aria-label="Real-world cable color standards">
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

          <label
            className="custom-color-wheel"
            title={locale === 'en' ? 'Pick any custom wire color' : 'Pilih warna kabel bebas'}
          >
            <input
              id="wire-color-input"
              type="color"
              value={wireColorOverrides[selectedWireType]}
              onChange={(e) => setWireColor(selectedWireType, e.target.value)}
              aria-label={
                locale === 'en'
                  ? 'Custom wire color picker'
                  : 'Pemilih warna kabel kustom'
              }
            />
          </label>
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
                : `${matched.nameId} · ${matched.usageId}`
            }
            return locale === 'en'
              ? `Custom cable color (${wireColorOverrides[selectedWireType].toUpperCase()})`
              : `Warna kabel kustom (${wireColorOverrides[selectedWireType].toUpperCase()})`
          })()}
        </p>

        <div className="route-toggle-row" role="group" aria-label="Wire routing style">
          <button
            id="btn-route-duct90"
            type="button"
            className="route-toggle-btn"
            aria-pressed={wireRoutingStyle === 'duct90'}
            onClick={() => setWireRoutingStyle('duct90')}
          >
            {locale === 'en' ? '90° Panel Duct' : 'Tekuk 90° Panel'}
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

        <div className="tool-grid-2">
          <button
            id="btn-paint-mode"
            type="button"
            className="paint-mode-full-btn"
            aria-pressed={paintMode}
            onClick={togglePaintMode}
          >
            <Paintbrush size={13} />
            <span>{locale === 'en' ? 'Paint' : 'Cat'}</span>
          </button>

          <button
            id="btn-testpen-mode"
            type="button"
            className="paint-mode-full-btn testpen-btn"
            aria-pressed={testpenMode}
            onClick={toggleTestpenMode}
          >
            <Zap size={13} />
            <span>Testpen</span>
          </button>

          <button
            id="btn-multimeter-mode"
            type="button"
            className="paint-mode-full-btn avo-btn"
            aria-pressed={multimeterMode}
            onClick={toggleMultimeterMode}
          >
            <Gauge size={13} />
            <span>AVO</span>
          </button>

          <button
            id="btn-edit-layout"
            type="button"
            className="paint-mode-full-btn edit-layout-btn"
            aria-pressed={editLayoutMode}
            onClick={toggleEditLayoutMode}
          >
            <Move size={13} />
            <span>{locale === 'en' ? 'Move / Edit' : 'Geser / Edit'}</span>
          </button>
        </div>
      </section>
    </aside>
  )
}
