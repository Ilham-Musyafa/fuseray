import { Check, Copy, PackageCheck, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  computeCircuitBom,
  formatBomText,
} from '../../utils/bomEstimator'
import type { BoardComponentDef, Locale, WireConnection } from '../../types/circuit'

interface BomEstimatorModalProps {
  open: boolean
  onClose: () => void
  components: BoardComponentDef[]
  wires: WireConnection[]
  voltage: number
  locale: Locale
}

export function BomEstimatorModal({
  open,
  onClose,
  components,
  wires,
  voltage,
  locale,
}: BomEstimatorModalProps) {
  const isEn = locale === 'en'
  const [copied, setCopied] = useState(false)

  const report = useMemo(
    () => computeCircuitBom(components, wires, voltage),
    [components, wires, voltage],
  )

  if (!open) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatBomText(report, isEn))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bom-modal-title"
      onClick={onClose}
    >
      <div
        className="bom-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bom-modal-head">
          <div className="bom-modal-title-wrap">
            <span className="bom-modal-icon" aria-hidden="true">
              <PackageCheck size={18} />
            </span>
            <div>
              <h2 id="bom-modal-title">
                {isEn ? 'Estimated Materials (BOM)' : 'Estimasi Bahan & Kabel (BOM / RAB)'}
              </h2>
              <p>
                {isEn
                  ? 'Automatic PUIL / IEC hardware & cable sizing from your live panel'
                  : 'Perhitungan otomatis alat, panjang kabel (+15%), & ukuran standar PUIL'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="bom-close-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close BOM modal' : 'Tutup estimasi bahan'}
          >
            <X size={16} />
          </button>
        </div>

        <div className="bom-kpi-grid">
          <div className="bom-kpi-box">
            <span>{isEn ? 'Total Load' : 'Total Beban'}</span>
            <strong>{report.totalWatts} W</strong>
          </div>
          <div className="bom-kpi-box">
            <span>{isEn ? 'Current' : 'Arus'}</span>
            <strong>{report.totalAmps.toFixed(2)} A</strong>
          </div>
          <div className="bom-kpi-box">
            <span>{isEn ? 'Suggested MCB' : 'Saran MCB'}</span>
            <strong>{report.recommendedMcb}</strong>
          </div>
          <div className="bom-kpi-box">
            <span>{isEn ? 'PUIL Cable Size' : 'Ukuran Kabel'}</span>
            <strong>{report.recommendedWireSizeMm2}</strong>
          </div>
        </div>

        <div className="bom-section">
          <h3>{isEn ? 'Installed Components' : 'Daftar Komponen Terpasang'}</h3>
          <ul className="bom-list">
            {report.items.map((item) => (
              <li key={item.key} className="bom-list-row">
                <span className="bom-row-name">
                  {isEn ? item.labelEn : item.labelId}
                </span>
                <span className="bom-row-meta">
                  {item.totalWatts > 0 && <em>{item.totalWatts}W</em>}
                  <strong>× {item.qty}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bom-section">
          <h3>
            {isEn
              ? `Cable Estimate (${report.totalWireMeters.toFixed(1)} m total)`
              : `Estimasi Kabel (Total ${report.totalWireMeters.toFixed(1)} m)`}
          </h3>
          <ul className="bom-list">
            {report.cables.map((cable) => (
              <li key={cable.group} className="bom-list-row">
                <span className="bom-row-name">
                  <span
                    className="bom-color-dot"
                    style={{ backgroundColor: cable.colorHex }}
                    aria-hidden="true"
                  />
                  {isEn ? cable.labelEn : cable.labelId}
                </span>
                <span className="bom-row-meta">
                  <em>{cable.recommendedSizeMm2}</em>
                  <strong>{cable.meters.toFixed(1)} m</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bom-modal-foot">
          <button
            id="btn-copy-bom"
            type="button"
            className="bom-copy-btn"
            onClick={() => void handleCopy()}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>
              {copied
                ? isEn
                  ? 'Copied!'
                  : 'Tersalin!'
                : isEn
                  ? 'Copy BOM Summary'
                  : 'Salin Daftar Bahan'}
            </span>
          </button>
          <button type="button" className="bom-done-btn" onClick={onClose}>
            {isEn ? 'Done' : 'Selesai'}
          </button>
        </div>
      </div>
    </div>
  )
}
