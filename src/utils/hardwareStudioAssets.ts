import type { ComponentKind } from '../types/circuit'

/**
 * Shared Vite glob auto-discovery for all SDXL 3D Studio hardware WebP renders
 * stored in src/assets/hardware/<ComponentKind>.webp.
 */
const STUDIO_ASSET_MODULES = import.meta.glob<string>(
  '../assets/hardware/*.{webp,png,jpg,jpeg}',
  { eager: true, import: 'default' },
)

export const HARDWARE_STUDIO_PREVIEWS: Record<string, string> = Object.fromEntries(
  Object.entries(STUDIO_ASSET_MODULES).map(([path, url]) => {
    const file = path.split('/').pop() ?? ''
    const stem = file.replace(/\.(webp|png|jpe?g)$/i, '')
    return [stem, url]
  }),
)

export function getHardwareStudioPreview(kind: ComponentKind): string | undefined {
  return HARDWARE_STUDIO_PREVIEWS[kind]
}
