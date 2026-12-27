import type {
  BoardComponentDef,
  Locale,
  PinDef,
  WireConnection,
  WireType,
} from '../types/circuit'

export interface GuidedStep {
  stepNumber: number
  totalSteps: number
  completedSteps: number
  isComplete: boolean
  nextWire: Omit<WireConnection, 'id'> | null
  fromPinKey: string | null
  toPinKey: string | null
  instructionEn: string
  instructionId: string
  wireType: WireType | null
}

function wirePairKey(
  aComp: string,
  aPin: string,
  bComp: string,
  bPin: string,
): string {
  const left = `${aComp}:${aPin}`
  const right = `${bComp}:${bPin}`
  return left < right ? `${left}<->${right}` : `${right}<->${left}`
}

function wireTypeName(wireType: WireType, locale: Locale): string {
  if (wireType === 'L1') return locale === 'en' ? 'Phase R (L1)' : 'Fase R (L1)'
  if (wireType === 'L2') return locale === 'en' ? 'Phase S (L2)' : 'Fase S (L2)'
  if (wireType === 'L3') return locale === 'en' ? 'Phase T (L3)' : 'Fase T (L3)'
  if (wireType === 'N') return locale === 'en' ? 'Neutral (N)' : 'Netral (N)'
  return locale === 'en' ? 'Earth (PE)' : 'Ground (PE)'
}

export function getNextGuidedStep(
  components: BoardComponentDef[],
  currentWires: WireConnection[],
  targetPreset: Omit<WireConnection, 'id'>[],
): GuidedStep {
  const existingKeys = new Set(
    currentWires.map((w) =>
      wirePairKey(w.fromComponentId, w.fromPinId, w.toComponentId, w.toPinId),
    ),
  )

  const compMap = new Map(components.map((c) => [c.id, c]))
  let completedSteps = 0
  let nextWire: Omit<WireConnection, 'id'> | null = null

  for (const target of targetPreset) {
    const key = wirePairKey(
      target.fromComponentId,
      target.fromPinId,
      target.toComponentId,
      target.toPinId,
    )
    if (existingKeys.has(key)) {
      completedSteps++
    } else if (!nextWire) {
      nextWire = target
    }
  }

  const totalSteps = targetPreset.length
  if (!nextWire) {
    return {
      stepNumber: totalSteps,
      totalSteps,
      completedSteps,
      isComplete: true,
      nextWire: null,
      fromPinKey: null,
      toPinKey: null,
      instructionEn:
        'All target wires connected! Close Main MCB and flip the Switch / Start PB to test.',
      instructionId:
        'Semua kabel sudah terpasang! Nyalakan MCB Utama dan tekan Saklar / Tombol Start untuk uji coba.',
      wireType: null,
    }
  }

  const fromComp = compMap.get(nextWire.fromComponentId)
  const toComp = compMap.get(nextWire.toComponentId)
  const fromPinLabel =
    fromComp?.pins.find((p) => p.id === nextWire.fromPinId)?.label ??
    nextWire.fromPinId
  const toPinLabel =
    toComp?.pins.find((p) => p.id === nextWire.toPinId)?.label ??
    nextWire.toPinId
  const fromTag = fromComp?.tag ?? nextWire.fromComponentId
  const toTag = toComp?.tag ?? nextWire.toComponentId

  return {
    stepNumber: completedSteps + 1,
    totalSteps,
    completedSteps,
    isComplete: false,
    nextWire,
    fromPinKey: `${nextWire.fromComponentId}:${nextWire.fromPinId}`,
    toPinKey: `${nextWire.toComponentId}:${nextWire.toPinId}`,
    wireType: nextWire.wireType,
    instructionEn: `Connect ${fromTag} (${fromPinLabel}) → ${toTag} (${toPinLabel}) using ${wireTypeName(nextWire.wireType, 'en')}`,
    instructionId: `Hubungkan ${fromTag} (${fromPinLabel}) → ${toTag} (${toPinLabel}) pakai kabel ${wireTypeName(nextWire.wireType, 'id')}`,
  }
}

export function describePinRole(
  comp: BoardComponentDef,
  pin: PinDef,
  locale: Locale,
  voltage: number,
  beginnerFriendly = false,
): string {
  if (beginnerFriendly) {
    const simpleMap: Record<PinDef['role'], { en: string; id: string }> = {
      phase: {
        en: `Hot Live Wire (${voltage}V — goes via MCB & Switch)`,
        id: `Kabel Fasa Bertegangan (${voltage}V — wajib lewat MCB & Saklar)`,
      },
      neutral: {
        en: 'Neutral Return Wire (0V — connects directly to Lamp/Socket)',
        id: 'Kabel Netral Balik (0V — langsung ke Lampu / Stop Kontak)',
      },
      earth: {
        en: 'Safety Ground Wire (PE — protects metal parts from electric shock)',
        id: 'Kabel Ground / Arde (PE — pelindung anti-kesetrum)',
      },
      common: {
        en: 'Switch Input (COM — receives power from MCB)',
        id: 'Masukan Saklar (COM — terima fasa dari MCB)',
      },
      switched: {
        en: 'Switched Output (sends power to Lamp when switch is ON)',
        id: 'Keluaran Saklar (kirim listrik ke Lampu saat saklar ON)',
      },
      traveler: {
        en: '2-Way Link Wire (connects two switches together)',
        id: 'Kabel Penghubung (menyambungkan antar saklar tukar/silang)',
      },
    }
    const simple = simpleMap[pin.role]?.[locale] ?? pin.role
    return `${comp.tag} · ${pin.label} — ${simple}`
  }

  const roleMap: Record<PinDef['role'], { en: string; id: string }> = {
    phase: { en: `Live Phase (${voltage}V~)`, id: `Fase Bertegangan (${voltage}V~)` },
    neutral: { en: 'Neutral Return (0V)', id: 'Netral Balik (0V)' },
    earth: { en: 'Protective Earth (PE Ground)', id: 'Pembumian / Ground (PE)' },
    common: { en: 'Common Terminal (COM / Input)', id: 'Terminal Umum (COM / Masuk)' },
    switched: { en: 'Switched Output / Load Feed', id: 'Keluaran Saklar / Beban' },
    traveler: { en: 'Traveler Jumper (2-Way / Cross)', id: 'Kabel Penghubung (Tukar / Silang)' },
  }
  const base = roleMap[pin.role]?.[locale] ?? pin.role
  return `${comp.tag} · ${pin.label} — ${base}`
}
