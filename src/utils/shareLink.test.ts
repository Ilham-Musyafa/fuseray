import { describe, expect, it } from 'vitest'
import {
  SHARE_HASH_PREFIX,
  buildShareableCircuitUrl,
  decodeCircuitShareHash,
  encodeCircuitShareHash,
} from './shareLink'
import type { CircuitLoadoutJson } from '../types/circuit'

const VALID_IDS = new Set(['lighting-single', 'lighting-hotel', 'motor-dol'])

describe('shareLink circuit URL encoding', () => {
  it('round-trips a circuit loadout cleanly through URL-safe hash', () => {
    const loadout: CircuitLoadoutJson = {
      schemaVersion: 'fuseray-loadout/v1',
      exportedAt: '2026-12-27T18:00:00.000Z',
      exerciseId: 'lighting-single',
      mcbClosed: true,
      wires: [
        {
          fromComponentId: 'pln',
          fromPinId: 'L',
          toComponentId: 'mcb1',
          toPinId: 'IN',
          wireType: 'L1',
        },
        {
          fromComponentId: 'pln',
          fromPinId: 'N',
          toComponentId: 'lamp1',
          toPinId: 'N',
          wireType: 'N',
        },
      ],
      positionOverrides: { sw1: { x: 240, y: 260 } },
    }

    const hash = encodeCircuitShareHash(loadout)
    expect(hash.startsWith(SHARE_HASH_PREFIX)).toBe(true)
    expect(hash).not.toContain('+')
    expect(hash).not.toContain('/')

    const decoded = decodeCircuitShareHash(hash, VALID_IDS)
    expect(decoded).not.toBeNull()
    expect(decoded?.exerciseId).toBe('lighting-single')
    expect(decoded?.mcbClosed).toBe(true)
    expect(decoded?.wires).toHaveLength(2)
    expect(decoded?.positionOverrides?.sw1).toEqual({ x: 240, y: 260 })
  })

  it('builds a full URL replacing any previous hash', () => {
    const loadout: CircuitLoadoutJson = {
      schemaVersion: 'fuseray-loadout/v1',
      exportedAt: '2026-12-27T18:00:00.000Z',
      exerciseId: 'motor-dol',
      mcbClosed: false,
      wires: [],
    }
    const url = buildShareableCircuitUrl(loadout, 'https://fuseray.vercel.app/#old')
    expect(url.startsWith('https://fuseray.vercel.app/#circuit=')).toBe(true)
  })

  it('rejects malformed hashes or unknown exercise IDs safely', () => {
    expect(decodeCircuitShareHash('', VALID_IDS)).toBeNull()
    expect(decodeCircuitShareHash('#other=123', VALID_IDS)).toBeNull()
    expect(decodeCircuitShareHash('#circuit=not-valid-base64!!!', VALID_IDS)).toBeNull()

    const unknownHash = encodeCircuitShareHash({
      schemaVersion: 'fuseray-loadout/v1',
      exportedAt: '2026-12-27T18:00:00.000Z',
      exerciseId: 'lighting-single',
      mcbClosed: true,
      wires: [],
    })
    expect(decodeCircuitShareHash(unknownHash, new Set(['motor-dol']))).toBeNull()
  })
})
