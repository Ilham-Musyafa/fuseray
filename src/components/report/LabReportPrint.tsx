import type { MentorPipelineResult } from '../../agents/mentorPipeline'
import { REGIONAL_STANDARDS, type RegionalStandardId } from '../../data/regionalStandards'
import { EXERCISES } from '../../i18n/translations'
import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  SimulationResult,
  WireConnection,
} from '../../types/circuit'
import { formatExamTimer } from '../../utils/examChallenge'

interface LabReportPrintProps {
  locale: Locale
  exerciseId: ExerciseId
  regionalStandard: RegionalStandardId
  components: BoardComponentDef[]
  wires: WireConnection[]
  sim: SimulationResult
  mentorReport: MentorPipelineResult | null
  completedCount: number
  examPassedSeconds: number | null
}

export function LabReportPrint({
  locale,
  exerciseId,
  regionalStandard,
  components,
  wires,
  sim,
  mentorReport,
  completedCount,
  examPassedSeconds,
}: LabReportPrintProps) {
  const exMeta = EXERCISES.find((e) => e.id === exerciseId)
  const std = REGIONAL_STANDARDS[regionalStandard]
  const compMap = new Map(components.map((c) => [c.id, c]))
  const generatedAt =
    locale === 'en' ? 'FuseRay Vocational Lab Sheet' : 'Lembar Praktikum FuseRay'

  return (
    <section className="print-report-sheet" aria-hidden="true">
      <header className="print-report-header">
        <div>
          <h1 className="print-report-title">
            ⚡ FuseRay — {locale === 'en' ? 'Vocational Electrical Practice Worksheet' : 'Lembar Kerja Praktikum Instalasi Listrik'}
          </h1>
          <p className="print-report-sub">
            {exMeta ? (locale === 'en' ? exMeta.titleEn : exMeta.titleId) : exerciseId} · {std.shortLabel}
          </p>
        </div>
        <div className="print-report-meta">
          <div>{generatedAt}</div>
          <div>
            {locale === 'en' ? 'This Device Progress' : 'Progres Perangkat Ini'}:{' '}
            <strong>
              {completedCount}/{EXERCISES.length}
            </strong>
          </div>
          {examPassedSeconds !== null && (
            <div>
              {locale === 'en' ? 'Self-Timed Practice' : 'Waktu Latihan Mandiri'}:{' '}
              <strong>{formatExamTimer(examPassedSeconds)}</strong>
            </div>
          )}
        </div>
      </header>

      <div className="print-student-row">
        <span>{locale === 'en' ? 'Student Name' : 'Nama Siswa'}: ____________________________</span>
        <span>{locale === 'en' ? 'Class / Group' : 'Kelas'}: ______________</span>
        <span>{locale === 'en' ? 'Date' : 'Tanggal'}: ______________</span>
      </div>

      <div className="print-kpi-grid">
        <div className="print-kpi-card">
          <span className="print-kpi-label">
            {locale === 'en' ? 'Compliance Score' : 'Skor Kepatuhan'}
          </span>
          <strong className="print-kpi-val">
            {mentorReport ? `${mentorReport.inspector.complianceScore}/100` : '—'}
          </strong>
        </div>
        <div className="print-kpi-card">
          <span className="print-kpi-label">
            {locale === 'en' ? 'Safety Verdict' : 'Status Keamanan'}
          </span>
          <strong className="print-kpi-val">
            {sim.isSafePass
              ? locale === 'en'
                ? 'SAFE PASS'
                : 'AMAN / LULUS'
              : sim.mcbTripped
                ? 'MCB TRIPPED'
                : 'REVIEW NEEDED'}
          </strong>
        </div>
        <div className="print-kpi-card">
          <span className="print-kpi-label">
            {locale === 'en' ? 'Measured Load' : 'Beban Terukur'}
          </span>
          <strong className="print-kpi-val">
            {sim.loadWatts}W ({sim.loadAmps}A)
          </strong>
        </div>
        <div className="print-kpi-card">
          <span className="print-kpi-label">
            {locale === 'en' ? 'Conductors' : 'Jumlah Kabel'}
          </span>
          <strong className="print-kpi-val">{wires.length}</strong>
        </div>
      </div>

      <h2 className="print-section-heading">
        {locale === 'en' ? '1. Wiring Netlist (Pin-to-Pin Connections)' : '1. Daftar Koneksi Kabel (Netlist)'}
      </h2>
      {wires.length === 0 ? (
        <p className="print-muted">
          {locale === 'en' ? 'No conductors wired yet.' : 'Belum ada kabel terpasang.'}
        </p>
      ) : (
        <table className="print-netlist-table">
          <thead>
            <tr>
              <th>#</th>
              <th>{locale === 'en' ? 'From Terminal' : 'Dari Terminal'}</th>
              <th>{locale === 'en' ? 'To Terminal' : 'Ke Terminal'}</th>
              <th>{locale === 'en' ? 'Conductor' : 'Jenis Kabel'}</th>
            </tr>
          </thead>
          <tbody>
            {wires.map((w, idx) => {
              const c1 = compMap.get(w.fromComponentId)
              const c2 = compMap.get(w.toComponentId)
              return (
                <tr key={w.id}>
                  <td>{idx + 1}</td>
                  <td>
                    {c1?.tag ?? w.fromComponentId} : <strong>{w.fromPinId}</strong>
                  </td>
                  <td>
                    {c2?.tag ?? w.toComponentId} : <strong>{w.toPinId}</strong>
                  </td>
                  <td>{w.wireType}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {mentorReport && (
        <>
          <h2 className="print-section-heading">
            {locale === 'en' ? '2. 3-Agent AI Mentor Inspection Summary' : '2. Ringkasan Inspeksi 3-Agent AI Mentor'}
          </h2>
          <div className="print-mentor-box">
            <p>
              <strong>Agent 1 (Inspector):</strong>{' '}
              {locale === 'en'
                ? mentorReport.inspector.summaryEn
                : mentorReport.inspector.summaryId}
            </p>
            <p>
              <strong>Agent 2 (Troubleshooter):</strong>{' '}
              {locale === 'en'
                ? mentorReport.troubleshooter.rootCauseEn
                : mentorReport.troubleshooter.rootCauseId}
            </p>
            <p>
              <strong>Agent 3 (Lab Coach):</strong>{' '}
              {locale === 'en'
                ? mentorReport.coach.nextChallengeEn
                : mentorReport.coach.nextChallengeId}
            </p>
          </div>
        </>
      )}

      <footer className="print-report-footer">
        Generated by FuseRay Interactive 2.5D Electrical Wiring Lab · https://fuseray.vercel.app
      </footer>
    </section>
  )
}
