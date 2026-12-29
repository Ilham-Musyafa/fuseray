import { getDefaultWattsForKind } from '../data/lightingCatalog'
import { getPlugApplianceSpec, type PlugApplianceId } from '../data/plugAppliances'
import type { BoardComponentDef, ComponentKind, WireConnection } from '../types/circuit'

export interface BomComponentRow {
  key: string
  labelEn: string
  labelId: string
  qty: number
  totalWatts: number
  unitPriceIdr: number
  subtotalIdr: number
}

export interface BomCableRow {
  group: 'phase' | 'neutral' | 'earth'
  labelEn: string
  labelId: string
  wireCount: number
  meters: number
  colorHex: string
  recommendedSizeMm2: string
  subtotalIdr: number
}

export interface CircuitBomReport {
  items: BomComponentRow[]
  cables: BomCableRow[]
  totalWatts: number
  totalAmps: number
  isThreePhase: boolean
  recommendedMcb: string
  recommendedWireSizeMm2: string
  totalWireMeters: number
  hasSocket: boolean
  estimatedTotalIdr: number
}

const PX_TO_METER = 0.012
const SLACK_FACTOR = 1.15

const SOCKET_KINDS = new Set<ComponentKind>([
  'socket',
  'socket-double',
  'socket-usb',
  'socket-ip66',
  'switch-combo',
])

function estimateUnitPriceIdr(kind: ComponentKind): number {
  if (kind === 'mcb') return 65000
  if (kind === 'mcb-3p') return 245000
  if (kind === 'elcb' || kind === 'rcbo') return 295000
  if (kind === 'spd-1p') return 320000
  if (kind === 'fuse-box') return 35000
  if (kind === 'kwh-meter') return 450000
  if (kind === 'contactor') return 285000
  if (kind === 'tor') return 240000
  if (kind === 'motor3p') return 2650000
  if (kind === 'timer-h3cr' || kind === 'switch-timer') return 185000
  if (kind === 'ldr' || kind === 'switch-pir') return 75000
  if (kind === 'socket-usb') return 95000
  if (kind === 'socket-ip66') return 115000
  if (kind === 'socket-double') return 48000
  if (kind === 'socket' || kind === 'switch-combo') return 32000
  if (kind === 'ballast') return 55000
  if (kind === 'starter-tl') return 12000
  if (kind === 'ceiling-fan') return 480000
  if (kind === 'exhaust-fan') return 280000
  if (kind === 'lamp-exit' || kind === 'lamp-emergency') return 165000
  if (kind === 'lamp-floodlight' || kind === 'lamp-pju') return 195000
  if (kind.startsWith('lamp')) return 55000
  if (kind === 'pe-bus' || kind === 'n-bus' || kind === 'junction-box') return 22000
  if (kind === 'splice-node') return 4500
  if (kind.startsWith('switch')) return 28000
  return 45000
}

function cablePricePerMeterIdr(sizeMm2: string): number {
  if (sizeMm2.includes('4.0')) return 14500
  if (sizeMm2.includes('2.5')) return 8500
  return 5500
}

function roundHalfMeter(raw: number): number {
  if (raw <= 0) return 0
  return Math.max(0.5, Math.ceil(raw * 2) / 2)
}

function recommendedMcbForAmps(amps: number, hasSocket: boolean, isThreePhase: boolean): string {
  const designAmps = Math.max(amps * 1.25, hasSocket ? 10 : 4)
  const prefix = isThreePhase ? 'MCB 3P' : 'MCB'
  if (designAmps <= 6) return `${prefix} C6 (6A)`
  if (designAmps <= 10) return `${prefix} C10 (10A)`
  if (designAmps <= 16) return `${prefix} C16 (16A)`
  if (designAmps <= 20) return `${prefix} C20 (20A)`
  if (designAmps <= 25) return `${prefix} C25 (25A)`
  return `${prefix} C32 (32A)`
}

export function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`
}

/**
 * Estimates a practical residential/PUIL Bill of Materials & Budget (BOM / RAB) from the live board.
 */
export function computeCircuitBom(
  components: BoardComponentDef[],
  wires: WireConnection[],
  voltage = 230,
  socketAppliances: Record<string, PlugApplianceId> = {},
): CircuitBomReport {
  const compMap = new Map<string, BoardComponentDef>()
  const grouped = new Map<string, BomComponentRow>()

  const isThreePhase = components.some((c) => c.kind === 'supply-3p')
  let totalWatts = 0
  let hasSocket = false

  for (const c of components) {
    compMap.set(c.id, c)
    if (c.kind === 'supply' || c.kind === 'supply-3p') continue
    if (SOCKET_KINDS.has(c.kind)) {
      hasSocket = true
    }
    const baseWatts =
      c.watts ??
      (c.kind === 'motor3p'
        ? 1500
        : c.kind === 'ballast'
          ? 36
          : c.kind === 'socket-usb'
            ? 5
            : getDefaultWattsForKind(c.kind))
    const pluggedId = socketAppliances[c.id]
    const pluggedSpec =
      pluggedId && pluggedId !== 'none' ? getPlugApplianceSpec(pluggedId) : null
    const pluggedWatts = pluggedSpec?.watts ?? 0
    const compWatts = baseWatts + pluggedWatts
    totalWatts += compWatts

    const unitPriceIdr = estimateUnitPriceIdr(c.kind)
    const key = `${c.kind}:${baseWatts}`
    const existing = grouped.get(key)
    if (existing) {
      existing.qty += 1
      existing.totalWatts += compWatts
      existing.subtotalIdr += unitPriceIdr
    } else {
      grouped.set(key, {
        key,
        labelEn: c.labelEn,
        labelId: c.labelId,
        qty: 1,
        totalWatts: compWatts,
        unitPriceIdr,
        subtotalIdr: unitPriceIdr,
      })
    }

    if (pluggedSpec && pluggedWatts > 0) {
      const appKey = `plugged:${pluggedSpec.id}`
      const existingApp = grouped.get(appKey)
      if (existingApp) {
        existingApp.qty += 1
        existingApp.totalWatts += pluggedWatts
      } else {
        grouped.set(appKey, {
          key: appKey,
          labelEn: `Plugged Load: ${pluggedSpec.nameEn}`,
          labelId: `Beban Steker: ${pluggedSpec.nameId}`,
          qty: 1,
          totalWatts: pluggedWatts,
          unitPriceIdr: 0,
          subtotalIdr: 0,
        })
      }
    }
  }

  // 3-phase power formula: I = P / (sqrt(3) * V_LL * cosPhi) with V_LL=400V, cosPhi=0.85
  const totalAmps = isThreePhase
    ? totalWatts / (Math.sqrt(3) * 400 * 0.85)
    : voltage > 0
      ? totalWatts / voltage
      : 0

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

  const perMeterPrice = cablePricePerMeterIdr(recommendedWireSizeMm2)
  const phaseMeters = roundHalfMeter(lengths.phase.px * PX_TO_METER * SLACK_FACTOR)
  const neutralMeters = roundHalfMeter(lengths.neutral.px * PX_TO_METER * SLACK_FACTOR)
  const earthMeters = roundHalfMeter(lengths.earth.px * PX_TO_METER * SLACK_FACTOR)

  const cables: BomCableRow[] = [
    {
      group: 'phase',
      labelEn: 'Phase Wire (L / Live)',
      labelId: 'Kabel Fasa (L / Listrik)',
      wireCount: lengths.phase.count,
      meters: phaseMeters,
      colorHex: '#DC2626',
      recommendedSizeMm2: recommendedWireSizeMm2,
      subtotalIdr: Math.round(phaseMeters * perMeterPrice),
    },
    {
      group: 'neutral',
      labelEn: 'Neutral Wire (N)',
      labelId: 'Kabel Netral (N / Balik)',
      wireCount: lengths.neutral.count,
      meters: neutralMeters,
      colorHex: '#0284C7',
      recommendedSizeMm2: recommendedWireSizeMm2,
      subtotalIdr: Math.round(neutralMeters * perMeterPrice),
    },
    {
      group: 'earth',
      labelEn: 'Protective Earth (PE / Ground)',
      labelId: 'Kabel Arde (PE / Ground)',
      wireCount: lengths.earth.count,
      meters: earthMeters,
      colorHex: '#16A34A',
      recommendedSizeMm2: recommendedWireSizeMm2,
      subtotalIdr: Math.round(earthMeters * perMeterPrice),
    },
  ]

  const items = Array.from(grouped.values())
  const totalWireMeters = cables.reduce((acc, c) => acc + c.meters, 0)
  const estimatedTotalIdr =
    items.reduce((acc, i) => acc + i.subtotalIdr, 0) +
    cables.reduce((acc, c) => acc + c.subtotalIdr, 0)

  return {
    items,
    cables,
    totalWatts,
    totalAmps,
    isThreePhase,
    recommendedMcb: recommendedMcbForAmps(totalAmps, hasSocket, isThreePhase),
    recommendedWireSizeMm2,
    totalWireMeters,
    hasSocket,
    estimatedTotalIdr,
  }
}

export function formatBomText(report: CircuitBomReport, isEn: boolean): string {
  const lines: string[] = [
    isEn ? 'FuseRay — Estimated Bill of Materials (BOM / RAB)' : 'FuseRay — Estimasi Daftar Bahan & Biaya (BOM / RAB)',
    '----------------------------------------',
    `${isEn ? 'Total Load' : 'Total Beban'}: ${report.totalWatts} W (${report.totalAmps.toFixed(2)} A${report.isThreePhase ? ' · 3Φ 400V' : ''})`,
    `${isEn ? 'Recommended MCB' : 'Saran MCB'}: ${report.recommendedMcb}`,
    `${isEn ? 'PUIL Cable Size' : 'Ukuran Kabel (PUIL)'}: ${report.recommendedWireSizeMm2}`,
    `${isEn ? 'Estimated Budget (RAB)' : 'Estimasi Biaya (RAB)'}: ${formatIdr(report.estimatedTotalIdr)}`,
    '',
    isEn ? 'Components:' : 'Daftar Komponen:',
    ...report.items.map(
      (i) =>
        `- ${isEn ? i.labelEn : i.labelId} × ${i.qty}${i.totalWatts > 0 ? ` (${i.totalWatts}W)` : ''}${i.subtotalIdr > 0 ? ` · ${formatIdr(i.subtotalIdr)}` : ''}`,
    ),
    '',
    isEn ? 'Estimated Cables (+15% slack):' : 'Estimasi Kabel (+15% cadangan tekuk):',
    ...report.cables.map(
      (c) =>
        `- ${isEn ? c.labelEn : c.labelId}: ${c.meters.toFixed(1)} m (${c.recommendedSizeMm2}, ${c.wireCount} ${isEn ? 'runs' : 'jalur'}) · ${formatIdr(c.subtotalIdr)}`,
    ),
  ]
  return lines.join('\n')
}
