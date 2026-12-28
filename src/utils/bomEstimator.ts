import type { BoardComponentDef, WireConnection } from '../types/circuit'

export interface BomComponentRow {
  key: string
  labelEn: string
  labelId: string
  qty: number
  totalWatts: number
}

export interface BomCableRow {
  group: 'phase' | 'neutral' | 'earth'
  labelEn: string
  labelId: string
  wireCount: number
  meters: number
  colorHex: string
  recommendedSizeMm2: string
}

export interface CircuitBomReport {
  items: BomComponentRow[]
  cables: BomCableRow[]
  totalWatts: number
  totalAmps: number
  recommendedMcb: string
  recommendedWireSizeMm2: string
  totalWireMeters: number
  hasSocket: boolean
}

const PX_TO_METER = 0.012
const SLACK_FACTOR = 1.15

function roundHalfMeter(raw: number): number {
  if (raw <= 0) return 0
  return Math.max(0.5, Math.ceil(raw * 2) / 2)
}

function recommendedMcbForAmps(amps: number, hasSocket: boolean): string {
  const designAmps = Math.max(amps * 1.25, hasSocket ? 10 : 4)
  if (designAmps <= 6) return 'MCB C6 (6A)'
  if (designAmps <= 10) return 'MCB C10 (10A)'
  if (designAmps <= 16) return 'MCB C16 (16A)'
  if (designAmps <= 20) return 'MCB C20 (20A)'
  if (designAmps <= 25) return 'MCB C25 (25A)'
  return 'MCB C32 (32A)'
}

/**
 * Estimates a practical residential/PUIL Bill of Materials (BOM) from the live board.
 */
export function computeCircuitBom(
  components: BoardComponentDef[],
  wires: WireConnection[],
  voltage = 230,
): CircuitBomReport {
  const compMap = new Map<string, BoardComponentDef>()
  const grouped = new Map<string, BomComponentRow>()

  let totalWatts = 0
  let hasSocket = false

  for (const c of components) {
    compMap.set(c.id, c)
    if (c.kind === 'supply' || c.kind === 'supply-3p') continue
    if (c.kind === 'socket') {
      hasSocket = true
    }
    const watts = c.watts ?? (c.kind === 'motor3p' ? 1500 : c.kind === 'lamp' ? 18 : 0)
    totalWatts += watts

    const key = `${c.kind}:${c.watts ?? 0}`
    const existing = grouped.get(key)
    if (existing) {
      existing.qty += 1
      existing.totalWatts += watts
    } else {
      grouped.set(key, {
        key,
        labelEn: c.labelEn,
        labelId: c.labelId,
        qty: 1,
        totalWatts: watts,
      })
    }
  }

  const totalAmps = voltage > 0 ? totalWatts / voltage : 0
  const recommendedWireSizeMm2 =
    totalAmps > 16 ? '4.0 mm²' : hasSocket || totalAmps > 10 ? '2.5 mm²' : '1.5 mm²'

  const lengths: Record<'phase' | 'neutral' | 'earth', { px: number; count: number }> = {
    phase: { px: 0, count: 0 },
    neutral: { px: 0, count: 0 },
    earth: { px: 0, count: 0 },
  }

  for (const w of wires) {
    const c1 = compMap.get(w.fromComponentId)
    const c2 = compMap.get(w.toComponentId)
    const p1 = c1?.pins.find((p) => p.id === w.fromPinId)
    const p2 = c2?.pins.find((p) => p.id === w.toPinId)

    let distPx = 180
    if (c1 && c2 && p1 && p2) {
      const pts = [
        { x: c1.x + p1.dx, y: c1.y + p1.dy },
        ...(w.waypoints ?? []),
        { x: c2.x + p2.dx, y: c2.y + p2.dy },
      ]
      distPx = 0
      for (let i = 1; i < pts.length; i++) {
        distPx += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y)
      }
    }

    const group: 'phase' | 'neutral' | 'earth' =
      w.wireType === 'N' ? 'neutral' : w.wireType === 'PE' ? 'earth' : 'phase'
    lengths[group].px += distPx
    lengths[group].count += 1
  }

  const cables: BomCableRow[] = [
    {
      group: 'phase',
      labelEn: 'Phase Wire (L / Live)',
      labelId: 'Kabel Fasa (L / Listrik)',
      wireCount: lengths.phase.count,
      meters: roundHalfMeter(lengths.phase.px * PX_TO_METER * SLACK_FACTOR),
      colorHex: '#DC2626',
      recommendedSizeMm2: recommendedWireSizeMm2,
    },
    {
      group: 'neutral',
      labelEn: 'Neutral Wire (N)',
      labelId: 'Kabel Netral (N / Balik)',
      wireCount: lengths.neutral.count,
      meters: roundHalfMeter(lengths.neutral.px * PX_TO_METER * SLACK_FACTOR),
      colorHex: '#0284C7',
      recommendedSizeMm2: recommendedWireSizeMm2,
    },
    {
      group: 'earth',
      labelEn: 'Protective Earth (PE / Ground)',
      labelId: 'Kabel Arde (PE / Ground)',
      wireCount: lengths.earth.count,
      meters: roundHalfMeter(lengths.earth.px * PX_TO_METER * SLACK_FACTOR),
      colorHex: '#16A34A',
      recommendedSizeMm2: recommendedWireSizeMm2,
    },
  ]

  const totalWireMeters = cables.reduce((acc, c) => acc + c.meters, 0)

  return {
    items: Array.from(grouped.values()),
    cables,
    totalWatts,
    totalAmps,
    recommendedMcb: recommendedMcbForAmps(totalAmps, hasSocket),
    recommendedWireSizeMm2,
    totalWireMeters,
    hasSocket,
  }
}

export function formatBomText(report: CircuitBomReport, isEn: boolean): string {
  const lines: string[] = [
    isEn ? 'FuseRay — Estimated Bill of Materials (BOM)' : 'FuseRay — Estimasi Daftar Bahan (BOM / RAB)',
    '----------------------------------------',
    `${isEn ? 'Total Load' : 'Total Beban'}: ${report.totalWatts} W (${report.totalAmps.toFixed(2)} A)`,
    `${isEn ? 'Recommended MCB' : 'Saran MCB'}: ${report.recommendedMcb}`,
    `${isEn ? 'PUIL Cable Size' : 'Ukuran Kabel (PUIL)'}: ${report.recommendedWireSizeMm2}`,
    '',
    isEn ? 'Components:' : 'Daftar Komponen:',
    ...report.items.map(
      (i) => `- ${isEn ? i.labelEn : i.labelId} × ${i.qty}${i.totalWatts > 0 ? ` (${i.totalWatts}W)` : ''}`,
    ),
    '',
    isEn ? 'Estimated Cables (+15% slack):' : 'Estimasi Kabel (+15% cadangan tekuk):',
    ...report.cables.map(
      (c) => `- ${isEn ? c.labelEn : c.labelId}: ${c.meters.toFixed(1)} m (${c.recommendedSizeMm2}, ${c.wireCount} ${isEn ? 'runs' : 'jalur'})`,
    ),
  ]
  return lines.join('\n')
}
