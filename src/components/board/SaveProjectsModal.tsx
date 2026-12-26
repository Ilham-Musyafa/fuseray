import { useEffect, useState } from 'react'
import {
  Check,
  Clock,
  Cpu,
  FolderOpen,
  Layers,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
  X,
  Zap,
} from 'lucide-react'
import { LIGHTING_LAYOUTS } from '../../data/lightingExercises'
import type { Locale } from '../../types/circuit'
import type { SavedProject } from '../../utils/projectStorage'

export interface SaveProjectsModalProps {
  open: boolean
  locale: Locale
  projects: SavedProject[]
  activeProjectId: string | null
  defaultTitle: string
  currentWireCount: number
  currentComponentCount: number
  onSaveNew: (name: string) => void
  onUpdateActive: (id: string, name: string) => void
  onLoad: (project: SavedProject) => void
  onRename: (id: string, newName: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}

function formatRelativeDate(isoDate: string, locale: Locale): string {
  const ts = Date.parse(isoDate)
  if (Number.isNaN(ts)) return isoDate

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 45) {
    return locale === 'en' ? 'Just now' : 'Baru saja'
  }
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) {
    return locale === 'en' ? `${diffMin}m ago` : `${diffMin} mnt lalu`
  }
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) {
    return locale === 'en' ? `${diffHr}h ago` : `${diffHr} jam lalu`
  }
  const diffDays = Math.floor(diffHr / 24)
  if (diffDays < 30) {
    return locale === 'en' ? `${diffDays}d ago` : `${diffDays} hari lalu`
  }
  try {
    return new Date(ts).toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return isoDate.slice(0, 10)
  }
}

function getProjectComponentCount(project: SavedProject): number {
  const baseCount = LIGHTING_LAYOUTS[project.exerciseId]?.components.length ?? 0
  return baseCount + (project.customComponents?.length ?? 0)
}

export function SaveProjectsModal({
  open,
  locale,
  projects,
  activeProjectId,
  defaultTitle,
  currentWireCount,
  currentComponentCount,
  onSaveNew,
  onUpdateActive,
  onLoad,
  onRename,
  onDelete,
  onClose,
}: SaveProjectsModalProps) {
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null

  const [draftTitle, setDraftTitle] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const titleInput = draftTitle ?? activeProject?.name ?? defaultTitle

  const handleClose = () => {
    setDraftTitle(null)
    setRenamingId(null)
    setRenameDraft('')
    setConfirmDeleteId(null)
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (renamingId) {
          setRenamingId(null)
          setRenameDraft('')
        } else if (confirmDeleteId) {
          setConfirmDeleteId(null)
        } else {
          setDraftTitle(null)
          setRenamingId(null)
          setRenameDraft('')
          setConfirmDeleteId(null)
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, renamingId, confirmDeleteId, onClose])

  if (!open) return null

  const isEn = locale === 'en'
  const trimmedTitle = titleInput.trim()

  const handleSaveNew = () => {
    const finalName = trimmedTitle || defaultTitle
    setDraftTitle(null)
    onSaveNew(finalName)
  }

  const handleUpdateActive = () => {
    if (!activeProject) return
    const finalName = trimmedTitle || activeProject.name
    setDraftTitle(null)
    onUpdateActive(activeProject.id, finalName)
  }

  const beginRename = (project: SavedProject) => {
    setRenamingId(project.id)
    setRenameDraft(project.name)
  }

  const commitRename = (id: string) => {
    const cleaned = renameDraft.trim()
    if (cleaned) {
      onRename(id, cleaned)
    }
    setRenamingId(null)
    setRenameDraft('')
  }

  return (
    <div
      className="hw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Saved Wiring Projects' : 'Proyek Wiring Tersimpan'}
      onClick={handleClose}
    >
      <div
        className="hw-modal-card save-modal-card"
        style={{ inlineSize: 'min(680px, 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="hw-modal-header">
          <div className="hw-modal-title-group">
            <span className="hw-modal-icon">
              <Save size={16} />
            </span>
            <div>
              <h2 className="hw-modal-title">
                {isEn ? 'Saved Wiring Projects' : 'Proyek Wiring Tersimpan'}
              </h2>
              <p className="hw-modal-sub">
                {isEn
                  ? 'Save your current board snapshot locally or resume any saved electrical lab.'
                  : 'Simpan rangkaian papan saat ini di browser atau lanjutkan proyek lab tersimpan.'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-save-modal"
            type="button"
            className="hw-modal-close"
            onClick={handleClose}
            aria-label={isEn ? 'Close saved projects' : 'Tutup proyek tersimpan'}
          >
            <X size={16} />
          </button>
        </header>

        {/* Current Board Save Form */}
        <section
          className="save-form-box"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            padding: '0.8rem 0.9rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}
          >
            <label
              htmlFor="save-project-title-input"
              style={{
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
              }}
            >
              {isEn ? 'Project Title' : 'Nama Proyek'}
            </label>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                color: 'var(--text-secondary)',
              }}
            >
              {isEn
                ? `Current board: ${currentComponentCount} components · ${currentWireCount} wires`
                : `Papan aktif: ${currentComponentCount} komponen · ${currentWireCount} kabel`}
            </span>
          </div>

          <div
            className="save-form-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}
          >
            <input
              id="save-project-title-input"
              type="text"
              className="save-title-input"
              value={titleInput}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (activeProject) {
                    handleUpdateActive()
                  } else {
                    handleSaveNew()
                  }
                }
              }}
              placeholder={
                isEn
                  ? 'e.g. Hotel Corridor 2-Way Lab'
                  : 'cth. Latihan Saklar Hotel Koridor'
              }
              style={{
                flex: '1 1 220px',
                padding: '0.44rem 0.72rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-surface-solid)',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                outline: 'none',
              }}
            />

            {activeProject && (
              <button
                id="btn-update-active-project"
                type="button"
                className="ctx-btn ctx-btn-primary"
                onClick={handleUpdateActive}
                style={{ padding: '0.44rem 0.78rem', fontSize: '0.75rem' }}
              >
                <RefreshCw size={13} />
                <span>
                  {isEn ? 'Update Active Save' : 'Perbarui Simpanan Aktif'}
                </span>
              </button>
            )}

            <button
              id="btn-save-new-project"
              type="button"
              className={
                activeProject ? 'ctx-btn' : 'ctx-btn ctx-btn-primary'
              }
              onClick={handleSaveNew}
              style={{ padding: '0.44rem 0.78rem', fontSize: '0.75rem' }}
            >
              <Save size={13} />
              <span>
                {activeProject
                  ? isEn
                    ? 'Save as New'
                    : 'Simpan Baru'
                  : isEn
                    ? 'Save Current Work'
                    : 'Simpan Proyek Saat Ini'}
              </span>
            </button>
          </div>
        </section>

        {/* Saved Projects List */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.74rem',
            fontWeight: 700,
            color: 'var(--text-secondary)',
            paddingInline: '0.15rem',
          }}
        >
          <span>
            {isEn
              ? `Saved Snapshots (${projects.length})`
              : `Daftar Proyek Tersimpan (${projects.length})`}
          </span>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 500,
              color: 'var(--text-muted)',
            }}
          >
            {isEn
              ? 'Stored on this device · Use Export JSON to move computers'
              : 'Tersimpan di perangkat ini · Pakai Ekspor JSON untuk pindah PC'}
          </span>
        </div>

        <div
          className="save-projects-list"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
            overflowY: 'auto',
            paddingBlockEnd: '0.2rem',
            minBlockSize: '120px',
          }}
        >
          {projects.length === 0 ? (
            <div
              className="save-empty-state"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '2rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                textAlign: 'center',
              }}
            >
              <FolderOpen size={24} style={{ opacity: 0.6 }} />
              <strong style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                {isEn ? 'No saved projects yet' : 'Belum ada proyek tersimpan'}
              </strong>
              <span style={{ fontSize: '0.74rem' }}>
                {isEn
                  ? 'Enter a project name above and click "Save Current Work" to bookmark your circuit.'
                  : 'Masukkan nama proyek di atas lalu klik "Simpan Proyek Saat Ini" untuk menyimpan rangkaian.'}
              </span>
            </div>
          ) : (
            projects.map((project) => {
              const isActive = project.id === activeProjectId
              const isRenaming = renamingId === project.id
              const compCount = getProjectComponentCount(project)
              const moduleLabel =
                project.moduleId === 'motor3p'
                  ? isEn
                    ? '3-Phase Motor'
                    : 'Motor 3-Fasa'
                  : isEn
                    ? 'Lighting'
                    : 'Penerangan'

              return (
                <article
                  key={project.id}
                  id={`saved-project-${project.id}`}
                  className="save-project-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                    padding: '0.72rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: isActive
                      ? 'var(--bg-surface-solid)'
                      : 'var(--bg-elevated)',
                    border: isActive
                      ? '1.5px solid var(--accent-primary)'
                      : '1px solid var(--border-subtle)',
                    boxShadow: isActive
                      ? '0 2px 10px var(--accent-primary-soft)'
                      : 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.32rem',
                      flex: '1 1 250px',
                      minInlineSize: 0,
                    }}
                  >
                    {isRenaming ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <input
                          type="text"
                          value={renameDraft}
                          autoFocus
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              commitRename(project.id)
                            } else if (e.key === 'Escape') {
                              e.stopPropagation()
                              setRenamingId(null)
                              setRenameDraft('')
                            }
                          }}
                          style={{
                            flex: 1,
                            padding: '0.26rem 0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--accent-primary)',
                            backgroundColor: 'var(--bg-surface-solid)',
                            color: 'var(--text-primary)',
                            fontSize: '0.8rem',
                          }}
                        />
                        <button
                          type="button"
                          className="ctx-btn ctx-btn-primary"
                          onClick={() => commitRename(project.id)}
                          aria-label={isEn ? 'Confirm rename' : 'Simpan nama'}
                        >
                          <Check size={12} />
                        </button>
                        <button
                          type="button"
                          className="ctx-btn"
                          onClick={() => {
                            setRenamingId(null)
                            setRenameDraft('')
                          }}
                          aria-label={isEn ? 'Cancel rename' : 'Batal ubah nama'}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong
                          style={{
                            fontSize: '0.86rem',
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {project.name}
                        </strong>
                        {isActive && (
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.62rem',
                              fontWeight: 700,
                              padding: '0.08rem 0.42rem',
                              borderRadius: 'var(--radius-pill)',
                              backgroundColor: 'var(--status-safe-soft)',
                              color: 'var(--status-safe)',
                            }}
                          >
                            {isEn ? 'ACTIVE' : 'AKTIF'}
                          </span>
                        )}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                        fontSize: '0.7rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span
                        className="floating-comp-tag"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.24rem',
                        }}
                      >
                        {project.moduleId === 'motor3p' ? (
                          <Cpu size={10} />
                        ) : (
                          <Zap size={10} />
                        )}
                        <span>{moduleLabel}</span>
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.22rem',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        <Layers size={11} />
                        <span>
                          {isEn
                            ? `${compCount} comps · ${project.wires.length} wires`
                            : `${compCount} alat · ${project.wires.length} kabel`}
                        </span>
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.22rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <Clock size={11} />
                        <span>{formatRelativeDate(project.updatedAt, locale)}</span>
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      id={`btn-load-project-${project.id}`}
                      type="button"
                      className="ctx-btn ctx-btn-primary"
                      onClick={() => {
                        onLoad(project)
                        handleClose()
                      }}
                    >
                      <FolderOpen size={12} />
                      <span>{isEn ? 'Load' : 'Muat'}</span>
                    </button>
                    <button
                      id={`btn-rename-project-${project.id}`}
                      type="button"
                      className="ctx-btn"
                      onClick={() => beginRename(project)}
                      aria-label={isEn ? 'Rename project' : 'Ubah nama proyek'}
                    >
                      <Pencil size={12} />
                      <span>{isEn ? 'Rename' : 'Ubah'}</span>
                    </button>
                    {confirmDeleteId === project.id ? (
                      <>
                        <button
                          id={`btn-confirm-delete-project-${project.id}`}
                          type="button"
                          className="ctx-btn ctx-btn-danger"
                          onClick={() => {
                            onDelete(project.id)
                            setConfirmDeleteId(null)
                          }}
                          aria-label={isEn ? 'Confirm delete project' : 'Konfirmasi hapus proyek'}
                        >
                          <Check size={12} />
                          <span>{isEn ? 'Confirm?' : 'Yakin?'}</span>
                        </button>
                        <button
                          type="button"
                          className="ctx-btn"
                          onClick={() => setConfirmDeleteId(null)}
                          aria-label={isEn ? 'Cancel delete' : 'Batal hapus'}
                        >
                          <X size={12} />
                        </button>
                      </>
                    ) : (
                      <button
                        id={`btn-delete-project-${project.id}`}
                        type="button"
                        className="ctx-btn ctx-btn-danger"
                        onClick={() => setConfirmDeleteId(project.id)}
                        aria-label={isEn ? 'Delete project' : 'Hapus proyek'}
                      >
                        <Trash2 size={12} />
                        <span>{isEn ? 'Delete' : 'Hapus'}</span>
                      </button>
                    )}
                  </div>
                </article>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
