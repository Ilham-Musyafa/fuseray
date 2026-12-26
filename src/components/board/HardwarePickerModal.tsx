import { useMemo, useState } from 'react'
import { ArrowLeftRight, Plus, Search, X } from 'lucide-react'
import {
  CATALOG_CATEGORIES,
  LIGHTING_HARDWARE_CATALOG,
  type CatalogCategoryId,
  type HardwareCatalogItem,
} from '../../data/lightingCatalog'
import type { ComponentKind, Locale } from '../../types/circuit'

interface HardwarePickerModalProps {
  open: boolean
  mode: 'add' | 'swap'
  swapTargetLabel?: string
  locale: Locale
  onSelect: (catalogId: string) => void
  onClose: () => void
}

function MiniHardwarePreview({ kind }: { kind: ComponentKind }) {
  return (
    <svg
      viewBox="0 0 88 64"
      className="hw-preview-svg"
      aria-hidden="true"
    >
      {/* Mechanical Rockers */}
      {kind === 'switch-single' && (
        <>
          <rect x="20" y="6" width="48" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="31" y="16" width="26" height="32" rx="4" fill="#E2E8F0" stroke="#16A34A" strokeWidth="1.6" />
          <line x1="36" y1="32" x2="52" y2="32" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="36" cy="32" r="2.3" fill="#0F172A" />
          <circle cx="52" cy="32" r="2.3" fill="#0F172A" />
        </>
      )}
      {kind === 'switch-series' && (
        <>
          <rect x="14" y="6" width="60" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="21" y="16" width="20" height="32" rx="4" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.4" />
          <rect x="47" y="16" width="20" height="32" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
          <text x="31" y="36" textAnchor="middle" fontSize="9" fontWeight="700" fill="#15803D">1</text>
          <text x="57" y="36" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">2</text>
        </>
      )}
      {kind === 'switch-triple' && (
        <>
          <rect x="10" y="6" width="68" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          {[16, 36, 56].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="16" width="16" height="32" rx="3" fill={idx === 0 ? '#DCFCE7' : '#E2E8F0'} stroke={idx === 0 ? '#16A34A' : '#64748B'} strokeWidth="1.3" />
              <text x={x + 8} y="35" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">{idx + 1}</text>
            </g>
          ))}
        </>
      )}
      {kind === 'switch-hotel' && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="24" y="15" width="40" height="34" rx="5" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
          <line x1="32" y1="32" x2="54" y2="23" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="32" r="2.5" fill="#0F172A" />
          <circle cx="54" cy="23" r="2.5" fill="#2563EB" />
          <circle cx="54" cy="41" r="2.5" fill="#94A3B8" />
        </>
      )}
      {kind === 'switch-cross' && (
        <>
          <rect x="14" y="6" width="60" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="22" y="15" width="44" height="34" rx="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <line x1="30" y1="24" x2="58" y2="40" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="30" y1="40" x2="58" y2="24" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {kind === 'switch-dpst' && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="8" fill="#F8FAFC" stroke="#DC2626" strokeWidth="1.6" />
          <rect x="25" y="17" width="38" height="30" rx="5" fill="#DC2626" />
          <text x="44" y="35" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">2P 20A</text>
        </>
      )}
      {kind === 'switch-pullcord' && (
        <>
          <rect x="20" y="6" width="48" height="36" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <circle cx="44" cy="24" r="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
          <line x1="44" y1="34" x2="44" y2="52" stroke="#475569" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="39" y="49" width="10" height="11" rx="4" fill="#16A34A" />
        </>
      )}
      {kind === 'switch-bell' && (
        <>
          <rect x="20" y="6" width="48" height="52" rx="8" fill="#F8FAFC" stroke="#D97706" strokeWidth="1.6" />
          <rect x="28" y="15" width="32" height="34" rx="6" fill="#FEF08A" stroke="#D97706" strokeWidth="1.4" />
          <text x="44" y="38" textAnchor="middle" fontSize="18">🔔</text>
        </>
      )}
      {kind === 'switch-combo' && (
        <>
          <rect x="10" y="8" width="68" height="48" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="16" y="16" width="22" height="32" rx="4" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.4" />
          <circle cx="58" cy="32" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
          <circle cx="53" cy="32" r="2.6" fill="#0F172A" />
          <circle cx="63" cy="32" r="2.6" fill="#0F172A" />
        </>
      )}

      {/* Smart & Sensor Switches */}
      {kind === 'switch-dimmer' && (
        <>
          <rect x="18" y="6" width="52" height="52" rx="8" fill="#F8FAFC" stroke="#D97706" strokeWidth="1.6" />
          <circle cx="44" cy="32" r="17" fill="#E2E8F0" stroke="#D97706" strokeWidth="1.8" />
          <circle cx="44" cy="32" r="11" fill="#1E293B" />
          <line x1="44" y1="32" x2="52" y2="24" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'ldr' && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="9" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
          <circle cx="44" cy="28" r="14" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="44" y="34" textAnchor="middle" fontSize="14">🌙</text>
        </>
      )}
      {(kind === 'switch-pir' ||
        kind === 'switch-timer' ||
        kind === 'switch-remote' ||
        kind === 'switch-smart' ||
        kind === 'switch-keycard') && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="9" fill="#1E293B" stroke="#22C55E" strokeWidth="1.6" />
          <circle cx="44" cy="31" r="15" fill="rgba(34,197,94,0.16)" stroke="#22C55E" strokeWidth="1.6" />
          <text x="44" y="37" textAnchor="middle" fontSize="15">
            {kind === 'switch-pir'
              ? '📡'
              : kind === 'switch-timer'
                ? '⏱️'
                : kind === 'switch-remote'
                  ? '📶'
                  : kind === 'switch-smart'
                    ? '📱'
                    : '💳'}
          </text>
        </>
      )}
      {kind === 'switch-touch' && (
        <>
          <rect x="20" y="6" width="48" height="52" rx="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <circle cx="44" cy="32" r="14" fill="rgba(56,189,248,0.2)" stroke="#38BDF8" strokeWidth="2" />
          <text x="44" y="37" textAnchor="middle" fontSize="13" fill="#38BDF8" fontWeight="700">⏻</text>
        </>
      )}

      {/* Protection & Junction */}
      {kind === 'mcb' && (
        <>
          <rect x="24" y="5" width="40" height="54" rx="6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <rect x="30" y="16" width="28" height="9" rx="3" fill="#16A34A" />
          <rect x="31" y="30" width="26" height="12" rx="3" fill="#0F172A" />
          <rect x="35" y="33" width="18" height="5" rx="2" fill="#FACC15" />
        </>
      )}
      {kind === 'elcb' && (
        <>
          <rect x="18" y="5" width="52" height="54" rx="6" fill="#F8FAFC" stroke="#2563EB" strokeWidth="1.6" />
          <rect x="24" y="15" width="40" height="10" rx="3" fill="#16A34A" />
          <rect x="26" y="31" width="36" height="16" rx="4" fill="#2563EB" />
          <text x="44" y="42" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">30mA T</text>
        </>
      )}
      {kind === 'junction-box' && (
        <>
          <rect x="14" y="10" width="60" height="44" rx="9" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.6" />
          <line x1="22" y1="22" x2="66" y2="22" stroke="#D97706" strokeWidth="2.5" strokeDasharray="4 3" />
          <line x1="22" y1="42" x2="66" y2="42" stroke="#0284C7" strokeWidth="2.5" strokeDasharray="4 3" />
          <text x="44" y="35" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">T-DOS</text>
        </>
      )}

      {/* Loads & Sockets */}
      {kind === 'lamp' && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="9" fill="#1E293B" stroke="#475569" strokeWidth="1.6" />
          <circle cx="44" cy="32" r="17" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2" />
          <path d="M 38 38 L 41 26 L 44 32 L 47 26 L 50 38" fill="none" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'lamp-tl' && (
        <>
          <rect x="8" y="12" width="72" height="40" rx="7" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
          <rect x="14" y="24" width="60" height="14" rx="7" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.6" />
        </>
      )}
      {kind === 'lamp-emergency' && (
        <>
          <rect x="12" y="10" width="64" height="44" rx="8" fill="#1E293B" stroke="#22C55E" strokeWidth="1.8" />
          <rect x="18" y="18" width="52" height="22" rx="4" fill="#16A34A" />
          <text x="44" y="33" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">EXIT</text>
        </>
      )}
      {kind === 'bell' && (
        <>
          <rect x="18" y="6" width="52" height="52" rx="9" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.6" />
          <circle cx="44" cy="32" r="16" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.6" />
          <text x="44" y="38" textAnchor="middle" fontSize="16">🔔</text>
        </>
      )}
      {kind === 'exhaust-fan' && (
        <>
          <rect x="18" y="6" width="52" height="52" rx="9" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
          <circle cx="44" cy="32" r="17" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <rect x="41.5" y="18" width="5" height="28" rx="2" fill="#38BDF8" />
          <rect x="30" y="29.5" width="28" height="5" rx="2" fill="#38BDF8" />
        </>
      )}
      {kind === 'socket' && (
        <>
          <rect x="16" y="6" width="56" height="52" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.6" />
          <circle cx="44" cy="32" r="18" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="37" cy="32" r="3.4" fill="#0F172A" />
          <circle cx="51" cy="32" r="3.4" fill="#0F172A" />
          <rect x="42.5" y="15" width="3" height="5" rx="1" fill="#D97706" />
          <rect x="42.5" y="44" width="3" height="5" rx="1" fill="#D97706" />
        </>
      )}
    </svg>
  )
}

export function HardwarePickerModal({
  open,
  mode,
  swapTargetLabel,
  locale,
  onSelect,
  onClose,
}: HardwarePickerModalProps) {
  const [activeCategory, setActiveCategory] = useState<CatalogCategoryId>('switches-mech')
  const [query, setQuery] = useState('')

  const filteredItems: HardwareCatalogItem[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q) {
      return LIGHTING_HARDWARE_CATALOG.filter(
        (item) =>
          item.nameEn.toLowerCase().includes(q) ||
          item.nameId.toLowerCase().includes(q) ||
          item.shortDescEn.toLowerCase().includes(q) ||
          item.shortDescId.toLowerCase().includes(q) ||
          item.standardBadge.toLowerCase().includes(q),
      )
    }
    return LIGHTING_HARDWARE_CATALOG.filter((item) => item.category === activeCategory)
  }, [activeCategory, query])

  if (!open) return null

  return (
    <div
      className="hw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'en' ? 'Lighting Hardware Catalog' : 'Katalog Komponen Penerangan'}
      onClick={onClose}
    >
      <div className="hw-modal-card" onClick={(e) => e.stopPropagation()}>
        <header className="hw-modal-header">
          <div className="hw-modal-title-group">
            <span className="hw-modal-icon">
              {mode === 'swap' ? <ArrowLeftRight size={16} /> : <Plus size={16} />}
            </span>
            <div>
              <h2 className="hw-modal-title">
                {mode === 'swap'
                  ? locale === 'en'
                    ? `Swap Hardware${swapTargetLabel ? `: ${swapTargetLabel}` : ''}`
                    : `Ganti Komponen${swapTargetLabel ? `: ${swapTargetLabel}` : ''}`
                  : locale === 'en'
                    ? `Lighting Hardware Library (${LIGHTING_HARDWARE_CATALOG.length} Components)`
                    : `Katalog Komponen Penerangan (${LIGHTING_HARDWARE_CATALOG.length} Alat)`}
              </h2>
              <p className="hw-modal-sub">
                {mode === 'swap'
                  ? locale === 'en'
                    ? 'Choose any switch or hardware below to replace the selected unit in-place.'
                    : 'Pilih saklar atau komponen di bawah untuk mengganti komponen terpilih di posisinya.'
                  : locale === 'en'
                    ? 'Click any visual preview card to place it onto your 2.5D panel.'
                    : 'Klik kartu preview gambar mana saja untuk menambahkannya ke papan 2.5D.'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-catalog"
            type="button"
            className="hw-modal-close"
            onClick={onClose}
            aria-label="Close catalog"
          >
            <X size={16} />
          </button>
        </header>

        <div className="hw-modal-controls">
          <div className="hw-cat-tabs" role="tablist">
            {CATALOG_CATEGORIES.map((cat) => {
              const count = LIGHTING_HARDWARE_CATALOG.filter(
                (i) => i.category === cat.id,
              ).length
              return (
                <button
                  key={cat.id}
                  id={`cat-tab-${cat.id}`}
                  type="button"
                  role="tab"
                  aria-selected={!query && activeCategory === cat.id}
                  className={
                    !query && activeCategory === cat.id
                      ? 'hw-cat-tab hw-cat-tab-active'
                      : 'hw-cat-tab'
                  }
                  onClick={() => {
                    setQuery('')
                    setActiveCategory(cat.id)
                  }}
                >
                  <span>{locale === 'en' ? cat.labelEn : cat.labelId}</span>
                  <span className="hw-cat-count">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="hw-search-wrap">
            <Search size={14} className="hw-search-icon" />
            <input
              id="hw-catalog-search"
              type="search"
              className="hw-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === 'en'
                  ? 'Search PIR, dimmer, timer, touch, T-Dos...'
                  : 'Cari PIR, dimmer, timer, sentuh, T-Dos...'
              }
            />
          </div>
        </div>

        <div className="hw-grid">
          {filteredItems.map((item) => (
            <button
              key={item.id}
              id={`hw-card-${item.id}`}
              type="button"
              className="hw-card"
              onClick={() => {
                onSelect(item.id)
                onClose()
              }}
            >
              <div className="hw-card-preview">
                <MiniHardwarePreview kind={item.kind} />
                <span className="hw-card-badge">{item.standardBadge}</span>
              </div>
              <div className="hw-card-body">
                <strong className="hw-card-name">
                  {locale === 'en' ? item.nameEn : item.nameId}
                </strong>
                <span className="hw-card-desc">
                  {locale === 'en' ? item.shortDescEn : item.shortDescId}
                </span>
                <div className="hw-card-pins">
                  {item.pins.map((p) => (
                    <span key={p.id} className="hw-pin-chip">
                      {p.label}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
