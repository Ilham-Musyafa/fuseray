import type {
  BoardComponentDef,
  Locale,
  SimulationDiagnostic,
  SimulationResult,
} from '../../types/circuit'
import type { RepairStep } from '../../agents/mentorPipeline'

type SafetyViolation = SimulationResult['violations'][number]

export interface UnifiedIssueCard {
  id: string
  severity: 'danger' | 'check' | 'tip'
  severityLabel: string
  title: string
  shortReason: string
  whyHeading: string
  whyDetail: string
  steps: { text: string; focusPins: string[] }[]
  focusPins: string[]
  puilRule: string
}

export interface ContextualQuickChip {
  id: string
  label: string
  question: string
}

/**
 * Translates raw technical electrical jargon into calm, beginner-friendly Indonesian/English copy
 * without modifying any simulation physics or scoring rules.
 */
export function humanizeElectricalCopy(text: string, locale: Locale): string {
  if (locale === 'en') {
    return text
      .replace(/^PUIL Violation:\s*/i, '')
      .replace(/DIN Rail \/ Panel Box \(MCB C10\) Not Grounded \(PE\)/gi, 'MCB panel is not connected to Ground (PE)')
      .replace(/Wall Socket Not Grounded \(PE\)/gi, 'Wall socket is not connected to Ground (PE)')
      .replace(/\bPhase 230V\b/g, 'Live wire (230V)')
      .replace(/\bfitting H1\b/gi, 'lamp H1 socket')
      .replace(/\bMCB OUT\s*[›>→]\s*Switch IN\s*[›>→]\s*Switch OUT\s*[›>→]\s*Lamp L\b/gi, 'MCB (OUT) to Switch (IN), then Switch (OUT) to Lamp (L)')
      .replace(/\bPLN N\s*[›>→]\s*Lamp N\b/gi, 'PLN (N) directly to Lamp (N)')
      .trim()
  }
  return text
    .replace(/^Pelanggaran PUIL:\s*/i, '')
    .replace(/Rel DIN \/ Boks Panel \(MCB C10\) Belum Ter-grounding \(PE\)/gi, 'Panel MCB belum terhubung ke Arde (Ground)')
    .replace(/Stop Kontak Belum Terhubung Ground \(PE\)/gi, 'Stop kontak belum terhubung ke Arde (Ground)')
    .replace(/\bFase 230V\b/g, 'Kabel Fasa (bertegangan)')
    .replace(/\bFasa \(Merah L1\)/gi, 'Kabel Fasa (merah)')
    .replace(/\bFase\b/g, 'Fasa')
    .replace(/\bfiting H1\b/gi, 'fiting lampu H1')
    .replace(/\bTer-grounding\s*\(PE\)/gi, 'terhubung ke Arde (Ground)')
    .replace(/\bgrounding\s*\(PE\)/gi, 'Arde (Ground)')
    .replace(/\bGrounding\b/g, 'Arde (Ground)')
    .replace(/\b(?:kabel\s+)?Netral(?:\s*\(biru\))?/gi, 'Kabel Netral (biru)')
    .replace(/\bMCB OUT\s*[›>→]\s*Saklar IN\s*[›>→]\s*Saklar OUT\s*[›>→]\s*Lampu L\b/gi, 'MCB (OUT) ke Saklar (IN), lalu Saklar (OUT) ke Lampu (L)')
    .replace(/\bPLN N\s*[›>→]\s*Lampu N\b/gi, 'PLN (N) langsung ke Lampu (N)')
    .trim()
}

function deriveShortReason(v: SafetyViolation, locale: Locale): string {
  const code = v.code.toUpperCase()
  if (code.includes('SWITCHED_NEUTRAL') || code.includes('NEUTRAL_SWITCH')) {
    return locale === 'en'
      ? 'Switch does not cut live power'
      : 'Saklar tidak memutus arus listrik'
  }
  if (code.includes('SHORT_CIRCUIT')) {
    return locale === 'en'
      ? 'Live and Neutral touch directly'
      : 'Kabel Fasa & Netral bertemu langsung'
  }
  if (code.includes('NO_PE') || code.includes('GROUND') || code.includes('EARTH')) {
    return locale === 'en'
      ? 'Green-yellow earth wire not connected'
      : 'Kabel Arde hijau-kuning belum dipasang'
  }
  if (code.includes('OVERLOAD')) {
    return locale === 'en'
      ? 'Total load exceeds MCB limit'
      : 'Beban melebihi batas aman MCB'
  }
  if (code.includes('SOCKET_SWITCHED_SERIES')) {
    return locale === 'en'
      ? 'Socket turns off whenever light switch is OFF'
      : 'Stop kontak ikut mati saat saklar lampu dimatikan'
  }
  if (code.includes('UNINSULATED_SPLICE')) {
    return locale === 'en'
      ? 'Exposed copper splice needs tape or Lasdop'
      : 'Sambungan tembaga terbuka perlu isolasi / Lasdop'
  }
  if (code.includes('NO_MCB') || code.includes('BYPASS')) {
    return locale === 'en'
      ? 'Power bypasses the main breaker'
      : 'Arus tidak melewati pengaman MCB'
  }
  // Fallback: first short clause of detail
  const cleaned = humanizeElectricalCopy(
    locale === 'en' ? v.detailEn : v.detailId,
    locale,
  )
  const firstSentence = cleaned.split(/[.!]/)[0]?.trim() ?? cleaned
  return firstSentence.length > 64
    ? `${firstSentence.slice(0, 61).trim()}…`
    : firstSentence
}

function derivePuilRule(codeRaw: string, locale: Locale): string {
  const code = codeRaw.toUpperCase()
  if (code.includes('SOCKET_SWITCHED_SERIES')) {
    return locale === 'en'
      ? 'IEC 60364-3 / PUIL 2011: General wall sockets must be fed from an unswitched Phase branch (before light switches) via a T-Joint or T-Dos junction box.'
      : 'PUIL 2011 / IEC 60364: Stop kontak wajib dicabang paralel dari Fasa SEBELUM saklar lampu (via Sambungan T atau T-Dos) agar tidak ikut mati saat lampu dimatikan.'
  }
  if (code.includes('UNINSULATED_SPLICE')) {
    return locale === 'en'
      ? 'IEC 60364-5-52 / PUIL 2011: Every cable splice must be fully insulated with electrical tape, Lasdop twist caps, or a Wago lever connector inside an enclosure.'
      : 'PUIL 2011 / IEC 60364: Setiap sambungan kabel wajib dibungkus Isolasi Lakban, Lasdop, atau Konektor Wago agar tidak menimbulkan bahaya setrum.'
  }
  if (code.includes('SWITCHED_NEUTRAL') || code.includes('NEUTRAL_SWITCH')) {
    return locale === 'en'
      ? 'IEC 60364-5-53 / PUIL 2011 §5.3: Single-pole switches must only break the live (Phase) conductor.'
      : 'PUIL 2011 / IEC 60364: Saklar tunggal wajib dipasang di jalur Kabel Fasa, tidak boleh di Kabel Netral.'
  }
  if (code.includes('NO_PE') || code.includes('GROUND') || code.includes('EARTH')) {
    return locale === 'en'
      ? 'IEC 60364-4-41 / PUIL 2011 §3.5: Exposed metal panels and outlets require protective earthing (PE).'
      : 'PUIL 2011 / IEC 60364: Boks panel logam dan stop kontak wajib terhubung ke Arde / Ground (hijau-kuning).'
  }
  if (code.includes('SHORT_CIRCUIT')) {
    return locale === 'en'
      ? 'IEC 60364-4-43: Phase and Neutral must always be separated by a load resistance.'
      : 'PUIL 2011 / IEC 60364: Kabel Fasa dan Netral tidak boleh terhubung langsung tanpa beban.'
  }
  if (code.includes('OVERLOAD')) {
    return locale === 'en'
      ? 'IEC 60898 / PUIL 2011: Continuous circuit current must stay within MCB rated capacity.'
      : 'PUIL 2011 / IEC 60898: Total beban arus tidak boleh melebihi kapasitas MCB terpasang.'
  }
  return locale === 'en'
    ? 'IEC 60364 / PUIL 2011 Electrical Installation Safety Standard.'
    : 'Standar Keselamatan Instalasi Listrik PUIL 2011 / IEC 60364.'
}

function deriveFallbackStepsForViolation(
  v: SafetyViolation,
  locale: Locale,
): { text: string; focusPins: string[] }[] {
  const code = v.code.toUpperCase()
  if (code.includes('SOCKET_SWITCHED_SERIES')) {
    return locale === 'en'
      ? [
          {
            text: 'Disconnect the Phase wire going from the switch output (OUT) to the wall socket.',
            focusPins: v.affectedPins,
          },
          {
            text: 'Click the Phase wire BEFORE the switch (MCB OUT → Switch IN) and press "Branch / Splice" (T-Joint or Wago), or route through a T-Dos.',
            focusPins: v.affectedPins.slice(0, 2),
          },
          {
            text: 'Pull the new branch wire straight to the wall socket Phase (L) pin so it stays live at 230V even when the light is OFF.',
            focusPins: v.affectedPins,
          },
        ]
      : [
          {
            text: 'Lepas kabel Fasa stop kontak yang berasal dari keluaran saklar (OUT).',
            focusPins: v.affectedPins,
          },
          {
            text: 'Klik kabel Fasa SEBELUM saklar (MCB OUT → Saklar IN) lalu tekan "Cabang / Splice" (Sambungan T / Wago), atau gunakan Kotak Sambung T-Dos.',
            focusPins: v.affectedPins.slice(0, 2),
          },
          {
            text: 'Tarik kabel cabang baru ke pin Fasa (L) stop kontak agar tetap hidup 230V meski lampu dimatikan.',
            focusPins: v.affectedPins,
          },
        ]
  }
  if (code.includes('UNINSULATED_SPLICE')) {
    return locale === 'en'
      ? [
          {
            text: 'Click the highlighted bare-copper splice node on the board.',
            focusPins: v.affectedPins,
          },
          {
            text: 'Select "Tape", "Lasdop", or switch to "Wago Connector" in the Cable Splice popover.',
            focusPins: v.affectedPins,
          },
        ]
      : [
          {
            text: 'Klik titik sambungan tembaga terbuka yang disorot di papan.',
            focusPins: v.affectedPins,
          },
          {
            text: 'Pilih pelindung "Isolasi", "Lasdop", atau ganti ke "Konektor Wago" di popover Sambungan Kabel.',
            focusPins: v.affectedPins,
          },
        ]
  }
  if (code.includes('NO_PE') || code.includes('GROUND') || code.includes('EARTH')) {
    const isPanel =
      v.titleId.toLowerCase().includes('panel') ||
      v.titleId.toLowerCase().includes('mcb') ||
      v.affectedPins.some((p) => p.includes('mcb'))
    return locale === 'en'
      ? [
          {
            text: isPanel
              ? 'Select the Ground (PE) green-yellow wire at the bottom dock.'
              : 'Select the Ground (PE) green-yellow wire at the bottom dock.',
            focusPins: v.affectedPins,
          },
          {
            text: isPanel
              ? 'Connect Power Supply (PE) to the Panel / MCB Ground lug (⏚).'
              : 'Connect Power Supply (PE) to the Wall Socket Ground terminal (PE).',
            focusPins: v.affectedPins,
          },
          {
            text: 'Press Start Simulation to re-check safety.',
            focusPins: [],
          },
        ]
      : [
          {
            text: 'Pilih kabel Arde / Ground (hijau-kuning) di dock bawah.',
            focusPins: v.affectedPins,
          },
          {
            text: isPanel
              ? 'Sambungkan terminal PE Sumber PLN ke terminal Ground (⏚) di samping MCB.'
              : 'Sambungkan terminal PE Sumber PLN ke terminal PE Stop Kontak.',
            focusPins: v.affectedPins,
          },
          {
            text: 'Tekan Mulai Simulasi untuk mengecek ulang.',
            focusPins: [],
          },
        ]
  }
  return locale === 'en'
    ? [
        {
          text: 'Inspect the highlighted terminals on the wiring board.',
          focusPins: v.affectedPins,
        },
        {
          text: 'Re-route the wire according to Phase (brown/red), Neutral (blue), and Ground (green-yellow).',
          focusPins: v.affectedPins,
        },
        {
          text: 'Press Start Simulation to verify the fix.',
          focusPins: [],
        },
      ]
    : [
        {
          text: 'Periksa pin yang disorot di papan rangkaian.',
          focusPins: v.affectedPins,
        },
        {
          text: 'Rapikan jalur kabel sesuai warna Fasa (merah/coklat), Netral (biru), dan Arde (hijau-kuning).',
          focusPins: v.affectedPins,
        },
        {
          text: 'Tekan Mulai Simulasi untuk cek ulang.',
          focusPins: [],
        },
      ]
}

export function buildUnifiedIssueCards(
  sim: SimulationResult,
  troubleshooterSteps: RepairStep[],
  components: BoardComponentDef[],
  getDiagPins: (d: SimulationDiagnostic, comps: BoardComponentDef[]) => string[],
  locale: Locale,
): UnifiedIssueCard[] {
  if (sim.violations.length > 0) {
    return sim.violations.map((v, idx) => {
      // Match troubleshooter steps that share at least one pin with this violation
      // (or attach all primary troubleshooter steps to the first error violation)
      const pinSet = new Set(v.affectedPins)
      const matchedSteps = troubleshooterSteps.filter((step) =>
        step.focusPins.some((pin) => pinSet.has(pin)),
      )

      const hasDedicatedSteps =
        v.code === 'SOCKET_SWITCHED_SERIES' || v.code === 'UNINSULATED_SPLICE'

      const chosenSteps = hasDedicatedSteps
        ? deriveFallbackStepsForViolation(v, locale)
        : matchedSteps.length > 0
          ? matchedSteps.map((s) => ({
              text: humanizeElectricalCopy(
                locale === 'en' ? s.actionEn : s.actionId,
                locale,
              ),
              focusPins: s.focusPins,
            }))
          : idx === 0 && troubleshooterSteps.length > 0
            ? troubleshooterSteps.slice(0, 3).map((s) => ({
                text: humanizeElectricalCopy(
                  locale === 'en' ? s.actionEn : s.actionId,
                  locale,
                ),
                focusPins: s.focusPins,
              }))
            : deriveFallbackStepsForViolation(v, locale)

      const isDanger = v.severity === 'error'
      return {
        id: v.code,
        severity: isDanger ? 'danger' : 'check',
        severityLabel: isDanger
          ? locale === 'en'
            ? 'Danger'
            : 'Bahaya'
          : locale === 'en'
            ? 'Needs check'
            : 'Perlu dicek',
        title: humanizeElectricalCopy(
          locale === 'en' ? v.titleEn : v.titleId,
          locale,
        ),
        shortReason: deriveShortReason(v, locale),
        whyHeading: isDanger
          ? locale === 'en'
            ? 'Why is this dangerous?'
            : 'Kenapa berbahaya?'
          : locale === 'en'
            ? 'Why does this matter?'
            : 'Kenapa perlu dicek?',
        whyDetail: humanizeElectricalCopy(
          locale === 'en' ? v.detailEn : v.detailId,
          locale,
        ),
        steps: chosenSteps,
        focusPins: v.affectedPins,
        puilRule: derivePuilRule(v.code, locale),
      }
    })
  }

  return sim.diagnostics.map((d, idx) => {
    const focusPins = getDiagPins(d, components)
    const isWarn = d.severity === 'warning'
    const detail = humanizeElectricalCopy(
      locale === 'en' ? d.detailEn : d.detailId,
      locale,
    )
    const shortReason = detail.split(/[.!]/)[0]?.trim() ?? detail
    return {
      id: `${d.code}-${d.componentId}-${idx}`,
      severity: isWarn ? 'check' : 'tip',
      severityLabel: isWarn
        ? locale === 'en'
          ? 'Needs check'
          : 'Perlu dicek'
        : locale === 'en'
          ? 'Tip'
          : 'Saran',
      title: humanizeElectricalCopy(
        locale === 'en' ? d.titleEn : d.titleId,
        locale,
      ),
      shortReason:
        shortReason.length > 64
          ? `${shortReason.slice(0, 61).trim()}…`
          : shortReason,
      whyHeading: locale === 'en' ? 'What to know' : 'Penjelasan singkat',
      whyDetail: detail,
      steps:
        focusPins.length > 0
          ? [
              {
                text:
                  locale === 'en'
                    ? 'Click "Show on board" to locate the relevant terminal.'
                    : 'Klik "Tunjukkan di papan" untuk melihat posisi terminalnya.',
                focusPins,
              },
            ]
          : [],
      focusPins,
      puilRule: derivePuilRule(d.code, locale),
    }
  })
}

export function getContextualMentorChips(
  sim: SimulationResult,
  locale: Locale,
): ContextualQuickChip[] {
  const firstCode = sim.violations[0]?.code.toUpperCase() ?? ''
  if (firstCode.includes('SWITCHED_NEUTRAL') || firstCode.includes('NEUTRAL')) {
    return locale === 'en'
      ? [
          {
            id: 'chip-phase',
            label: 'What is Phase?',
            question: 'What is the Phase wire and why is it live?',
          },
          {
            id: 'chip-switch',
            label: 'Why via switch?',
            question: 'Why must the switch break the Phase wire instead of Neutral?',
          },
        ]
      : [
          {
            id: 'chip-phase',
            label: 'Apa itu Fasa?',
            question: 'Apa itu kabel Fasa dan kenapa bisa menyetrum?',
          },
          {
            id: 'chip-switch',
            label: 'Kenapa lewat saklar?',
            question: 'Kenapa kabel Fasa yang harus diputus saklar, bukan Netral?',
          },
        ]
  }

  if (firstCode.includes('NO_PE') || firstCode.includes('GROUND')) {
    return locale === 'en'
      ? [
          {
            id: 'chip-pe',
            label: 'Why Ground (PE)?',
            question: 'What is the function of the green-yellow Ground (PE) wire?',
          },
          {
            id: 'chip-wire-pe',
            label: 'How to wire PE?',
            question: 'Where should I connect the Ground (PE) wire?',
          },
        ]
      : [
          {
            id: 'chip-pe',
            label: 'Fungsi Arde (Ground)?',
            question: 'Apa fungsi kabel Arde / Ground warna hijau-kuning?',
          },
          {
            id: 'chip-wire-pe',
            label: 'Cara pasang Arde?',
            question: 'Ke mana saja kabel Arde (PE) harus disambungkan?',
          },
        ]
  }

  return locale === 'en'
    ? [
        {
          id: 'chip-mcb',
          label: 'Why did MCB trip?',
          question: 'Why does an MCB trip and how do I prevent it?',
        },
        {
          id: 'chip-ground',
          label: 'Role of Ground?',
          question: 'What is the purpose of Ground (PE)?',
        },
      ]
    : [
        {
          id: 'chip-mcb',
          label: 'Kenapa MCB trip?',
          question: 'Kenapa MCB bisa trip dan bagaimana mencegahnya?',
        },
        {
          id: 'chip-ground',
          label: 'Fungsi Arde?',
          question: 'Apa fungsi kabel Arde / Ground (PE)?',
        },
      ]
}
