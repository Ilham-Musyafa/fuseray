import type {
  BoardComponentDef,
  WireConnection,
  WireType,
} from '../types/circuit'

export interface GhostWireHint {
  fromComponentId: string
  fromPinId: string
  toComponentId: string
  toPinId: string
  wireType: WireType
  labelEn: string
  labelId: string
}

function hasWireBetween(
  wires: WireConnection[],
  aComp: string,
  aPin: string,
  bComp: string,
  bPin: string,
): boolean {
  return wires.some(
    (w) =>
      (w.fromComponentId === aComp &&
        w.fromPinId === aPin &&
        w.toComponentId === bComp &&
        w.toPinId === bPin) ||
      (w.fromComponentId === bComp &&
        w.fromPinId === bPin &&
        w.toComponentId === aComp &&
        w.toPinId === aPin),
  )
}

function pinIsConnected(wires: WireConnection[], compId: string, pinId: string): boolean {
  return wires.some(
    (w) =>
      (w.fromComponentId === compId && w.fromPinId === pinId) ||
      (w.toComponentId === compId && w.toPinId === pinId),
  )
}

function findPin(comp: BoardComponentDef, candidates: string[]): string | null {
  for (const id of candidates) {
    if (comp.pins.some((p) => p.id === id)) return id
  }
  return null
}

/**
 * Computes the next Socratic "Ghost Wire" visual hint for beginner custom scenarios
 * without auto-wiring anything — guiding learners one safe PUIL connection at a time.
 */
export function computeScenarioGhostWire(
  components: BoardComponentDef[],
  wires: WireConnection[],
): GhostWireHint | null {
  const supply = components.find((c) => c.kind === 'supply')
  if (!supply) return null

  const supplyL = findPin(supply, ['L1', 'L'])
  const supplyN = findPin(supply, ['N'])
  const supplyPE = findPin(supply, ['PE'])

  const mcbs = components.filter((c) => c.kind === 'mcb' || c.kind === 'elcb')
  const switches = components.filter(
    (c) => c.kind.startsWith('switch-') || c.kind.startsWith('sensor-'),
  )
  const lamps = components.filter((c) => c.kind === 'lamp' || c.kind.startsWith('lamp-'))
  const sockets = components.filter((c) => c.kind === 'socket')

  // 1. Supply Phase -> MCB IN
  if (supplyL) {
    for (const mcb of mcbs) {
      const mcbIn = findPin(mcb, ['IN', 'L_IN'])
      if (mcbIn && !pinIsConnected(wires, mcb.id, mcbIn)) {
        return {
          fromComponentId: supply.id,
          fromPinId: supplyL,
          toComponentId: mcb.id,
          toPinId: mcbIn,
          wireType: 'L1',
          labelEn: `Phase L1 → ${mcb.tag} IN`,
          labelId: `Fasa L1 → ${mcb.tag} IN`,
        }
      }
    }
  }

  // 2. MCB OUT -> Switch IN/COM
  const primaryMcb = mcbs[0]
  const mcbOut = primaryMcb ? findPin(primaryMcb, ['OUT', 'L_OUT']) : null
  if (primaryMcb && mcbOut) {
    for (const sw of switches) {
      const swIn = findPin(sw, ['COM', 'IN', 'L'])
      if (swIn && !pinIsConnected(wires, sw.id, swIn)) {
        return {
          fromComponentId: primaryMcb.id,
          fromPinId: mcbOut,
          toComponentId: sw.id,
          toPinId: swIn,
          wireType: 'L1',
          labelEn: `${primaryMcb.tag} OUT → ${sw.tag} IN`,
          labelId: `${primaryMcb.tag} OUT → ${sw.tag} IN`,
        }
      }
    }

    // 3. MCB OUT -> Socket L (sockets always get direct phase from MCB, not via light switch)
    const socketMcb = mcbs.length > 1 ? mcbs[1] : primaryMcb
    const socketMcbOut = findPin(socketMcb, ['OUT', 'L_OUT']) ?? mcbOut
    for (const sock of sockets) {
      const sockL = findPin(sock, ['L'])
      if (sockL && !pinIsConnected(wires, sock.id, sockL)) {
        return {
          fromComponentId: socketMcb.id,
          fromPinId: socketMcbOut,
          toComponentId: sock.id,
          toPinId: sockL,
          wireType: 'L1',
          labelEn: `${socketMcb.tag} OUT → ${sock.tag} L`,
          labelId: `${socketMcb.tag} OUT → ${sock.tag} L`,
        }
      }
    }
  }

  // 4. Switch OUT -> Unconnected Lamp L
  for (const lamp of lamps) {
    const lampL = findPin(lamp, ['L'])
    if (lampL && !pinIsConnected(wires, lamp.id, lampL)) {
      for (const sw of switches) {
        const swOut = findPin(sw, ['L1', 'OUT', 'L2', 'LOAD'])
        if (swOut && !hasWireBetween(wires, sw.id, swOut, lamp.id, lampL)) {
          return {
            fromComponentId: sw.id,
            fromPinId: swOut,
            toComponentId: lamp.id,
            toPinId: lampL,
            wireType: 'L1',
            labelEn: `${sw.tag} OUT → ${lamp.tag} L`,
            labelId: `${sw.tag} OUT → ${lamp.tag} L`,
          }
        }
      }
    }
  }

  // 5. Neutral N -> Lamps & Sockets
  if (supplyN) {
    for (const lamp of lamps) {
      const lampN = findPin(lamp, ['N'])
      if (lampN && !pinIsConnected(wires, lamp.id, lampN)) {
        return {
          fromComponentId: supply.id,
          fromPinId: supplyN,
          toComponentId: lamp.id,
          toPinId: lampN,
          wireType: 'N',
          labelEn: `Neutral N → ${lamp.tag} N`,
          labelId: `Netral N → ${lamp.tag} N`,
        }
      }
    }
    for (const sock of sockets) {
      const sockN = findPin(sock, ['N'])
      if (sockN && !pinIsConnected(wires, sock.id, sockN)) {
        return {
          fromComponentId: supply.id,
          fromPinId: supplyN,
          toComponentId: sock.id,
          toPinId: sockN,
          wireType: 'N',
          labelEn: `Neutral N → ${sock.tag} N`,
          labelId: `Netral N → ${sock.tag} N`,
        }
      }
    }
  }

  // 6. Protective Earth PE -> Sockets
  if (supplyPE) {
    for (const sock of sockets) {
      const sockPE = findPin(sock, ['PE'])
      if (sockPE && !pinIsConnected(wires, sock.id, sockPE)) {
        return {
          fromComponentId: supply.id,
          fromPinId: supplyPE,
          toComponentId: sock.id,
          toPinId: sockPE,
          wireType: 'PE',
          labelEn: `Ground PE → ${sock.tag} PE`,
          labelId: `Ground PE → ${sock.tag} PE`,
        }
      }
    }
  }

  return null
}
