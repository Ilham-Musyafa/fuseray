import type {
  BoardComponentDef,
  ExerciseId,
  Locale,
  SimulationDiagnostic,
  SimulationResult,
  SkillTier,
  WireConnection,
} from '../types/circuit'

export type RiskLevel = 'SAFE' | 'WARNING' | 'CRITICAL'

export interface ActiveScenarioContext {
  id: string
  number: number
  titleId: string
  titleEn: string
  briefId: string
  briefEn: string
  hintId: string
  hintEn: string
  passed: boolean
  passedCount: number
  totalCount: number
  remainingChecksId: string[]
  remainingChecksEn: string[]
}

export interface RepairStep {
  id: string
  actionEn: string
  actionId: string
  focusPins: string[]
}

export interface InspectorReport {
  riskLevel: RiskLevel
  complianceScore: number
  summaryEn: string
  summaryId: string
  floatingComponentIds: string[]
}

export interface TroubleshooterReport {
  provider: 'adaption-api' | 'gemini-live' | 'adaption-deterministic-fallback'
  rootCauseEn: string
  rootCauseId: string
  steps: RepairStep[]
}

export interface CoachReport {
  tipEn: string
  tipId: string
  nextChallengeEn: string
  nextChallengeId: string
  nextExerciseId?: ExerciseId
}

export interface AgentTraceStep {
  step: number
  agentName: string
  role: string
  provider: string
  durationMs: number
  status: 'ok' | 'warn' | 'alert'
  inputSummary: string
  outputSummary: string
}

export interface MentorPipelineResult {
  timestamp: string
  totalDurationMs: number
  inspector: InspectorReport
  troubleshooter: TroubleshooterReport
  coach: CoachReport
  trace: AgentTraceStep[]
}

export interface MentorPipelineInput {
  exerciseId: ExerciseId
  locale: Locale
  skillTier?: SkillTier
  supplyVoltage?: number
  components: BoardComponentDef[]
  wires: WireConnection[]
  mcbClosed: boolean
  sim: SimulationResult
  selectedComponentId: string | null
  activeScenario?: ActiveScenarioContext | null
  useLiveAdaption?: boolean
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function findCompPin(
  components: BoardComponentDef[],
  kinds: BoardComponentDef['kind'][],
  preferredPinIds: string[],
): string | null {
  const comp = components.find((c) => kinds.includes(c.kind))
  if (!comp) return null
  for (const pid of preferredPinIds) {
    if (comp.pins.some((p) => p.id === pid)) {
      return `${comp.id}:${pid}`
    }
  }
  return comp.pins[0] ? `${comp.id}:${comp.pins[0].id}` : null
}

/**
 * Maps a live SimulationDiagnostic to real, valid board pin IDs ("componentId:pinId")
 * so Inspector cards, Troubleshooter steps, and Socratic AI highlight exact terminals.
 */
export function getDiagnosticFocusPins(
  diag: SimulationDiagnostic,
  components: BoardComponentDef[],
): string[] {
  const pins: string[] = []
  const comp = components.find((c) => c.id === diag.componentId)
  const addPin = (pin: string | null) => {
    if (pin && !pins.includes(pin)) pins.push(pin)
  }
  const addCompPin = (target: BoardComponentDef | undefined, pinIds: string[]) => {
    if (!target) return
    for (const pid of pinIds) {
      if (target.pins.some((p) => p.id === pid)) {
        addPin(`${target.id}:${pid}`)
        return
      }
    }
  }

  switch (diag.code) {
    case 'MCB_OFF': {
      const mcb =
        comp ??
        components.find(
          (c) => c.kind === 'mcb' || c.kind === 'rcbo' || c.kind === 'mcb-3p',
        )
      addCompPin(mcb, ['IN', 'LIN', 'L1'])
      addCompPin(mcb, ['OUT', 'LOUT', 'T1'])
      break
    }
    case 'OPEN_NEUTRAL': {
      addCompPin(comp, ['N', 'A2'])
      addPin(
        findCompPin(components, ['n-bus', 'elcb', 'rcbo', 'supply', 'supply-3p'], [
          'N1',
          'NOUT',
          'N',
        ]),
      )
      break
    }
    case 'OPEN_PHASE': {
      addCompPin(comp, ['L', 'L1', 'COM', 'IN', 'A1'])
      addPin(
        findCompPin(
          components,
          ['switch-single', 'switch-series', 'switch-hotel', 'mcb', 'rcbo'],
          ['L1', 'OUT', 'COM'],
        ),
      )
      break
    }
    case 'SWITCH_IS_OFF':
    case 'SENSOR_STANDBY': {
      if (comp) {
        for (const p of comp.pins.slice(0, 2)) {
          addPin(`${comp.id}:${p.id}`)
        }
      }
      break
    }
    case 'UNWIRED_LOAD':
    case 'SAME_POTENTIAL_PHASE':
    case 'SAME_POTENTIAL_NEUTRAL': {
      addCompPin(comp, ['L', 'L1', 'A1'])
      addCompPin(comp, ['N', 'A2'])
      break
    }
    case 'SOCKET_UNGROUNDED': {
      addCompPin(comp, ['PE'])
      addPin(
        findCompPin(components, ['pe-bus', 'supply', 'supply-3p'], ['E1', 'PE1', 'PE']),
      )
      break
    }
  }

  return pins
}

/**
 * Agent 1: Safety & Netlist Inspector
 * Evaluates compliance score, risk level, and floating/unwired components from netlist + solver.
 */
function runInspectorAgent(input: MentorPipelineInput): {
  report: InspectorReport
  trace: AgentTraceStep
} {
  const t0 = nowMs()
  const { components, wires, sim, activeScenario } = input

  const connectedCompIds = new Set<string>()
  for (const w of wires) {
    connectedCompIds.add(w.fromComponentId)
    connectedCompIds.add(w.toComponentId)
  }

  const floatingComponentIds = components
    .filter((c) => !connectedCompIds.has(c.id))
    .map((c) => c.id)

  const errorCount = sim.violations.filter((v) => v.severity === 'error').length
  const warnCount = sim.violations.filter((v) => v.severity === 'warning').length

  let complianceScore = 100
  if (wires.length === 0) {
    complianceScore = 0
  } else {
    complianceScore -= errorCount * 45
    complianceScore -= warnCount * 15
    complianceScore -= floatingComponentIds.length * 10
    const hasEnergizedLoad =
      sim.energizedLampIds.length > 0 || sim.motorRunning
    if (!hasEnergizedLoad && input.mcbClosed) {
      complianceScore -= 15
    }
    complianceScore = Math.max(0, Math.min(100, complianceScore))
  }

  const riskLevel: RiskLevel =
    sim.shortCircuit || errorCount > 0
      ? 'CRITICAL'
      : warnCount > 0 || floatingComponentIds.length > 0
        ? 'WARNING'
        : 'SAFE'

  const scenarioSuffixEn =
    activeScenario &&
    !activeScenario.passed &&
    activeScenario.remainingChecksEn.length > 0
      ? ` Exercise #${activeScenario.number} (${activeScenario.passedCount}/${activeScenario.totalCount} checks): next › ${activeScenario.remainingChecksEn[0]}.`
      : activeScenario?.passed
        ? ` Exercise #${activeScenario.number} (${activeScenario.titleEn}) PASSED!`
        : ''

  const scenarioSuffixId =
    activeScenario &&
    !activeScenario.passed &&
    activeScenario.remainingChecksId.length > 0
      ? ` Soal #${activeScenario.number} (${activeScenario.passedCount}/${activeScenario.totalCount} syarat): lanjut › ${activeScenario.remainingChecksId[0]}.`
      : activeScenario?.passed
        ? ` Soal #${activeScenario.number} (${activeScenario.titleId}) LULUS!`
        : ''

  const summaryEn =
    wires.length === 0
      ? `Board has 0 conductors. Start wiring PLN L1 › MCB IN › Switch IN › Lamp L, or load a preset.${scenarioSuffixEn}`
      : sim.shortCircuit
        ? 'CRITICAL: Direct short circuit detected. MCB tripped to isolate the fault.'
        : errorCount > 0
          ? `CRITICAL: ${errorCount} IEC 60364 / PUIL safety violation(s) found.`
          : warnCount > 0
            ? `WARNING: Circuit functions with ${warnCount} PUIL advisory warning(s).${scenarioSuffixEn}`
            : floatingComponentIds.length > 0
              ? `WARNING: ${floatingComponentIds.length} component(s) placed on board are not yet wired (Score ${complianceScore}/100).${scenarioSuffixEn}`
              : sim.isSafePass
                ? `SAFE: 100% IEC 60364 / PUIL compliant (${sim.loadWatts}W · ${sim.loadAmps}A).${scenarioSuffixEn}`
                : sim.diagnostics.length > 0
                  ? `${sim.diagnostics[0].titleEn} — ${sim.diagnostics[0].detailEn}${scenarioSuffixEn}`
                  : `Circuit wired without faults. Close MCB and toggle switch to test load.${scenarioSuffixEn}`

  const summaryId =
    wires.length === 0
      ? `Papan masih kosong (0 kabel). Mulai tarik PLN L1 › MCB IN › Saklar IN › Lampu L, atau klik preset.${scenarioSuffixId}`
      : sim.shortCircuit
        ? 'KRITIS: Korsleting langsung terdeteksi. MCB otomatis TRIP untuk memutus bahaya.'
        : errorCount > 0
          ? `KRITIS: Ditemukan ${errorCount} pelanggaran keselamatan standar PUIL / IEC 60364.`
          : warnCount > 0
            ? `PERINGATAN: Rangkaian menyala dengan ${warnCount} catatan standar PUIL.${scenarioSuffixId}`
            : floatingComponentIds.length > 0
              ? `PERINGATAN: Ada ${floatingComponentIds.length} komponen di papan yang belum terpasang kabel (Skor ${complianceScore}/100).${scenarioSuffixId}`
              : sim.isSafePass
                ? `AMAN: 100% lulus standar PUIL / IEC 60364 (${sim.loadWatts}W · ${sim.loadAmps}A).${scenarioSuffixId}`
                : sim.diagnostics.length > 0
                  ? `${sim.diagnostics[0].titleId} — ${sim.diagnostics[0].detailId}${scenarioSuffixId}`
                  : `Tidak ada korsleting. Naikkan MCB dan tekan saklar untuk menguji nyala lampu.${scenarioSuffixId}`

  const durationMs = Math.max(1, Math.round(nowMs() - t0))

  return {
    report: {
      riskLevel,
      complianceScore,
      summaryEn,
      summaryId,
      floatingComponentIds,
    },
    trace: {
      step: 1,
      agentName: 'Safety & Netlist Inspector',
      role: 'IEC/PUIL Validator',
      provider: 'fuseray-netlist-inspector',
      durationMs,
      status:
        riskLevel === 'CRITICAL'
          ? 'alert'
          : riskLevel === 'WARNING'
            ? 'warn'
            : 'ok',
      inputSummary: `${wires.length} wires, MCB ${input.mcbClosed ? 'ON' : 'OFF'}${activeScenario ? `, scenario #${activeScenario.number}` : ''}`,
      outputSummary: `risk=${riskLevel}, score=${complianceScore}/100, violations=${sim.violations.length}, diagnostics=${sim.diagnostics.length}`,
    },
  }
}

/**
 * Deterministic pin-by-pin troubleshooting plan used directly or as fallback when Adaption API is offline.
 */
function buildFallbackTroubleshooter(
  input: MentorPipelineInput,
): TroubleshooterReport {
  const { sim, wires, components, activeScenario } = input
  const steps: RepairStep[] = []

  const supplyL =
    findCompPin(components, ['supply', 'supply-3p'], ['L', 'L1']) ?? 'pln:L'
  const supplyN =
    findCompPin(components, ['supply', 'supply-3p'], ['N']) ?? 'pln:N'
  const supplyPe =
    findCompPin(components, ['supply', 'supply-3p'], ['PE']) ?? 'pln:PE'
  const mcbIn =
    findCompPin(components, ['mcb', 'rcbo', 'mcb-3p'], ['IN', 'LIN', 'L1']) ??
    'mcb1:IN'
  const mcbOut =
    findCompPin(components, ['mcb', 'rcbo', 'mcb-3p'], ['OUT', 'LOUT', 'T1']) ??
    'mcb1:OUT'
  const swCom =
    findCompPin(
      components,
      [
        'switch-single',
        'switch-series',
        'switch-hotel',
        'switch-dimmer',
        'switch-bell',
      ],
      ['COM', 'IN', 'L'],
    ) ?? 'sw1:COM'
  const swOut =
    findCompPin(
      components,
      [
        'switch-single',
        'switch-series',
        'switch-hotel',
        'switch-dimmer',
        'switch-bell',
      ],
      ['L1', 'OUT', '1'],
    ) ?? 'sw1:L1'
  const lampL =
    findCompPin(
      components,
      [
        'lamp',
        'lamp-downlight',
        'lamp-tl',
        'lamp-panel',
        'lamp-sconce',
        'lamp-floodlight',
        'lamp-exit',
        'exhaust-fan',
        'ceiling-fan',
      ],
      ['L'],
    ) ?? 'lamp1:L'
  const lampN =
    findCompPin(
      components,
      [
        'lamp',
        'lamp-downlight',
        'lamp-tl',
        'lamp-panel',
        'lamp-sconce',
        'lamp-floodlight',
        'lamp-exit',
        'exhaust-fan',
        'ceiling-fan',
      ],
      ['N'],
    ) ?? 'lamp1:N'
  const sockPe =
    findCompPin(
      components,
      ['socket', 'socket-double', 'socket-usb', 'socket-ip66', 'switch-combo'],
      ['PE'],
    ) ?? 'sock1:PE'

  if (wires.length === 0) {
    return {
      provider: 'adaption-deterministic-fallback',
      rootCauseEn: activeScenario
        ? `Exercise #${activeScenario.number} (${activeScenario.titleEn}) has 0 conductors connected yet.`
        : 'No conductors are connected yet on the training panel.',
      rootCauseId: activeScenario
        ? `Soal #${activeScenario.number} (${activeScenario.titleId}) belum memiliki kabel terpasang.`
        : 'Belum ada kabel yang terpasang di papan praktikum.',
      steps: [
        {
          id: 'step-supply-mcb',
          actionEn: 'Connect PLN L1 › MCB IN using Red Phase (L1) wire.',
          actionId: 'Sambungkan PLN L1 › MCB IN memakai kabel Fasa Merah (L1).',
          focusPins: [supplyL, mcbIn],
        },
        {
          id: 'step-mcb-sw',
          actionEn: 'Connect MCB OUT › Switch IN using Red Phase (L1) wire.',
          actionId: 'Sambungkan MCB OUT › Saklar IN memakai kabel Fasa Merah (L1).',
          focusPins: [mcbOut, swCom],
        },
        {
          id: 'step-sw-lamp',
          actionEn:
            'Connect Switch OUT › Lamp L (Red) and PLN N › Lamp N (Blue).',
          actionId:
            'Sambungkan Saklar OUT › Lampu L (Merah) dan PLN N › Lampu N (Biru).',
          focusPins: [swOut, lampL, supplyN, lampN],
        },
      ],
    }
  }

  if (sim.shortCircuit) {
    const scViolation = sim.violations.find((v) => v.code === 'SHORT_CIRCUIT')
    steps.push(
      {
        id: 'fix-short-1',
        actionEn:
          'Turn Main MCB OFF first, then click the Red Phase wire bridging MCB OUT / Switch directly to PLN N to remove it.',
        actionId:
          'Matikan MCB utama dulu, lalu klik kabel Fasa (Merah) yang menghubungkan MCB OUT / Saklar langsung ke PLN N untuk melepasnya.',
        focusPins: Array.from(
          new Set([mcbOut, supplyN, ...(scViolation?.affectedPins ?? [])]),
        ),
      },
      {
        id: 'fix-short-2',
        actionEn:
          'Ensure Phase (L1) always passes through a load (Lamp or Socket) before returning to Neutral (N).',
        actionId:
          'Pastikan jalur Fasa (L1) selalu melewati beban (Lampu / Stop Kontak) sebelum kembali ke Netral (N).',
        focusPins: [lampL, lampN],
      },
    )
    return {
      provider: 'adaption-deterministic-fallback',
      rootCauseEn:
        'A zero-resistance path directly connects Live Phase to Neutral/Earth, causing massive fault current and instant MCB trip.',
      rootCauseId:
        'Terdapat kabel tanpa beban yang menyambungkan Fasa langsung ke Netral/PE sehingga arus hubung singkat melonjak dan MCB langsung trip.',
      steps,
    }
  }

  const hasNeutralSwitch = sim.violations.some(
    (v) => v.code === 'NEUTRAL_SWITCH_VIOLATION',
  )
  const hasMissingPe = sim.violations.some((v) => v.code === 'MISSING_EARTH_PE')
  const hasMcbBypass = sim.violations.some((v) => v.code === 'MCB_BYPASS')
  const overloadViolation = sim.violations.find(
    (v) => v.code === 'MCB_OVERLOAD_TRIP',
  )
  const elcbViolation = sim.violations.find((v) => v.code === 'ELCB_TRIPPED')
  const seriesViolation = sim.violations.find(
    (v) => v.code === 'SERIES_LOAD_WARNING',
  )
  const hasMissingSelfHolding = sim.violations.some(
    (v) => v.code === 'MISSING_SELF_HOLDING',
  )
  const interlockViolation = sim.violations.find(
    (v) => v.code === 'MISSING_INTERLOCK',
  )
  const singlePhaseViolation = sim.violations.find(
    (v) => v.code === 'SINGLE_PHASING_FAULT',
  )
  const starDeltaViolation = sim.violations.find(
    (v) => v.code === 'STAR_DELTA_WIRING_ERROR',
  )
  const pfrViolation = sim.violations.find((v) => v.code === 'PFR_PHASE_LOSS')
  const estopDiag = sim.diagnostics.find((d) => d.code === 'ESTOP_LATCHED')
  const starDeltaOpenDiag = sim.diagnostics.find(
    (d) => d.code === 'STAR_DELTA_OPEN_WINDING',
  )
  const hasTorTripped = sim.violations.some((v) => v.code === 'TOR_TRIPPED')

  if (overloadViolation) {
    steps.push({
      id: 'fix-mcb-overload',
      actionEn:
        'Reduce lamp wattage on the tripped breaker branch or split heavy loads onto a second MCB group so I = P / V stays within breaker rating.',
      actionId:
        'Kurangi watt lampu pada grup MCB yang trip atau pisahkan beban besar ke MCB grup kedua agar arus I = P / V di bawah kapasitas MCB.',
      focusPins: overloadViolation.affectedPins,
    })
  }

  if (elcbViolation) {
    steps.push({
      id: 'fix-elcb-balance',
      actionEn:
        elcbViolation.severity === 'error'
          ? 'Route every protected load Neutral return strictly through ELCB N·OUT (never directly to PLN N or PE) so ΣI = 0.'
          : 'Click RESET on the 30mA ELCB body after confirming no earth leakage fault remains.',
      actionId:
        elcbViolation.severity === 'error'
          ? 'Pastikan semua kabel Netral beban kembali melalui ELCB N·OUT (jangan langsung ke PLN N atau PE) agar arus seimbang ΣI = 0.'
          : 'Klik RESET pada bodi ELCB 30mA setelah memastikan tidak ada kebocoran arus ke tanah.',
      focusPins: elcbViolation.affectedPins,
    })
  }

  if (hasMcbBypass) {
    steps.push({
      id: 'fix-bypass',
      actionEn:
        'Disconnect the direct wire from PLN L1 to downstream pins. Route PLN L1 › MCB 1·IN first.',
      actionId:
        'Lepas kabel langsung dari PLN L1 ke saklar/beban. Wajib lewatkan PLN L1 › MCB 1·IN dulu.',
      focusPins: ['pln:L', 'mcb1:IN'],
    })
  }

  if (hasTorTripped) {
    steps.push({
      id: 'fix-tor-reset',
      actionEn:
        'Inspect motor load for mechanical jam/overload, then click RESET on Thermal Overload Relay F2 (95–96 NC) to re-close the control loop.',
      actionId:
        'Periksa beban motor dari kelebihan arus/macet, lalu klik RESET pada Thermal Overload Relay F2 (95–96 NC) agar rangkaian kontrol menutup kembali.',
      focusPins: ['tor1:95', 'tor1:96'],
    })
  }

  if (starDeltaViolation) {
    steps.push({
      id: 'fix-star-delta',
      actionEn:
        'Check Star-Delta (Y-Δ) terminals W2–U2–V2: ensure KM-Star & KM-Delta have NC 21–22 interlock, and in Delta mode pair U1–W2, V1–U2, W1–V2 across DIFFERENT phases.',
      actionId:
        'Periksa terminal Star-Delta (W2–U2–V2): pastikan KM-Star & KM-Delta memakai interlock NC 21–22, dan saat Delta pasang silang U1–W2, V1–U2, W1–V2 pada fasa BERBEDA.',
      focusPins: starDeltaViolation.affectedPins,
    })
  }

  if (pfrViolation) {
    steps.push({
      id: 'fix-pfr-phase-loss',
      actionEn:
        'Verify all 3 distinct incoming phases (R/L1, S/L2, T/L3) reach the Phase Failure Relay (PFR) so contact 15–18 NO closes and clears the phase-loss fault.',
      actionId:
        'Pastikan ketiga fasa berbeda (R/L1, S/L2, T/L3) masuk lengkap ke Phase Failure Relay (PFR) agar kontak 15–18 NO menutup kembali.',
      focusPins: pfrViolation.affectedPins,
    })
  }

  if (estopDiag) {
    steps.push({
      id: 'fix-estop-reset',
      actionEn:
        'Click the locked red mushroom Emergency Stop button to twist-release it (NC 1–2 closed) before pressing START.',
      actionId:
        'Klik tombol jamur merah Emergency Stop yang masih terkunci (LOCKED) untuk melepasnya agar kontak NC 1–2 menutup kembali.',
      focusPins: [`${estopDiag.componentId}:1`, `${estopDiag.componentId}:2`],
    })
  }

  if (starDeltaOpenDiag) {
    steps.push({
      id: 'fix-star-delta-open',
      actionEn:
        'Motor U1–V1–W1 are live, but W2–U2–V2 are open: bridge W2–U2–V2 together via KM-Star for Star (Y) start, or wire shifted phases via KM-Delta for Delta (Δ).',
      actionId:
        'Terminal U1–V1–W1 sudah bertegangan, tetapi W2–U2–V2 masih terbuka: hubung singkat W2–U2–V2 lewat KM-Star (mode Bintang Y) atau suplai fasa silang lewat KM-Delta (mode Segitiga Δ).',
      focusPins: [
        `${starDeltaOpenDiag.componentId}:W2`,
        `${starDeltaOpenDiag.componentId}:U2`,
        `${starDeltaOpenDiag.componentId}:V2`,
      ],
    })
  }

  if (singlePhaseViolation) {
    steps.push({
      id: 'fix-single-phasing',
      actionEn:
        'Restore all 3 distinct phases (L1 Red › U1, L2 Brown › V1, L3 Black › W1) through MCB 3P and Contactor poles 1–2 / 3–4 / 5–6 so the motor stops stalling.',
      actionId:
        'Pastikan ketiga fasa berbeda (L1 Merah › U1, L2 Cokelat › V1, L3 Hitam › W1) tersambung utuh melewati MCB 3P dan kontak daya 1–2 / 3–4 / 5–6 agar motor tidak mendengung/macet.',
      focusPins: singlePhaseViolation.affectedPins,
    })
  }

  if (interlockViolation) {
    steps.push(
      {
        id: 'fix-interlock-1',
        actionEn:
          'Route KM1 coil through KM2 NC interlock: S1 FWD (4) › KM2 21 NC › KM2 22 NC › KM1 A1.',
        actionId:
          'Lewatkan koil KM1 melalui kontak NC KM2: S1 FWD (4) › KM2 21 NC › KM2 22 NC › KM1 A1.',
        focusPins: ['km2:21', 'km2:22', 'km1:A1'],
      },
      {
        id: 'fix-interlock-2',
        actionEn:
          'Route KM2 coil through KM1 NC interlock: S2 REV (4) › KM1 21 NC › KM1 22 NC › KM2 A1.',
        actionId:
          'Lewatkan koil KM2 melalui kontak NC KM1: S2 REV (4) › KM1 21 NC › KM1 22 NC › KM2 A1.',
        focusPins: ['km1:21', 'km1:22', 'km2:A1'],
      },
    )
  }

  if (hasMissingSelfHolding) {
    steps.push(
      {
        id: 'fix-latch-1',
        actionEn:
          'Connect PB Stop 2 NC › Contactor KM1 13 NO (parallel branch before Start PB).',
        actionId:
          'Sambungkan PB Stop 2 NC › Kontaktor KM1 13 NO (cabang paralel sebelum PB Start).',
        focusPins: ['pb-stop:2', 'km1:13'],
      },
      {
        id: 'fix-latch-2',
        actionEn:
          'Connect Contactor KM1 14 NO › Contactor Coil KM1 A1 so KM1 stays latched after Start PB is released.',
        actionId:
          'Sambungkan Kontaktor KM1 14 NO › Koil KM1 A1 agar kontaktor tetap mengunci setelah tombol Start dilepas.',
        focusPins: ['km1:14', 'km1:A1'],
      },
    )
  }

  if (hasNeutralSwitch) {
    steps.push(
      {
        id: 'fix-neutral-1',
        actionEn:
          'Remove the Blue Neutral wires attached to Switch IN/OUT and the direct Phase wire from MCB OUT to Lamp L.',
        actionId:
          'Lepas kabel Netral (Biru) dari saklar dan lepas kabel Fasa langsung dari MCB OUT ke Lampu L.',
        focusPins: [swCom, lampL],
      },
      {
        id: 'fix-neutral-2',
        actionEn:
          'Route Phase (Red L1) through the switch: MCB OUT › Switch IN › Switch OUT › Lamp L.',
        actionId:
          'Lewatkan Fasa (Merah L1) ke saklar: MCB OUT › Saklar IN › Saklar OUT › Lampu L.',
        focusPins: [mcbOut, swCom, swOut, lampL],
      },
      {
        id: 'fix-neutral-3',
        actionEn:
          'Wire Neutral (Blue) directly from PLN N › Lamp N so the socket is completely dead when the switch is OFF.',
        actionId:
          'Sambung Netral (Biru) langsung dari PLN N › Lampu N agar fiting aman (0V) saat saklar OFF.',
        focusPins: [supplyN, lampN],
      },
    )
  }

  if (seriesViolation) {
    steps.push({
      id: 'fix-series-load',
      actionEn:
        'Remove the wire chaining Lamp A N › Lamp B L. Wire both lamps in PARALLEL (both L pins to switched Phase, both N pins to Neutral).',
      actionId:
        'Lepas kabel yang men-seri Lampu A N › Lampu B L. Sambungkan kedua lampu secara PARALEL (keduanya dapat Fasa saklar di L dan Netral di N).',
      focusPins: seriesViolation.affectedPins,
    })
  }

  if (hasMissingPe) {
    steps.push({
      id: 'fix-pe',
      actionEn:
        'Select Green-Yellow (PE) conductor and connect PLN PE › Wall Socket / Panel PE lug.',
      actionId:
        'Pilih kabel Hijau-Kuning (PE) lalu sambungkan PLN PE › terminal PE Stop Kontak / Rel DIN.',
      focusPins: [supplyPe, sockPe],
    })
  }

  if (steps.length > 0) {
    return {
      provider: 'adaption-deterministic-fallback',
      rootCauseEn: overloadViolation
        ? overloadViolation.detailEn
        : elcbViolation
          ? elcbViolation.detailEn
          : singlePhaseViolation
            ? singlePhaseViolation.detailEn
            : interlockViolation
              ? interlockViolation.detailEn
              : hasTorTripped
                ? 'Thermal Overload Relay F2 (95–96 NC) opened due to overload trip, cutting control power to KM1 coil A1–A2.'
                : hasMissingSelfHolding
                  ? 'Contactor KM1 auxiliary NO contact (13–14) is not wired in parallel with Start PB, so the motor drops out when Start is released.'
                  : hasNeutralSwitch
                    ? 'The switch interrupts Neutral instead of Phase, leaving live voltage at the lamp socket even when switched OFF.'
                    : seriesViolation
                      ? seriesViolation.detailEn
                      : 'Safety protection or grounding rules from IEC 60364 / PUIL are incomplete.',
      rootCauseId: overloadViolation
        ? overloadViolation.detailId
        : elcbViolation
          ? elcbViolation.detailId
          : singlePhaseViolation
            ? singlePhaseViolation.detailId
            : interlockViolation
              ? interlockViolation.detailId
              : hasTorTripped
                ? 'Thermal Overload Relay F2 (95–96 NC) terbuka akibat beban lebih, memutus arus kontrol ke koil KM1 A1–A2.'
                : hasMissingSelfHolding
                  ? 'Kontak bantu NO 13–14 pada KM1 belum diparalel dengan tombol Start, sehingga motor langsung mati saat Start dilepas.'
                  : hasNeutralSwitch
                    ? 'Saklar memutus jalur Netral, bukan Fasa—sehingga fiting lampu tetap bertegangan meski saklar dimatikan.'
                    : seriesViolation
                      ? seriesViolation.detailId
                      : 'Aturan proteksi MCB atau pembumian (PE) sesuai PUIL/IEC 60364 belum lengkap.',
      steps,
    }
  }

  // Convert live electrical diagnostics (Open Neutral, Switch OFF, Open Phase, Ungrounded Socket, etc.)
  // into actionable pin-by-pin repair steps!
  if (sim.diagnostics.length > 0) {
    const diagSteps: RepairStep[] = sim.diagnostics.slice(0, 5).map((d, idx) => ({
      id: `diag-fix-${d.code.toLowerCase()}-${idx + 1}`,
      actionEn: `${d.titleEn}: ${d.detailEn}`,
      actionId: `${d.titleId}: ${d.detailId}`,
      focusPins: getDiagnosticFocusPins(d, components),
    }))
    const first = sim.diagnostics[0]
    return {
      provider: 'adaption-deterministic-fallback',
      rootCauseEn: `${first.titleEn} — ${first.detailEn}`,
      rootCauseId: `${first.titleId} — ${first.detailId}`,
      steps: diagSteps,
    }
  }

  if (sim.isSafePass) {
    return {
      provider: 'adaption-deterministic-fallback',
      rootCauseEn:
        'No electrical faults detected. Current flows safely through the breaker, Phase-interrupted switch, and energized load.',
      rootCauseId:
        'Tidak ada kesalahan wiring. Arus mengalir aman melalui MCB, saklar di jalur Fasa, dan beban menyala sesuai standar PUIL.',
      steps: [
        {
          id: 'verify-toggle',
          actionEn:
            'Click the switch rocker on the board to verify the lamp turns OFF cleanly while wall sockets stay live.',
          actionId:
            'Klik tombol saklar di papan untuk membuktikan lampu padam sempurna sementara stop kontak tetap aktif.',
          focusPins: [swCom, lampL],
        },
      ],
    }
  }

  return {
    provider: 'adaption-deterministic-fallback',
    rootCauseEn:
      'No short circuit detected, but the lamp is currently unenergized (MCB OFF, switch OFF, or incomplete loop).',
    rootCauseId:
      'Tidak ada korsleting, namun lampu belum menyala (MCB OFF, saklar OFF, atau jalur Fasa/Netral belum lengkap).',
    steps: [
      {
        id: 'check-power',
        actionEn: 'Close Main MCB and toggle Switch ON to test the circuit.',
        actionId: 'Nyalakan MCB Utama dan tekan Saklar ke posisi ON untuk menguji.',
        focusPins: [mcbOut, swCom],
      },
    ],
  }
}

/**
 * Agent 2: Fault Troubleshooter (Multi-Provider Adaption / Gemini Helium + Seamless Deterministic Fallback)
 */
async function runTroubleshooterAgent(
  input: MentorPipelineInput,
  inspector: InspectorReport,
): Promise<{ report: TroubleshooterReport; trace: AgentTraceStep }> {
  const t0 = nowMs()
  const fallback = buildFallbackTroubleshooter(input)

  const validPins = new Set<string>()
  for (const c of input.components) {
    for (const p of c.pins) {
      validPins.add(`${c.id}:${p.id}`)
    }
  }

  let report = fallback
  if (input.useLiveAdaption && typeof fetch === 'function') {
    try {
      const response = await fetch('/api/adaption-troubleshoot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseId: input.exerciseId,
          locale: input.locale,
          skillTier: input.skillTier ?? 'student',
          supplyVoltage: input.supplyVoltage ?? 230,
          mcbClosed: input.mcbClosed,
          riskLevel: inspector.riskLevel,
          complianceScore: inspector.complianceScore,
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
          violations: input.sim.violations.map((v) => ({
            code: v.code,
            severity: v.severity,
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
          simSummary: {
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
          },
          wires: input.wires.map((w) => ({
            from: `${w.fromComponentId}:${w.fromPinId}`,
            to: `${w.toComponentId}:${w.toPinId}`,
            type: w.wireType,
          })),
        }),
      })
      if (response.ok) {
        const data = (await response.json()) as Partial<TroubleshooterReport> & {
          fallback?: boolean
        }
        if (!data.fallback && data.rootCauseEn && data.rootCauseId) {
          const sanitizedSteps =
            Array.isArray(data.steps) && data.steps.length > 0
              ? data.steps.map((s, idx) => ({
                  id: s.id || `live-step-${idx + 1}`,
                  actionEn: s.actionEn,
                  actionId: s.actionId,
                  focusPins: Array.isArray(s.focusPins)
                    ? s.focusPins.filter((pin) => validPins.has(pin))
                    : [],
                }))
              : fallback.steps

          report = {
            provider:
              data.provider === 'gemini-live' ? 'gemini-live' : 'adaption-api',
            rootCauseEn: data.rootCauseEn,
            rootCauseId: data.rootCauseId,
            steps: sanitizedSteps,
          }
        }
      }
    } catch {
      // Offline PWA or local dev without serverless endpoint falls back seamlessly
    }
  }

  const durationMs = Math.max(1, Math.round(nowMs() - t0))

  return {
    report,
    trace: {
      step: 2,
      agentName: 'Fault Troubleshooter',
      role: 'Root-Cause & Pin Repair',
      provider: report.provider,
      durationMs,
      status:
        input.sim.violations.length > 0
          ? 'alert'
          : input.sim.diagnostics.length > 0
            ? 'warn'
            : 'ok',
      inputSummary: `Inspector(${inspector.riskLevel}, ${inspector.complianceScore}/100, ${input.components.length} parts)`,
      outputSummary: `${report.steps.length} pin-repair step(s) generated`,
    },
  }
}

/**
 * Agent 3: Lab Coach
 * Contextualizes clicked hardware component and recommends the next vocational step.
 */
function runLabCoachAgent(
  input: MentorPipelineInput,
  inspector: InspectorReport,
): { report: CoachReport; trace: AgentTraceStep } {
  const t0 = nowMs()
  const selected = input.components.find(
    (c) => c.id === input.selectedComponentId,
  )
  const scenario = input.activeScenario

  const tipEn = selected
    ? `${selected.tag} (${selected.labelEn}): ${selected.coachEn}`
    : scenario && !scenario.passed
      ? `Active Exercise #${scenario.number} — ${scenario.titleEn}: ${scenario.hintEn}`
      : 'Click any component body (PLN, MCB, Switch, Lamp, or Socket) to inspect its terminal roles and IEC/PUIL rules.'

  const tipId = selected
    ? `${selected.tag} (${selected.labelId}): ${selected.coachId}`
    : scenario && !scenario.passed
      ? `Soal Aktif #${scenario.number} — ${scenario.titleId}: ${scenario.hintId}`
      : 'Klik bodi komponen mana saja (PLN, MCB, Saklar, Lampu, atau Stop Kontak) untuk mempelajari fungsi terminal dan aturan PUIL-nya.'

  let nextChallengeEn =
    scenario && !scenario.passed && scenario.remainingChecksEn.length > 0
      ? `Next requirement for Exercise #${scenario.number}: ${scenario.remainingChecksEn[0]}`
      : 'Try "Load Short-Circuit Fault" to observe instant MCB protection.'
  let nextChallengeId =
    scenario && !scenario.passed && scenario.remainingChecksId.length > 0
      ? `Syarat berikutnya untuk Soal #${scenario.number}: ${scenario.remainingChecksId[0]}`
      : 'Coba "Muat Contoh Korsleting" untuk melihat proteksi MCB bekerja otomatis.'
  let nextExerciseId: ExerciseId | undefined

  if (inspector.riskLevel === 'SAFE' && input.sim.isSafePass) {
    if (input.exerciseId === 'lighting-single') {
      nextChallengeEn = 'Mastered Single-Pole! Level up to Dual-Gang Series Switch + 2 Lamps.'
      nextChallengeId = 'Saklar Tunggal lulus! Lanjut ke tantangan Saklar Seri (2 Gang) + 2 Lampu.'
      nextExerciseId = 'lighting-series'
    } else if (input.exerciseId === 'lighting-series') {
      nextChallengeEn = 'Great work! Ready for the classic Two-Way (Hotel) Staircase Switch.'
      nextChallengeId = 'Mantap! Siap naik ke rangkaian klasik: Saklar Tukar (Hotel / Tangga).'
      nextExerciseId = 'lighting-hotel'
    } else if (input.exerciseId === 'lighting-hotel') {
      nextChallengeEn = 'Two-Way Hotel Switch passed! Ready for Level 4: 3-Way Cross (Intermediate) Switch.'
      nextChallengeId = 'Saklar Tukar (Hotel) lulus! Lanjut ke Level 4: Saklar Silang (3 Titik Kendali).'
      nextExerciseId = 'lighting-intermediate'
    } else if (input.exerciseId === 'lighting-intermediate') {
      nextChallengeEn = '3-Way Cross Switch mastered! Level up to Level 5: Dual-Group MCB Panel (6A + 10A).'
      nextChallengeId = 'Saklar Silang 3 Titik lulus! Lanjut ke Level 5: Panel 2 Grup MCB (6A + 10A).'
      nextExerciseId = 'lighting-dual-group'
    } else if (input.exerciseId === 'lighting-dual-group') {
      nextChallengeEn = 'Dual-Group selectivity passed! Level up to Level 6: 30mA ELCB / RCCB Shock Protection.'
      nextChallengeId = 'Panel 2 Grup MCB lulus! Lanjut ke Level 6: Proteksi Anti-Kesetrum ELCB / RCCB 30mA.'
      nextExerciseId = 'lighting-elcb'
    } else if (input.exerciseId === 'lighting-elcb') {
      nextChallengeEn = 'ELCB 30mA balance passed! Level up to Level 7: Automated LDR Dusk-to-Dawn Lighting.'
      nextChallengeId = 'Proteksi ELCB 30mA lulus! Lanjut ke Level 7: Lampu Otomatis Sensor Cahaya (LDR).'
      nextExerciseId = 'lighting-ldr'
    } else if (input.exerciseId === 'lighting-ldr') {
      nextChallengeEn = 'All Module 1 lighting circuits mastered! Level up to Module 2: 3-Phase Distribution Panel (R-S-T).'
      nextChallengeId = 'Semua latihan penerangan Modul 1 dikuasai! Lanjut ke Modul 2: Panel PHB 3-Phase ke 1-Phase (R-S-T).'
      nextExerciseId = 'motor-phb-3p'
    } else if (input.exerciseId === 'motor-phb-3p') {
      nextChallengeEn = '3-Phase load balancing mastered! Level up to 3-Phase Motor DOL Starter (400V).'
      nextChallengeId = 'Pembagian beban 3-Phase lulus! Lanjut ke Starter Motor 3-Phase DOL (400V).'
      nextExerciseId = 'motor-dol'
    } else if (input.exerciseId === 'motor-dol') {
      nextChallengeEn = '3-Phase DOL Starter mastered! Level up to Forward–Reverse Motor Control.'
      nextChallengeId = 'Starter DOL 3-Phase lulus! Lanjut ke Kontrol Motor Maju–Mundur (Forward–Reverse).'
      nextExerciseId = 'motor-fwd-rev'
    } else {
      nextChallengeEn = 'Industrial circuit mastered! Open Catalog or Challenge Mode to run timed fault-finding drills.'
      nextChallengeId = 'Rangkaian industri dikuasai! Buka Katalog atau Mode Tantangan untuk uji diagnosa gangguan berwaktu.'
    }
  } else if (inspector.riskLevel === 'CRITICAL') {
    nextChallengeEn = 'Follow the Fault Fix pin steps above until Compliance Score reaches 100/100.'
    nextChallengeId = 'Ikuti langkah perbaikan pin di tab Perbaikan sampai skor PUIL mencapai 100/100.'
  }

  const durationMs = Math.max(1, Math.round(nowMs() - t0))

  return {
    report: {
      tipEn,
      tipId,
      nextChallengeEn,
      nextChallengeId,
      nextExerciseId,
    },
    trace: {
      step: 3,
      agentName: 'Lab Coach',
      role: 'Vocational Pedagogy',
      provider: 'fuseray-coach-agent',
      durationMs,
      status: 'ok',
      inputSummary: `selected=${selected?.tag ?? 'none'}, score=${inspector.complianceScore}`,
      outputSummary: nextExerciseId
        ? `recommends: ${nextExerciseId}`
        : 'active component & safety coaching',
    },
  }
}

export async function runMentorPipeline(
  input: MentorPipelineInput,
): Promise<MentorPipelineResult> {
  const start = nowMs()
  const stage1 = runInspectorAgent(input)
  const stage2 = await runTroubleshooterAgent(input, stage1.report)
  const stage3 = runLabCoachAgent(input, stage1.report)

  return {
    timestamp: new Date().toISOString(),
    totalDurationMs: Math.max(1, Math.round(nowMs() - start)),
    inspector: stage1.report,
    troubleshooter: stage2.report,
    coach: stage3.report,
    trace: [stage1.trace, stage2.trace, stage3.trace],
  }
}
