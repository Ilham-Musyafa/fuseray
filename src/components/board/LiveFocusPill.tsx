import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Circle,
  Crosshair,
  Sparkles,
} from 'lucide-react'
import { REGIONAL_STANDARDS } from '../../data/regionalStandards'
import { useLabStore } from '../../store/useLabStore'
import type { SimulationResult } from '../../types/circuit'

interface LiveFocusPillProps {
  sim: SimulationResult
  onOpenMentor?: () => void
}

interface FocusRow {
  id: string
  state: 'ok' | 'active' | 'pending' | 'danger'
  text: string
  focusPins: string[]
}

export function LiveFocusPill({ sim, onOpenMentor }: LiveFocusPillProps) {
  const {
    locale,
    regionalStandard,
    wires,
    mcbClosed,
    highlightedPins,
    setHighlightedPins,
  } = useLabStore()

  const [expanded, setExpanded] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isEn = locale === 'en'
  const std = REGIONAL_STANDARDS[regionalStandard]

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

  const telemetry =
    sim.loadWatts > 0 || mcbClosed
      ? `${std.voltage}V · ${sim.loadAmps.toFixed(2)}A`
      : `${std.voltage}V · ${wires.length} ${isEn ? 'wires' : 'kabel'}`

  const isBoardFocused =
    primaryPins.length > 0 &&
    primaryPins.every((p) => highlightedPins.includes(p))

  const handleToggleHighlight = () => {
    if (primaryPins.length === 0) return
    setHighlightedPins(isBoardFocused ? [] : primaryPins)
  }

  return (
    <div ref={containerRef} className="live-focus-anchor">
      <button
        id="btn-live-focus-pill"
        type="button"
        className={`live-focus-pill tone-${tone} ${expanded ? 'is-open' : ''}`}
        aria-expanded={expanded}
        aria-controls="live-focus-popover"
        onClick={() => setExpanded((v) => !v)}
      >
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
          className="live-focus-popover"
          role="dialog"
          aria-label="Live Focus Status"
        >
          <div className="live-focus-pop-head">
            <span className={`live-focus-dot dot-${tone}`} aria-hidden="true" />
            <div className="live-focus-pop-titles">
              <strong>Live Focus</strong>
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
