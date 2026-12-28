import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  Sparkles,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import type { CircuitLoadoutJson, Locale } from '../../types/circuit'
import {
  BLUEPRINT_EXAMPLES,
  type BlueprintBuildMode,
  type BlueprintLoadItem,
  type BlueprintSwitchTopology,
  buildLoadoutFromBlueprint,
  type CircuitBlueprint,
  parseCircuitDescription,
  parseVectorDiagramFile,
} from '../../utils/circuitBlueprintBuilder'

interface BlueprintImportModalProps {
  open: boolean
  locale: Locale
  onApplyLoadout: (
    loadout: CircuitLoadoutJson,
    summaryLabel: string,
  ) => void
  onClose: () => void
}

type ImporterTab = 'text' | 'file'

const SWITCH_OPTIONS: {
  id: BlueprintSwitchTopology
  labelEn: string
  labelId: string
}[] = [
  { id: 'sw-single', labelEn: 'Single-Pole (1-Way)', labelId: 'Saklar Tunggal' },
  { id: 'sw-series', labelEn: '2-Gang Series', labelId: 'Saklar Seri (2 Gang)' },
  { id: 'sw-triple', labelEn: '3-Gang Triple', labelId: 'Saklar Triple (3 Gang)' },
  { id: 'sw-hotel', labelEn: '2-Way Hotel (Pair)', labelId: 'Saklar Tukar / Hotel' },
  { id: 'sw-cross', labelEn: '3-Way Cross (3-Pt)', labelId: 'Saklar Silang (3 Titik)' },
  { id: 'sw-dimmer', labelEn: 'Rotary Dimmer', labelId: 'Saklar Dimmer' },
  { id: 'sw-ldr', labelEn: 'LDR Dusk Sensor', labelId: 'Sensor Cahaya LDR' },
  { id: 'sw-pir', labelEn: 'PIR Motion Sensor', labelId: 'Sensor Gerak PIR' },
  { id: 'sw-timer', labelEn: 'Time Switch', labelId: 'Saklar Timer' },
  { id: 'sw-dpst', labelEn: 'DPST 2-Pole', labelId: 'Saklar DPST 2-Kutub' },
]

const QUICK_LOAD_SPECS: {
  catalogId: string
  labelEn: string
  labelId: string
  defaultWatts: number
}[] = [
  { catalogId: 'load-lamp', labelEn: 'Ceiling Lamp', labelId: 'Lampu Plafon', defaultWatts: 18 },
  { catalogId: 'load-downlight', labelEn: 'Downlight LED', labelId: 'Lampu Downlight', defaultWatts: 12 },
  { catalogId: 'load-tl', labelEn: 'TL Tube Lamp', labelId: 'Lampu TL / Neon', defaultWatts: 18 },
  { catalogId: 'load-floodlight', labelEn: 'Outdoor Floodlight', labelId: 'Lampu Sorot (PE)', defaultWatts: 50 },
  { catalogId: 'load-exhaust', labelEn: 'Exhaust Fan', labelId: 'Kipas Exhaust', defaultWatts: 35 },
]

function createDefaultChecklistBlueprint(locale: Locale): CircuitBlueprint {
  return {
    title: locale === 'en' ? 'Diagram Reference Circuit' : 'Rangkaian Referensi Diagram',
    source: 'checklist',
    hasKwhMeter: false,
    hasElcb: false,
    hasRcbo: false,
    hasSpd: false,
    dualMcb: false,
    mcbAmps: 10,
    switchTopology: 'sw-single',
    loads: [{ catalogId: 'load-lamp', count: 1, watts: 18 }],
    socketCount: 1,
    detectedTokens: ['MCB C10', 'Single-Pole', '1× Lampu', '1× Stop Kontak'],
  }
}

export function BlueprintImportModal({
  open,
  locale,
  onApplyLoadout,
  onClose,
}: BlueprintImportModalProps) {
  const isEn = locale === 'en'
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [tab, setTab] = useState<ImporterTab>('text')
  const [buildMode, setBuildMode] = useState<BlueprintBuildMode>('auto-wire')
  const [isDragging, setIsDragging] = useState(false)
  const [textInput, setTextInput] = useState<string>(
    isEn ? BLUEPRINT_EXAMPLES[0].textEn : BLUEPRINT_EXAMPLES[0].textId,
  )
  const [fileBlueprint, setFileBlueprint] = useState<CircuitBlueprint>(() =>
    createDefaultChecklistBlueprint(locale),
  )
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null)
  const [referenceImageUrl, setReferenceImageUrl] = useState<string | null>(null)
  const [fileStatus, setFileStatus] = useState<{
    tone: 'info' | 'success' | 'error'
    text: string
  } | null>(null)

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

  useEffect(() => {
    return () => {
      if (referenceImageUrl) URL.revokeObjectURL(referenceImageUrl)
    }
  }, [referenceImageUrl])

  const textBlueprint = useMemo(
    () => parseCircuitDescription(textInput, locale, 'text'),
    [textInput, locale],
  )

  const activeBlueprint = tab === 'text' ? textBlueprint : fileBlueprint

  const previewLoadout = useMemo(
    () => buildLoadoutFromBlueprint(activeBlueprint, buildMode),
    [activeBlueprint, buildMode],
  )

  if (!open) return null

  const getLoadCount = (catalogId: string): number =>
    fileBlueprint.loads.find((l) => l.catalogId === catalogId)?.count ?? 0

  const adjustLoadCount = (catalogId: string, delta: number, defaultWatts: number) => {
    setFileBlueprint((prev) => {
      const totalOthers = prev.loads
        .filter((l) => l.catalogId !== catalogId)
        .reduce((s, l) => s + l.count, 0)
      const current = prev.loads.find((l) => l.catalogId === catalogId)?.count ?? 0
      const maxForThis = Math.max(0, 4 - totalOthers)
      const nextCount = Math.max(0, Math.min(maxForThis, current + delta))

      let nextLoads: BlueprintLoadItem[]
      if (nextCount === 0) {
        nextLoads = prev.loads.filter((l) => l.catalogId !== catalogId)
      } else if (current === 0) {
        nextLoads = [...prev.loads, { catalogId, count: nextCount, watts: defaultWatts }]
      } else {
        nextLoads = prev.loads.map((l) =>
          l.catalogId === catalogId ? { ...l, count: nextCount } : l,
        )
      }
      if (nextLoads.length === 0) {
        nextLoads = [{ catalogId: 'load-lamp', count: 1, watts: 18 }]
      }
      return {
        ...prev,
        directLoadout: undefined,
        loads: nextLoads,
      }
    })
  }

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return
    const lower = file.name.toLowerCase()
    setUploadedFilename(file.name)

    if (file.type.startsWith('image/') && !lower.endsWith('.svg')) {
      if (referenceImageUrl) URL.revokeObjectURL(referenceImageUrl)
      const objectUrl = URL.createObjectURL(file)
      setReferenceImageUrl(objectUrl)
      setFileBlueprint((prev) => ({
        ...prev,
        title: file.name.replace(/\.[^.]+$/, ''),
        source: 'checklist',
        directLoadout: undefined,
      }))
      setFileStatus({
        tone: 'info',
        text: isEn
          ? '100% Offline Image Reference loaded! Match the components on the right checklist, then click Build Live Simulation.'
          : 'Referensi gambar dimuat 100% Offline (Tanpa API)! Sesuaikan daftar komponen di sebelah kanan, lalu klik Muat ke Papan.',
      })
      return
    }

    if (referenceImageUrl) {
      URL.revokeObjectURL(referenceImageUrl)
      setReferenceImageUrl(null)
    }

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '')
        const parsed = parseVectorDiagramFile(text, file.name, locale)
        setFileBlueprint(parsed)
        setFileStatus({
          tone: 'success',
          text: isEn
            ? `Parsed ${file.name} offline (${parsed.source.toUpperCase()}) — ${parsed.detectedTokens.join(' · ')}`
            : `Berhasil membaca ${file.name} secara offline (${parsed.source.toUpperCase()}) — ${parsed.detectedTokens.join(' · ')}`,
        })
      } catch {
        setFileStatus({
          tone: 'error',
          text: isEn
            ? 'Could not parse file. Use .svg, .dxf, FuseRay .json, or an image (.png/.jpg/.webp).'
            : 'Gagal membaca file. Gunakan format .svg, .dxf, .json FuseRay, atau gambar referensi (.png/.jpg/.webp).',
        })
      }
    }
    reader.readAsText(file)
  }

  const compCount = previewLoadout.customComponents?.length ?? 0
  const wireCount = previewLoadout.wires.length

  const handleApply = () => {
    const label =
      buildMode === 'auto-wire'
        ? isEn
          ? `⚡ Blueprint "${activeBlueprint.title}" built (${compCount} parts, ${wireCount} PUIL wires)`
          : `⚡ Rangkaian "${activeBlueprint.title}" selesai dirakit (${compCount} alat, ${wireCount} kabel PUIL)`
        : isEn
          ? `🛠️ Blueprint "${activeBlueprint.title}" placed (${compCount} parts — ready for manual wiring)`
          : `🛠️ Komponen "${activeBlueprint.title}" ditaruh di rel DIN (${compCount} alat — siap latihan wiring)`
    onApplyLoadout(previewLoadout, label)
    onClose()
  }

  return (
    <div
      id="blueprint-import-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blueprint-modal-title"
      onClick={onClose}
    >
      <div
        className="academy-modal-card blueprint-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="skill-modal-head">
          <div className="skill-modal-brand">
            <span className="brand-mark blueprint-brand-mark" aria-hidden="true">
              <Sparkles size={16} strokeWidth={2.4} />
            </span>
            <div>
              <h2 id="blueprint-modal-title" className="skill-modal-title">
                {isEn
                  ? 'Offline Blueprint & Diagram Importer (Zero-API)'
                  : 'Import Diagram & Rakit Cepat (100% Offline · Tanpa API)'}
              </h2>
              <p className="skill-modal-sub">
                {isEn
                  ? 'Convert text BOMs, SVG/DXF schematics, FuseRay JSON, or reference images into a live PUIL simulation locally.'
                  : 'Ubah deskripsi teks, file SVG/DXF/JSON, atau gambar referensi menjadi simulasi papan PUIL langsung di browser.'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-blueprint"
            type="button"
            className="skill-skip-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close Blueprint Importer' : 'Tutup Import Blueprint'}
          >
            <span>{isEn ? 'Close' : 'Tutup'}</span>
            <X size={14} />
          </button>
        </div>

        {/* 2 Clean Segmented Mode Tabs */}
        <div className="blueprint-tabs" role="tablist" aria-label="Offline Blueprint Modes">
          <button
            id="tab-bp-text"
            type="button"
            role="tab"
            aria-selected={tab === 'text'}
            className={tab === 'text' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('text')}
          >
            <FileText size={14} />
            <span>
              {isEn ? 'Build from Text Description' : 'Rakit dari Deskripsi Teks'}
            </span>
          </button>
          <button
            id="tab-bp-file"
            type="button"
            role="tab"
            aria-selected={tab === 'file'}
            className={tab === 'file' ? 'academy-tab academy-tab-active' : 'academy-tab'}
            onClick={() => setTab('file')}
          >
            <FileCode2 size={14} />
            <span>
              {isEn ? 'Import File & Manual Builder' : 'Impor File & Susun Manual'}
            </span>
          </button>
        </div>

        {/* TAB 1: Text / BOM to Circuit */}
        {tab === 'text' && (
          <div className="blueprint-pane">
            <div className="blueprint-examples-row">
              <span className="blueprint-label">
                {isEn ? 'Quick presets:' : 'Contoh cepat:'}
              </span>
              {BLUEPRINT_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  id={`btn-bp-example-${ex.id}`}
                  type="button"
                  className="blueprint-example-chip"
                  onClick={() => setTextInput(isEn ? ex.textEn : ex.textId)}
                >
                  {isEn ? ex.labelEn : ex.labelId}
                </button>
              ))}
            </div>

            <textarea
              id="input-bp-description"
              className="blueprint-textarea"
              rows={3}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                isEn
                  ? 'Type components, e.g. ELCB 30mA, MCB 10A, 2-gang series switch, 2 downlight 18W, 1 socket...'
                  : 'Ketik daftar komponen, misal: ELCB 30mA, MCB 10A, saklar seri 2 gang, 2 lampu downlight 18W, 1 stop kontak...'
              }
            />

            <div className="blueprint-summary-card">
              <div className="blueprint-summary-head">
                <strong>
                  <CheckCircle2 size={14} color="#16A34A" />
                  <span>
                    {isEn
                      ? 'Circuit Components Preview'
                      : 'Pratinjau Komponen Rangkaian'}
                  </span>
                </strong>
                <span className="academy-steps-pill">
                  {compCount} {isEn ? 'parts' : 'alat'} · {wireCount}{' '}
                  {isEn ? 'wires' : 'kabel'}
                </span>
              </div>
              <div className="blueprint-token-list">
                {(previewLoadout.customComponents ?? []).map((comp) => (
                  <span key={comp.id} className="blueprint-token-chip">
                    {isEn ? comp.labelEn : comp.labelId}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Real Drag-and-Drop Dropzone + Symmetrical 6-Item Manual Builder */}
        {tab === 'file' && (
          <div className="blueprint-pane">
            <div
              className={
                isDragging
                  ? 'blueprint-dropzone blueprint-dropzone-active'
                  : 'blueprint-dropzone'
              }
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                handleFileSelected(e.dataTransfer.files?.[0])
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              id="btn-bp-choose-file"
            >
              <span className="blueprint-dropzone-icon" aria-hidden="true">
                <Upload size={22} />
              </span>
              <strong className="blueprint-dropzone-title">
                {uploadedFilename
                  ? `${uploadedFilename} (${isEn ? 'Click or drop to replace' : 'Klik atau lepas file untuk mengganti'})`
                  : isEn
                    ? 'Drag & drop .JSON, .SVG, or .DXF schematic here'
                    : 'Tarik & lepas file .JSON, .SVG, atau .DXF ke sini'}
              </strong>
              <span className="blueprint-dropzone-sub">
                {isEn
                  ? 'Or attach a .PNG/.JPG diagram image as a visual reference beside the checklist (offline — no AI OCR).'
                  : 'Atau lampirkan gambar .PNG/.JPG sebagai panduan referensi visual di samping daftar komponen (100% offline).'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".svg,.dxf,.json,image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleFileSelected(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>

            {fileStatus && (
              <div
                className={`blueprint-status-banner blueprint-status-${fileStatus.tone}`}
                role="status"
              >
                {fileStatus.text}
              </div>
            )}

            <div
              className={
                referenceImageUrl
                  ? 'blueprint-split-grid'
                  : 'blueprint-checklist-full'
              }
            >
              {referenceImageUrl && (
                <div className="blueprint-ref-image-box">
                  <div className="blueprint-ref-caption">
                    <ImageIcon size={13} />
                    <span>{isEn ? 'Reference Schematic' : 'Gambar Referensi'}</span>
                  </div>
                  <img
                    src={referenceImageUrl}
                    alt={uploadedFilename ?? 'Reference circuit diagram'}
                    className="blueprint-ref-img"
                    decoding="async"
                  />
                </div>
              )}

              {!fileBlueprint.directLoadout && (
                <div className="blueprint-checklist-box">
                  <div className="blueprint-checklist-section">
                    <span className="blueprint-label">
                      {isEn ? 'Protection & Panel' : 'Pengaman Panel'}
                    </span>
                    <div className="blueprint-toggle-row">
                      <button
                        type="button"
                        aria-pressed={fileBlueprint.hasKwhMeter}
                        className={
                          fileBlueprint.hasKwhMeter
                            ? 'blueprint-chip-toggle blueprint-chip-on'
                            : 'blueprint-chip-toggle'
                        }
                        onClick={() =>
                          setFileBlueprint((p) => ({ ...p, hasKwhMeter: !p.hasKwhMeter }))
                        }
                      >
                        kWh Meter
                      </button>
                      <button
                        type="button"
                        aria-pressed={fileBlueprint.hasElcb}
                        className={
                          fileBlueprint.hasElcb
                            ? 'blueprint-chip-toggle blueprint-chip-on'
                            : 'blueprint-chip-toggle'
                        }
                        onClick={() =>
                          setFileBlueprint((p) => ({
                            ...p,
                            hasElcb: !p.hasElcb,
                            hasRcbo: false,
                          }))
                        }
                      >
                        ELCB 30mA
                      </button>
                      <button
                        type="button"
                        aria-pressed={fileBlueprint.hasRcbo}
                        className={
                          fileBlueprint.hasRcbo
                            ? 'blueprint-chip-toggle blueprint-chip-on'
                            : 'blueprint-chip-toggle'
                        }
                        onClick={() =>
                          setFileBlueprint((p) => ({
                            ...p,
                            hasRcbo: !p.hasRcbo,
                            hasElcb: false,
                          }))
                        }
                      >
                        RCBO 10A
                      </button>
                      <button
                        type="button"
                        aria-pressed={fileBlueprint.dualMcb}
                        className={
                          fileBlueprint.dualMcb
                            ? 'blueprint-chip-toggle blueprint-chip-on'
                            : 'blueprint-chip-toggle'
                        }
                        onClick={() =>
                          setFileBlueprint((p) => ({ ...p, dualMcb: !p.dualMcb }))
                        }
                      >
                        {isEn ? '2× MCB Groups' : '2 Grup MCB'}
                      </button>
                    </div>
                  </div>

                  <div className="blueprint-checklist-section">
                    <label htmlFor="select-bp-switch" className="blueprint-label">
                      {isEn ? 'Switch / Control Topology' : 'Jenis Saklar / Kontrol'}
                    </label>
                    <select
                      id="select-bp-switch"
                      className="blueprint-select"
                      value={fileBlueprint.switchTopology}
                      onChange={(e) =>
                        setFileBlueprint((p) => ({
                          ...p,
                          switchTopology: e.target.value as BlueprintSwitchTopology,
                        }))
                      }
                    >
                      {SWITCH_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {isEn ? opt.labelEn : opt.labelId}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="blueprint-checklist-section">
                    <span className="blueprint-label">
                      {isEn ? 'Lamps & Sockets (max 4 loads + 3 sockets)' : 'Lampu & Stop Kontak (maks 4 beban + 3 stop kontak)'}
                    </span>
                    <div className="blueprint-steppers-grid">
                      {QUICK_LOAD_SPECS.map((spec) => {
                        const count = getLoadCount(spec.catalogId)
                        return (
                          <div key={spec.catalogId} className="blueprint-stepper-item">
                            <span>{isEn ? spec.labelEn : spec.labelId}</span>
                            <div className="blueprint-stepper-ctrl">
                              <button
                                type="button"
                                className="blueprint-step-btn"
                                onClick={() =>
                                  adjustLoadCount(spec.catalogId, -1, spec.defaultWatts)
                                }
                                aria-label={`Decrease ${spec.labelEn}`}
                              >
                                <Minus size={12} />
                              </button>
                              <strong>{count}</strong>
                              <button
                                type="button"
                                className="blueprint-step-btn"
                                onClick={() =>
                                  adjustLoadCount(spec.catalogId, 1, spec.defaultWatts)
                                }
                                aria-label={`Increase ${spec.labelEn}`}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        )
                      })}

                      <div className="blueprint-stepper-item">
                        <span>{isEn ? 'Wall Socket (PE)' : 'Stop Kontak (PE)'}</span>
                        <div className="blueprint-stepper-ctrl">
                          <button
                            type="button"
                            className="blueprint-step-btn"
                            onClick={() =>
                              setFileBlueprint((p) => ({
                                ...p,
                                socketCount: Math.max(0, p.socketCount - 1),
                              }))
                            }
                            aria-label="Decrease Wall Socket"
                          >
                            <Minus size={12} />
                          </button>
                          <strong>{fileBlueprint.socketCount}</strong>
                          <button
                            type="button"
                            className="blueprint-step-btn"
                            onClick={() =>
                              setFileBlueprint((p) => ({
                                ...p,
                                socketCount: Math.min(3, p.socketCount + 1),
                              }))
                            }
                            aria-label="Increase Wall Socket"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Build Mode Switch + Single Clean Offline Badge + Apply CTA */}
        <div className="blueprint-footer-actions">
          <div className="blueprint-mode-toggle" role="group" aria-label="Build mode">
            <button
              id="btn-bp-mode-autowire"
              type="button"
              aria-pressed={buildMode === 'auto-wire'}
              className={
                buildMode === 'auto-wire'
                  ? 'blueprint-mode-btn blueprint-mode-active'
                  : 'blueprint-mode-btn'
              }
              onClick={() => setBuildMode('auto-wire')}
            >
              <Zap size={13} />
              <span>
                {isEn ? 'Auto-Wire PUIL' : 'Rakit Kabel Otomatis'}
              </span>
            </button>
            <button
              id="btn-bp-mode-practice"
              type="button"
              aria-pressed={buildMode === 'components-only'}
              className={
                buildMode === 'components-only'
                  ? 'blueprint-mode-btn blueprint-mode-active'
                  : 'blueprint-mode-btn'
              }
              onClick={() => setBuildMode('components-only')}
            >
              <Wrench size={13} />
              <span>
                {isEn ? 'Components Only' : 'Taruh Alat Saja'}
              </span>
            </button>
          </div>

          <div className="blueprint-footer-right">
            <span className="blueprint-offline-pill">
              ⚡ {isEn ? '100% Offline · Free' : '100% Offline · Gratis'}
            </span>
            <button
              id="btn-apply-blueprint"
              type="button"
              className="academy-btn-primary blueprint-apply-btn"
              onClick={handleApply}
            >
              <Sparkles size={14} />
              <span>
                {isEn
                  ? `Build on Board (${compCount} parts · ${wireCount} wires)`
                  : `Muat ke Papan (${compCount} alat · ${wireCount} kabel)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
