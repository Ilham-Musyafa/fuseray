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
    symptomEn: 'The lamp stays dark even when the switch is ON. Probe with Testpen/AVO!',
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
    hintEn: 'Reconnect the green-yellow PE wire between mains/MCB and the socket PE pin.',
    hintId: 'Sambungkan kembali kabel Arde (hijau-kuning) ke terminal PE stop kontak.',
  },
  {
    id: 'switched-neutral',
    titleEn: 'Unsafe Neutral Switching',
    titleId: 'Saklar Memutus Netral (Bahaya)',
    symptomEn: 'The lamp holder stays dangerously live when switched OFF! Check Phase vs Neutral.',
    symptomId: 'Dudukan lampu tetap menyetrum saat saklar OFF! Cek urutan kabel Fasa & Netral.',
    hintEn: 'Make sure the switch interrupts the red Phase (L) wire, never the blue Neutral.',
    hintId: 'Pastikan saklar memutus kabel Fasa (merah), bukan kabel Netral (biru).',
  },
]

function isSwitchComponentId(id: string): boolean {
  return id.startsWith('sw') || id.includes('switch')
}

function isLampComponentId(id: string): boolean {
  return id.includes('lamp') || id.includes('fan') || id.includes('bell')
}

export function createFaultFinderScenario(
  correctWires: Omit<WireConnection, 'id'>[],
  seed = Date.now(),
): { mission: FaultMission; wires: Omit<WireConnection, 'id'>[] } {
  const idx = Math.abs(seed) % MISSIONS.length
  const candidate = MISSIONS[idx]

  // 1. Missing Ground (PE)
  if (candidate.id === 'missing-ground') {
    const peRemoved = correctWires.filter((w) => w.wireType !== 'PE')
    if (peRemoved.length < correctWires.length) {
      return { mission: MISSIONS[1], wires: peRemoved }
    }
  }

  // 2. Switched Neutral (dangerously route Neutral through the switch & Phase straight to lamp)
  if (candidate.id === 'switched-neutral') {
    const mcbToSwIdx = correctWires.findIndex(
      (w) =>
        w.wireType === 'L1' &&
        ((w.fromComponentId.includes('mcb') && isSwitchComponentId(w.toComponentId)) ||
          (w.toComponentId.includes('mcb') && isSwitchComponentId(w.fromComponentId))),
    )
    const swToLampIdx = correctWires.findIndex(
      (w) =>
        w.wireType === 'L1' &&
        ((isSwitchComponentId(w.fromComponentId) && isLampComponentId(w.toComponentId)) ||
          (isSwitchComponentId(w.toComponentId) && isLampComponentId(w.fromComponentId))),
    )
    const supplyToLampNIdx = correctWires.findIndex(
      (w) =>
        w.wireType === 'N' &&
        (isLampComponentId(w.toComponentId) || isLampComponentId(w.fromComponentId)),
    )

    if (mcbToSwIdx >= 0 && swToLampIdx >= 0 && supplyToLampNIdx >= 0) {
      const mcbToSw = correctWires[mcbToSwIdx]
      const swToLamp = correctWires[swToLampIdx]
      const supplyToLampN = correctWires[supplyToLampNIdx]

      const swId = isSwitchComponentId(mcbToSw.toComponentId)
        ? mcbToSw.toComponentId
        : mcbToSw.fromComponentId
      const swInPin = isSwitchComponentId(mcbToSw.toComponentId)
        ? mcbToSw.toPinId
        : mcbToSw.fromPinId
      const swOutPin = isSwitchComponentId(swToLamp.fromComponentId)
        ? swToLamp.fromPinId
        : swToLamp.toPinId

      const mcbId = mcbToSw.fromComponentId === swId ? mcbToSw.toComponentId : mcbToSw.fromComponentId
      const mcbPin = mcbToSw.fromComponentId === swId ? mcbToSw.toPinId : mcbToSw.fromPinId

      const lampId = isLampComponentId(swToLamp.toComponentId)
        ? swToLamp.toComponentId
        : swToLamp.fromComponentId
      const lampLPin = isLampComponentId(swToLamp.toComponentId)
        ? swToLamp.toPinId
        : swToLamp.fromPinId
      const lampNPin = isLampComponentId(supplyToLampN.toComponentId)
        ? supplyToLampN.toPinId
        : supplyToLampN.fromPinId

      const nSrcId =
        supplyToLampN.fromComponentId === lampId
          ? supplyToLampN.toComponentId
          : supplyToLampN.fromComponentId
      const nSrcPin =
        supplyToLampN.fromComponentId === lampId
          ? supplyToLampN.toPinId
          : supplyToLampN.fromPinId

      const mutated = correctWires.filter(
        (_, i) => i !== mcbToSwIdx && i !== swToLampIdx && i !== supplyToLampNIdx,
      )
      mutated.push(
        // Phase straight from MCB to Lamp L (bypassing switch -> permanently live!)
        {
          fromComponentId: mcbId,
          fromPinId: mcbPin,
          toComponentId: lampId,
          toPinId: lampLPin,
          wireType: 'L1',
        },
        // Neutral wrongly routed through switch IN -> OUT -> Lamp N
        {
          fromComponentId: nSrcId,
          fromPinId: nSrcPin,
          toComponentId: swId,
          toPinId: swInPin,
          wireType: 'N',
        },
        {
          fromComponentId: swId,
          fromPinId: swOutPin,
          toComponentId: lampId,
          toPinId: lampNPin,
          wireType: 'N',
        },
      )
      return { mission: MISSIONS[2], wires: mutated }
    }
  }

  // 3. Open Neutral (cut specifically a lamp/load Neutral wire, never PE!)
  const lampNeutralIdx = correctWires.findIndex(
    (w) =>
      w.wireType === 'N' &&
      (isLampComponentId(w.toComponentId) || isLampComponentId(w.fromComponentId)),
  )
  const anyNeutralIdx =
    lampNeutralIdx >= 0
      ? lampNeutralIdx
      : correctWires.findIndex((w) => w.wireType === 'N')

  if (anyNeutralIdx >= 0) {
    return {
      mission: MISSIONS[0],
      wires: correctWires.filter((_, i) => i !== anyNeutralIdx),
    }
  }

  // Final safe fallback: remove first non-PE wire (never mislabel a missing PE as Open Neutral)
  const nonPeIdx = correctWires.findIndex((w) => w.wireType !== 'PE')
  if (nonPeIdx >= 0) {
    return {
      mission: MISSIONS[0],
      wires: correctWires.filter((_, i) => i !== nonPeIdx),
    }
  }

  return { mission: MISSIONS[0], wires: correctWires }
}
