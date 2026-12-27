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
  stageEn?: string
  stageId?: string
  tipEn?: string
  tipId?: string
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

function wireTypeName(
  wireType: WireType,
  locale: Locale,
  isThreePhase = false,
): string {
  if (wireType === 'L1') {
    if (isThreePhase) return locale === 'en' ? 'Phase R (L1)' : 'Fase R (L1)'
    return locale === 'en' ? 'Red (Phase)' : 'Merah (Fasa)'
  }
  if (wireType === 'L2') return locale === 'en' ? 'Phase S (L2)' : 'Fase S (L2)'
  if (wireType === 'L3') return locale === 'en' ? 'Phase T (L3)' : 'Fase T (L3)'
  if (wireType === 'N') return locale === 'en' ? 'Blue (Neutral)' : 'Biru (Netral)'
  return locale === 'en' ? 'Green-Yellow (Ground)' : 'Kuning-Hijau (Ground)'
}

function classifyGuidedStage(
  wire: Omit<WireConnection, 'id'>,
  fromComp?: BoardComponentDef,
  toComp?: BoardComponentDef,
): {
  stageEn?: string
  stageId?: string
  tipEn?: string
  tipId?: string
} {
  const isThreePhaseContext =
    fromComp?.kind === 'supply-3p' ||
    fromComp?.kind === 'mcb-3p' ||
    fromComp?.kind === 'contactor' ||
    fromComp?.kind === 'tor' ||
    fromComp?.kind === 'pb-stop' ||
    fromComp?.kind === 'pb-start' ||
    toComp?.kind === 'mcb-3p' ||
    toComp?.kind === 'contactor' ||
    toComp?.kind === 'motor3p' ||
    toComp?.kind === 'tor' ||
    wire.wireType === 'L2' ||
    wire.wireType === 'L3'

  if (!isThreePhaseContext) {
    // 1-Phase Lighting & Residential Educational "Why" Explanations
    if (wire.wireType === 'PE') {
      return {
        tipEn:
          'Why here? Ground (PE) drains leakage current safely to earth so metal panel rails & sockets cannot shock you.',
        tipId:
          'Mengapa ke sini? Kabel Ground (Kuning-Hijau) menyalurkan arus bocor ke tanah agar panel & stop kontak aman dari setrum.',
      }
    }

    if (wire.wireType === 'N') {
      if (fromComp?.kind === 'elcb' || toComp?.kind === 'elcb') {
        return {
          tipEn:
            'Why via ELCB? Both Phase and Neutral must pass through the ELCB so it can detect tiny 30mA shock leaks instantly.',
          tipId:
            'Mengapa lewat ELCB? Fasa & Netral wajib sama-sama lewat ELCB agar bisa mendeteksi arus bocor 30mA dan memutus listrik seketika.',
        }
      }
      if (fromComp?.kind === 'ldr' || toComp?.kind === 'ldr') {
        return {
          tipEn:
            'Why Neutral to LDR? The photocell sensor needs its own Neutral (0V) return to power its internal light-detecting circuit.',
          tipId:
            'Mengapa Netral ke sensor LDR? Sensor cahaya membutuhkan jalur balik Netral (0V) agar rangkaian detektor cahayanya bisa bekerja.',
        }
      }
      return {
        tipEn:
          'Why direct Neutral? Neutral (Blue) goes straight to lamps/sockets as the 0V return path — never put a switch on Neutral.',
        tipId:
          'Mengapa Netral langsung? Kabel Netral (Biru) langsung ke lampu/stop kontak sebagai jalur balik 0V — jangan diputus saklar agar fiting aman.',
      }
    }

    // Phase (L1) connections
    if (
      (fromComp?.kind === 'supply' && (toComp?.kind === 'mcb' || toComp?.kind === 'elcb')) ||
      (toComp?.kind === 'supply' && (fromComp?.kind === 'mcb' || fromComp?.kind === 'elcb'))
    ) {
      return {
        tipEn:
          'Why to MCB/ELCB first? Incoming live 230V must enter protection first so power trips automatically on short-circuit or overload.',
        tipId:
          'Mengapa ke MCB/ELCB dulu? Listrik masuk 230V wajib melewati pengaman lebih dulu agar otomatis memutus arus jika terjadi korsleting.',
      }
    }

    if (
      (fromComp?.kind === 'elcb' && toComp?.kind === 'mcb') ||
      (toComp?.kind === 'elcb' && fromComp?.kind === 'mcb')
    ) {
      return {
        tipEn:
          'Why ELCB before MCB? ELCB protects humans from 30mA electric shock, then MCB protects the branch cables from overcurrent.',
        tipId:
          'Mengapa dari ELCB ke MCB? ELCB melindungi manusia dari setrum (30mA), lalu MCB melindungi kabel cabang dari beban lebih/korslet.',
      }
    }

    const isSwitch = (k?: string) =>
      Boolean(k && (k.startsWith('switch-') || k === 'ldr'))
    const isLoad = (k?: string) =>
      Boolean(k && (k.startsWith('lamp') || k === 'bell' || k === 'exhaust-fan' || k === 'ceiling-fan'))

    if (
      (fromComp?.kind === 'mcb' && toComp?.kind === 'socket') ||
      (toComp?.kind === 'mcb' && fromComp?.kind === 'socket')
    ) {
      return {
        tipEn:
          'Why direct from MCB? Wall sockets take Phase straight from MCB (bypassing light switches) so outlets stay powered when lights are OFF.',
        tipId:
          'Mengapa langsung dari MCB? Stop kontak mengambil Fasa langsung dari MCB (tidak lewat saklar lampu) agar tetap aktif walau lampu dimatikan.',
      }
    }

    if (
      (fromComp?.kind === 'mcb' && isSwitch(toComp?.kind)) ||
      (toComp?.kind === 'mcb' && isSwitch(fromComp?.kind))
    ) {
      return {
        tipEn:
          'Why Phase to Switch IN? Switches MUST interrupt the live Phase wire (never Neutral) so the lamp socket is 0V safe when switched OFF.',
        tipId:
          'Mengapa Fasa ke IN Saklar? Saklar WAJIB memutus kabel Fasa (bukan Netral) supaya fiting lampu benar-benar 0V aman saat saklar dimatikan.',
      }
    }

    if (isSwitch(fromComp?.kind) && isSwitch(toComp?.kind)) {
      return {
        tipEn:
          'Why link these two switches? Traveler wires let multiple 2-way/cross switches toggle the same lamp from different doorways or stairs.',
        tipId:
          'Mengapa menghubungkan 2 saklar? Kabel penghubung (traveler) membuat lampu tangga/koridor bisa dinyalakan & dimatikan dari beberapa lokasi.',
      }
    }

    if (
      (isSwitch(fromComp?.kind) && isLoad(toComp?.kind)) ||
      (isSwitch(toComp?.kind) && isLoad(fromComp?.kind))
    ) {
      return {
        tipEn:
          'Why Switch OUT to Lamp L? This switched Phase wire feeds 230V to the lamp only when the switch is ON, keeping control safe and clean.',
        tipId:
          'Mengapa OUT Saklar ke L Lampu? Jalur Fasa terkendali ini hanya menyalurkan 230V ke lampu saat saklar ON agar kontrol lampu aman.',
      }
    }

    return {
      tipEn:
        'Why this connection? It completes the protected IEC/PUIL live circuit path cleanly without bypassing safety breakers.',
      tipId:
        'Mengapa disambung ke sini? Sambungan ini melengkapi jalur listrik sesuai standar PUIL/IEC tanpa melewati pengaman MCB.',
    }
  }

  if (wire.wireType === 'PE') {
    return {
      stageEn: 'PE GROUNDING',
      stageId: 'GROUNDING PE',
      tipEn: 'Protective Earth drains leakage current safely from metal frames & MCB.',
      tipId: 'Kabel Ground PE menyalurkan arus bocor agar bodi motor/panel aman disentuh.',
    }
  }

  const pins = [wire.fromPinId, wire.toPinId]
  if (pins.includes('21') || pins.includes('22')) {
    return {
      stageEn: 'INTERLOCK 21–22 NC',
      stageId: 'INTERLOCK 21–22 NC',
      tipEn: 'Cross-interlock NC 21–22 blocks FWD & REV from closing together (prevents 400V short!).',
      tipId: 'Interlock silang NC 21–22 mencegah KM1 & KM2 aktif bersamaan (anti korsleting 400V!).',
    }
  }

  if (pins.includes('13') || pins.includes('14')) {
    return {
      stageEn: 'SELF-HOLDING 13–14',
      stageId: 'PENGUNCI 13–14',
      tipEn: 'Auxiliary NO 13–14 latches the contactor coil so the motor stays ON after Start is released.',
      tipId: 'Kontak bantu NO 13–14 mengunci koil agar motor tetap berputar setelah tombol Start dilepas.',
    }
  }

  if (
    fromComp?.kind === 'tor' ||
    toComp?.kind === 'tor' ||
    fromComp?.kind === 'pb-stop' ||
    toComp?.kind === 'pb-stop' ||
    fromComp?.kind === 'pb-start' ||
    toComp?.kind === 'pb-start' ||
    pins.includes('A1') ||
    pins.includes('A2')
  ) {
    return {
      stageEn: '230V CONTROL LOOP',
      stageId: 'KONTROL 230V',
      tipEn: 'Control circuit uses 1 Phase (L1) + Neutral (N) = 230V to energize contactor coil A1–A2.',
      tipId: 'Rangkaian kontrol memakai 1 Fasa (L1) + Netral (N) = 230V untuk mengaktifkan koil A1–A2.',
    }
  }

  if (wire.wireType === 'N') {
    return {
      stageEn: '230V NEUTRAL RETURN',
      stageId: 'NETRAL BALIK 230V',
      tipEn: 'Neutral completes the 230V return path for 1-phase branch loads (motors do not use Neutral).',
      tipId: 'Netral melengkapi jalur balik 230V beban 1-fasa (motor 3-fasa tidak memakai Netral).',
    }
  }

  return {
    stageEn: '400V 3Φ POWER',
    stageId: 'DAYA 3Φ 400V',
    tipEn: 'Power circuit routes all 3 distinct phases R (L1), S (L2), T (L3) through MCB 3P.',
    tipId: 'Rangkaian daya menyalurkan ketiga fasa berbeda R (L1), S (L2), T (L3) lewat MCB 3P.',
  }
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
  const stageMeta = classifyGuidedStage(nextWire, fromComp, toComp)
  const isThreePhase = Boolean(stageMeta.stageEn)

  return {
    stepNumber: completedSteps + 1,
    totalSteps,
    completedSteps,
    isComplete: false,
    nextWire,
    fromPinKey: `${nextWire.fromComponentId}:${nextWire.fromPinId}`,
    toPinKey: `${nextWire.toComponentId}:${nextWire.toPinId}`,
    wireType: nextWire.wireType,
    instructionEn: `Connect ${fromTag} (${fromPinLabel}) to ${toTag} (${toPinLabel}) using ${wireTypeName(nextWire.wireType, 'en', isThreePhase)}`,
    instructionId: `Hubungkan ${fromTag} (${fromPinLabel}) ke ${toTag} (${toPinLabel}) pakai kabel ${wireTypeName(nextWire.wireType, 'id', isThreePhase)}`,
    ...stageMeta,
  }
}

export function describePinRole(
  comp: BoardComponentDef,
  pin: PinDef,
  locale: Locale,
  voltage: number,
  beginnerFriendly = false,
): string {
  // Specialized 3-phase starter terminal descriptions for crystal-clear learning
  if (comp.kind === 'contactor') {
    if (pin.id === 'A1') {
      return `${comp.tag} · ${pin.label} — ${
        locale === 'en'
          ? 'Contactor Coil Input (230V Phase from Start PB — pulls in main contacts)'
          : 'Koil Kontaktor Masuk (Fasa 230V dari tombol Start — menarik kontak utama)'
      }`
    }
    if (pin.id === 'A2') {
      return `${comp.tag} · ${pin.label} — ${
        locale === 'en'
          ? 'Contactor Coil Return (connect directly to Neutral N)'
          : 'Koil Kontaktor Keluar (sambungkan langsung ke Netral N)'
      }`
    }
    if (pin.id === '13' || pin.id === '14') {
      return `${comp.tag} · ${pin.label} — ${
        locale === 'en'
          ? 'Auxiliary NO Self-Holding Contact (parallel with Start PB to latch motor ON)'
          : 'Kontak Bantu Pengunci NO 13–14 (diparalel dengan tombol Start agar motor mengunci)'
      }`
    }
    if (pin.id === '21' || pin.id === '22') {
      return `${comp.tag} · ${pin.label} — ${
        locale === 'en'
          ? 'Auxiliary NC Interlock Contact (opens when energized to block opposite contactor)'
          : 'Kontak Bantu Interlock NC 21–22 (memutus kontaktor lawan agar tidak korslet 400V)'
      }`
    }
  }

  if (comp.kind === 'tor' && (pin.id === '95' || pin.id === '96')) {
    return `${comp.tag} · ${pin.label} — ${
      locale === 'en'
        ? 'Thermal Overload NC Trip Contact (breaks control loop automatically on overload)'
        : 'Kontak Pengaman Overload NC 95–96 (memutus kontrol otomatis saat motor panas/beban lebih)'
    }`
  }

  if (comp.kind === 'motor3p' && (pin.id === 'U1' || pin.id === 'V1' || pin.id === 'W1')) {
    return `${comp.tag} · ${pin.label} — ${
      locale === 'en'
        ? '3-Phase Stator Winding Input (400V R-S-T power — NO Neutral!)'
        : 'Terminal Stator Motor 3Φ (daya 400V R-S-T — TANPA Netral!)'
    }`
  }

  if (comp.kind === 'timer-h3cr') {
    const h3crMap: Record<string, { en: string; id: string }> = {
      '2': {
        en: `Timer Coil Input (${voltage}V Phase — powers H3CR timing circuit)`,
        id: `Koil Timer Masuk (Fasa ${voltage}V — menyalakan mesin timer H3CR)`,
      },
      '7': {
        en: 'Timer Coil Return (Neutral 0V — completes coil circuit with pin 2)',
        id: 'Koil Timer Netral (0V — pasangan pin 2 agar timer menyala)',
      },
      '1': {
        en: 'Group 1 Common (COM1 — jumper Phase here to feed pin 3 NO / pin 4 NC)',
        id: 'Common Grup 1 (COM1 — sambung Fasa ke sini untuk umpan pin 3 NO / 4 NC)',
      },
      '3': {
        en: 'Group 1 Normally Open (NO1 — closes to pin 1 when timer OUT activates)',
        id: 'Kontak NO Grup 1 (menutup ke pin 1 saat waktu timer aktif / OUT ON)',
      },
      '4': {
        en: 'Group 1 Normally Closed (NC1 — connected to pin 1 at rest, opens on OUT)',
        id: 'Kontak NC Grup 1 (tersambung ke pin 1 saat standby, terputus saat OUT ON)',
      },
      '8': {
        en: 'Group 2 Common (COM2 — jumper Phase here to feed pin 6 NO / pin 5 NC)',
        id: 'Common Grup 2 (COM2 — sambung Fasa ke sini untuk umpan pin 6 NO / 5 NC)',
      },
      '6': {
        en: 'Group 2 Normally Open (NO2 — closes to pin 8 when timer OUT activates)',
        id: 'Kontak NO Grup 2 (menutup ke pin 8 saat waktu timer aktif / OUT ON)',
      },
      '5': {
        en: 'Group 2 Normally Closed (NC2 — connected to pin 8 at rest, opens on OUT)',
        id: 'Kontak NC Grup 2 (tersambung ke pin 8 saat standby, terputus saat OUT ON)',
      },
    }
    const info = h3crMap[pin.id]
    if (info) return `${comp.tag} · ${pin.label} — ${info[locale]}`
  }

  if (comp.kind === 'switch-timer') {
    const timerMap: Record<string, { en: string; id: string }> = {
      A1: {
        en: `Timer Supply Phase (${voltage}V — powers internal digital clock)`,
        id: `Suplai Fasa Timer (${voltage}V — menyalakan jam digital internal)`,
      },
      A2: {
        en: 'Timer Supply Neutral (0V — return path for digital clock)',
        id: 'Suplai Netral Timer (0V — jalur balik jam digital)',
      },
      '15': {
        en: 'Common Dry Contact (COM — jumper Phase here to feed 18 NO / 16 NC)',
        id: 'Terminal Common (COM — jumper Fasa ke sini untuk umpan 18 NO / 16 NC)',
      },
      '16': {
        en: 'Normally Closed Output (NC — ON at rest, turns OFF when schedule active)',
        id: 'Output Normally Closed (NC — nyala saat standby, mati saat jadwal aktif)',
      },
      '18': {
        en: 'Normally Open Output (NO — sends Phase to lamp when schedule is ON)',
        id: 'Output Normally Open (NO — mengalirkan Fasa ke lampu saat jadwal aktif)',
      },
    }
    const info = timerMap[pin.id]
    if (info) return `${comp.tag} · ${pin.label} — ${info[locale]}`
  }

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
        en: 'Input (IN) — receives Phase power from MCB',
        id: 'Input (IN) — masukan Fasa dari MCB',
      },
      switched: {
        en: 'Output (OUT) — sends switched Phase to Lamp when ON',
        id: 'Output (OUT) — keluaran Fasa menuju Lampu saat ON',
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
    phase: { en: `Live Phase (${voltage}V~)`, id: `Fasa Bertegangan (${voltage}V~)` },
    neutral: { en: 'Neutral Return (0V)', id: 'Netral Balik (0V)' },
    earth: { en: 'Protective Earth (PE Ground)', id: 'Pembumian / Ground (PE)' },
    common: { en: 'Input Terminal (IN / COM)', id: 'Terminal Input (IN / Masuk)' },
    switched: { en: 'Output Terminal (OUT / Load Feed)', id: 'Terminal Output (OUT / Keluar)' },
    traveler: { en: 'Traveler Jumper (2-Way / Cross)', id: 'Kabel Penghubung (Tukar / Silang)' },
  }
  const base = roleMap[pin.role]?.[locale] ?? pin.role
  return `${comp.tag} · ${pin.label} — ${base}`
}
