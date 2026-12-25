import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  GraduationCap,
  Power,
  ShieldAlert,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react'
import { WiringBoard25D } from './components/board/WiringBoard25D'
import { LIGHTING_LAYOUTS } from './data/lightingExercises'
import { EXERCISES, TRANSLATIONS, WIRE_SPECS } from './i18n/translations'
import { useLabStore } from './store/useLabStore'
import type { MentorTabId } from './types/circuit'

export function App() {
  const {
    locale,
    activeExercise,
    selectedWireType,
    activeMentorTab,
    mcbClosed,
    wires,
    selectedComponentId,
    setLocale,
    setActiveExercise,
    setSelectedWireType,
    setActiveMentorTab,
    toggleMcb,
    loadPreset,
    clearWires,
  } = useLabStore()

  const t = TRANSLATIONS[locale]
  const currentExercise =
    EXERCISES.find((ex) => ex.id === activeExercise) ?? EXERCISES[0]

  const currentLayout =
    activeExercise === 'motor-dol'
      ? LIGHTING_LAYOUTS['lighting-single']
      : LIGHTING_LAYOUTS[activeExercise]

  const selectedComponent = currentLayout.components.find(
    (c) => c.id === selectedComponentId,
  )

  const mentorTabs: { id: MentorTabId; label: string }[] = [
    { id: 'inspector', label: t.tabInspector },
    { id: 'troubleshooter', label: t.tabTroubleshooter },
    { id: 'coach', label: t.tabCoach },
    { id: 'trace', label: t.tabTrace },
  ]

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <Zap size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="brand-title">
              Fuse<span className="brand-title-accent">Ray</span>
            </h1>
            <p className="brand-subtitle">{t.tagline}</p>
          </div>
        </div>

        <div className="header-controls">
          <span className="standard-pill">{t.standardBadge}</span>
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
        </div>
      </header>

      <main className="studio-main">
        <aside className="studio-rail" aria-label={t.modulesHeading}>
          <section>
            <h2 className="section-label">{t.modulesHeading}</h2>
            <div className="exercise-list">
              {EXERCISES.map((ex) => {
                const isSelected = ex.id === activeExercise
                return (
                  <button
                    key={ex.id}
                    id={`exercise-${ex.id}`}
                    type="button"
                    className="exercise-btn"
                    aria-current={isSelected ? 'true' : undefined}
                    disabled={!ex.ready}
                    onClick={() => setActiveExercise(ex.id, ex.moduleId)}
                  >
                    <div className="exercise-head">
                      <span className="exercise-level">
                        {ex.moduleId === 'lighting'
                          ? `M1 · L${ex.level}`
                          : 'M2 · 3Φ'}
                      </span>
                      {!ex.ready && (
                        <span className="exercise-tag">{t.comingSoon}</span>
                      )}
                    </div>
                    <span className="exercise-title">
                      {locale === 'en' ? ex.titleEn : ex.titleId}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="section-label">{t.wirePaletteHeading}</h2>
            <div
              className="wire-list"
              role="group"
              aria-label={t.wirePaletteHeading}
            >
              {WIRE_SPECS.map((wire) => {
                const swatchStyle = wire.stripeHex
                  ? {
                      backgroundImage: `repeating-linear-gradient(135deg, ${wire.colorHex} 0 6px, ${wire.stripeHex} 6px 12px)`,
                    }
                  : { backgroundColor: wire.colorHex }

                return (
                  <button
                    key={wire.id}
                    id={`wire-${wire.id}`}
                    type="button"
                    className="wire-btn"
                    aria-pressed={selectedWireType === wire.id}
                    onClick={() => setSelectedWireType(wire.id)}
                  >
                    <span
                      className="wire-swatch"
                      style={swatchStyle}
                      aria-hidden="true"
                    />
                    <span>
                      <span className="wire-name">
                        {locale === 'en' ? wire.labelEn : wire.labelId}
                      </span>
                      <span className="wire-code">{wire.iecCode}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </aside>

        <section className="studio-workbench" aria-label={t.workbenchTitle}>
          <div className="workbench-bar">
            <div className="workbench-meta">
              <h2 className="workbench-heading">
                {locale === 'en'
                  ? currentExercise.titleEn
                  : currentExercise.titleId}
              </h2>
              <span className="workbench-std">
                {currentExercise.standardRef} ·{' '}
                {locale === 'en'
                  ? currentExercise.summaryEn
                  : currentExercise.summaryId}
              </span>
            </div>

            <button
              id="mcb-main-toggle"
              type="button"
              className="mcb-toggle"
              aria-pressed={mcbClosed}
              onClick={toggleMcb}
            >
              <Power size={15} />
              <span>
                {t.mcbLabel}: {mcbClosed ? t.mcbOn : t.mcbOff}
              </span>
            </button>
          </div>

          <div className="preset-row" aria-label={t.presetsHeading}>
            <button
              id="preset-correct"
              type="button"
              className="preset-btn"
              onClick={() => loadPreset('correct')}
            >
              <CheckCircle2 size={14} color="#22C55E" />
              {t.presetCorrect}
            </button>
            <button
              id="preset-short"
              type="button"
              className="preset-btn"
              onClick={() => loadPreset('short')}
            >
              <AlertTriangle size={14} color="#EF4444" />
              {t.presetShort}
            </button>
            <button
              id="preset-neutral"
              type="button"
              className="preset-btn"
              onClick={() => loadPreset('neutral-switch')}
            >
              <ShieldAlert size={14} color="#F59E0B" />
              {t.presetNeutralSwitch}
            </button>
            <button
              id="btn-clear-wires"
              type="button"
              className="preset-btn preset-btn-clear"
              disabled={wires.length === 0}
              onClick={clearWires}
            >
              <Trash2 size={14} />
              {t.clearWires}
            </button>
          </div>

          <WiringBoard25D />
        </section>

        <aside className="studio-mentor" aria-label={t.mentorHeading}>
          <div>
            <h2
              className="workbench-heading"
              style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <Bot size={18} color="#FACC15" aria-hidden="true" />
              {t.mentorHeading}
            </h2>
            <p className="brand-subtitle">{t.mentorSubtitle}</p>
          </div>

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

          {activeMentorTab === 'trace' ? (
            <div className="trace-box" role="tabpanel">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  marginBottom: '0.5rem',
                  color: '#FACC15',
                }}
              >
                <Activity size={14} />
                <span>NETLIST · {wires.length} CONNECTIONS</span>
              </div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.7rem' }}>
                {JSON.stringify(
                  {
                    exercise: activeExercise,
                    mcbClosed,
                    wires: wires.map((w) => ({
                      from: `${w.fromComponentId}.${w.fromPinId}`,
                      to: `${w.toComponentId}.${w.toPinId}`,
                      type: w.wireType,
                    })),
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          ) : (
            <div className="agent-stack" role="tabpanel">
              {selectedComponent && (
                <article className="agent-card agent-card-active">
                  <h3 className="agent-card-title">
                    <GraduationCap size={15} color="#22C55E" aria-hidden="true" />
                    {selectedComponent.tag} ·{' '}
                    {locale === 'en'
                      ? selectedComponent.labelEn
                      : selectedComponent.labelId}
                  </h3>
                  <p className="agent-card-desc">
                    {locale === 'en'
                      ? selectedComponent.coachEn
                      : selectedComponent.coachId}
                  </p>
                </article>
              )}

              <article
                className={`agent-card ${activeMentorTab === 'inspector' ? 'agent-card-active' : ''}`}
              >
                <h3 className="agent-card-title">
                  <ShieldAlert size={15} color="#F59E0B" aria-hidden="true" />
                  {t.agent1Title}
                </h3>
                <p className="agent-card-desc">{t.agent1Desc}</p>
              </article>

              <article
                className={`agent-card ${activeMentorTab === 'troubleshooter' ? 'agent-card-active' : ''}`}
              >
                <h3 className="agent-card-title">
                  <Wrench size={15} color="#38BDF8" aria-hidden="true" />
                  {t.agent2Title}
                </h3>
                <p className="agent-card-desc">{t.agent2Desc}</p>
              </article>

              <article
                className={`agent-card ${activeMentorTab === 'coach' && !selectedComponent ? 'agent-card-active' : ''}`}
              >
                <h3 className="agent-card-title">
                  <GraduationCap size={15} color="#22C55E" aria-hidden="true" />
                  {t.agent3Title}
                </h3>
                <p className="agent-card-desc">
                  {selectedComponent ? t.coachSelectHint : t.agent3Desc}
                </p>
              </article>
            </div>
          )}
        </aside>
      </main>

      <footer className="studio-footer">
        <span>{t.footerStatus}</span>
        <span>FuseRay v0.2.0 · 2.5D Panel</span>
      </footer>
    </div>
  )
}

export default App
