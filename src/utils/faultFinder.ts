import type { WireConnection } from '../types/circuit'

export interface FaultMission {
  id: 'broken-neutral' | 'missing-ground' | 'switched-neutral'
  titleEn: string
  titleId: string
  symptomEn: string
  symptomId: string
  hintEn: string
  hintId: string
}

const MISSIONS: FaultMission[] = [
  {
    id: 'broken-neutral',
    titleEn: 'Open Neutral Fault',
    titleId: 'Kabel Netral Putus',
    symptomEn: 'The lamp stays dark even when the switch is ON. Probe with Tespen/AVO!',
    symptomId: 'Lampu tetap mati padahal saklar sudah ON. Cek jalur pakai Tespen/AVO!',
    hintEn: 'Check if the blue Neutral (N) wire reaches the lamp terminal.',
    hintId: 'Periksa apakah kabel Netral (biru) tersambung penuh ke pin N lampu.',
  },
  {
    id: 'missing-ground',
    titleEn: 'Missing Earth Protection',
    titleId: 'Jalur Arde (Ground) Lepas',
    symptomEn: 'Everything lights up, but the panel fails safety inspection!',
    symptomId: 'Lampu bisa menyala, tetapi rangkaian gagal inspeksi keselamatan!',
    hintEn: 'Reconnect the green-yellow PE wire between PLN/MCB and the socket PE pin.',
    hintId: 'Sambungkan kembali kabel Arde (hijau-kuning) ke terminal PE stop kontak.',
  },
  {
    id: 'switched-neutral',
    titleEn: 'Unsafe Neutral Switching',
    titleId: 'Saklar Memutus Netral (Bahaya)',
    symptomEn: 'The socket or lamp holder stays energized dangerously when switched OFF.',
    symptomId: 'Dudukan lampu tetap menyetrum saat saklar OFF! Cek urutan kabel.',
    hintEn: 'Make sure the switch interrupts the red Phase (L) wire, never the blue Neutral.',
    hintId: 'Pastikan saklar memutus kabel Fasa (merah), bukan kabel Netral (biru).',
  },
]

export function createFaultFinderScenario(
  correctWires: Omit<WireConnection, 'id'>[],
  seed = Date.now(),
): { mission: FaultMission; wires: Omit<WireConnection, 'id'>[] } {
  const idx = Math.abs(seed) % MISSIONS.length
  const candidate = MISSIONS[idx]

  if (candidate.id === 'missing-ground') {
    const peRemoved = correctWires.filter((w) => w.wireType !== 'PE')
    if (peRemoved.length < correctWires.length) {
      return { mission: candidate, wires: peRemoved }
    }
  }

  if (candidate.id === 'broken-neutral') {
    const neutralIdx = correctWires.findIndex(
      (w) => w.wireType === 'N' && w.toComponentId.includes('lamp'),
    )
    const fallbackIdx =
      neutralIdx >= 0 ? neutralIdx : correctWires.findIndex((w) => w.wireType === 'N')
    if (fallbackIdx >= 0) {
      return {
        mission: MISSIONS[0],
        wires: correctWires.filter((_, i) => i !== fallbackIdx),
      }
    }
  }

  // Fallback: remove last non-supply wire for safe diagnosis
  if (correctWires.length > 2) {
    return {
      mission: MISSIONS[0],
      wires: correctWires.slice(0, -1),
    }
  }

  return { mission: MISSIONS[0], wires: correctWires }
}
