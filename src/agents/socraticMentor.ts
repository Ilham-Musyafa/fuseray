import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  SimulationResult,
  SkillTier,
  WireConnection,
} from '../types/circuit'
import {
  type ActiveScenarioContext,
  getDiagnosticFocusPins,
} from './mentorPipeline'

export type SocraticToolSuggestion = 'testpen' | 'avo' | 'guide' | 'mcb'

export interface SocraticChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  socraticQuestion?: string
  focusPins?: string[]
  suggestedTool?: SocraticToolSuggestion
  referencedRule?: string
  provider?: 'adaption-api' | 'gemini-live' | 'socratic-local' | 'open-agentic-web'
  timestamp: string
}

export interface SocraticPromptChip {
  id: string
  labelEn: string
  labelId: string
  questionEn: string
  questionId: string
}

export interface SocraticMentorInput {
  question: string
  history: Pick<SocraticChatMessage, 'role' | 'text'>[]
  exerciseId: ExerciseId
  locale: Locale
  skillTier: SkillTier
  supplyVoltage: number
  regionalLabel: string
  components: BoardComponentDef[]
  wires: WireConnection[]
  mcbClosed: boolean
  switchStates: Record<string, boolean>
  sim: SimulationResult
  selectedComponentId: string | null
  activeScenario?: ActiveScenarioContext | null
  useLiveApi?: boolean
}

export interface SocraticMentorReply {
  provider: 'adaption-api' | 'gemini-live' | 'socratic-local'
  answer: string
  socraticQuestion: string
  focusPins: string[]
  suggestedTool?: SocraticToolSuggestion
  referencedRule?: string
}

/**
 * Generates contextual quick-ask prompt chips that adapt dynamically
 * to the student's live circuit state (active exercise, faults, unlit lamps, MCB capacity, sockets, or selected hardware).
 */
export function buildQuickPromptChips(
  components: BoardComponentDef[],
  sim: SimulationResult,
  selectedComponentId: string | null,
  wiresCount: number,
  activeScenario?: ActiveScenarioContext | null,
): SocraticPromptChip[] {
  const chips: SocraticPromptChip[] = []
  const selected = components.find((c) => c.id === selectedComponentId)

  const hasMotor3p = components.some((c) => c.kind === 'motor3p')
  const hasSocket = components.some((c) => c.kind === 'socket')
  const hasMcb1p = components.some((c) => c.kind === 'mcb' || c.kind === 'rcbo')

  if (activeScenario && !activeScenario.passed) {
    chips.push({
      id: 'chip-scenario-guide',
      labelEn: `Guide Exercise #${activeScenario.number}`,
      labelId: `Bimbing Soal #${activeScenario.number}`,
      questionEn: `Guide me on the next requirement for Exercise #${activeScenario.number} (${activeScenario.titleEn}) without giving away the entire answer.`,
      questionId: `Bimbing saya menyelesaikan syarat berikutnya pada Soal #${activeScenario.number} (${activeScenario.titleId}) tanpa langsung membocorkan semua kabel.`,
    })
  }

  if (sim.shortCircuit || sim.violations.length > 0) {
    chips.push({
      id: 'chip-socratic-hint',
      labelEn: 'Give me a hint (no spoilers)',
      labelId: 'Beri petunjuk tanpa bocoran',
      questionEn: 'What electrical fault is happening on my board right now? Guide me step by step without giving away the full answer.',
      questionId: 'Apa kesalahan listrik yang terjadi di papan saya sekarang? Bimbing saya tanpa langsung membocorkan semua jawaban.',
    })
  } else if (
    wiresCount === 0 ||
    sim.diagnostics.length > 0 ||
    (hasMotor3p ? !sim.motorRunning : sim.energizedLampIds.length === 0)
  ) {
    chips.push({
      id: 'chip-why-off',
      labelEn: hasMotor3p
        ? "Why isn't my 3Φ motor spinning?"
        : "Why is lamp off when MCB ON?",
      labelId: hasMotor3p
        ? 'Kenapa motor 3Φ belum berputar?'
        : 'Kenapa lampu mati padahal MCB ON?',
      questionEn: hasMotor3p
        ? "Why isn't my 3-phase motor spinning right now? What should I inspect first?"
        : "Why isn't my lamp turning on even with MCB ON? What should I inspect first?",
      questionId: hasMotor3p
        ? 'Kenapa motor 3-phase saya belum berputar sekarang? Apa yang harus saya cek duluan?'
        : 'Kenapa lampu saya belum menyala padahal MCB sudah ON? Apa yang harus saya cek duluan?',
    })
  } else {
    chips.push({
      id: 'chip-audit-circuit',
      labelEn: 'Audit my PUIL safety',
      labelId: 'Cek keamanan PUIL saya',
      questionEn: 'Review my current wiring for IEC 60364 / PUIL compliance and tell me what to test next.',
      questionId: 'Periksa rangkaian saya saat ini terhadap standar PUIL / IEC 60364 dan apa yang sebaiknya saya uji berikutnya.',
    })
  }

  if (selected) {
    chips.push({
      id: 'chip-explain-selected',
      labelEn: `Explain ${selected.tag} pins`,
      labelId: `Jelaskan pin ${selected.tag}`,
      questionEn: `Explain the terminal pins and real-world function of ${selected.tag} (${selected.labelEn}).`,
      questionId: `Jelaskan fungsi terminal pin dan cara kerja alat ${selected.tag} (${selected.labelId}) di dunia nyata.`,
    })
  } else if (hasMotor3p) {
    chips.push({
      id: 'chip-explain-interlock',
      labelEn: 'How do 21–22 NC & 3Φ work?',
      labelId: 'Cara kerja interlock 21–22?',
      questionEn: 'Explain how 3-phase motor reversal (L1-L3 swap) and 21-22 NC electrical interlock prevent 400V short circuits.',
      questionId: 'Jelaskan cara membalik arah motor 3-phase (tukar L1-L3) dan fungsi interlock 21-22 NC mencegah korsleting 400V.',
    })
  } else if (hasMcb1p) {
    chips.push({
      id: 'chip-mcb-watt',
      labelEn: 'Check MCB Watt limit',
      labelId: 'Hitung batas Watt MCB saya',
      questionEn: 'Calculate the maximum Watt capacity of my MCB (6A/10A) and check whether my current lighting load is safely within limits.',
      questionId: 'Hitung batas daya Watt maksimal MCB (6A/10A) di papan saya dan cek apakah total beban lampu sekarang masih aman.',
    })
  } else {
    chips.push({
      id: 'chip-explain-switch',
      labelEn: 'IN vs OUT switch pins?',
      labelId: 'Fungsi pin IN & OUT saklar?',
      questionEn: 'Explain the difference between IN (COM) and OUT pins on a switch and why Phase must pass through the switch.',
      questionId: 'Jelaskan perbedaan pin IN (masuk) dan OUT (keluar) pada saklar serta kenapa kabel Fasa wajib lewat saklar.',
    })
  }

  chips.push(
    hasSocket && !hasMotor3p
      ? {
          id: 'chip-why-pe',
          labelEn: 'Check parallel & Socket PE',
          labelId: 'Cek paralel & Arde PE',
          questionEn: 'Check if my wall socket is wired in parallel with live Phase/Neutral and why Ground (PE) is mandatory on sockets.',
          questionId: 'Apakah stop kontak saya sudah paralel dengan Fasa/Netral dan kenapa kabel Arde (PE) wajib dipasang pada stop kontak?',
        }
      : {
          id: 'chip-why-pe',
          labelEn: 'Why is Ground (PE) needed?',
          labelId: 'Bahaya tanpa Arde (PE)?',
          questionEn: 'What happens in real life if I skip the Green-Yellow Ground (PE) wire on sockets or metal fixtures?',
          questionId: 'Apa bahayanya di dunia nyata jika saya tidak memasang kabel Arde (PE) pada stop kontak atau bodi logam?',
        },
  )

  return chips
}

function validPinSet(components: BoardComponentDef[]): Set<string> {
  const valid = new Set<string>()
  for (const c of components) {
    for (const p of c.pins) {
      valid.add(`${c.id}:${p.id}`)
    }
  }
  return valid
}

function findFirstPin(
  components: BoardComponentDef[],
  kinds: BoardComponentDef['kind'][],
  pinId?: string,
): string | null {
  const comp = components.find((c) => kinds.includes(c.kind))
  if (!comp) return null
  if (pinId && comp.pins.some((p) => p.id === pinId)) {
    return `${comp.id}:${pinId}`
  }
  return comp.pins[0] ? `${comp.id}:${comp.pins[0].id}` : null
}

function formatReadablePinRole(role: string, isEn: boolean): string {
  switch (role) {
    case 'phase':
      return isEn ? 'Live Phase' : 'Fasa'
    case 'neutral':
      return isEn ? 'Neutral' : 'Netral'
    case 'earth':
      return isEn ? 'Ground PE' : 'Arde PE'
    case 'switched':
      return isEn ? 'Switched Output' : 'Keluaran Saklar'
    case 'common':
      return isEn ? 'Common Input' : 'Masukan Utama'
    case 'traveler':
      return isEn ? 'Traveler' : 'Penghubung 2-Arah'
    default:
      return role
  }
}

/**
 * Deterministic circuit-grounded Socratic mentor fallback.
 * Reads real live solver results, netlist wires, diagnostics, active beginner exercises, and active hardware
 * so students get zero-hallucination, pin-accurate Socratic coaching even 100% offline.
 */
export function buildLocalSocraticReply(
  input: SocraticMentorInput,
): SocraticMentorReply {
  const {
    question,
    locale,
    skillTier,
    supplyVoltage,
    components,
    wires,
    mcbClosed,
    switchStates,
    sim,
    selectedComponentId,
    activeScenario,
  } = input

  const q = question.toLowerCase()
  const isEn = locale === 'en'
  const selected = components.find((c) => c.id === selectedComponentId)

  // 0a. Active Beginner Exercise Guidance question
  if (
    activeScenario &&
    /\b(soal|latihan|misi|checklist|syarat|target|exercise|scenario|bimbing|guide me)\b/i.test(
      q,
    )
  ) {
    const firstDiag = sim.diagnostics[0]
    const diagPins = firstDiag ? getDiagnosticFocusPins(firstDiag, components) : []
    const fallbackPins =
      diagPins.length > 0
        ? diagPins
        : ([
            findFirstPin(components, ['supply'], 'L1') ??
              findFirstPin(components, ['supply'], 'L'),
            findFirstPin(components, ['mcb', 'rcbo'], 'IN'),
          ].filter(Boolean) as string[])

    if (activeScenario.passed) {
      return {
        provider: 'socratic-local',
        answer: isEn
          ? `Congratulations! You already passed all ${activeScenario.totalCount}/${activeScenario.totalCount} checks for Exercise #${activeScenario.number} (${activeScenario.titleEn}) at ${supplyVoltage}V with zero PUIL violations.`
          : `Selamat! Anda sudah memenuhi semua ${activeScenario.totalCount}/${activeScenario.totalCount} syarat pada Soal #${activeScenario.number} (${activeScenario.titleId}) dengan aman tanpa pelanggaran PUIL.`,
        socraticQuestion: isEn
          ? 'Try toggling every switch on the board or checking L–N voltage with the AVO Meter before advancing to the next lighting exercise!'
          : 'Coba uji setiap saklar di papan atau ukur tegangan L–N pakai AVO Meter sebelum lanjut ke soal penerangan berikutnya!',
        focusPins: [],
        suggestedTool: 'avo',
        referencedRule: isEn
          ? `Exercise #${activeScenario.number} · PASSED`
          : `Soal #${activeScenario.number} · LULUS`,
      }
    }

    const nextCheckEn = activeScenario.remainingChecksEn[0] ?? activeScenario.briefEn
    const nextCheckId = activeScenario.remainingChecksId[0] ?? activeScenario.briefId
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `For Exercise #${activeScenario.number} (${activeScenario.titleEn}), you have completed ${activeScenario.passedCount}/${activeScenario.totalCount} checks. Focus next on: "${nextCheckEn}". Practical tip: ${activeScenario.hintEn}`
        : `Untuk Soal #${activeScenario.number} (${activeScenario.titleId}), progres Anda baru ${activeScenario.passedCount}/${activeScenario.totalCount} syarat. Fokus selanjutnya: "${nextCheckId}". Petunjuk praktikum: ${activeScenario.hintId}`,
      socraticQuestion: isEn
        ? `Which Red Phase (L1), Blue Neutral (N), or Green-Yellow PE terminal needs to be completed first to satisfy "${nextCheckEn}"?`
        : `Terminal kabel Fasa (Merah), Netral (Biru), atau Arde (Hijau-Kuning) mana yang perlu dilengkapi dulu agar syarat "${nextCheckId}" terpenuhi?`,
      focusPins: fallbackPins,
      suggestedTool: mcbClosed ? 'testpen' : 'mcb',
      referencedRule: isEn
        ? `Exercise #${activeScenario.number} (${activeScenario.passedCount}/${activeScenario.totalCount})`
        : `Soal #${activeScenario.number} (${activeScenario.passedCount}/${activeScenario.totalCount})`,
    }
  }

  // 0b. MCB Watt / Ampere Capacity Calculator (P = V × I)
  if (
    /\b(watt|daya|kapasitas|batas|ampere|6a|10a|16a|hitung|capacity|limit)\b/i.test(
      q,
    ) &&
    !sim.shortCircuit
  ) {
    const mcbs = components.filter((c) => c.kind === 'mcb' || c.kind === 'rcbo')
    const primaryMcb = mcbs[0]
    const ratingAmps = primaryMcb?.ratingAmps ?? 10
    const maxWatts = Math.round(supplyVoltage * ratingAmps)
    const safeContinuousWatts = Math.round(maxWatts * 0.8)
    const remainingWatts = Math.max(0, maxWatts - sim.loadWatts)
    const mcbSummary = mcbs
      .map((m) => {
        const a = m.ratingAmps ?? 10
        return `${m.tag} (C${a} = ${Math.round(supplyVoltage * a)}W)`
      })
      .join(', ')
    const mcbPins = primaryMcb
      ? primaryMcb.pins.slice(0, 2).map((p) => `${primaryMcb.id}:${p.id}`)
      : []

    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Using P = V × I at ${supplyVoltage}V: ${mcbSummary || `MCB C${ratingAmps} = ${maxWatts}W`}. Your board currently draws ${sim.loadWatts}W (${sim.loadAmps}A), leaving ${remainingWatts}W headroom before trip (PUIL recommends staying below 80% continuous load ≈ ${safeContinuousWatts}W).`
        : `Dengan rumus P = V × I pada ${supplyVoltage}V: ${mcbSummary || `MCB C${ratingAmps} = ${maxWatts}W`}. Saat ini beban aktif di papan sebesar ${sim.loadWatts}W (${sim.loadAmps}A), tersisa ruang ${remainingWatts}W sebelum trip (rekomendasi beban kontinu PUIL 80% ≈ ${safeContinuousWatts}W).`,
      socraticQuestion: isEn
        ? `If you add a 1200W water heater or iron to a 6A lighting breaker (${Math.round(supplyVoltage * 6)}W max), why does PUIL require separating lighting (6A) and power sockets (10A/16A)?`
        : `Jika setrika 1.200W dicolokkan ke grup MCB lampu 6A (maks ${Math.round(supplyVoltage * 6)}W), kenapa standar PUIL memisahkan grup MCB penerangan (6A) dan stop kontak (10A/16A)?`,
      focusPins: mcbPins,
      suggestedTool: 'avo',
      referencedRule: `PUIL · P = V × I (${supplyVoltage}V)`,
    }
  }

  // 1. Ground / PE / Shock / Arde / Kesetrum question
  if (
    /\b(pe|ground|grounding|earth|arde|setrum|kesetrum|shock|hijau|green)\b/i.test(q)
  ) {
    const missingPeViolation = sim.violations.find((v) => v.code === 'MISSING_EARTH_PE')
    const socketUngroundedDiag = sim.diagnostics.find((d) => d.code === 'SOCKET_UNGROUNDED')
    const pePins = missingPeViolation?.affectedPins.length
      ? missingPeViolation.affectedPins
      : socketUngroundedDiag
        ? getDiagnosticFocusPins(socketUngroundedDiag, components)
        : ([
            findFirstPin(components, ['supply'], 'PE'),
            findFirstPin(components, ['socket', 'socket-double', 'socket-usb', 'socket-ip66', 'ceiling-fan', 'spd-1p', 'kwh-meter', 'mcb'], 'PE'),
          ].filter(Boolean) as string[])

    return {
      provider: 'socratic-local',
      answer: isEn
        ? skillTier === 'beginner'
          ? `Think of the Green-Yellow Ground (PE) wire as an emergency safety slide for stray ${supplyVoltage}V electricity. If an internal wire ever touches a metal appliance shell, PE dumps that fault current safely into the earth so the MCB/ELCB trips instantly instead of shocking your hand.`
          : `Under IEC 60364-4-41 / PUIL 2011 §3.18, Protective Earth (PE) creates a low-impedance fault loop from exposed conductive parts (wall sockets, metal outdoor lamps, SPD, ceiling fans) back to earth so overcurrent (MCB) or 30mA residual devices (ELCB/RCBO) disconnect automatically.`
        : skillTier === 'beginner'
          ? `Bayangkan kabel Arde / Ground (PE) Hijau-Kuning seperti jalur darurat khusus untuk membuang listrik ${supplyVoltage}V yang bocor. Jika kabel di dalam kulkas atau stop kontak menyentuh bodi logam, arus bocor langsung dibuang ke tanah sehingga MCB/ELCB cepat trip dan tubuh kita tidak tersengat.`
          : `Sesuai PUIL 2011 §3.18 / IEC 60364-4-41, kabel Pembumian (PE) membentuk jalur impedansi rendah dari bagian logam terbuka (stop kontak, lampu outdoor/kipas plafon, SPD, kWh meter) ke tanah agar MCB atau ELCB/RCBO 30mA memutus suplai seketika saat terjadi hubung bodi.`,
      socraticQuestion:
        missingPeViolation || socketUngroundedDiag
          ? isEn
            ? `Look at the highlighted PE pin on your board—which terminal on Mains Supply should it connect to, and which wire color is mandatory?`
            : `Perhatikan pin PE yang saya sorot di papan—ke terminal mana di sumber PLN ia harus tersambung, dan warna kabel apa yang wajib dipakai?`
          : isEn
            ? `Check your socket or panel PE terminal—is it cleanly bonded back to Mains PE with a Green-Yellow conductor?`
            : `Coba periksa terminal PE stop kontak/panel Anda—apakah sudah tersambung utuh ke PLN PE dengan kabel Hijau-Kuning?`,
      focusPins: pePins,
      referencedRule: 'PUIL 2011 §3.18 · IEC 60364-4-41',
    }
  }

  // 2. Explain selected component OR specific pin terms (COM, L1, OUT, RCBO, kWh, ELCB, Impulse, SPD, Dimmer)
  if (
    /\b(explain|jelaskan|fungsi|pin|com|traveler|l1|out|rcbo|kwh|elcb|impulse|impuls|spd|arrester|dimmer|ldr|kontaktor|contactor|tor|busbar)\b/i.test(
      q,
    )
  ) {
    const targetComp =
      selected ??
      components.find((c) => {
        if (q.includes('rcbo') && c.kind === 'rcbo') return true
        if (q.includes('kwh') && c.kind === 'kwh-meter') return true
        if (q.includes('elcb') && c.kind === 'elcb') return true
        if ((q.includes('impulse') || q.includes('impuls')) && c.kind === 'impulse-relay') return true
        if ((q.includes('spd') || q.includes('arrester')) && c.kind === 'spd-1p') return true
        if (q.includes('busbar') && (c.kind === 'n-bus' || c.kind === 'pe-bus')) return true
        if (q.includes('ldr') && c.kind === 'ldr') return true
        if ((q.includes('kontaktor') || q.includes('contactor')) && c.kind === 'contactor') return true
        return false
      }) ??
      components.find((c) => c.kind.startsWith('switch-'))

    if (targetComp) {
      const pinList = targetComp.pins
        .map((p) => `${p.label} (${formatReadablePinRole(p.role, isEn)})`)
        .join(', ')
      const coachDesc = isEn ? targetComp.coachEn : targetComp.coachId
      return {
        provider: 'socratic-local',
        answer: isEn
          ? `${targetComp.tag} — ${targetComp.labelEn} has terminals: ${pinList}. ${coachDesc}`
          : `${targetComp.tag} — ${targetComp.labelId} memiliki terminal: ${pinList}. ${coachDesc}`,
        socraticQuestion: isEn
          ? `Before connecting ${targetComp.tag}, which side receives live ${supplyVoltage}V Phase from the breaker, and which side feeds the load?`
          : `Sebelum merangkai ${targetComp.tag}, terminal sisi mana yang menerima Fasa ${supplyVoltage}V dari MCB, dan sisi mana yang meneruskannya ke beban?`,
        focusPins: targetComp.pins.slice(0, 4).map((p) => `${targetComp.id}:${p.id}`),
        referencedRule: 'IEC 60364 · Terminal Identification',
      }
    }
  }

  // 3. Neutral switch / Series lamps / Ohm's law / 13-14 latch conceptual questions
  if (/\b(netral|neutral)\b.*\b(saklar|switch)\b|\b(saklar|switch)\b.*\b(netral|neutral)\b/i.test(q)) {
    const swPin = findFirstPin(components, ['switch-single', 'switch-series', 'switch-hotel'], 'COM')
    const lampPin = findFirstPin(components, ['lamp', 'lamp-downlight', 'lamp-tl'], 'L')
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `If a switch cuts Neutral instead of Phase, the lamp turns dark—but live ${supplyVoltage}V Phase still waits right inside the lamp socket! Anyone changing the bulb could receive a fatal shock.`
        : `Jika saklar memutus kabel Netral (bukan Fasa), lampu memang padam—tetapi tegangan Fasa ${supplyVoltage}V masih aktif menempel di fiting lampu! Orang yang mengganti bohlam bisa langsung kesetrum.`,
      socraticQuestion: isEn
        ? `Try probing the lamp's L terminal with the Testpen while the switch is OFF—what voltage should a PUIL-compliant circuit read?`
        : `Coba sentuh pin L pada lampu dengan Testpen saat saklar OFF—seharusnya terbaca tegangan berapa pada instalasi yang aman PUIL?`,
      focusPins: [swPin, lampPin].filter(Boolean) as string[],
      suggestedTool: 'testpen',
      referencedRule: 'PUIL 2011 §5.3 · Single-Pole Phase Switching',
    }
  }

  // 3b. 3-Phase Interlock (21-22 NC), Phase Reversal (L1-L3), or Single-Phasing Q&A
  if (
    /\b(interlock|21|22|single.?phas|hilang fasa|balik arah|revers|3.?phase|3\s*fasa|400v|u1|v1|w1)\b/i.test(
      q,
    )
  ) {
    const km1Interlock = findFirstPin(components, ['contactor'], '21')
    const motorPin = findFirstPin(components, ['motor3p'], 'U1')
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `A 400V 3-phase induction motor needs 3 distinct phases (L1 Red › U1, L2 Brown › V1, L3 Black › W1) — with NO Neutral wire! Swapping any two phases (L1 ↔ L3 via KM2) reverses rotation from CW ↻ to CCW ↺. Because KM1 and KM2 would directly short L1 ↔ L3 at 400V if closed together, each coil MUST run through the opposite contactor's NC contact (21–22 NC) as an electrical interlock.`
        : `Motor induksi 3-phase 400V membutuhkan 3 fasa berbeda (L1 Merah › U1, L2 Cokelat › V1, L3 Hitam › W1) — TANPA kabel Netral! Menukar 2 fasa (L1 ↔ L3 lewat KM2) langsung membalik putaran dari CW ↻ ke CCW ↺. Agar KM1 dan KM2 tidak pernah aktif bersamaan (yang memicu korsleting antar-fasa 400V!), setiap koil WAJIB melewati kontak NC (21–22) kontaktor lawannya sebagai interlock elektrik.`,
      socraticQuestion: isEn
        ? `Try running KM1 (FWD) and observe its "21–22 NC: LOCK" badge—what happens if you press S2 REV while KM1 is latched, and what voltage does the AVO Meter read between L1 and L2?`
        : `Coba jalankan KM1 (FWD) dan perhatikan indikator "21–22 NC: LOCK"—apa yang terjadi saat Anda menekan S2 REV ketika KM1 aktif, dan berapa volt terbaca di AVO Meter antara L1 dan L2?`,
      focusPins: [km1Interlock, motorPin].filter(Boolean) as string[],
      suggestedTool: 'avo',
      referencedRule: 'IEC 60947-4-1 · 3Φ Interlock & Phase Sequence',
    }
  }

  // 4. Live Circuit Diagnostics — inspect actual faults & power flow on the board!
  if (wires.length === 0) {
    const startPins = [
      findFirstPin(components, ['supply-3p'], 'L1') ??
        findFirstPin(components, ['supply'], 'L'),
      findFirstPin(components, ['mcb-3p'], 'L1') ??
        findFirstPin(components, ['mcb', 'rcbo'], 'IN') ??
        findFirstPin(components, ['rcbo'], 'LIN'),
    ].filter(Boolean) as string[]
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Your training panel currently has 0 wires connected. Always keep Simulation / MCB OFF while wiring (K3 safety), and start from the power source (PLN L1) into the breaker input before reaching any switch or load.`
        : `Papan praktikum Anda masih kosong (0 kabel). Selalu pastikan Simulasi / MCB dalam posisi OFF saat merangkai (prosedur K3), lalu mulai tarik jalur Fasa dari sumber PLN L1 masuk ke pengaman MCB terlebih dahulu.`,
      socraticQuestion: isEn
        ? `Which terminal on your breaker receives the incoming ${supplyVoltage}V Phase from PLN L1? (You can also toggle Guide for animated step arrows!)`
        : `Terminal mana pada MCB yang menjadi masukan Fasa ${supplyVoltage}V dari PLN L1? (Anda juga bisa menyalakan Guide untuk panah panduan!)`,
      focusPins: startPins,
      suggestedTool: 'guide',
      referencedRule: 'K3 LOTO · PUIL 2011 §4.3',
    }
  }

  if (sim.shortCircuit) {
    const scViolation = sim.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    const isPhaseToPhase = Boolean(scViolation?.titleEn.includes('400V'))
    return {
      provider: 'socratic-local',
      answer: isPhaseToPhase
        ? isEn
          ? `Your 3-Pole MCB tripped instantaneously on a violent 400V Phase-to-Phase short circuit! Two different live phases (e.g., L1 ↔ L2 or L1 ↔ L3) collided directly without load impedance.`
          : `MCB 3-Phase langsung TRIP seketika karena korsleting antar-fasa 400V! Dua fasa bertegangan berbeda (misalnya R ↔ S atau R ↔ T) bertemu langsung tanpa beban.`
        : isEn
          ? `Your MCB tripped immediately because Live Phase (${supplyVoltage}V) has a direct zero-resistance bridge to Neutral or PE without passing through a load (lamp/socket/motor).`
          : `MCB langsung TRIP karena jalur Fasa (${supplyVoltage}V) bertemu langsung dengan Netral atau Ground PE tanpa melewati beban (lampu/stop kontak/motor), memicu lonjakan arus hubung singkat.`,
      socraticQuestion: isPhaseToPhase
        ? isEn
          ? `Check your 3-phase power wires (L1/L2/L3) and verify that KM1 and KM2 cannot close simultaneously—is the 21–22 NC electrical interlock wired?`
          : `Periksa kabel fasa R/S/T Anda dan pastikan KM1 & KM2 tidak dapat aktif bersamaan—apakah interlock elektrik 21–22 NC sudah terpasang?`
        : isEn
          ? `Trace the red Phase wires leaving the MCB—which wire accidentally lands directly on a blue Neutral (N) or green PE terminal?`
          : `Telusuri kabel Fasa yang keluar dari MCB—kabel mana yang tidak sengaja langsung menancap ke terminal Netral (N) atau Ground (PE)?`,
      focusPins: scViolation?.affectedPins ?? ['mcb1:OUT', 'pln:N'],
      suggestedTool: 'mcb',
      referencedRule: 'IEC 60364-4-43 · Short-Circuit Protection',
    }
  }

  const overloadV = sim.violations.find((v) => v.code === 'MCB_OVERLOAD_TRIP')
  if (overloadV) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Your breaker tripped on thermal overload! Using I = P / V at ${supplyVoltage}V, total branch load (${sim.loadWatts}W › ${sim.loadAmps}A) exceeded the breaker's Ampere rating.`
        : `MCB Anda trip karena beban lebih (overload)! Dengan rumus I = P / V pada ${supplyVoltage}V, total arus cabang (${sim.loadWatts}W › ${sim.loadAmps}A) melampaui rating Ampere MCB.`,
      socraticQuestion: isEn
        ? `How can you bring current below the breaker rating—by lowering lamp wattage or splitting heavy loads onto a second MCB group?`
        : `Bagaimana cara menurunkan arus di bawah kapasitas MCB—mengurangi daya Watt lampu atau memisah beban ke MCB grup kedua?`,
      focusPins: overloadV.affectedPins,
      referencedRule: 'PUIL 2011 · I = P / V Selectivity',
    }
  }

  const elcbV = sim.violations.find((v) => v.code === 'ELCB_TRIPPED')
  if (elcbV) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Your 30mA ELCB / RCBO tripped because outgoing Phase current did not equal returning Neutral current (ΣI ≠ 0). This happens when a load's Neutral bypasses ELCB N·OUT directly to PLN N, leaks to PE, or the Test button was pressed.`
        : `ELCB / RCBO 30mA Anda trip karena arus Fasa yang keluar tidak sama dengan arus Netral yang kembali (ΣI ≠ 0). Biasanya terjadi karena Netral lampu langsung ditarik ke PLN N (melewati ELCB N·OUT) atau ada arus bocor ke PE.`,
      socraticQuestion: isEn
        ? `Trace every lamp or socket Neutral wire downstream of the ELCB/RCBO—do ALL of them return strictly to N·OUT before heading back to PLN?`
        : `Telusuri semua kabel Netral lampu/stop kontak di hilir ELCB/RCBO—apakah SEMUANYA sudah kembali masuk ke terminal N·OUT?`,
      focusPins: elcbV.affectedPins,
      referencedRule: 'IEC 61008 / 61009 · 30mA Residual Balance (ΣI = 0)',
    }
  }

  if (sim.kwhTamperAlert) {
    const kwhPin = findFirstPin(components, ['kwh-meter'], 'NOUT')
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `The prepaid kWh Meter is flashing "PERIKSA!" because it detected a downstream Neutral-to-Earth (N–PE) bridge or earth leakage loop after the meter.`
        : `kWh Meter prabayar menampilkan "PERIKSA!" karena mendeteksi sambungan ilegal Netral ke Ground (N–PE) atau kebocoran arus di sisi rumah (hilir meter).`,
      socraticQuestion: isEn
        ? `Which blue Neutral wire downstream of the kWh meter is touching a green PE terminal or PE Busbar?`
        : `Kabel Netral mana di hilir kWh meter yang tersambung ke terminal Ground PE atau PE Busbar?`,
      focusPins: kwhPin ? [kwhPin, 'pln:PE'] : ['pln:N', 'pln:PE'],
      referencedRule: 'SPLN D3.009 · kWh Meter Anti-Tamper',
    }
  }

  const neutralSwV = sim.violations.find((v) => v.code === 'NEUTRAL_SWITCH_VIOLATION')
  if (neutralSwV) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `A dangerous PUIL violation was spotted: your switch is currently wired on the Neutral return wire instead of interrupting Live Phase (${supplyVoltage}V).`
        : `Terdeteksi pelanggaran keselamatan PUIL: saklar Anda saat ini dipasang memutus kabel Netral, bukan kabel Fasa (${supplyVoltage}V).`,
      socraticQuestion: isEn
        ? `If you turn that switch OFF and probe the lamp socket with a Testpen, why would the lamp still test LIVE at ${supplyVoltage}V?`
        : `Jika saklar dimatikan lalu fiting lampu dicek dengan Testpen, mengapa terminal lampu masih menyala ${supplyVoltage}V?`,
      focusPins: neutralSwV.affectedPins,
      suggestedTool: 'testpen',
      referencedRule: 'PUIL 2011 §5.3 · Phase Switching Only',
    }
  }

  const seriesV = sim.violations.find((v) => v.code === 'SERIES_LOAD_WARNING')
  if (seriesV) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Two lamps are chained in SERIES (Lamp 1 N › Lamp 2 L), dividing the ${supplyVoltage}V supply in half (~${Math.round(supplyVoltage / 2)}V each) so both glow dimly.`
        : `Dua lampu dirangkai secara SERI (Lampu 1 N › Lampu 2 L), sehingga tegangan ${supplyVoltage}V terbagi dua (~${Math.round(supplyVoltage / 2)}V per lampu) dan nyalanya redup.`,
      socraticQuestion: isEn
        ? `How should both lamps connect to the switched Phase and Neutral bus so each receives the full ${supplyVoltage}V in PARALLEL?`
        : `Bagaimana cara menghubungkan kedua lampu agar masing-masing menerima tegangan penuh ${supplyVoltage}V secara PARALEL?`,
      focusPins: seriesV.affectedPins,
      referencedRule: 'IEC 60364 · Parallel Lighting Loads',
    }
  }

  if (sim.violations.length > 0) {
    const primary = sim.violations[0]
    return {
      provider: 'socratic-local',
      answer: isEn ? primary.detailEn : primary.detailId,
      socraticQuestion: isEn
        ? `Inspect the highlighted pins on the board—what wire adjustment fixes "${primary.titleEn}" safely?`
        : `Perhatikan pin yang disorot di papan—perbaikan kabel apa yang menyelesaikan masalah "${primary.titleId}" secara aman?`,
      focusPins: primary.affectedPins,
      referencedRule: primary.code,
    }
  }

  // No violations — check why lamp/motor might still be OFF!
  if (!mcbClosed) {
    const mcbPin = findFirstPin(components, ['mcb', 'rcbo'], 'OUT')
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Your wiring currently has zero safety errors, but power is still isolated (MCB OFF / Safe Wiring Mode) at 0V.`
        : `Rangkaian Anda tidak memiliki kesalahan korsleting, namun daya listrik masih dimatikan (MCB OFF / Mode Rakit Aman 0V).`,
      socraticQuestion: isEn
        ? `Ready to test your circuit? Click "▶ Start Sim · MCB OFF" in the bottom dock (or flip the MCB lever) and observe the current flow!`
        : `Sudah siap menguji rangkaian? Klik "▶ Mulai Simulasi · OFF" di dock bawah (atau naikkan tuas MCB) lalu perhatikan aliran arusnya!`,
      focusPins: mcbPin ? [mcbPin] : [],
      suggestedTool: 'mcb',
      referencedRule: 'K3 Safe Energization',
    }
  }

  // Open Neutral Live Back-Feed (classic real-world troubleshooting teaching moment!)
  if (sim.openNeutralLiveNodes.length > 0) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Great diagnostic clue! Phase (${supplyVoltage}V) is reaching the load, so the lamp's L side is energized—but the Neutral return path back to PLN N is OPEN (disconnected). In real wiring, live voltage back-feeds through the cold filament right up to the lamp's N screw!`
        : `Temuan menarik! Fasa (${supplyVoltage}V) sudah masuk ke beban, tetapi jalur balik Netral ke PLN N masih TERPUTUS (open neutral). Di dunia nyata, tegangan Fasa merambat lewat filamen lampu sampai ke baut Netralnya!`,
      socraticQuestion: isEn
        ? `Activate Testpen and touch the highlighted N terminal—why does it read LIVE (OPEN N), and which blue return wire completes the loop?`
        : `Coba aktifkan Testpen lalu sentuh terminal N yang disorot—kenapa terbaca LIVE (OPEN N), dan kabel biru mana yang harus disambung untuk melengkapi sirkuit?`,
      focusPins: sim.openNeutralLiveNodes.slice(0, 3),
      suggestedTool: 'testpen',
      referencedRule: 'Real-World Open-Neutral Back-Feed',
    }
  }

  // Live circuit diagnostics (SAME_POTENTIAL_PHASE, OPEN_PHASE, SENSOR_STANDBY, SOCKET_UNGROUNDED, UNWIRED_LOAD, SWITCH_IS_OFF)
  const activeDiag = sim.diagnostics.find((d) => d.code !== 'MCB_OFF')
  if (activeDiag) {
    const diagPins = getDiagnosticFocusPins(activeDiag, components)
    const suggestedTool: SocraticToolSuggestion =
      activeDiag.code === 'SAME_POTENTIAL_PHASE' ||
      activeDiag.code === 'SAME_POTENTIAL_NEUTRAL'
        ? 'avo'
        : 'testpen'

    return {
      provider: 'socratic-local',
      answer: isEn
        ? `${activeDiag.titleEn}: ${activeDiag.detailEn}`
        : `${activeDiag.titleId}: ${activeDiag.detailId}`,
      socraticQuestion:
        activeDiag.code === 'SWITCH_IS_OFF'
          ? isEn
            ? 'Click the switch rocker on the board (or check live voltage at its COM pin with Testpen). Does the lamp light up once closed?'
            : 'Coba klik tuas saklar di papan (atau cek tegangan di pin COM pakai Testpen). Apakah lampu langsung menyala setelah ditutup?'
          : activeDiag.code === 'SENSOR_STANDBY'
            ? isEn
              ? 'Try toggling the Night / Motion sensor button on the component body—what changes on its switched output pin?'
              : 'Coba aktifkan tombol Malam / Gerak pada bodi sensor—apa yang berubah pada pin output saklarnya?'
            : activeDiag.code === 'SAME_POTENTIAL_PHASE' ||
                activeDiag.code === 'SAME_POTENTIAL_NEUTRAL'
              ? isEn
                ? `Measure between L and N on the highlighted load with the AVO Meter—why is voltage 0V when both pins share the same line?`
                : `Coba ukur tegangan antara L dan N pada beban yang disorot memakai AVO Meter—kenapa terbaca 0V saat kedua pin terhubung ke jalur yang sama?`
              : activeDiag.code === 'SOCKET_UNGROUNDED'
                ? isEn
                  ? 'Which Green-Yellow conductor completes the safety path from the highlighted socket PE lug back to PLN PE?'
                  : 'Kabel Hijau-Kuning mana yang melengkapi jalur pengaman dari terminal PE stop kontak yang disorot menuju PLN PE?'
                : isEn
                  ? `Probe the highlighted terminal with Testpen—where does ${supplyVoltage}V Phase stop along PLN L1 › MCB › Switch › Load?`
                  : `Coba cek terminal yang disorot dengan Testpen—di titik mana tegangan Fasa ${supplyVoltage}V terputus pada jalur PLN L1 › MCB › Saklar › Beban?`,
      focusPins: diagPins,
      suggestedTool,
      referencedRule: `Diagnosa · ${activeDiag.code}`,
    }
  }

  // Check if any switch is currently OFF
  const offSwitch = components.find(
    (c) =>
      c.kind.startsWith('switch-') &&
      !switchStates[c.id] &&
      !switchStates[`${c.id}:1`],
  )
  if (sim.energizedLampIds.length === 0 && !sim.motorRunning && offSwitch) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `MCB is ON with zero faults, but ${offSwitch.tag} (${offSwitch.labelEn}) is currently switched OFF—so Phase stops at the switch input.`
        : `MCB sudah menyala tanpa gangguan, tetapi saklar ${offSwitch.tag} (${offSwitch.labelId}) masih posisi OFF—sehingga Fasa berhenti di terminal masuk saklar.`,
      socraticQuestion: isEn
        ? `Flip ${offSwitch.tag} on the board (or check live voltage at its input pin using Testpen). Does the load energize once closed?`
        : `Coba klik tuas ${offSwitch.tag} di papan (atau cek tegangan di pin masuknya pakai Testpen). Apakah beban langsung menyala saat saklar ditutup?`,
      focusPins: offSwitch.pins.slice(0, 2).map((p) => `${offSwitch.id}:${p.id}`),
      suggestedTool: 'testpen',
    }
  }

  if (sim.isSafePass) {
    return {
      provider: 'socratic-local',
      answer: isEn
        ? `Excellent work! Your circuit passes IEC 60364 / PUIL inspection safely at ${supplyVoltage}V (${sim.loadWatts}W · ${sim.loadAmps}A) with zero faults.`
        : `Kerja bagus! Rangkaian Anda lulus standar PUIL / IEC 60364 dengan aman pada ${supplyVoltage}V (${sim.loadWatts}W · ${sim.loadAmps}A) tanpa pelanggaran.`,
      socraticQuestion: isEn
        ? `Want to verify like a real inspector? Switch to AVO Meter and measure voltage between L and N at the load, or try toggling Night Room view to inspect illumination (Lux)!`
        : `Ingin membuktikan layaknya inspektor profesional? Coba pakai AVO Meter untuk mengukur tegangan L–N di beban, atau aktifkan mode Malam untuk melihat sebaran Lux cahaya!`,
      focusPins: [],
      suggestedTool: 'avo',
      referencedRule: 'IEC 60364 · 100% Safe Pass',
    }
  }

  const lampPin = findFirstPin(components, ['lamp', 'lamp-downlight', 'lamp-tl', 'ceiling-fan'], 'L')
  return {
    provider: 'socratic-local',
    answer: isEn
      ? `There is no short circuit, but the circuit loop is still incomplete—either Phase isn't reaching the load's L terminal or Neutral isn't returning to PLN N.`
      : `Tidak ada korsleting, namun jalur sirkuit tertutup (closed loop) belum lengkap—entah Fasa belum sampai ke pin L beban atau Netral belum kembali ke PLN N.`,
    socraticQuestion: isEn
      ? `Use the Testpen starting from PLN L1 › MCB OUT › Switch › Lamp L to find the exact terminal where ${supplyVoltage}V stops!`
      : `Gunakan Testpen mulai dari PLN L1 › MCB OUT › Saklar › Lampu L untuk menemukan titik persis di mana tegangan ${supplyVoltage}V terputus!`,
    focusPins: lampPin ? [lampPin] : [],
    suggestedTool: 'testpen',
    referencedRule: 'Closed-Loop Continuity Tracing',
  }
}

/**
 * Calls the multi-provider serverless Socratic Mentor endpoint (/api/mentor-chat -> Adaption or Gemini Helium)
 * with the full live board manifest, seamlessly falling back to our circuit-grounded local Socratic engine.
 */
export async function askSocraticMentor(
  input: SocraticMentorInput,
): Promise<SocraticMentorReply> {
  const localReply = buildLocalSocraticReply(input)

  if (input.useLiveApi === false || typeof fetch !== 'function') {
    return localReply
  }

  try {
    const validPins = validPinSet(input.components)
    const response = await fetch('/api/mentor-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: input.question,
        history: input.history.slice(-6),
        exerciseId: input.exerciseId,
        locale: input.locale,
        skillTier: input.skillTier,
        supplyVoltage: input.supplyVoltage,
        regionalLabel: input.regionalLabel,
        mcbClosed: input.mcbClosed,
        selectedComponentId: input.selectedComponentId,
        activeScenario: input.activeScenario ?? null,
        components: input.components.map((c) => ({
          id: c.id,
          kind: c.kind,
          tag: c.tag,
          label: input.locale === 'en' ? c.labelEn : c.labelId,
          watts: c.watts,
          ratingAmps: c.ratingAmps,
          pins: c.pins.map((p) => ({ id: p.id, label: p.label, role: p.role })),
        })),
        wires: input.wires.map((w) => ({
          from: `${w.fromComponentId}:${w.fromPinId}`,
          to: `${w.toComponentId}:${w.toPinId}`,
          type: w.wireType,
        })),
        switchStates: input.switchStates,
        sim: {
          shortCircuit: input.sim.shortCircuit,
          mcbTripped: input.sim.mcbTripped,
          trippedMcbIds: input.sim.trippedMcbIds,
          elcbTripped: input.sim.elcbTripped,
          torTripped: input.sim.torTripped,
          kwhTamperAlert: input.sim.kwhTamperAlert,
          loadWatts: input.sim.loadWatts,
          loadAmps: input.sim.loadAmps,
          energizedLampIds: input.sim.energizedLampIds,
          openNeutralLiveNodes: input.sim.openNeutralLiveNodes,
          isSafePass: input.sim.isSafePass,
          violations: input.sim.violations.map((v) => ({
            code: v.code,
            severity: v.severity,
            title: input.locale === 'en' ? v.titleEn : v.titleId,
            affectedPins: v.affectedPins,
          })),
          diagnostics: input.sim.diagnostics.map((d) => ({
            code: d.code,
            severity: d.severity,
            componentId: d.componentId,
            title: input.locale === 'en' ? d.titleEn : d.titleId,
            detail: input.locale === 'en' ? d.detailEn : d.detailId,
            focusPins: getDiagnosticFocusPins(d, input.components),
          })),
        },
      }),
    })

    if (!response.ok) return localReply

    const data = (await response.json()) as Partial<SocraticMentorReply> & {
      fallback?: boolean
    }
    if (data.fallback || !data.answer) {
      return localReply
    }

    const sanitizedPins = Array.isArray(data.focusPins)
      ? data.focusPins.filter((pin) => validPins.has(pin))
      : localReply.focusPins
    const validTools: SocraticToolSuggestion[] = ['testpen', 'avo', 'guide', 'mcb']
    const tool =
      data.suggestedTool && validTools.includes(data.suggestedTool)
        ? data.suggestedTool
        : localReply.suggestedTool

    return {
      provider:
        data.provider === 'adaption-api' || data.provider === 'gemini-live'
          ? data.provider
          : 'gemini-live',
      answer: data.answer,
      socraticQuestion: data.socraticQuestion || localReply.socraticQuestion,
      focusPins: sanitizedPins,
      suggestedTool: tool,
      referencedRule: data.referencedRule || localReply.referencedRule,
    }
  } catch {
    return localReply
  }
}
