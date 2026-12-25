import { useEffect, useMemo } from 'react'
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  GraduationCap,
  Moon,
  Power,
  ShieldAlert,
  Sun,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react'
import { WiringBoard25D } from './components/board/WiringBoard25D'
import { LIGHTING_LAYOUTS } from './data/lightingExercises'
import { solveCircuit } from './engine/circuitSolver'
import { EXERCISES, TRANSLATIONS, WIRE_SPECS } from './i18n/translations'
import { useLabStore } from './store/useLabStore'
import type { ExerciseId, MentorTabId } from './types/circuit'

export function App() {
  const {
    locale,
    theme,
    activeExercise,
    selectedWireType,
    activeMentorTab,
    mcbClosed,
    wires,
    switchStates,
    selectedComponentId,
    setLocale,
    toggleTheme,
    setActiveExercise,
    setSelectedWireType,
    setActiveMentorTab,
    toggleMcb,
    loadPreset,
    clearWires,
  } = useLabStore()

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const t = TRANSLATIONS[locale]
  const currentLayout =
    activeExercise === 'motor-dol'
      ? LIGHTING_LAYOUTS['lighting-single']
      : LIGHTING_LAYOUTS[activeExercise]

  const sim = useMemo(
    () => solveCircuit(currentLayout.components, wires, mcbClosed, switchStates),
    [currentLayout.components, wires, mcbClosed, switchStates],
  )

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
    <div className="pro-shell" data-theme={theme}>
      {/* Style 3 Floating Top Toolbar */}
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
          <select
            id="exercise-selector"
            className="exercise-select"
            aria-label={t.modulesHeading}
            value={activeExercise}
            onChange={(e) => {
              const nextId = e.target.value as ExerciseId
              const meta = EXERCISES.find((ex) => ex.id === nextId)
              if (meta && meta.ready) {
                setActiveExercise(meta.id, meta.moduleId)
              }
            }}
          >
            {EXERCISES.map((ex) => (
              <option key={ex.id} value={ex.id} disabled={!ex.ready}>
                {ex.moduleId === 'lighting' ? `M1 · L${ex.level} — ` : 'M2 · 3Φ — '}
                {locale === 'en' ? ex.titleEn : ex.titleId}
                {!ex.ready ? ` (${t.comingSoon})` : ''}
              </option>
            ))}
          </select>

          <div className="preset-group" aria-label={t.presetsHeading}>
            <button
              id="preset-correct"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('correct')}
            >
              <CheckCircle2 size={14} color="#16A34A" />
              <span>{t.presetCorrect}</span>
            </button>
            <button
              id="preset-short"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('short')}
            >
              <AlertTriangle size={14} color="#DC2626" />
              <span>{t.presetShort}</span>
            </button>
            <button
              id="preset-neutral"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('neutral-switch')}
            >
              <ShieldAlert size={14} color="#D97706" />
              <span>{t.presetNeutralSwitch}</span>
            </button>
          </div>
        </div>

        <div className="topbar-right">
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

          <button
            id="theme-toggle-btn"
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
            title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* Expansive Center 2.5D Canvas + Floating Right AI Mentor Card */}
      <main className="pro-workspace">
        <section className="canvas-column" aria-label={t.workbenchTitle}>
          <WiringBoard25D sim={sim} />
        </section>

        <aside className="floating-mentor" aria-label={t.mentorHeading}>
          <div>
            <div className="mentor-head">
              <h2 className="mentor-title">
                <Bot size={17} color="var(--accent-primary)" aria-hidden="true" />
                {t.mentorHeading}
              </h2>
              <span className="mentor-status-pill">3 AGENTS</span>
            </div>
            <p className="mentor-subtitle">{t.mentorSubtitle}</p>
          </div>

          <div
            className="mentor-tabs"
            role="tablist"
            aria-label={t.mentorHeading}
          >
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
                  color: 'var(--accent-primary)',
                  fontWeight: 700,
                }}
              >
                <Activity size={14} />
                <span>NETLIST &amp; SOLVER · {wires.length} WIRES</span>
              </div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.7rem' }}>
                {JSON.stringify(
                  {
                    exercise: activeExercise,
                    mcbClosed,
                    mcbTripped: sim.mcbTripped,
                    energizedLamps: sim.energizedLampIds,
                    loadWatts: sim.loadWatts,
                    violations: sim.violations.map((v) => v.code),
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
              {sim.violations.length > 0 && (
                <div className="agent-stack">
                  {sim.violations.map((v) => (
                    <div
                      key={v.code}
                      className={`violation-item ${
                        v.severity === 'error'
                          ? 'violation-error'
                          : 'violation-warning'
                      }`}
                    >
                      <span className="violation-title">
                        {locale === 'en' ? v.titleEn : v.titleId}
                      </span>
                      <span>{locale === 'en' ? v.detailEn : v.detailId}</span>
                    </div>
                  ))}
                </div>
              )}

              {sim.isSafePass && (
                <div
                  className="violation-item"
                  style={{
                    backgroundColor: 'var(--status-safe-soft)',
                    borderColor: 'rgb(22 163 74 / 30%)',
                  }}
                >
                  <span className="violation-title">
                    {locale === 'en'
                      ? '✓ IEC 60364 / PUIL Compliant'
                      : '✓ Lulus Standar PUIL / IEC 60364'}
                  </span>
                  <span>
                    {locale === 'en'
                      ? `Lamp energized safely (${sim.loadWatts}W · ${sim.loadAmps}A) with Phase switched and PE grounded.`
                      : `Lampu menyala aman (${sim.loadWatts}W · ${sim.loadAmps}A), Fase diputus saklar, dan stop kontak ber-PE.`}
                  </span>
                </div>
              )}

              {selectedComponent && (
                <article className="agent-card agent-card-active">
                  <h3 className="agent-card-title">
                    <GraduationCap size={15} color="#16A34A" aria-hidden="true" />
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
                  <ShieldAlert size={15} color="#D97706" aria-hidden="true" />
                  {t.agent1Title}
                </h3>
                <p className="agent-card-desc">{t.agent1Desc}</p>
              </article>

              <article
                className={`agent-card ${activeMentorTab === 'troubleshooter' ? 'agent-card-active' : ''}`}
              >
                <h3 className="agent-card-title">
                  <Wrench size={15} color="#2563EB" aria-hidden="true" />
                  {t.agent2Title}
                </h3>
                <p className="agent-card-desc">{t.agent2Desc}</p>
              </article>

              <article
                className={`agent-card ${activeMentorTab === 'coach' && !selectedComponent ? 'agent-card-active' : ''}`}
              >
                <h3 className="agent-card-title">
                  <GraduationCap size={15} color="#16A34A" aria-hidden="true" />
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

      {/* Style 3 Floating Bottom Conductor & Power Dock */}
      <footer className="floating-dock" aria-label="Wiring controls">
        {WIRE_SPECS.map((wire) => {
          const swatchStyle = wire.stripeHex
            ? {
                backgroundImage: `repeating-linear-gradient(135deg, ${wire.colorHex} 0 5px, ${wire.stripeHex} 5px 10px)`,
              }
            : { backgroundColor: wire.colorHex }

          return (
            <button
              key={wire.id}
              id={`wire-${wire.id}`}
              type="button"
              className="wire-pill"
              aria-pressed={selectedWireType === wire.id}
              onClick={() => setSelectedWireType(wire.id)}
            >
              <span
                className="wire-swatch"
                style={swatchStyle}
                aria-hidden="true"
              />
              <span>{locale === 'en' ? wire.labelEn : wire.labelId}</span>
            </button>
          )
        })}

        <span className="dock-divider" aria-hidden="true" />

        <button
          id="mcb-main-toggle"
          type="button"
          className="mcb-dock-btn"
          aria-pressed={mcbClosed}
          onClick={toggleMcb}
        >
          <Power size={14} />
          <span>
            {t.mcbLabel}: {mcbClosed ? t.mcbOn : t.mcbOff}
          </span>
        </button>

        <button
          id="btn-clear-wires"
          type="button"
          className="clear-dock-btn"
          disabled={wires.length === 0}
          onClick={clearWires}
        >
          <Trash2 size={14} />
          <span>{t.clearWires}</span>
        </button>
      </footer>
    </div>
  )
}

export default App
