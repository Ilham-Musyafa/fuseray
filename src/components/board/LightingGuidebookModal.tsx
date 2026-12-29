import { useMemo, useState } from 'react'
import {
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  HelpCircle,
  Play,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  BEGINNER_SCENARIOS,
  type BeginnerScenario,
} from '../../data/beginnerScenarios'
import {
  type GlossaryCategory,
  LIGHTING_GLOSSARY,
  LIGHTING_ROADMAP_STEPS,
} from '../../data/lightingGuidebook'
import type { Locale } from '../../types/circuit'

export type GuidebookTab = 'roadmap' | 'glossary' | 'exercises'

interface LightingGuidebookModalProps {
  open: boolean
  activeTab: GuidebookTab
  onTabChange: (tab: GuidebookTab) => void
  locale: Locale
  activeScenarioId: string | null
  completedScenarioIds: string[]
  onStartScenario: (scenario: BeginnerScenario) => void
  onClose: () => void
}

const CATEGORY_LABELS: {
  id: 'all' | GlossaryCategory
  labelId: string
  labelEn: string
}[] = [
  { id: 'all', labelId: 'Semua', labelEn: 'All' },
  { id: 'basics', labelId: 'Dasar & Kabel', labelEn: 'Basics & Wires' },
  { id: 'protection', labelId: 'Proteksi', labelEn: 'Protection' },
  { id: 'switches', labelId: 'Saklar & Sensor', labelEn: 'Switches & Sensors' },
  { id: 'loads', labelId: 'Lampu & Beban', labelEn: 'Lamps & Loads' },
  { id: 'instruments', labelId: 'Alat Ukur & Kode', labelEn: 'Tools & Codes' },
]

export function LightingGuidebookModal({
  open,
  activeTab,
  onTabChange,
  locale,
  activeScenarioId,
  completedScenarioIds,
  onStartScenario,
  onClose,
}: LightingGuidebookModalProps) {
  const tab = activeTab
  const setTab = onTabChange
  const [activeStage, setActiveStage] = useState<number>(1)
  const [glossaryQuery, setGlossaryQuery] = useState('')
  const [glossaryCat, setGlossaryCat] = useState<'all' | GlossaryCategory>('all')
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({})

  const isEn = locale === 'en'

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase()
    return LIGHTING_GLOSSARY.filter((item) => {
      if (glossaryCat !== 'all' && item.category !== glossaryCat) return false
      if (!q) return true
      return (
        item.symbol.toLowerCase().includes(q) ||
        item.termId.toLowerCase().includes(q) ||
        item.termEn.toLowerCase().includes(q) ||
        item.definitionId.toLowerCase().includes(q) ||
        item.definitionEn.toLowerCase().includes(q)
      )
    })
  }, [glossaryQuery, glossaryCat])

  if (!open) return null

  const currentStageData =
    LIGHTING_ROADMAP_STEPS.find((s) => s.step === activeStage) ??
    LIGHTING_ROADMAP_STEPS[0]

  return (
    <div
      id="lighting-guidebook-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lighting-guidebook-title"
      onClick={onClose}
    >
      <div
        className="academy-modal-card guidebook-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="skill-modal-head">
          <div className="skill-modal-brand">
            <span className="brand-mark guidebook-icon-badge" aria-hidden="true">
              <GraduationCap size={17} strokeWidth={2.4} />
            </span>
            <div>
              <h2 id="lighting-guidebook-title" className="skill-modal-title">
                {isEn
                  ? 'Lighting Guidebook, Glossary & 10 Beginner Exercises'
                  : 'Buku Panduan, Glosarium & 10 Latihan Pemula'}
              </h2>
              <p className="skill-modal-sub">
                {isEn
                  ? 'Step-by-step lighting fundamentals from zero, searchable electrical dictionary, and 10 hands-on logic exercises'
                  : 'Urutan belajar instalasi penerangan dari nol, kamus istilah listrik, dan 10 latihan praktik logika dasar'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-guidebook"
            type="button"
            className="skill-skip-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close guidebook' : 'Tutup buku panduan'}
          >
            <span>{isEn ? 'Close' : 'Tutup'}</span>
            <X size={14} />
          </button>
        </div>

        <div className="academy-tabs guidebook-tabs" role="tablist">
          <button
            id="guidebook-tab-roadmap"
            type="button"
            role="tab"
            aria-selected={tab === 'roadmap'}
            className={
              tab === 'roadmap' ? 'academy-tab academy-tab-active' : 'academy-tab'
            }
            onClick={() => setTab('roadmap')}
          >
            <GraduationCap size={14} />
            <span>{isEn ? 'Learn From Zero (6 Steps)' : 'Belajar dari Nol (6 Tahap)'}</span>
          </button>
          <button
            id="guidebook-tab-glossary"
            type="button"
            role="tab"
            aria-selected={tab === 'glossary'}
            className={
              tab === 'glossary' ? 'academy-tab academy-tab-active' : 'academy-tab'
            }
            onClick={() => setTab('glossary')}
          >
            <BookMarked size={14} />
            <span>
              {isEn
                ? `Glossary (${LIGHTING_GLOSSARY.length})`
                : `Glosarium (${LIGHTING_GLOSSARY.length})`}
            </span>
          </button>
          <button
            id="guidebook-tab-exercises"
            type="button"
            role="tab"
            aria-selected={tab === 'exercises'}
            className={
              tab === 'exercises' ? 'academy-tab academy-tab-active' : 'academy-tab'
            }
            onClick={() => setTab('exercises')}
          >
            <ClipboardCheck size={14} />
            <span>
              {isEn
                ? `${BEGINNER_SCENARIOS.length} Practice Exercises (${completedScenarioIds.length}/${BEGINNER_SCENARIOS.length})`
                : `Latihan ${BEGINNER_SCENARIOS.length} Soal (${completedScenarioIds.length}/${BEGINNER_SCENARIOS.length})`}
            </span>
          </button>
        </div>

        <div className="academy-body">
          {tab === 'roadmap' && (
            <div className="guidebook-roadmap-layout">
              <div className="guidebook-stepper" role="list">
                {LIGHTING_ROADMAP_STEPS.map((s) => (
                  <button
                    key={s.step}
                    id={`guidebook-stage-${s.step}`}
                    type="button"
                    className={
                      activeStage === s.step
                        ? 'guidebook-step-pill guidebook-step-active'
                        : 'guidebook-step-pill'
                    }
                    onClick={() => setActiveStage(s.step)}
                  >
                    <span className="guidebook-step-num">{s.step}</span>
                    <span className="guidebook-step-label">
                      {isEn ? s.badgeEn.split(' · ')[1] : s.badgeId.split(' · ')[1]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="guidebook-stage-card">
                <span className="guidebook-stage-badge">
                  {isEn ? currentStageData.badgeEn : currentStageData.badgeId}
                </span>
                <h3 className="guidebook-stage-title">
                  {isEn ? currentStageData.titleEn : currentStageData.titleId}
                </h3>
                <p className="guidebook-stage-summary">
                  {isEn ? currentStageData.summaryEn : currentStageData.summaryId}
                </p>

                <ul className="guidebook-bullet-list">
                  {(isEn ? currentStageData.bulletsEn : currentStageData.bulletsId).map(
                    (b, idx) => (
                      <li key={idx}>{b}</li>
                    ),
                  )}
                </ul>

                <div className="guidebook-safety-box">
                  <ShieldCheck size={16} />
                  <span>
                    {isEn
                      ? currentStageData.safetyRuleEn
                      : currentStageData.safetyRuleId}
                  </span>
                </div>

                <div className="guidebook-stage-nav">
                  <button
                    type="button"
                    className="board-tool-btn"
                    disabled={activeStage <= 1}
                    onClick={() => setActiveStage((n) => Math.max(1, n - 1))}
                  >
                    <ChevronLeft size={14} />
                    <span>{isEn ? 'Previous Stage' : 'Tahap Sebelumnya'}</span>
                  </button>
                  {activeStage < LIGHTING_ROADMAP_STEPS.length ? (
                    <button
                      type="button"
                      className="board-tool-btn catalog-trigger-btn"
                      onClick={() =>
                        setActiveStage((n) =>
                          Math.min(LIGHTING_ROADMAP_STEPS.length, n + 1),
                        )
                      }
                    >
                      <span>{isEn ? 'Next Stage' : 'Tahap Berikutnya'}</span>
                      <ChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      id="btn-roadmap-go-exercises"
                      type="button"
                      className="board-tool-btn catalog-trigger-btn"
                      onClick={() => setTab('exercises')}
                    >
                      <Play size={13} />
                      <span>
                        {isEn ? 'Start 10 Beginner Exercises' : 'Mulai 10 Latihan Soal'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'glossary' && (
            <div className="guidebook-glossary-wrap">
              <div className="guidebook-glossary-controls">
                <div className="guidebook-search-box">
                  <Search size={14} />
                  <input
                    id="glossary-search-input"
                    type="search"
                    value={glossaryQuery}
                    onChange={(e) => setGlossaryQuery(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Search term or symbol (e.g. MCB, Neutral, ELCB, LDR)...'
                        : 'Cari istilah atau simbol (misal: Netral, MCB, ELCB, Saklar Hotel)...'
                    }
                  />
                </div>
                <div className="guidebook-cat-row">
                  {CATEGORY_LABELS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={
                        glossaryCat === cat.id
                          ? 'guidebook-cat-pill guidebook-cat-active'
                          : 'guidebook-cat-pill'
                      }
                      onClick={() => setGlossaryCat(cat.id)}
                    >
                      {isEn ? cat.labelEn : cat.labelId}
                    </button>
                  ))}
                </div>
              </div>

              <div className="guidebook-glossary-grid">
                {filteredGlossary.map((item) => (
                  <article key={item.id} className="glossary-card">
                    <div className="glossary-card-head">
                      <span className="glossary-symbol-badge">{item.symbol}</span>
                      <h4>{isEn ? item.termEn : item.termId}</h4>
                    </div>
                    <p className="glossary-def">
                      {isEn ? item.definitionEn : item.definitionId}
                    </p>
                    <p className="glossary-realworld">
                      <strong>{isEn ? 'Real-world:' : 'Praktik nyata:'}</strong>{' '}
                      {isEn ? item.realWorldEn : item.realWorldId}
                    </p>
                  </article>
                ))}
                {filteredGlossary.length === 0 && (
                  <p className="glossary-empty">
                    {isEn
                      ? 'No matching electrical terms found.'
                      : 'Istilah kelistrikan tidak ditemukan.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'exercises' && (
            <div className="guidebook-scenarios-wrap">
              <div className="scenario-progress-banner">
                <div>
                  <strong>
                    {isEn
                      ? `Beginner Logic Workbook · ${completedScenarioIds.length} / ${BEGINNER_SCENARIOS.length} Completed`
                      : `Latihan Logika Dasar Pemula · ${completedScenarioIds.length} / ${BEGINNER_SCENARIOS.length} Selesai`}
                  </strong>
                  <p>
                    {isEn
                      ? 'Pick any exercise below. FuseRay pre-places the exact tools on the panel so you can practice wiring from scratch with live PUIL pass checks.'
                      : 'Pilih soal di bawah. FuseRay otomatis menaruh alat sesuai soal di papan agar Anda bisa merakit kabel dari nol dengan penilaian PUIL otomatis.'}
                  </p>
                </div>
              </div>

              <div className="scenario-cards-grid">
                {BEGINNER_SCENARIOS.map((scn) => {
                  const isDone = completedScenarioIds.includes(scn.id)
                  const isActive = activeScenarioId === scn.id
                  const hintVisible = Boolean(revealedHints[scn.id])
                  return (
                    <article
                      key={scn.id}
                      id={`scenario-card-${scn.number}`}
                      className={
                        isActive
                          ? 'scenario-card scenario-card-active'
                          : isDone
                            ? 'scenario-card scenario-card-done'
                            : 'scenario-card'
                      }
                    >
                      <div className="scenario-card-top">
                        <div className="scenario-card-badges">
                          <span className="scenario-num-badge">
                            {isEn ? `Ex #${scn.number}` : `Soal #${scn.number}`}
                          </span>
                          <span
                            className={
                              scn.difficulty === 'dasar'
                                ? 'scenario-diff-badge diff-basic'
                                : 'scenario-diff-badge diff-mid'
                            }
                          >
                            {scn.difficulty === 'dasar'
                              ? isEn
                                ? 'Basic'
                                : 'Dasar'
                              : isEn
                                ? 'Intermediate'
                                : 'Menengah'}
                          </span>
                          {isDone && (
                            <span className="scenario-done-badge">
                              <CheckCircle2 size={12} />
                              <span>{isEn ? 'Passed' : 'Lulus'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <h4 className="scenario-card-title">
                        {isEn ? scn.titleEn : scn.titleId}
                      </h4>
                      <p className="scenario-card-brief">
                        {isEn ? scn.briefEn : scn.briefId}
                      </p>

                      <div className="scenario-tools-list">
                        {(isEn ? scn.toolsEn : scn.toolsId).map((tool, i) => (
                          <span key={i} className="scenario-tool-chip">
                            {tool}
                          </span>
                        ))}
                      </div>

                      {hintVisible && (
                        <div className="scenario-hint-box">
                          <strong>{isEn ? 'Logic Hint:' : 'Petunjuk Logika:'}</strong>{' '}
                          {isEn ? scn.hintEn : scn.hintId}
                        </div>
                      )}

                      <div className="scenario-card-actions">
                        <button
                          type="button"
                          className="board-tool-btn"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [scn.id]: !prev[scn.id],
                            }))
                          }
                        >
                          <HelpCircle size={13} />
                          <span>
                            {hintVisible
                              ? isEn
                                ? 'Hide Hint'
                                : 'Tutup Petunjuk'
                              : isEn
                                ? 'Logic Hint'
                                : 'Petunjuk'}
                          </span>
                        </button>
                        <button
                          id={`btn-start-scenario-${scn.number}`}
                          type="button"
                          className="board-tool-btn catalog-trigger-btn"
                          onClick={() => {
                            onStartScenario(scn)
                            onClose()
                          }}
                        >
                          <Play size={13} />
                          <span>
                            {isActive
                              ? isEn
                                ? 'Restart Exercise'
                                : 'Ulangi Soal'
                              : isEn
                                ? 'Start Exercise'
                                : 'Mulai Soal'}
                          </span>
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
