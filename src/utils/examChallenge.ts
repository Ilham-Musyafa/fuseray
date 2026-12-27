import type { ExerciseId, Locale, PresetKind } from '../types/circuit'

export interface ExamBriefing {
  preset: Extract<PresetKind, 'short' | 'neutral-switch'>
  titleEn: string
  titleId: string
  hintEn: string
  hintId: string
}

/**
 * Deterministically picks a fault scenario for the Fault-Finding Exam Mode
 * so students practice diagnosing both short-circuits and safety/latch faults.
 */
export function pickExamFaultPreset(
  exerciseId: ExerciseId,
  attemptIndex: number,
): ExamBriefing {
  const isShort = attemptIndex % 2 === 1
  if (isShort) {
    return {
      preset: 'short',
      titleEn: 'Fault Case: Breaker Tripping Immediately',
      titleId: 'Kasus Gangguan: MCB Langsung Trip',
      hintEn:
        'A customer reports the MCB trips whenever switched ON. Inspect the wiring, remove the short-circuit bridge, and restore safe operation.',
      hintId:
        'Pelanggan melapor MCB langsung turun saat dinyalakan. Periksa kabel, lepas jalur korsleting, dan pulihkan rangkaian hingga aman 100%.',
    }
  }

  if (exerciseId === 'motor-fwd-rev') {
    return {
      preset: 'neutral-switch',
      titleEn: 'Fault Case: Missing 21–22 NC Interlock (400V Hazard)',
      titleId: 'Kasus Gangguan: Interlock 21–22 NC Belum Terpasang',
      hintEn:
        'KM1 and KM2 coils are wired without cross-interlock! Route KM1 coil through KM2 21–22 NC and KM2 coil through KM1 21–22 NC to prevent a 400V short.',
      hintId:
        'Koil KM1 & KM2 belum dipasang interlock silang! Lewatkan koil KM1 melalui KM2 21–22 NC dan koil KM2 melalui KM1 21–22 NC agar aman dari korsleting 400V.',
    }
  }

  if (exerciseId === 'motor-phb-3p') {
    return {
      preset: 'neutral-switch',
      titleEn: 'Fault Case: Severe 3-Phase Load Imbalance (All on Phase R)',
      titleId: 'Kasus Gangguan: Beban 3-Phase Menumpuk di Fasa R',
      hintEn:
        'All three 1-phase branch MCBs are connected to Phase R (T1) only! Re-route Q2 to Phase S (T2) and Q3 to Phase T (T3) to achieve 0% imbalance.',
      hintId:
        'Ketiga MCB cabang semua terpasang di Fasa R (T1)! Pindahkan masukan Q2 ke Fasa S (T2) dan Q3 ke Fasa T (T3) agar keseimbangan beban 0%.',
    }
  }

  if (exerciseId === 'motor-dol') {
    return {
      preset: 'neutral-switch',
      titleEn: 'Fault Case: Motor Stops When Start Released',
      titleId: 'Kasus Gangguan: Motor Mati Saat Start Dilepas',
      hintEn:
        'Diagnose why the magnetic contactor does not self-hold, wire auxiliary NO 13–14 properly, and verify 100/100 compliance.',
      hintId:
        'Diagnosis kenapa kontaktor magnet tidak mengunci, pasang kontak bantu NO 13–14 dengan benar, lalu uji hingga skor 100/100.',
    }
  }

  return {
    preset: 'neutral-switch',
    titleEn: 'Fault Case: Shock Hazard on Lamp Fixture',
    titleId: 'Kasus Gangguan: Bahaya Setrum di Fiting Lampu',
    hintEn:
      'Use Testpen or AVO Meter to find why the lamp stays live when switched OFF, then rewire Phase through the switch & ground any socket.',
    hintId:
      'Gunakan Testpen atau AVO Meter untuk mencari penyebab lampu tetap bertegangan saat OFF, lalu perbaiki jalur Fase lewat saklar & pasang ground PE.',
  }
}

export function formatExamTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function getExamBriefingText(
  briefing: ExamBriefing,
  locale: Locale,
): { title: string; hint: string } {
  return locale === 'en'
    ? { title: briefing.titleEn, hint: briefing.hintEn }
    : { title: briefing.titleId, hint: briefing.hintId }
}
