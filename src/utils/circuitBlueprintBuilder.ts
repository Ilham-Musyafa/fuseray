import {
  getCatalogItem,
  instantiateCatalogComponent,
} from '../data/lightingCatalog'
import type {
  BoardComponentDef,
  CircuitLoadoutJson,
  Locale,
  WireConnection,
} from '../types/circuit'

export type BlueprintSwitchTopology =
  | 'sw-single'
  | 'sw-series'
  | 'sw-triple'
  | 'sw-hotel'
  | 'sw-cross'
  | 'sw-dimmer'
  | 'sw-ldr'
  | 'sw-pir'
  | 'sw-timer'
  | 'sw-touch'
  | 'sw-remote'
  | 'sw-smart'
  | 'sw-keycard'
  | 'sw-dpst'
  | 'sw-pullcord'

export interface BlueprintLoadItem {
  catalogId: string
  count: number
  watts?: number
}

export interface CircuitBlueprint {
  title: string
  source: 'text' | 'svg' | 'dxf' | 'checklist' | 'json'
  hasKwhMeter: boolean
  hasElcb: boolean
  hasRcbo: boolean
  hasSpd: boolean
  dualMcb: boolean
  mcbAmps: number
  switchTopology: BlueprintSwitchTopology
  loads: BlueprintLoadItem[]
  socketCount: number
  detectedTokens: string[]
  directLoadout?: CircuitLoadoutJson
}

export type BlueprintBuildMode = 'auto-wire' | 'components-only'

export interface BlueprintExample {
  id: string
  labelEn: string
  labelId: string
  textEn: string
  textId: string
}

export const BLUEPRINT_EXAMPLES: BlueprintExample[] = [
  {
    id: 'series-downlight',
    labelEn: '2-Gang Series + 2 Downlights + Socket',
    labelId: 'Saklar Seri + 2 Downlight + Stop Kontak',
    textEn: 'MCB 10A, 2-gang series switch, 2 downlight 18W, 1 wall socket',
    textId: 'MCB 10A, saklar seri 2 gang, 2 lampu downlight 18W, 1 stop kontak',
  },
  {
    id: 'hotel-elcb',
    labelEn: 'ELCB 30mA + 2-Way Hotel + Lamp',
    labelId: 'ELCB 30mA + Saklar Hotel + Lampu',
    textEn: 'ELCB 30mA, MCB 6A, 2-way hotel switch, 1 ceiling lamp 24W, 1 socket',
    textId: 'ELCB 30mA, MCB 6A, saklar tukar hotel, 1 lampu plafon 24W, 1 stop kontak',
  },
  {
    id: 'garden-ldr',
    labelEn: 'LDR Dusk Sensor + Outdoor Floodlight',
    labelId: 'Sensor Cahaya LDR + Lampu Sorot Taman',
    textEn: 'MCB 10A, LDR dusk sensor, 1 floodlight 50W, 1 bollard garden lamp 12W',
    textId: 'MCB 10A, sensor cahaya LDR, 1 lampu sorot floodlight 50W, 1 lampu taman bollard 12W',
  },
  {
    id: 'dual-group-panel',
    labelEn: '2-Group MCB (6A Lamps + 10A Sockets)',
    labelId: 'Panel 2 Grup MCB (Lampu + Stop Kontak)',
    textEn: '2 group MCB, triple switch, 2 panel lamp 24W, 1 TL tube 36W, 2 sockets',
    textId: '2 grup MCB, saklar triple 3 gang, 2 lampu panel 24W, 1 lampu TL 36W, 2 stop kontak',
  },
]

const SUPPLY_1P_TEMPLATE: BoardComponentDef = {
  id: 'pln',
  kind: 'supply',
  tag: 'PLN 230V',
  labelEn: 'AC Supply (L / N / PE)',
  labelId: 'Sumber PLN (L / N / PE)',
  x: 24,
  y: 72,
  width: 148,
  height: 146,
  pins: [
    { id: 'L', label: 'L1', dx: 28, dy: 128, role: 'phase' },
    { id: 'N', label: 'N', dx: 74, dy: 128, role: 'neutral' },
    { id: 'PE', label: 'PE', dx: 120, dy: 128, role: 'earth' },
  ],
  coachEn:
    '230V AC 50Hz mains supply. L1 (Red) carries live Phase, N (Blue) is Neutral return, PE (Green-Yellow) is Protective Earth.',
  coachId:
    'Sumber listrik PLN 230V 50Hz. L1 (Merah) adalah Fase bertegangan, N (Biru) Netral, PE (Hijau-Kuning) Grounding.',
}

const LOAD_MATCHERS: {
  catalogId: string
  pattern: RegExp
  defaultWatts: number
}[] = [
  { catalogId: 'load-downlight', pattern: /\b(downlight|recessed)\b/i, defaultWatts: 12 },
  { catalogId: 'load-tl', pattern: /\b(lampu\s*tl|tl\b|neon|fluorescent|tube\s*lamp)\b/i, defaultWatts: 18 },
  { catalogId: 'load-panel', pattern: /\b(lampu\s*panel|led\s*panel|panel\s*lamp)\b/i, defaultWatts: 24 },
  { catalogId: 'load-spotlight', pattern: /\b(spotlight|track\s*light|lampu\s*sorot\s*rel)\b/i, defaultWatts: 10 },
  { catalogId: 'load-sconce', pattern: /\b(sconce|wall\s*lamp|lampu\s*dinding)\b/i, defaultWatts: 10 },
  { catalogId: 'load-pendant', pattern: /\b(pendant|chandelier|lampu\s*gantung)\b/i, defaultWatts: 24 },
  { catalogId: 'load-strip', pattern: /\b(led\s*strip|strip\s*light|lampu\s*strip)\b/i, defaultWatts: 15 },
  { catalogId: 'load-floodlight', pattern: /\b(floodlight|lampu\s*sorot|lampu\s*tembak)\b/i, defaultWatts: 50 },
  { catalogId: 'load-bollard', pattern: /\b(bollard|lampu\s*taman|garden\s*lamp)\b/i, defaultWatts: 12 },
  { catalogId: 'load-pju', pattern: /\b(pju|street\s*light|lampu\s*jalan)\b/i, defaultWatts: 60 },
  { catalogId: 'load-emergency', pattern: /\b(emergency|lampu\s*darurat|exit\s*lamp)\b/i, defaultWatts: 6 },
  { catalogId: 'load-bell', pattern: /\b(electric\s*bell|doorbell|bel\s*listrik|bel\s*pintu)\b/i, defaultWatts: 15 },
  { catalogId: 'load-exhaust', pattern: /\b(exhaust\s*fan|exhaust|kipas\s*hexos)\b/i, defaultWatts: 30 },
  { catalogId: 'load-ceiling-fan', pattern: /\b(ceiling\s*fan|kipas\s*plafon|kipas\s*angin)\b/i, defaultWatts: 55 },
]

function clampCount(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)))
}

function extractCountNear(segment: string, fallback = 1): number {
  const m = segment.match(/(?:^|[\s,+&(])(\d{1,2})\s*(?:x\s*|buah\s*|unit\s*|pcs\s*)?[a-z]/i)
  if (m) {
    const val = Number(m[1])
    if (val >= 1 && val <= 6) return val
  }
  const trailing = segment.match(/[×x]\s*(\d{1,2})\b/i)
  if (trailing) {
    const val = Number(trailing[1])
    if (val >= 1 && val <= 6) return val
  }
  return fallback
}

function extractWattsNear(segment: string): number | undefined {
  const m = segment.match(/\b(\d{1,3})\s*w(?:att)?\b/i)
  if (!m) return undefined
  const val = Number(m[1])
  if (val >= 3 && val <= 500) return val
  return undefined
}

function detectSwitchTopology(text: string): {
  topology: BlueprintSwitchTopology
  token?: string
} {
  if (/\b(silang|cross|intermediate|3[\s-]?way|3\s*titik)\b/i.test(text)) {
    return { topology: 'sw-cross', token: 'Cross 3-Way' }
  }
  if (/\b(hotel|tukar|spdt|2[\s-]?way|staircase|tangga)\b/i.test(text)) {
    return { topology: 'sw-hotel', token: '2-Way Hotel' }
  }
  if (/\b(triple|3[\s-]?gang|3[\s-]?tuas|saklar\s*3)\b/i.test(text)) {
    return { topology: 'sw-triple', token: 'Triple 3-Gang' }
  }
  if (/\b(seri|series|ganda|double|2[\s-]?gang|2[\s-]?tuas|saklar\s*2)\b/i.test(text)) {
    return { topology: 'sw-series', token: 'Series 2-Gang' }
  }
  if (/\b(ldr|photocell|photoswitch|sensor\s*cahaya|dusk)\b/i.test(text)) {
    return { topology: 'sw-ldr', token: 'LDR Sensor' }
  }
  if (/\b(pir|motion\s*sensor|sensor\s*gerak)\b/i.test(text)) {
    return { topology: 'sw-pir', token: 'PIR Motion' }
  }
  if (/\b(timer|time\s*switch|waktu)\b/i.test(text)) {
    return { topology: 'sw-timer', token: 'Timer Switch' }
  }
  if (/\b(dimmer|redup)\b/i.test(text)) {
    return { topology: 'sw-dimmer', token: 'Rotary Dimmer' }
  }
  if (/\b(touch|sentuh)\b/i.test(text)) {
    return { topology: 'sw-touch', token: 'Touch Switch' }
  }
  if (/\b(remote|rf\s*switch)\b/i.test(text)) {
    return { topology: 'sw-remote', token: 'Remote Switch' }
  }
  if (/\b(smart\s*switch|wifi|wi-fi|iot)\b/i.test(text)) {
    return { topology: 'sw-smart', token: 'Smart Wi-Fi' }
  }
  if (/\b(keycard|kartu\s*hotel)\b/i.test(text)) {
    return { topology: 'sw-keycard', token: 'Keycard Switch' }
  }
  if (/\b(dpst|2[\s-]?pole|water\s*heater)\b/i.test(text)) {
    return { topology: 'sw-dpst', token: 'DPST 2-Pole' }
  }
  if (/\b(pull[\s-]?cord|tarik)\b/i.test(text)) {
    return { topology: 'sw-pullcord', token: 'Pull-Cord' }
  }
  return { topology: 'sw-single', token: 'Single-Pole' }
}

/**
 * Offline Rule-Based Text / BOM Parser (Method D).
 * Parses Indonesian & English lighting descriptions into a deterministic CircuitBlueprint.
 */
export function parseCircuitDescription(
  rawText: string,
  locale: Locale = 'id',
  source: CircuitBlueprint['source'] = 'text',
): CircuitBlueprint {
  const normalized = rawText.replace(/\s+/g, ' ').trim()
  const detectedTokens: string[] = []

  const hasKwhMeter = /\b(kwh|meteran|prabayar|token\s*pln)\b/i.test(normalized)
  const hasRcbo = /\brcbo\b/i.test(normalized)
  const hasElcb = !hasRcbo && /\b(elcb|rccb|rcd|30\s*ma|anti[\s-]?setrum)\b/i.test(normalized)
  const hasSpd = /\b(spd|arrester|penangkal\s*petir|surge)\b/i.test(normalized)
  const dualMcb =
    /\b(2\s*(grup|group|mcb)|dual[\s-]*(group|mcb)|mcb\s*6a.*10a|mcb\s*1\b.*\bmcb\s*2\b|q1\b.*\bq2\b)\b/i.test(
      normalized,
    )

  const ampMatch = normalized.match(/\b(6|10|16|20)\s*a\b/i)
  const mcbAmps = ampMatch ? Number(ampMatch[1]) : 10

  if (hasKwhMeter) detectedTokens.push('kWh Meter')
  if (hasRcbo) detectedTokens.push('RCBO 10A/30mA')
  if (hasElcb) detectedTokens.push('ELCB 30mA')
  if (hasSpd) detectedTokens.push('SPD 20kA')
  detectedTokens.push(dualMcb ? '2× MCB' : `MCB C${mcbAmps}`)

  const { topology: switchTopology, token: swToken } = detectSwitchTopology(normalized)
  if (swToken) detectedTokens.push(swToken)

  // Split into clauses to associate counts & wattages accurately per item
  const clauses = normalized.split(/[,;\n+&]|(?:\bdan\b|\band\b)/i).map((s) => s.trim()).filter(Boolean)

  const loadMap = new Map<string, BlueprintLoadItem>()
  let socketCount = 0

  for (const clause of clauses) {
    if (/\b(stop\s*kontak|socket|outlet|kotak\s*kontak|x1|x2)\b/i.test(clause)) {
      const c = extractCountNear(clause, 1)
      socketCount = clampCount(socketCount + c, 0, 3)
      continue
    }

    let matchedSpecific = false
    for (const matcher of LOAD_MATCHERS) {
      if (matcher.pattern.test(clause)) {
        matchedSpecific = true
        const count = clampCount(extractCountNear(clause, 1), 1, 4)
        const watts = extractWattsNear(clause) ?? matcher.defaultWatts
        const existing = loadMap.get(matcher.catalogId)
        if (existing) {
          existing.count = clampCount(existing.count + count, 1, 4)
          existing.watts = watts
        } else {
          loadMap.set(matcher.catalogId, {
            catalogId: matcher.catalogId,
            count,
            watts,
          })
        }
        break
      }
    }

    if (
      !matchedSpecific &&
      /\b(lampu|lamp|bulb|bohlam|plafon|ceiling|h1|h2|h3)\b/i.test(clause)
    ) {
      const count = clampCount(extractCountNear(clause, 1), 1, 4)
      const watts = extractWattsNear(clause) ?? 18
      const existing = loadMap.get('load-lamp')
      if (existing) {
        existing.count = clampCount(existing.count + count, 1, 4)
        existing.watts = watts
      } else {
        loadMap.set('load-lamp', {
          catalogId: 'load-lamp',
          count,
          watts,
        })
      }
    }
  }

  // Ensure multi-gang switches get sensible default lamp counts if user only typed "saklar seri"
  const totalLoads = Array.from(loadMap.values()).reduce((sum, l) => sum + l.count, 0)
  if (totalLoads === 0) {
    const defaultCount =
      switchTopology === 'sw-triple' ? 3 : switchTopology === 'sw-series' ? 2 : 1
    loadMap.set('load-lamp', {
      catalogId: 'load-lamp',
      count: defaultCount,
      watts: 18,
    })
  } else if (switchTopology === 'sw-series' && totalLoads === 1) {
    const first = loadMap.values().next().value
    if (first) first.count = 2
  } else if (switchTopology === 'sw-triple' && totalLoads < 3) {
    const first = loadMap.values().next().value
    if (first) first.count = 3
  }

  // Cap total non-socket loads to 4 so the DIN-rail stays spacious & readable
  const loads: BlueprintLoadItem[] = []
  let usedLoadSlots = 0
  for (const item of loadMap.values()) {
    const remaining = 4 - usedLoadSlots
    if (remaining <= 0) break
    const count = Math.min(item.count, remaining)
    loads.push({ ...item, count })
    usedLoadSlots += count
    const cat = getCatalogItem(item.catalogId)
    detectedTokens.push(
      `${count}× ${cat ? (locale === 'en' ? cat.nameEn.split(' (')[0] : cat.nameId.split(' (')[0]) : item.catalogId}`,
    )
  }

  if (socketCount > 0) {
    detectedTokens.push(
      `${socketCount}× ${locale === 'en' ? 'Wall Socket' : 'Stop Kontak'}`,
    )
  }

  return {
    title:
      normalized.length > 4
        ? normalized.slice(0, 52)
        : locale === 'en'
          ? 'Custom Lighting Blueprint'
          : 'Rangkaian Penerangan Custom',
    source,
    hasKwhMeter,
    hasElcb,
    hasRcbo,
    hasSpd,
    dualMcb,
    mcbAmps,
    switchTopology,
    loads,
    socketCount,
    detectedTokens,
  }
}

/**
 * Offline Vector / CAD / JSON Importer (Method B).
 * Supports FuseRay JSON, SVG schematics (extracting <text>, <title>, id/data-component),
 * and DXF CAD files (extracting TEXT/MTEXT values, INSERT block names, and LAYER names).
 */
export function parseVectorDiagramFile(
  content: string,
  filename: string,
  locale: Locale = 'id',
): CircuitBlueprint {
  const lower = filename.toLowerCase()

  // 1. Direct FuseRay JSON Loadout
  if (lower.endsWith('.json')) {
    const parsed = JSON.parse(content) as Partial<CircuitLoadoutJson>
    if (
      parsed.schemaVersion === 'fuseray-loadout/v1' &&
      Array.isArray(parsed.wires) &&
      parsed.exerciseId
    ) {
      return {
        title: parsed.title ?? filename.replace(/\.json$/i, ''),
        source: 'json',
        hasKwhMeter: false,
        hasElcb: false,
        hasRcbo: false,
        hasSpd: false,
        dualMcb: false,
        mcbAmps: 10,
        switchTopology: 'sw-single',
        loads: [],
        socketCount: 0,
        detectedTokens: [
          `FuseRay JSON (${parsed.wires.length} ${locale === 'en' ? 'wires' : 'kabel'})`,
        ],
        directLoadout: {
          schemaVersion: 'fuseray-loadout/v1',
          exportedAt: parsed.exportedAt ?? new Date().toISOString(),
          exerciseId: parsed.exerciseId,
          title: parsed.title,
          mcbClosed: Boolean(parsed.mcbClosed),
          wires: parsed.wires,
          positionOverrides: parsed.positionOverrides,
          customComponents: parsed.customComponents,
        },
      }
    }
    throw new Error('Invalid FuseRay JSON schema')
  }

  // 2. Offline SVG Schematic Parser
  if (lower.endsWith('.svg')) {
    const textTokens: string[] = []
    const textRegex = /<(?:text|tspan|title|desc)[^>]*>([\s\S]*?)<\/(?:text|tspan|title|desc)>/gi
    let match = textRegex.exec(content)
    while (match) {
      const cleaned = match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      if (cleaned.length >= 2 && cleaned.length <= 64) {
        textTokens.push(cleaned)
      }
      match = textRegex.exec(content)
    }

    const attrTokens: string[] = []
    const attrRegex = /(?:id|data-component|data-kind|inkscape:label)=["']([^"']{2,48})["']/gi
    match = attrRegex.exec(content)
    while (match) {
      const val = match[1].replace(/[-_]+/g, ' ').trim()
      if (
        /\b(mcb|elcb|rcbo|kwh|spd|ldr|pir|dimmer|timer|hotel|cross|silang|seri|series|triple|switch|saklar|lamp|lampu|downlight|tl|panel|floodlight|bollard|pju|socket|kontak|fan|bell|h1|h2|h3|x1|x2|q1|q2)\b/i.test(
          val,
        )
      ) {
        attrTokens.push(val)
      }
      match = attrRegex.exec(content)
    }

    // Prefer visible <text>/<title> labels so <g id="lamp-1"><text>Lamp</text></g> is never double-counted
    const chosen = textTokens.length > 0 ? textTokens : attrTokens
    const joined = Array.from(new Set(chosen)).join(', ')
    const bp = parseCircuitDescription(joined || filename, locale, 'svg')
    return {
      ...bp,
      title: filename.replace(/\.svg$/i, ''),
      source: 'svg',
    }
  }

  // 3. Offline DXF CAD Parser (AutoCAD / LibreCAD ASCII DXF)
  if (lower.endsWith('.dxf')) {
    const lines = content.split(/\r?\n/).map((l) => l.trim())
    const tokens: string[] = []
    for (let i = 0; i < lines.length - 1; i += 2) {
      const code = lines[i]
      const value = lines[i + 1]
      if (!value) continue
      // Group 1 = TEXT/MTEXT content, Group 2 = INSERT block name, Group 8 = LAYER name
      if (code === '1' || code === '2' || code === '8') {
        const cleaned = value
          .replace(/\\[A-Za-z][^;]*;/g, ' ')
          .replace(/[{}]/g, ' ')
          .replace(/[-_]+/g, ' ')
          .trim()
        if (
          cleaned.length >= 2 &&
          cleaned.length <= 64 &&
          /\b(mcb|elcb|rccb|rcbo|kwh|spd|ldr|pir|dimmer|timer|hotel|tukar|cross|silang|seri|series|triple|switch|saklar|lamp|lampu|downlight|tl|panel|floodlight|bollard|pju|socket|kontak|outlet|fan|bell|h1|h2|h3|x1|x2|q1|q2)\b/i.test(
            cleaned,
          )
        ) {
          tokens.push(cleaned)
        }
      }
    }

    const joined = Array.from(new Set(tokens)).join(', ')
    const bp = parseCircuitDescription(joined || filename, locale, 'dxf')
    return {
      ...bp,
      title: filename.replace(/\.dxf$/i, ''),
      source: 'dxf',
    }
  }

  throw new Error('Unsupported diagram format. Use .svg, .dxf, or .json')
}

function distributeRowX(
  items: { width: number }[],
  startX: number,
  endX: number,
): number[] {
  if (items.length === 0) return []
  const totalWidth = items.reduce((s, item) => s + item.width, 0)
  const available = Math.max(0, endX - startX - totalWidth)
  const gap = items.length > 1 ? Math.min(110, Math.max(36, available / (items.length - 1))) : 0
  const xs: number[] = []
  let cursor = startX
  for (const item of items) {
    xs.push(Math.round(cursor))
    cursor += item.width + gap
  }
  return xs
}

/**
 * Deterministically converts a CircuitBlueprint into a collision-free DIN-rail
 * FuseRay loadout (`lighting-sandbox`) with optional 100% PUIL-compliant auto-wiring.
 */
export function buildLoadoutFromBlueprint(
  blueprint: CircuitBlueprint,
  buildMode: BlueprintBuildMode = 'auto-wire',
): CircuitLoadoutJson {
  if (blueprint.directLoadout) {
    return {
      ...blueprint.directLoadout,
      wires: buildMode === 'components-only' ? [] : blueprint.directLoadout.wires,
      mcbClosed: buildMode === 'auto-wire' ? blueprint.directLoadout.mcbClosed : false,
    }
  }

  const components: BoardComponentDef[] = [{ ...SUPPLY_1P_TEMPLATE, pins: SUPPLY_1P_TEMPLATE.pins.map((p) => ({ ...p })) }]
  const wires: Omit<WireConnection, 'id'>[] = []

  // --- ROW 1: Protection & Utility Entry (top DIN rail y = 72) ---
  const row1Prot: BoardComponentDef[] = []
  let kwhComp: BoardComponentDef | null = null
  let rcdComp: BoardComponentDef | null = null
  let spdComp: BoardComponentDef | null = null
  const mcbComps: BoardComponentDef[] = []

  if (blueprint.hasKwhMeter) {
    const c = instantiateCatalogComponent('prot-kwh', 1, { x: 200, y: 72 })
    if (c) {
      c.id = 'bp-kwh1'
      kwhComp = c
      row1Prot.push(c)
    }
  }

  if (blueprint.hasRcbo) {
    const c = instantiateCatalogComponent('prot-rcbo', 1, { x: 350, y: 72 })
    if (c) {
      c.id = 'bp-rcbo1'
      rcdComp = c
      row1Prot.push(c)
    }
  } else if (blueprint.hasElcb) {
    const c = instantiateCatalogComponent('prot-elcb', 1, { x: 350, y: 72 })
    if (c) {
      c.id = 'bp-elcb1'
      rcdComp = c
      row1Prot.push(c)
    }
  }

  const mcbCount = blueprint.dualMcb ? 2 : blueprint.hasRcbo ? 0 : 1
  for (let i = 0; i < mcbCount; i++) {
    const c = instantiateCatalogComponent('prot-mcb', i + 1, { x: 480 + i * 110, y: 72 })
    if (c) {
      const amps = blueprint.dualMcb ? (i === 0 ? 6 : 10) : blueprint.mcbAmps
      c.id = i === 0 ? 'mcb1' : `mcb${i + 1}`
      c.tag = blueprint.dualMcb ? `Q${i + 1} · C${amps}` : `MCB C${amps}`
      c.ratingAmps = amps
      if (i > 0) {
        c.pins = c.pins.filter((p) => p.id !== 'PE')
      }
      mcbComps.push(c)
      row1Prot.push(c)
    }
  }

  if (blueprint.hasSpd) {
    const c = instantiateCatalogComponent('prot-spd', 1, { x: 740, y: 72 })
    if (c) {
      c.id = 'bp-spd1'
      spdComp = c
      row1Prot.push(c)
    }
  }

  // --- SWITCHES / SENSORS ---
  const switchComps: BoardComponentDef[] = []
  if (blueprint.switchTopology === 'sw-hotel') {
    const s1 = instantiateCatalogComponent('sw-hotel', 1, { x: 120, y: 332 })
    const s2 = instantiateCatalogComponent('sw-hotel', 2, { x: 320, y: 332 })
    if (s1) {
      s1.id = 'bp-sw-1'
      s1.tag = 'S1 · Hotel'
      switchComps.push(s1)
    }
    if (s2) {
      s2.id = 'bp-sw-2'
      s2.tag = 'S2 · Hotel'
      switchComps.push(s2)
    }
  } else if (blueprint.switchTopology === 'sw-cross') {
    const s1 = instantiateCatalogComponent('sw-hotel', 1, { x: 80, y: 332 })
    const sMid = instantiateCatalogComponent('sw-cross', 1, { x: 260, y: 332 })
    const s2 = instantiateCatalogComponent('sw-hotel', 2, { x: 460, y: 332 })
    if (s1) {
      s1.id = 'bp-sw-1'
      s1.tag = 'S1 · Hotel'
      switchComps.push(s1)
    }
    if (sMid) {
      sMid.id = 'bp-sw-cross'
      sMid.tag = 'S2 · Cross'
      switchComps.push(sMid)
    }
    if (s2) {
      s2.id = 'bp-sw-2'
      s2.tag = 'S3 · Hotel'
      switchComps.push(s2)
    }
  } else {
    const sw = instantiateCatalogComponent(blueprint.switchTopology, 1, { x: 200, y: 332 })
    if (sw) {
      sw.id = 'bp-sw-1'
      switchComps.push(sw)
    }
  }

  // --- LOADS & SOCKETS ---
  const loadComps: BoardComponentDef[] = []
  let loadSeq = 1
  for (const loadSpec of blueprint.loads) {
    for (let i = 0; i < loadSpec.count; i++) {
      const c = instantiateCatalogComponent(
        loadSpec.catalogId,
        loadSeq,
        { x: 540, y: 80 },
        loadSpec.watts,
      )
      if (c) {
        c.id = `bp-load-${loadSeq}`
        loadComps.push(c)
        loadSeq++
      }
    }
  }

  const socketComps: BoardComponentDef[] = []
  for (let i = 0; i < blueprint.socketCount; i++) {
    const c = instantiateCatalogComponent('load-socket', i + 1, { x: 640, y: 332 })
    if (c) {
      c.id = `bp-sock-${i + 1}`
      socketComps.push(c)
    }
  }

  // Align cleanly onto FuseRay's actual DIN rails (Rail 1 y=72..80, Rail 2 y=328, Rail 3 y=444):
  // If Protection + Loads fit comfortably on Rail 1 (right of PLN), place Lamps on Rail 1 right
  // and Switches + Sockets on Rail 2 — matching native FuseRay lighting layouts with clean conduit channel!
  const protWidth = row1Prot.reduce((s, c) => s + c.width, 0) + Math.max(0, row1Prot.length - 1) * 32
  const loadsWidth = loadComps.reduce((s, c) => s + c.width, 0) + Math.max(0, loadComps.length - 1) * 48
  const canPlaceLoadsOnTopRail = protWidth + loadsWidth + 60 <= 690

  if (canPlaceLoadsOnTopRail) {
    const protXs = distributeRowX(row1Prot, 206, 206 + protWidth + 16)
    row1Prot.forEach((comp, idx) => {
      comp.x = protXs[idx]
      comp.y = 72
      components.push(comp)
    })

    const loadStart = Math.max(360, 206 + protWidth + 54)
    const loadXs = distributeRowX(loadComps, loadStart, 886)
    loadComps.forEach((comp, idx) => {
      comp.x = loadXs[idx]
      comp.y = 82
      components.push(comp)
    })

    const rail2Row = [...switchComps, ...socketComps]
    const rail2Xs = distributeRowX(rail2Row, 110, 840)
    rail2Row.forEach((comp, idx) => {
      comp.x = rail2Xs[idx]
      comp.y = 330
      components.push(comp)
    })
  } else {
    // Spacious 3-row DIN-rail placement when multiple protection modules + 3-4 lamps are present
    const protXs = distributeRowX(row1Prot, 206, 880)
    row1Prot.forEach((comp, idx) => {
      comp.x = protXs[idx]
      comp.y = 72
      components.push(comp)
    })

    const loadXs = distributeRowX(loadComps, 84, 876)
    loadComps.forEach((comp, idx) => {
      comp.x = loadXs[idx]
      comp.y = 296
      components.push(comp)
    })

    const bottomRow = [...switchComps, ...socketComps]
    const bottomXs = distributeRowX(bottomRow, 84, 876)
    bottomRow.forEach((comp, idx) => {
      comp.x = bottomXs[idx]
      comp.y = 434
      components.push(comp)
    })
  }

  // --- AUTO-WIRING ENGINE (100% PUIL / IEC 60364 COMPLIANT) ---
  if (buildMode === 'auto-wire') {
    let phaseFeed: { compId: string; pinId: string } = { compId: 'pln', pinId: 'L' }
    let neutralFeed: { compId: string; pinId: string } = { compId: 'pln', pinId: 'N' }
    let earthFeed: { compId: string; pinId: string } = { compId: 'pln', pinId: 'PE' }

    // 1. kWh Meter in series
    if (kwhComp) {
      wires.push(
        { fromComponentId: phaseFeed.compId, fromPinId: phaseFeed.pinId, toComponentId: kwhComp.id, toPinId: 'LIN', wireType: 'L1' },
        { fromComponentId: neutralFeed.compId, fromPinId: neutralFeed.pinId, toComponentId: kwhComp.id, toPinId: 'NIN', wireType: 'N' },
        { fromComponentId: earthFeed.compId, fromPinId: earthFeed.pinId, toComponentId: kwhComp.id, toPinId: 'PE', wireType: 'PE' },
      )
      phaseFeed = { compId: kwhComp.id, pinId: 'LOUT' }
      neutralFeed = { compId: kwhComp.id, pinId: 'NOUT' }
      earthFeed = { compId: kwhComp.id, pinId: 'PE' }
    }

    // 2. ELCB or RCBO in series
    if (rcdComp) {
      wires.push(
        { fromComponentId: phaseFeed.compId, fromPinId: phaseFeed.pinId, toComponentId: rcdComp.id, toPinId: 'LIN', wireType: 'L1' },
        { fromComponentId: neutralFeed.compId, fromPinId: neutralFeed.pinId, toComponentId: rcdComp.id, toPinId: 'NIN', wireType: 'N' },
      )
      phaseFeed = { compId: rcdComp.id, pinId: 'LOUT' }
      neutralFeed = { compId: rcdComp.id, pinId: 'NOUT' }
    }

    // 3. MCB(s) downstream of kWh / ELCB
    let lightingPhaseOut = phaseFeed
    let socketPhaseOut = phaseFeed

    if (mcbComps.length > 0) {
      const mcb1 = mcbComps[0]
      wires.push({
        fromComponentId: phaseFeed.compId,
        fromPinId: phaseFeed.pinId,
        toComponentId: mcb1.id,
        toPinId: 'IN',
        wireType: 'L1',
      })
      if (mcb1.pins.some((p) => p.id === 'PE')) {
        wires.push({
          fromComponentId: earthFeed.compId,
          fromPinId: earthFeed.pinId,
          toComponentId: mcb1.id,
          toPinId: 'PE',
          wireType: 'PE',
        })
        earthFeed = { compId: mcb1.id, pinId: 'PE' }
      }
      lightingPhaseOut = { compId: mcb1.id, pinId: 'OUT' }
      socketPhaseOut = lightingPhaseOut

      if (mcbComps.length > 1) {
        const mcb2 = mcbComps[1]
        wires.push({
          fromComponentId: mcb1.id,
          fromPinId: 'IN',
          toComponentId: mcb2.id,
          toPinId: 'IN',
          wireType: 'L1',
        })
        socketPhaseOut = { compId: mcb2.id, pinId: 'OUT' }
      }
    }

    // 4. Optional SPD Surge Arrester in parallel
    if (spdComp) {
      wires.push(
        { fromComponentId: lightingPhaseOut.compId, fromPinId: lightingPhaseOut.pinId, toComponentId: spdComp.id, toPinId: 'L', wireType: 'L1' },
        { fromComponentId: neutralFeed.compId, fromPinId: neutralFeed.pinId, toComponentId: spdComp.id, toPinId: 'N', wireType: 'N' },
        { fromComponentId: earthFeed.compId, fromPinId: earthFeed.pinId, toComponentId: spdComp.id, toPinId: 'PE', wireType: 'PE' },
      )
    }

    // 5. Switch topology -> Lamps
    const primarySwitch = switchComps[0]
    let lastNeutral = neutralFeed

    if (primarySwitch && loadComps.length > 0) {
      const swPins = new Set(primarySwitch.pins.map((p) => p.id))

      if (blueprint.switchTopology === 'sw-hotel' && switchComps.length >= 2) {
        const s1 = switchComps[0]
        const s2 = switchComps[1]
        wires.push(
          { fromComponentId: lightingPhaseOut.compId, fromPinId: lightingPhaseOut.pinId, toComponentId: s1.id, toPinId: 'COM', wireType: 'L1' },
          { fromComponentId: s1.id, fromPinId: 'T1', toComponentId: s2.id, toPinId: 'T1', wireType: 'L1' },
          { fromComponentId: s1.id, fromPinId: 'T2', toComponentId: s2.id, toPinId: 'T2', wireType: 'L1' },
        )
        for (const load of loadComps) {
          wires.push({ fromComponentId: s2.id, fromPinId: 'COM', toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        }
      } else if (blueprint.switchTopology === 'sw-cross' && switchComps.length >= 3) {
        const s1 = switchComps[0]
        const sCross = switchComps[1]
        const s2 = switchComps[2]
        wires.push(
          { fromComponentId: lightingPhaseOut.compId, fromPinId: lightingPhaseOut.pinId, toComponentId: s1.id, toPinId: 'COM', wireType: 'L1' },
          { fromComponentId: s1.id, fromPinId: 'T1', toComponentId: sCross.id, toPinId: 'A1', wireType: 'L1' },
          { fromComponentId: s1.id, fromPinId: 'T2', toComponentId: sCross.id, toPinId: 'A2', wireType: 'L1' },
          { fromComponentId: sCross.id, fromPinId: 'B1', toComponentId: s2.id, toPinId: 'T1', wireType: 'L1' },
          { fromComponentId: sCross.id, fromPinId: 'B2', toComponentId: s2.id, toPinId: 'T2', wireType: 'L1' },
        )
        for (const load of loadComps) {
          wires.push({ fromComponentId: s2.id, fromPinId: 'COM', toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        }
      } else if (swPins.has('LIN') && swPins.has('LOUT') && swPins.has('NIN') && swPins.has('NOUT')) {
        // DPST 2-Pole switch breaks both L and N
        wires.push(
          { fromComponentId: lightingPhaseOut.compId, fromPinId: lightingPhaseOut.pinId, toComponentId: primarySwitch.id, toPinId: 'LIN', wireType: 'L1' },
          { fromComponentId: neutralFeed.compId, fromPinId: neutralFeed.pinId, toComponentId: primarySwitch.id, toPinId: 'NIN', wireType: 'N' },
        )
        lastNeutral = { compId: primarySwitch.id, pinId: 'NOUT' }
        for (const load of loadComps) {
          wires.push({ fromComponentId: primarySwitch.id, fromPinId: 'LOUT', toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        }
      } else if (swPins.has('L') && swPins.has('N') && swPins.has('LOAD')) {
        // Smart / Sensor switch (LDR, PIR, Timer, Touch, Remote, Smart, Keycard)
        wires.push(
          { fromComponentId: lightingPhaseOut.compId, fromPinId: lightingPhaseOut.pinId, toComponentId: primarySwitch.id, toPinId: 'L', wireType: 'L1' },
          { fromComponentId: neutralFeed.compId, fromPinId: neutralFeed.pinId, toComponentId: primarySwitch.id, toPinId: 'N', wireType: 'N' },
        )
        lastNeutral = { compId: primarySwitch.id, pinId: 'N' }
        for (const load of loadComps) {
          wires.push({ fromComponentId: primarySwitch.id, fromPinId: 'LOAD', toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        }
      } else if (blueprint.switchTopology === 'sw-series' && swPins.has('L2')) {
        wires.push({
          fromComponentId: lightingPhaseOut.compId,
          fromPinId: lightingPhaseOut.pinId,
          toComponentId: primarySwitch.id,
          toPinId: 'COM',
          wireType: 'L1',
        })
        loadComps.forEach((load, idx) => {
          const outPin = idx === 0 ? 'L1' : 'L2'
          wires.push({ fromComponentId: primarySwitch.id, fromPinId: outPin, toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        })
      } else if (blueprint.switchTopology === 'sw-triple' && swPins.has('L3')) {
        wires.push({
          fromComponentId: lightingPhaseOut.compId,
          fromPinId: lightingPhaseOut.pinId,
          toComponentId: primarySwitch.id,
          toPinId: 'COM',
          wireType: 'L1',
        })
        loadComps.forEach((load, idx) => {
          const outPin = idx === 0 ? 'L1' : idx === 1 ? 'L2' : 'L3'
          wires.push({ fromComponentId: primarySwitch.id, fromPinId: outPin, toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        })
      } else {
        // Single-pole / Dimmer / Pull-cord
        wires.push({
          fromComponentId: lightingPhaseOut.compId,
          fromPinId: lightingPhaseOut.pinId,
          toComponentId: primarySwitch.id,
          toPinId: 'COM',
          wireType: 'L1',
        })
        for (const load of loadComps) {
          wires.push({ fromComponentId: primarySwitch.id, fromPinId: 'L1', toComponentId: load.id, toPinId: 'L', wireType: 'L1' })
        }
      }
    }

    // 6. Neutral & PE for all loads
    for (const load of loadComps) {
      wires.push({
        fromComponentId: lastNeutral.compId,
        fromPinId: lastNeutral.pinId,
        toComponentId: load.id,
        toPinId: 'N',
        wireType: 'N',
      })
      lastNeutral = { compId: load.id, pinId: 'N' }

      if (load.pins.some((p) => p.id === 'PE')) {
        wires.push({
          fromComponentId: earthFeed.compId,
          fromPinId: earthFeed.pinId,
          toComponentId: load.id,
          toPinId: 'PE',
          wireType: 'PE',
        })
        earthFeed = { compId: load.id, pinId: 'PE' }
      }
    }

    // 7. Wall Sockets (direct from socketPhaseOut + Neutral + mandatory PE)
    let sockNeutral = neutralFeed
    for (const sock of socketComps) {
      wires.push(
        { fromComponentId: socketPhaseOut.compId, fromPinId: socketPhaseOut.pinId, toComponentId: sock.id, toPinId: 'L', wireType: 'L1' },
        { fromComponentId: sockNeutral.compId, fromPinId: sockNeutral.pinId, toComponentId: sock.id, toPinId: 'N', wireType: 'N' },
        { fromComponentId: earthFeed.compId, fromPinId: earthFeed.pinId, toComponentId: sock.id, toPinId: 'PE', wireType: 'PE' },
      )
      sockNeutral = { compId: sock.id, pinId: 'N' }
      earthFeed = { compId: sock.id, pinId: 'PE' }
    }
  }

  return {
    schemaVersion: 'fuseray-loadout/v1',
    exportedAt: new Date().toISOString(),
    exerciseId: 'lighting-sandbox',
    title: blueprint.title,
    mcbClosed: buildMode === 'auto-wire',
    wires,
    customComponents: components,
  }
}
