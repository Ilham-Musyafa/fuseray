import { useEffect, useState } from 'react'
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Cpu,
  Lightbulb,
  Play,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react'
import type { BeginnerScenario } from '../../data/beginnerScenarios'
import { THREE_PHASE_SCENARIOS } from '../../data/threePhaseScenarios'
import type { ExerciseId, Locale } from '../../types/circuit'

interface ThreePhaseGuideModalProps {
  open: boolean
  locale: Locale
  activeExercise: ExerciseId
  activeScenarioId?: string | null
  completedScenarioIds?: string[]
  onStartTutorial: (exerciseId: ExerciseId, loadDemo: boolean) => void
  onStartScenario?: (scenario: BeginnerScenario) => void
  onClose: () => void
}

type AcademyTab = 'scenarios' | 'tutorials' | 'basics' | 'components'

interface StarterPartCard {
  code: string
  color: string
  nameEn: string
  nameId: string
  terminals: string
  roleEn: string
  roleId: string
  tipEn: string
  tipId: string
}

const STARTER_PARTS: StarterPartCard[] = [
  {
    code: 'MCB 3P',
    color: '#DC2626',
    nameEn: '3-Pole Breaker (C16 · 400V)',
    nameId: 'MCB 3-Phase (C16 · 400V)',
    terminals: '1/L1–2/T1 · 3/L2–4/T2 · 5/L3–6/T3 · PE',
    roleEn:
      'Main safety breaker that disconnects all three phases (R, S, T) simultaneously on any 400V short circuit or overload.',
    roleId:
      'Pengaman utama terkopel yang memutus ketiga fasa (R, S, T) secara serentak saat terjadi korsleting 400V atau beban lebih.',
    tipEn: 'Always keep MCB OFF while wiring conductors.',
    tipId: 'Selalu matikan MCB saat merangkai atau melepas kabel.',
  },
  {
    code: 'KM1 / KM2',
    color: '#2563EB',
    nameEn: '3-Phase Magnetic Contactor',
    nameId: 'Kontaktor Magnetik 3-Phase',
    terminals: 'Daya: 1–2 / 3–4 / 5–6 · Koil: A1–A2 · Bantu: 13–14 NO & 21–22 NC',
    roleEn:
      'Heavy-duty electromagnetic switch. A small 230V coil (A1–A2) closes the 400V power poles (1–2, 3–4, 5–6) safely.',
    roleId:
      'Saklar elektromagnetik daya besar. Koil kontrol 230V (A1–A2) menarik 3 kontak daya utama 400V (1–2, 3–4, 5–6) secara aman.',
    tipEn:
      '13–14 NO = Self-holding latch · 21–22 NC = Cross-interlock against FWD+REV or Y+Δ short.',
    tipId:
      '13–14 NO = Pengunci agar motor tetap jalan · 21–22 NC = Interlock anti korslet Maju+Mundur atau Y+Δ.',
  },
  {
    code: 'F2 · TOR',
    color: '#D97706',
    nameEn: 'Thermal Overload Relay (95–96 NC & 97–98 NO)',
    nameId: 'Thermal Overload Relay (95–96 NC & 97–98 NO)',
    terminals: '95–96 NC (Stop Coil) · 97–98 NO (Trip Pilot / Buzzer)',
    roleEn:
      'Protects motor windings from overheating: opens 95–96 NC to drop out the contactor and closes 97–98 NO to light up the Amber Trip Lamp / Buzzer.',
    roleId:
      'Melindungi kumparan motor dari panas berlebih: membuka 95–96 NC untuk memutus koil dan menutup 97–98 NO untuk menyalakan Lampu Kuning / Buzzer Trip.',
    tipEn: 'Wire 95–96 in series before STOP; wire 97–98 to the Amber TRIP Pilot Lamp.',
    tipId: 'Pasang 95–96 seri sebelum STOP; sambungkan 97–98 ke Pilot Lamp Kuning TRIP.',
  },
  {
    code: 'S0 / S1',
    color: '#16A34A',
    nameEn: 'Push Buttons: Stop (NC) & Start (NO)',
    nameId: 'Tombol Tekan: Stop (NC) & Start (NO)',
    terminals: 'STOP: 1–2 NC (Red) · START: 3–4 NO (Green)',
    roleEn:
      'Momentary spring-return buttons. START energizes coil A1 briefly, then KM1 13–14 holds the motor running until STOP is pressed.',
    roleId:
      'Tombol pegas sementara (membalik saat dilepas). START menyalakan koil A1 sesaat, lalu kontak 13–14 mengunci motor sampai STOP ditekan.',
    tipEn: 'If the motor stops when you release START, check your 13–14 latch wires!',
    tipId: 'Kalau motor mati saat tombol START dilepas, periksa kabel pengunci 13–14!',
  },
  {
    code: 'M1 · Y-Δ',
    color: '#0F766E',
    nameEn: '6-Terminal Star-Delta Motor (400V)',
    nameId: 'Motor 3-Fasa 6-Terminal Star-Delta (Y-Δ)',
    terminals: 'U1 · V1 · W1 · PE (Top) & W2 · U2 · V2 (Bottom)',
    roleEn:
      'Starts in Star (Y: W2–U2–V2 bridged) at 33% starting current, then switches via H3CR Timer to Delta (Δ: U1–W2, V1–U2, W1–V2) for 100% power.',
    roleId:
      'Start lembut di mode Bintang (Y: W2–U2–V2 dijumper) dengan arus 33%, lalu pindah via Timer H3CR ke Segitiga (Δ) untuk daya 100%.',
    tipEn: 'Never close KM-Star and KM-Delta together — always use 21–22 NC interlock!',
    tipId: 'Jangan pernah aktifkan KM-Star & KM-Delta bersamaan — wajib interlock 21–22 NC!',
  },
  {
    code: 'KF · PFR',
    color: '#7C3AED',
    nameEn: 'Phase Failure Relay (R–S–T Protection)',
    nameId: 'Phase Failure Relay / PFR (Hilang Fasa)',
    terminals: 'L1/R · L2/S · L3/T · 15 (COM) · 16 (NC Alarm) · 18 (NO Control)',
    roleEn:
      'Monitors all 3 incoming phases. Closes 15–18 NO only when R, S, T are all healthy; trips 15–16 NC alarm on single-phasing.',
    roleId:
      'Memantau kelengkapan 3 fasa masuk. Menutup 15–18 NO hanya jika R, S, T lengkap; memicu alarm 15–16 NC saat hilang 1 fasa.',
    tipEn: 'Put PFR 15–18 NO in series with your control loop to prevent motor burnout.',
    tipId: 'Pasang PFR 15–18 NO seri di jalur kontrol agar motor aman dari single-phasing.',
  },
  {
    code: 'ES · NC',
    color: '#B91C1C',
    nameEn: 'Emergency Stop (Latching Mushroom NC)',
    nameId: 'Emergency Stop (Jamur Merah NC Pengunci)',
    terminals: '1 NC › 2 NC (Twist-to-Release Latching)',
    roleEn:
      'Mandatory safety cut-off at the start of every industrial control panel. Stays locked OPEN once pressed until manually reset.',
    roleId:
      'Pemutus darurat wajib di paling depan panel kontrol industri. Tetap terkunci OFF setelah ditekan hingga diputar/diklik reset.',
    tipEn: 'If START does nothing, check whether E-Stop is still LOCKED!',
    tipId: 'Jika tombol START tidak merespons, cek apakah E-Stop masih posisi LOCKED!',
  },
]

interface TutorialPathItem {
  exerciseId: ExerciseId
  levelBadge: string
  difficultyEn: string
  difficultyId: string
  badgeClass: string
  titleEn: string
  titleId: string
  descEn: string
  descId: string
  stepsCount: number
  outcomesEn: string[]
  outcomesId: string[]
}

const TUTORIAL_PATHS: TutorialPathItem[] = [
  {
    exerciseId: 'motor-phb-3p',
    levelBadge: 'M2 · L1',
    difficultyEn: 'BEGINNER BRIDGE',
    difficultyId: 'PEMULA · JEMBATAN 3Φ',
    badgeClass: 'tier-green',
    titleEn: '3-Phase Distribution Panel (R–N / S–N / T–N)',
    titleId: 'Panel PHB 3-Phase ke 1-Phase (Bagi Beban R–S–T)',
    descEn:
      'Best starting point after Lighting! Learn how 400V R-S-T splits into three balanced 230V branch groups (R, S, T) without overloading Neutral.',
    descId:
      'Titik mulai paling ramah setelah Penerangan! Belajar membagi suplai 400V R-S-T ke 3 grup 230V (R, S, T) secara seimbang.',
    stepsCount: 14,
    outcomesEn: ['400V L–L vs 230V L–N', 'R/S/T Load Balancing', 'Live Balance Meter'],
    outcomesId: ['Beda 400V L–L & 230V L–N', 'Bagi Beban R/S/T', 'Monitor Keseimbangan'],
  },
  {
    exerciseId: 'motor-dol',
    levelBadge: 'M2 · L2',
    difficultyEn: 'STARTER CORE',
    difficultyId: 'WAJIB · STARTER DASAR',
    badgeClass: 'tier-amber',
    titleEn: 'Direct-On-Line (DOL) Motor Starter',
    titleId: 'Starter Motor DOL (Direct-On-Line)',
    descEn:
      'Build the #1 industrial motor circuit step by step: 400V R-S-T power loop › 230V TOR + Stop/Start control › 13–14 self-holding latch.',
    descId:
      'Rakit rangkaian motor industri #1 langkah demi langkah: Daya 400V R-S-T › Kontrol 230V TOR + Stop/Start › Pengunci 13–14.',
    stepsCount: 18,
    outcomesEn: ['Power vs Control Loop', 'Self-Holding 13–14 NO', 'Single-Phase Fault Check'],
    outcomesId: ['Daya vs Kontrol', 'Pengunci 13–14 NO', 'Cek Hilang Fasa'],
  },
  {
    exerciseId: 'motor-fwd-rev',
    levelBadge: 'M2 · L3',
    difficultyEn: 'PRO INTERLOCK',
    difficultyId: 'LANJUTAN · INTERLOCK',
    badgeClass: 'tier-red',
    titleEn: 'Forward–Reverse Starter (21–22 NC Interlock)',
    titleId: 'Starter Maju–Mundur (Interlock 21–22 NC)',
    descEn:
      'Reverse a 3-phase motor by swapping L1 ↔ L3 across KM1 & KM2, protected by 21–22 NC electrical cross-interlock against 400V phase shorts.',
    descId:
      'Balik arah putaran motor dengan menukar L1 ↔ L3 lewat KM1 & KM2, diamankan interlock silang 21–22 NC anti korslet 400V.',
    stepsCount: 28,
    outcomesEn: ['Phase Swap L1 ↔ L3', '21–22 NC Cross-Interlock', 'CW ↔ CCW Live Rotor'],
    outcomesId: ['Tukar Fasa L1 ↔ L3', 'Interlock 21–22 NC', 'Putaran CW ↔ CCW'],
  },
]

export function ThreePhaseGuideModal({
  open,
  locale,
  activeExercise,
  activeScenarioId,
  completedScenarioIds = [],
  onStartTutorial,
  onStartScenario,
  onClose,
}: ThreePhaseGuideModalProps) {
  const [tab, setTab] = useState<AcademyTab>('scenarios')
  const [expandedHintId, setExpandedHintId] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const isEn = locale === 'en'
  const completed3pCount = THREE_PHASE_SCENARIOS.filter((s) =>
    completedScenarioIds.includes(s.id),
  ).length

  return (
    <div
      id="three-phase-academy-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="three-phase-academy-title"
      onClick={onClose}
    >
      <div
        className="academy-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="skill-modal-head">
          <div className="skill-modal-brand">
            <span className="brand-mark academy-brand-mark" aria-hidden="true">
              <Zap size={16} strokeWidth={2.5} />
            </span>
            <div>
              <h2 id="three-phase-academy-title" className="skill-modal-title">
                {isEn
                  ? '3-Phase Industrial Academy & 8 Practice Labs'
                  : 'Akademi 3-Fasa Industri & 8 Soal Praktik'}
              </h2>
              <p className="skill-modal-sub">
                {isEn
                  ? 'Master 400V R-S-T distribution, DOL, Forward-Reverse, Star-Delta (Y-Δ), Sequential, Manual-Auto & PFR protection.'
                  : 'Kuasai distribusi 400V R-S-T, DOL, Forward-Reverse, Star-Delta (Y-Δ), Sequential, Manual-Auto & proteksi PFR.'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-3p-academy"
            type="button"
            className="skill-skip-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close 3-Phase Academy' : 'Tutup Akademi 3-Phase'}
          >
            <span>{isEn ? 'Close' : 'Tutup'}</span>
            <X size={14} />
          </button>
        </div>

        {/* 4 Interactive Academy Tabs */}
        <div className="academy-tabs" role="tablist" aria-label="3-Phase Academy sections">
          <button
            id="tab-3p-scenarios"
            type="button"
            role="tab"
            aria-selected={tab === 'scenarios'}
            className={tab === 'scenarios' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('scenarios')}
          >
            <ClipboardCheck size={14} />
            <span>
              {isEn
                ? `8 Practice Labs (${completed3pCount}/${THREE_PHASE_SCENARIOS.length})`
                : `Latihan ${THREE_PHASE_SCENARIOS.length} Soal 3P (${completed3pCount}/${THREE_PHASE_SCENARIOS.length})`}
            </span>
          </button>
          <button
            id="tab-3p-tutorials"
            type="button"
            role="tab"
            aria-selected={tab === 'tutorials'}
            className={tab === 'tutorials' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('tutorials')}
          >
            <Compass size={14} />
            <span>{isEn ? '3 Live Demos' : '3 Demo Cepat'}</span>
          </button>
          <button
            id="tab-3p-basics"
            type="button"
            role="tab"
            aria-selected={tab === 'basics'}
            className={tab === 'basics' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('basics')}
          >
            <BookOpen size={14} />
            <span>{isEn ? '400V vs 230V' : 'Dasar 400V vs 230V'}</span>
          </button>
          <button
            id="tab-3p-components"
            type="button"
            role="tab"
            aria-selected={tab === 'components'}
            className={tab === 'components' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('components')}
          >
            <Cpu size={14} />
            <span>{isEn ? 'Industrial Parts' : 'Kamus Alat 3P'}</span>
          </button>
        </div>

        {/* TAB 0: 8 Structured 3-Phase Industrial Scenarios */}
        {tab === 'scenarios' && (
          <div className="guidebook-scenarios-wrap">
            <div className="guidebook-scenarios-head">
              <div>
                <strong>
                  {isEn
                    ? `3-Phase Industrial Practice · ${completed3pCount} / ${THREE_PHASE_SCENARIOS.length} Completed`
                    : `Praktikum Industri 3-Fasa · ${completed3pCount} / ${THREE_PHASE_SCENARIOS.length} Selesai`}
                </strong>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                  {isEn
                    ? 'Every lab places exact unwired 3-phase hardware on the board with a real-time pass/fail checklist.'
                    : 'Setiap soal langsung menata komponen 3-fasa di papan (tanpa kabel) lengkap dengan checklist lulus real-time.'}
                </p>
              </div>
            </div>
            <div className="scenario-cards-grid">
              {THREE_PHASE_SCENARIOS.map((scn) => {
                const isDone = completedScenarioIds.includes(scn.id)
                const isActive = activeScenarioId === scn.id
                const showHint = expandedHintId === scn.id
                return (
                  <article
                    key={scn.id}
                    id={`scenario-3p-card-${scn.number}`}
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
                          {isEn ? `3P Lab #${scn.number}` : `Soal 3P #${scn.number}`}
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
                              ? 'Fundamental'
                              : 'Dasar 3P'
                            : isEn
                              ? 'Industrial'
                              : 'Industri'}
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
                      {(isEn ? scn.toolsEn : scn.toolsId).map((tool) => (
                        <span key={tool} className="scenario-tool-chip">
                          {tool}
                        </span>
                      ))}
                    </div>

                    {showHint && (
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
                          setExpandedHintId((prev) => (prev === scn.id ? null : scn.id))
                        }
                      >
                        <Lightbulb size={13} />
                        <span>
                          {showHint
                            ? isEn
                              ? 'Hide Hint'
                              : 'Tutup Petunjuk'
                            : isEn
                              ? 'Wiring Hint'
                              : 'Petunjuk'}
                        </span>
                      </button>
                      <button
                        id={`btn-start-3p-scn-${scn.number}`}
                        type="button"
                        className="academy-btn-primary"
                        onClick={() => {
                          onStartScenario?.(scn)
                          onClose()
                        }}
                      >
                        <Play size={12} />
                        <span>
                          {isActive
                            ? isEn
                              ? 'Restart Lab'
                              : 'Ulangi Soal'
                            : isEn
                              ? 'Start Lab'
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

        {/* TAB 1: Interactive Tutorials */}
        {tab === 'tutorials' && (
          <div className="academy-tutorials-grid">
            {TUTORIAL_PATHS.map((item) => {
              const isCurrent = activeExercise === item.exerciseId
              const outcomes = isEn ? item.outcomesEn : item.outcomesId
              return (
                <div
                  key={item.exerciseId}
                  className={
                    isCurrent
                      ? 'academy-tutorial-card academy-tutorial-active'
                      : 'academy-tutorial-card'
                  }
                >
                  <div className="academy-tutorial-top">
                    <span className={`skill-tier-badge ${item.badgeClass}`}>
                      {item.levelBadge} · {isEn ? item.difficultyEn : item.difficultyId}
                    </span>
                    <span className="academy-steps-pill">
                      {item.stepsCount} {isEn ? 'wires' : 'kabel'}
                    </span>
                  </div>
                  <h3>{isEn ? item.titleEn : item.titleId}</h3>
                  <p>{isEn ? item.descEn : item.descId}</p>
                  <div className="academy-outcomes">
                    {outcomes.map((o) => (
                      <span key={o} className="academy-outcome-chip">
                        <CheckCircle2 size={11} />
                        {o}
                      </span>
                    ))}
                  </div>
                  <div className="academy-tutorial-actions">
                    <button
                      id={`btn-start-tutorial-${item.exerciseId}`}
                      type="button"
                      className="academy-btn-primary"
                      onClick={() => onStartTutorial(item.exerciseId, false)}
                    >
                      <Compass size={13} />
                      <span>
                        {isEn ? 'Start Guided Tutorial' : 'Mulai Tutorial Rakit'}
                      </span>
                    </button>
                    <button
                      id={`btn-demo-tutorial-${item.exerciseId}`}
                      type="button"
                      className="academy-btn-secondary"
                      onClick={() => onStartTutorial(item.exerciseId, true)}
                    >
                      <Play size={13} />
                      <span>{isEn ? 'Watch Live Demo' : 'Lihat Demo Jadi'}</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* TAB 2: 400V vs 230V Visual Primer */}
        {tab === 'basics' && (
          <div className="academy-basics-layout">
            <div className="academy-diagram-box">
              <svg
                viewBox="0 0 360 215"
                className="academy-voltage-svg"
                role="img"
                aria-label="3-Phase 400V Line-to-Line and 230V Line-to-Neutral Star Vector Diagram"
              >
                {/* 400V Triangle edges */}
                <line x1="180" y1="28" x2="62" y2="176" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 4" />
                <line x1="180" y1="28" x2="298" y2="176" stroke="#92400E" strokeWidth="2.5" strokeDasharray="5 4" />
                <line x1="62" y1="176" x2="298" y2="176" stroke="#1E293B" strokeWidth="2.5" strokeDasharray="5 4" />
                {/* 230V Star lines to Neutral */}
                <line x1="180" y1="28" x2="180" y2="124" stroke="#0284C7" strokeWidth="2.2" />
                <line x1="62" y1="176" x2="180" y2="124" stroke="#0284C7" strokeWidth="2.2" />
                <line x1="298" y1="176" x2="180" y2="124" stroke="#0284C7" strokeWidth="2.2" />

                {/* 400V Labels */}
                <rect x="68" y="80" width="56" height="20" rx="10" fill="#FEF2F2" stroke="#FCA5A5" />
                <text x="96" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B91C1C">400V</text>
                <rect x="236" y="80" width="56" height="20" rx="10" fill="#FEF2F2" stroke="#FCA5A5" />
                <text x="264" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B91C1C">400V</text>
                <rect x="152" y="182" width="56" height="20" rx="10" fill="#FEF2F2" stroke="#FCA5A5" />
                <text x="180" y="196" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B91C1C">400V</text>

                {/* 230V Label */}
                <rect x="188" y="66" width="52" height="19" rx="9" fill="#E0F2FE" stroke="#7DD3FC" />
                <text x="214" y="79" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369A1">230V</text>

                {/* Phase Nodes */}
                <circle cx="180" cy="28" r="17" fill="#DC2626" />
                <text x="180" y="32" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">L1/R</text>
                <circle cx="62" cy="176" r="17" fill="#92400E" />
                <text x="62" y="180" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">L2/S</text>
                <circle cx="298" cy="176" r="17" fill="#1E293B" />
                <text x="298" y="180" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">L3/T</text>
                <circle cx="180" cy="124" r="15" fill="#0284C7" />
                <text x="180" y="128" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">N</text>
              </svg>
              <p className="academy-diagram-caption">
                {isEn
                  ? 'Line-to-Line (R–S / S–T / T–R) = 400V AC · Any Phase to Neutral = 230V AC'
                  : 'Antar-Fasa (R–S / S–T / T–R) = 400V AC · Fasa ke Netral = 230V AC'}
              </p>
            </div>

            <div className="academy-basics-points">
              <div className="academy-fact-card">
                <strong>
                  {isEn ? '1. Standard IEC/PUIL 3-Phase Colors' : '1. Standar Warna Kabel 3-Phase PUIL'}
                </strong>
                <div className="academy-color-legend">
                  <span><i style={{ background: '#DC2626' }} /> L1 / R ({isEn ? 'Red' : 'Merah'})</span>
                  <span><i style={{ background: '#92400E' }} /> L2 / S ({isEn ? 'Brown' : 'Cokelat'})</span>
                  <span><i style={{ background: '#1E293B' }} /> L3 / T ({isEn ? 'Black' : 'Hitam'})</span>
                  <span><i style={{ background: '#0284C7' }} /> N ({isEn ? 'Blue · 0V' : 'Biru · 0V'})</span>
                  <span>
                    <i
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(135deg, #16A34A 0 4px, #FACC15 4px 8px)',
                      }}
                    />{' '}
                    PE (Ground)
                  </span>
                </div>
              </div>

              <div className="academy-fact-card">
                <strong>
                  {isEn ? '2. Power Loop (400V) vs Control Loop (230V)' : '2. Bedakan Rangkaian Daya (400V) & Kontrol (230V)'}
                </strong>
                <p>
                  {isEn
                    ? 'Power Loop feeds R-S-T (400V) through MCB 3P & Contactor 1-2/3-4/5-6 directly to Motor U1-V1-W1 (NO Neutral!). Control Loop uses just 1 Phase (L1) + Neutral (N) = 230V through TOR, STOP, and START to energize coil A1–A2.'
                    : 'Rangkaian Daya menyalurkan R-S-T (400V) lewat MCB 3P & Kontaktor 1-2/3-4/5-6 ke Motor U1-V1-W1 (TANPA Netral!). Rangkaian Kontrol hanya butuh 1 Fasa (L1) + Netral (N) = 230V lewat TOR, STOP, & START untuk mengaktifkan koil A1–A2.'}
                </p>
              </div>

              <div className="academy-fact-card">
                <strong>
                  {isEn ? '3. Never Bridge Two Phases Together!' : '3. Jangan Pernah Hubungkan 2 Fasa Berbeda!'}
                </strong>
                <p>
                  {isEn
                    ? 'Connecting R to S or L1 to L3 creates a violent 400V phase-to-phase short circuit. Always use 21–22 NC cross-interlock on Forward–Reverse starters.'
                    : 'Menyambung R ke S atau L1 ke L3 langsung menimbulkan korsleting 400V antar-fasa. Wajib pasang interlock NC 21–22 pada rangkaian Maju–Mundur.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Starter Hardware Dictionary */}
        {tab === 'components' && (
          <div className="academy-parts-grid">
            {STARTER_PARTS.map((part) => (
              <div key={part.code} className="academy-part-card">
                <div className="academy-part-head">
                  <span
                    className="academy-part-code"
                    style={{ backgroundColor: part.color }}
                  >
                    {part.code}
                  </span>
                  <strong>{isEn ? part.nameEn : part.nameId}</strong>
                </div>
                <div className="academy-part-terminals">{part.terminals}</div>
                <p>{isEn ? part.roleEn : part.roleId}</p>
                <div className="academy-part-tip">
                  💡 {isEn ? part.tipEn : part.tipId}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="skill-modal-foot">
          <ShieldCheck size={14} color="#16A34A" />
          <span>
            {isEn
              ? 'Pro Tip: Use AVO Meter (A) on any two phases (R–S) to confirm 400V AC, or Phase–Neutral (R–N) to confirm 230V AC!'
              : 'Tips Praktikum: Gunakan AVO Meter (A) pada 2 fasa (R–S) untuk ukur 400V AC, atau Fasa–Netral (R–N) untuk ukur 230V AC!'}
          </span>
        </div>
      </div>
    </div>
  )
}
