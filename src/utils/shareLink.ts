import type { CircuitLoadoutJson, ExerciseId } from '../types/circuit'

export const SHARE_HASH_PREFIX = '#circuit='

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export interface CompactSharePayload {
  v: 1
  e: ExerciseId
  m: boolean
  w: CircuitLoadoutJson['wires']
  p?: CircuitLoadoutJson['positionOverrides']
  c?: CircuitLoadoutJson['customComponents']
}

/**
 * Encodes a CircuitLoadoutJson into a URL-safe hash string (`#circuit=...`).
 */
export function encodeCircuitShareHash(loadout: CircuitLoadoutJson): string {
  const compact: CompactSharePayload = {
    v: 1,
    e: loadout.exerciseId,
    m: loadout.mcbClosed,
    w: loadout.wires,
    ...(loadout.positionOverrides && Object.keys(loadout.positionOverrides).length > 0
      ? { p: loadout.positionOverrides }
      : {}),
    ...(loadout.customComponents && loadout.customComponents.length > 0
      ? { c: loadout.customComponents }
      : {}),
  }
  const json = JSON.stringify(compact)
  const bytes = new TextEncoder().encode(json)
  return `${SHARE_HASH_PREFIX}${toBase64Url(bytes)}`
}

/**
 * Decodes a `#circuit=...` hash back into a validated CircuitLoadoutJson,
 * or returns null if the hash is absent or malformed.
 */
export function decodeCircuitShareHash(
  hash: string,
  validExerciseIds: ReadonlySet<string>,
): CircuitLoadoutJson | null {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) return null
  const token = hash.slice(SHARE_HASH_PREFIX.length).trim()
  if (!token) return null

  try {
    const bytes = fromBase64Url(token)
    const json = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(json) as Partial<CompactSharePayload>
    if (
      parsed.v !== 1 ||
      typeof parsed.e !== 'string' ||
      !validExerciseIds.has(parsed.e) ||
      !Array.isArray(parsed.w)
    ) {
      return null
    }

    return {
      schemaVersion: 'fuseray-loadout/v1',
      exportedAt: new Date().toISOString(),
      exerciseId: parsed.e as ExerciseId,
      mcbClosed: Boolean(parsed.m),
      wires: parsed.w,
      ...(parsed.p && typeof parsed.p === 'object' ? { positionOverrides: parsed.p } : {}),
      ...(Array.isArray(parsed.c) ? { customComponents: parsed.c } : {}),
    }
  } catch {
    return null
  }
}

export function buildShareableCircuitUrl(
  loadout: CircuitLoadoutJson,
  originAndPath: string,
): string {
  const cleanBase = originAndPath.split('#')[0]
  return `${cleanBase}${encodeCircuitShareHash(loadout)}`
}
