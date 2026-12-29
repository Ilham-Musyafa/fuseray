import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Circle,
  Crosshair,
  GripVertical,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { REGIONAL_STANDARDS } from '../../data/regionalStandards'
import { useLabStore } from '../../store/useLabStore'
import type { SimulationResult } from '../../types/circuit'

interface LiveFocusPillProps {
  sim: SimulationResult
  is3Phase?: boolean
  onOpenMentor?: () => void
}

interface FocusRow {
  id: string
  state: 'ok' | 'active' | 'pending' | 'danger'
  text: string
  focusPins: string[]
}

interface PillPos {
  x: number
  y: number
}

const STORAGE_KEY = 'fuseray_live_focus_pos_v1'

function readSavedPos(): PillPos | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PillPos>
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return { x: parsed.x, y: parsed.y }
    }
  } catch {
    // ignore storage errors
  }
  return null
}

export function LiveFocusPill({
  sim,
  is3Phase = false,
  onOpenMentor,
}: LiveFocusPillProps) {
  const {
    locale,
    regionalStandard,
    wires,
    mcbClosed,
    highlightedPins,
    setHighlightedPins,
  } = useLabStore()

  const [expanded, setExpanded] = useState(false)
  const [pos, setPos] = useState<PillPos | null>(() => readSavedPos())
  const [isDragging, setIsDragging] = useState(false)
  const [openDown, setOpenDown] = useState(false)
  const [alignRight, setAlignRight] = useState(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    origX: number
    origY: number
    moved: boolean
  } | null>(null)
  const suppressClickRef = useRef(false)

  const isEn = locale === 'en'
  const std = REGIONAL_STANDARDS[regionalStandard]

  const getStageEl = (el: HTMLElement | null): HTMLElement | null =>
    (el?.closest('.board-stage-frame') as HTMLElement | null) ?? el?.parentElement ?? null

  const updateFlipDirection = (anchorEl: HTMLElement | null) => {
    const parent = getStageEl(anchorEl)
    if (!anchorEl || !parent) {
      setOpenDown(false)
      setAlignRight(false)
      return
    }
    const pRect = parent.getBoundingClientRect()
    const aRect = anchorEl.getBoundingClientRect()
    const centerY = aRect.top - pRect.top + aRect.height / 2
    const centerX = aRect.left - pRect.left + aRect.width / 2
    setOpenDown(centerY < pRect.height * 0.45)
    setAlignRight(centerX > pRect.width * 0.55)
  }

  // Clamp saved position whenever viewport resizes
  useEffect(() => {
    const clampToParent = () => {
      const el = containerRef.current
      const parent = getStageEl(el)
      if (!el || !parent) return
      setPos((prev) => {
        if (!prev) return prev
        const pRect = parent.getBoundingClientRect()
        const aRect = el.getBoundingClientRect()
        const minX = pRect.left + 8
        const minY = pRect.top + 8
        const maxX = Math.max(minX, pRect.right - aRect.width - 8)
        const maxY = Math.max(minY, pRect.bottom - aRect.height - 8)
        const nx = Math.min(Math.max(minX, prev.x), maxX)
        const ny = Math.min(Math.max(minY, prev.y), maxY)
        return nx === prev.x && ny === prev.y ? prev : { x: nx, y: ny }
      })
    }
    window.addEventListener('resize', clampToParent)
    return () => window.removeEventListener('resize', clampToParent)
  }, [])

  // Close popover cleanly on outside click or Escape
  useEffect(() => {
    if (!expanded) return
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setExpanded(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKey)
    }
  }, [expanded])

  const handleDragPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const el = containerRef.current
    if (!el) return
    const aRect = el.getBoundingClientRect()
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: aRect.left,
      origY: aRect.top,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleDragPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const ds = dragStateRef.current
    if (!ds || ds.pointerId !== e.pointerId) return
    const dx = e.clientX - ds.startX
    const dy = e.clientY - ds.startY
    if (!ds.moved && Math.hypot(dx, dy) < 5) return
    if (!ds.moved) {
      ds.moved = true
      setIsDragging(true)
    }
    const el = containerRef.current
    const parent = getStageEl(el)
    if (!el || !parent) return
    const pRect = parent.getBoundingClientRect()
    const pillBtn = el.querySelector<HTMLElement>('.live-focus-pill')
    const w = pillBtn ? pillBtn.offsetWidth : el.offsetWidth
    const h = pillBtn ? pillBtn.offsetHeight : el.offsetHeight
    const minX = pRect.left + 8
    const minY = pRect.top + 8
    const maxX = Math.max(minX, pRect.right - w - 8)
    const maxY = Math.max(minY, pRect.bottom - h - 8)
    const nextPos = {
      x: Math.min(Math.max(minX, ds.origX + dx), maxX),
      y: Math.min(Math.max(minY, ds.origY + dy), maxY),
    }
    setPos(nextPos)
    updateFlipDirection(el)
  }

  const handleDragPointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    const ds = dragStateRef.current
    if (!ds || ds.pointerId !== e.pointerId) return
    dragStateRef.current = null
    if (ds.moved) {
      suppressClickRef.current = true
      setIsDragging(false)
      setPos((latest) => {
        if (latest) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latest))
          } catch {
            // ignore storage errors
          }
        }
        return latest
      })
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }
  }

  const handleResetPos = () => {
    setPos(null)
    setOpenDown(false)
    setAlignRight(false)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore storage errors
    }
  }

  const { tone, pillText, rows, primaryPins } = useMemo(() => {
    const violations = sim.violations
    const firstViolation = violations[0]
    const allViolationPins = Array.from(
      new Set(violations.flatMap((v) => v.affectedPins)),
    )

    if (sim.shortCircuit || sim.mcbTripped) {
      return {
        tone: 'danger' as const,
        pillText: isEn
          ? 'MCB tripped · short circuit detected'
          : 'MCB trip · korsleting terdeteksi',
        primaryPins: allViolationPins,
        rows: [
          {
            id: 'trip',
            state: 'danger' as const,
            text: isEn
              ? 'Phase & Neutral touched directly without load'
              : 'Kabel Fasa & Netral bertemu langsung',
            focusPins: firstViolation?.affectedPins ?? [],
          },
          {
            id: 'reset',
            state: 'pending' as const,
            text: isEn
              ? 'Separate the wires, then turn MCB back ON'
              : 'Pisahkan kabel, lalu naikkan MCB kembali',
            focusPins: [],
          },
        ],
      }
    }

    if (violations.length > 0) {
      const builtRows: FocusRow[] = []
      const hasSwitchedNeutral = violations.some((v) =>
        v.code.toUpperCase().includes('NEUTRAL'),
      )
      if (!hasSwitchedNeutral && wires.length > 0) {
        builtRows.push({
          id: 'neutral-ok',
          state: 'ok',
          text: isEn
            ? 'Neutral wire (blue) routed cleanly'
            : 'Jalur Netral (biru) terhubung benar',
          focusPins: [],
        })
      }

      violations.slice(0, 3).forEach((v, idx) => {
        builtRows.push({
          id: v.code,
          state: idx === 0 ? 'active' : 'pending',
          text: (isEn ? v.titleEn : v.titleId)
            .replace(/^Pelanggaran PUIL:\s*/i, '')
            .replace(/^PUIL Violation:\s*/i, '')
            .replace(/Rel DIN \/ Boks Panel \(MCB C10\) Belum Ter-grounding \(PE\)/gi, 'Panel MCB belum terhubung ke Arde')
            .replace(/Stop Kontak Belum Terhubung Ground \(PE\)/gi, 'Arde (Ground) belum tersambung ke stop kontak'),
          focusPins: v.affectedPins,
        })
      })

      return {
        tone: 'active' as const,
        pillText: isEn
          ? `${violations.length} check${violations.length > 1 ? 's' : ''} needed`
          : `Memeriksa jalur · ${violations.length} perlu dicek`,
        primaryPins: allViolationPins,
        rows: builtRows,
      }
    }

    if (wires.length === 0) {
      return {
        tone: 'idle' as const,
        pillText: isEn
          ? 'Ready · connect wires from MCB'
          : 'Siap · sambungkan kabel dari MCB',
        primaryPins: [],
        rows: [
          {
            id: 'start-l',
            state: 'active' as const,
            text: isEn
              ? 'Connect Phase (red) from MCB to Switch'
              : 'Hubungkan kabel Fasa (merah) ke Saklar',
            focusPins: [],
          },
          {
            id: 'start-n',
            state: 'pending' as const,
            text: isEn
              ? 'Connect Neutral (blue) to the Lamp'
              : 'Sambungkan kabel Netral (biru) ke Lampu',
            focusPins: [],
          },
          {
            id: 'start-pe',
            state: 'pending' as const,
            text: isEn
              ? 'Attach Ground (green-yellow) for safety'
              : 'Pasang kabel Arde (hijau-kuning) untuk aman',
            focusPins: [],
          },
        ],
      }
    }

    return {
      tone: 'safe' as const,
      pillText: mcbClosed
        ? isEn
          ? 'Circuit safe · simulation live'
          : 'Rangkaian aman · simulasi aktif'
        : isEn
          ? 'Wiring safe · ready to turn ON'
          : 'Kabel aman · siap dinyalakan',
      primaryPins: [],
      rows: [
        {
          id: 'safe-l',
          state: 'ok' as const,
          text: isEn
            ? 'Phase (red) protected by MCB'
            : 'Jalur Fasa (merah) terlindungi MCB',
          focusPins: [],
        },
        {
          id: 'safe-n',
          state: 'ok' as const,
          text: isEn
            ? 'Neutral (blue) returns cleanly'
            : 'Jalur Netral (biru) terhubung benar',
          focusPins: [],
        },
        {
          id: 'safe-pe',
          state: 'ok' as const,
          text: isEn
            ? 'No safety violations detected'
            : 'Tidak ada pelanggaran keselamatan',
          focusPins: [],
        },
      ],
    }
  }, [sim, wires.length, mcbClosed, isEn])

  const displayVoltage = is3Phase ? 400 : std.voltage
  const telemetry =
    sim.loadWatts > 0 || mcbClosed
      ? `${displayVoltage}V · ${sim.loadAmps.toFixed(2)}A`
      : `${displayVoltage}V · ${wires.length} ${isEn ? 'wires' : 'kabel'}`

  const isBoardFocused =
    primaryPins.length > 0 &&
    primaryPins.every((p) => highlightedPins.includes(p))

  const handleToggleHighlight = () => {
    if (primaryPins.length === 0) return
    setHighlightedPins(isBoardFocused ? [] : primaryPins)
  }

  return (
    <div
      ref={containerRef}
      className={`live-focus-anchor ${pos ? 'is-custom-pos' : ''} ${isDragging ? 'is-dragging' : ''}`}
      style={
        pos
          ? { transform: `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)` }
          : undefined
      }
    >
      <button
        id="btn-live-focus-pill"
        type="button"
        className={`live-focus-pill tone-${tone} ${expanded ? 'is-open' : ''}`}
        aria-expanded={expanded}
        aria-controls="live-focus-popover"
        title={isEn ? 'Click to expand · Drag to move' : 'Klik untuk buka · Seret untuk memindahkan'}
        onPointerDown={handleDragPointerDown}
        onPointerMove={handleDragPointerMove}
        onPointerUp={handleDragPointerEnd}
        onPointerCancel={handleDragPointerEnd}
        onClick={() => {
          if (suppressClickRef.current) return
          if (!expanded) updateFlipDirection(containerRef.current)
          setExpanded((v) => !v)
        }}
      >
        <GripVertical size={13} className="live-focus-grip" aria-hidden="true" />
        <span className={`live-focus-dot dot-${tone}`} aria-hidden="true" />
        <span className="live-focus-text">{pillText}</span>
        <span className="live-focus-mono">{telemetry}</span>
        <ChevronDown
          size={14}
          className={`live-focus-chevron ${expanded ? 'is-rotated' : ''}`}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div
          id="live-focus-popover"
          className={`live-focus-popover ${openDown ? 'open-down' : 'open-up'} ${alignRight ? 'align-right' : 'align-left'}`}
          role="dialog"
          aria-label={isEn ? 'Live Focus Status' : 'Status Fokus Langsung'}
        >
          <div
            className="live-focus-pop-head"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerEnd}
            onPointerCancel={handleDragPointerEnd}
            style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
          >
            <span className={`live-focus-dot dot-${tone}`} aria-hidden="true" />
            <div className="live-focus-pop-titles">
              <strong>{isEn ? 'Live Focus' : 'Fokus Langsung'}</strong>
              <span>
                {mcbClosed
                  ? isEn
                    ? 'Simulation Active'
                    : 'Simulasi Aktif'
                  : isEn
                    ? 'Standby Inspection'
                    : 'Pemeriksaan Langsung'}
              </span>
            </div>
            <span className="live-focus-mono">{telemetry}</span>
            {pos && (
              <button
                type="button"
                className="live-focus-reset-btn"
                title={isEn ? 'Reset position' : 'Kembalikan posisi'}
                aria-label={isEn ? 'Reset position' : 'Kembalikan posisi'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  handleResetPos()
                }}
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <ul className="live-focus-rows">
            {rows.map((row) => (
              <li
                key={row.id}
                className={`live-focus-row row-${row.state}`}
                onMouseEnter={() => {
                  if (row.focusPins.length > 0) {
                    setHighlightedPins(row.focusPins)
                  }
                }}
              >
                <span className="live-focus-row-icon" aria-hidden="true">
                  {row.state === 'ok' && <Check size={13} strokeWidth={2.5} />}
                  {row.state === 'active' && (
                    <span className="live-focus-mini-dot is-blue" />
                  )}
                  {row.state === 'danger' && (
                    <span className="live-focus-mini-dot is-red" />
                  )}
                  {row.state === 'pending' && <Circle size={12} strokeWidth={2} />}
                </span>
                <span className="live-focus-row-text">{row.text}</span>
              </li>
            ))}
          </ul>

          <div className="live-focus-pop-actions">
            {primaryPins.length > 0 && (
              <button
                type="button"
                className={`live-focus-btn-outline ${isBoardFocused ? 'is-active' : ''}`}
                onClick={handleToggleHighlight}
              >
                <Crosshair size={13} aria-hidden="true" />
                <span>{isEn ? 'Show on board' : 'Tunjukkan di papan'}</span>
              </button>
            )}
            <button
              type="button"
              className="live-focus-btn-primary"
              onClick={() => {
                setExpanded(false)
                onOpenMentor?.()
              }}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{isEn ? 'Open Mentor AI' : 'Buka Mentor AI'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
