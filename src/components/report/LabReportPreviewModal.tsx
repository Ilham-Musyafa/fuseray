import { CheckCircle2, FileText, Printer, ShieldAlert, X } from 'lucide-react'
import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  SimulationResult,
  WireConnection,
} from '../../types/circuit'
import type { MentorPipelineResult } from '../../agents/mentorPipeline'
import { EXERCISES } from '../../i18n/translations'
import {
  REGIONAL_STANDARDS,
  type RegionalStandardId,
} from '../../data/regionalStandards'

interface LabReportPreviewModalProps {
  open: boolean
  locale: Locale
  exerciseId: ExerciseId
  regionalStandard: RegionalStandardId
  components: BoardComponentDef[]
  wires: WireConnection[]
  sim: SimulationResult
  mentorReport: MentorPipelineResult | null
  completedCount: number
  onPrint: () => void
  onClose: () => void
}

export function LabReportPreviewModal({
  open,
  locale,
  exerciseId,
  regionalStandard,
  components,
  wires,
  sim,
  mentorReport,
  completedCount,
  onPrint,
  onClose,
}: LabReportPreviewModalProps) {
  if (!open) return null

  const isEn = locale === 'en'
  const exercise = EXERCISES.find((e) => e.id === exerciseId)
  const std = REGIONAL_STANDARDS[regionalStandard]
  const score = mentorReport?.inspector.complianceScore ?? (sim.isSafePass ? 100 : 0)
  const hasCriticalViolation =
    sim.shortCircuit ||
    sim.mcbTripped ||
    sim.violations.some((v) => v.severity === 'error')
  const risk =
    mentorReport?.inspector.riskLevel ??
    (hasCriticalViolation
      ? 'CRITICAL'
      : sim.violations.length > 0
        ? 'WARNING'
        : 'SAFE')

  const riskLabel =
    risk === 'CRITICAL'
      ? isEn
        ? 'CRITICAL'
        : 'BAHAYA'
      : risk === 'WARNING'
        ? isEn
          ? 'WARNING'
          : 'PERINGATAN'
        : isEn
          ? 'SAFE'
          : 'AMAN'

  return (
    <div
      id="lab-report-preview-backdrop"
      className="hw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-report-preview-title"
      onClick={onClose}
    >
      <div
        id="lab-report-preview-modal"
        className="report-preview-card"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="report-preview-head">
          <div className="report-preview-title-wrap">
            <span className="report-preview-icon">
              <FileText size={16} />
            </span>
            <div>
              <h2 id="lab-report-preview-title" className="report-preview-title">
                {isEn ? 'Lab Report Preview' : 'Pratinjau Laporan Praktikum'}
              </h2>
              <p className="report-preview-sub">
                {exercise
                  ? isEn
                    ? exercise.titleEn
                    : exercise.titleId
                  : exerciseId}{' '}
                · {std.shortLabel}
              </p>
            </div>
          </div>
          <button
            id="btn-close-report-preview"
            type="button"
            className="hw-modal-close"
            onClick={onClose}
            aria-label={isEn ? 'Close preview' : 'Tutup pratinjau'}
          >
            <X size={16} />
          </button>
        </header>

        <div className="report-preview-body">
          <div className="report-preview-metrics">
            <div className="report-metric-box">
              <span className="report-metric-label">
                {isEn ? 'Safety Score' : 'Skor Keamanan'}
              </span>
              <strong
                className={`report-metric-val ${
                  risk === 'CRITICAL'
                    ? 'metric-danger'
                    : risk === 'WARNING'
                      ? 'metric-warn'
                      : 'metric-safe'
                }`}
              >
                {score}/100 · {riskLabel}
              </strong>
            </div>
            <div className="report-metric-box">
              <span className="report-metric-label">
                {isEn ? 'Load & Current' : 'Daya & Arus'}
              </span>
              <strong className="report-metric-val">
                {sim.loadWatts}W ({sim.loadAmps.toFixed(2)}A)
              </strong>
            </div>
            <div className="report-metric-box">
              <span className="report-metric-label">
                {isEn ? 'Parts & Wires' : 'Komponen & Kabel'}
              </span>
              <strong className="report-metric-val">
                {components.length} · {wires.length}{' '}
                {isEn ? 'wires' : 'kabel'}
              </strong>
            </div>
            <div className="report-metric-box">
              <span className="report-metric-label">
                {isEn ? 'Completed Modules' : 'Modul Selesai'}
              </span>
              <strong className="report-metric-val">
                {completedCount}/{EXERCISES.length}
              </strong>
            </div>
          </div>

          <div className="report-preview-section">
            <h3>
              {isEn ? 'Inspection Findings' : 'Ringkasan Pemeriksaan'}
            </h3>
            {sim.violations.length === 0 ? (
              <div className="report-ok-banner">
                <CheckCircle2 size={16} />
                <span>
                  {isEn
                    ? 'No wiring safety violations detected. Ready to print or save as PDF.'
                    : 'Tidak ada pelanggaran keselamatan kabel. Siap dicetak atau disimpan ke PDF.'}
                </span>
              </div>
            ) : (
              <ul className="report-violation-list">
                {sim.violations.map((v, idx) => (
                  <li key={`${v.code}-${idx}`} className="report-violation-item">
                    <ShieldAlert size={14} />
                    <div>
                      <strong>{isEn ? v.titleEn : v.titleId}</strong>
                      <p>{isEn ? v.detailEn : v.detailId}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="report-preview-foot">
          <button
            type="button"
            className="report-btn-secondary"
            onClick={onClose}
          >
            {isEn ? 'Close' : 'Tutup'}
          </button>
          <button
            id="btn-confirm-print-report"
            type="button"
            className="report-btn-primary"
            onClick={onPrint}
          >
            <Printer size={15} />
            <span>{isEn ? 'Print / Save PDF' : 'Cetak / Simpan PDF'}</span>
          </button>
        </footer>
      </div>
    </div>
  )
}
