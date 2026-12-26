/**
 * Interactive Neon Electrical Testpen Screwdriver Cursor (Task 8).
 *
 * Auto-discovers an optional custom Colab-generated cursor asset at:
 *   src/assets/cursors/testpen-cursor.{png,webp}
 * and falls back immediately to a crisp built-in 32x32 SVG data-URI
 * Neon Testpen Screwdriver with its precision flathead tip aligned
 * to the bottom-left hotspot (2, 30).
 */

const CUSTOM_TESTPEN_CURSORS = import.meta.glob<string>(
  '../assets/cursors/testpen-cursor.{png,webp}',
  { eager: true, import: 'default', query: '?inline' },
)

const CUSTOM_CURSOR_URL: string | undefined =
  Object.values(CUSTOM_TESTPEN_CURSORS)[0]

const BUILTIN_TESTPEN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="tp-handle" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F97316" stop-opacity="0.92"/>
      <stop offset="45%" stop-color="#DC2626" stop-opacity="0.94"/>
      <stop offset="100%" stop-color="#991B1B" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="tp-steel" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="55%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#64748B"/>
    </linearGradient>
    <linearGradient id="tp-neon" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FB923C"/>
      <stop offset="50%" stop-color="#FEF08A"/>
      <stop offset="100%" stop-color="#F97316"/>
    </linearGradient>
  </defs>
  <g transform="translate(2 30) rotate(-45)">
    <!-- Precision flathead metal tip at hotspot (0, 0) -> (2, 30) -->
    <polygon points="0,0 3.2,-1.25 3.2,1.25" fill="url(#tp-steel)" stroke="#0F172A" stroke-width="0.65" stroke-linejoin="round"/>
    <!-- Exposed metal blade + transparent insulated shaft sleeve -->
    <rect x="2.9" y="-1.15" width="7.2" height="2.3" rx="0.4" fill="url(#tp-steel)" stroke="#1E293B" stroke-width="0.65"/>
    <rect x="5.6" y="-1.5" width="4.8" height="3" rx="0.6" fill="#0F172A" fill-opacity="0.22" stroke="#334155" stroke-width="0.5"/>
    <!-- Insulated finger-guard collar -->
    <rect x="10" y="-2.7" width="3.4" height="5.4" rx="1.1" fill="#1E293B" stroke="#0F172A" stroke-width="0.7"/>
    <!-- Chrome pocket clip along upper edge -->
    <rect x="18.2" y="-4.55" width="12.4" height="1.35" rx="0.65" fill="url(#tp-steel)" stroke="#334155" stroke-width="0.55"/>
    <circle cx="19.1" cy="-3.88" r="0.65" fill="#F8FAFC" stroke="#334155" stroke-width="0.4"/>
    <!-- Translucent red/amber ribbed insulated handle -->
    <rect x="13.2" y="-3.3" width="20.2" height="6.6" rx="2" fill="url(#tp-handle)" stroke="#7F1D1D" stroke-width="0.8"/>
    <!-- Top specular highlight along handle -->
    <line x1="14.6" y1="-2.2" x2="31.8" y2="-2.2" stroke="#FDE68A" stroke-opacity="0.55" stroke-width="0.7" stroke-linecap="round"/>
    <!-- Ribbed grip grooves -->
    <line x1="15.8" y1="-2.6" x2="15.8" y2="2.6" stroke="#7F1D1D" stroke-opacity="0.6" stroke-width="0.75"/>
    <line x1="18.1" y1="-2.6" x2="18.1" y2="2.6" stroke="#7F1D1D" stroke-opacity="0.6" stroke-width="0.75"/>
    <line x1="20.4" y1="-2.6" x2="20.4" y2="2.6" stroke="#7F1D1D" stroke-opacity="0.6" stroke-width="0.75"/>
    <!-- Glowing neon voltage-indicator window -->
    <rect x="22.4" y="-1.5" width="7.4" height="3" rx="1.3" fill="url(#tp-neon)" stroke="#FDE047" stroke-width="0.65"/>
    <line x1="23.9" y1="0" x2="28.3" y2="0" stroke="#FFFFFF" stroke-width="0.9" stroke-linecap="round"/>
    <!-- Chrome touch-electrode cap at rear end -->
    <rect x="33.2" y="-2.55" width="3.3" height="5.1" rx="1.2" fill="url(#tp-steel)" stroke="#334155" stroke-width="0.65"/>
  </g>
</svg>`

const BUILTIN_TESTPEN_DATA_URI = `data:image/svg+xml,${encodeURIComponent(BUILTIN_TESTPEN_SVG)}`

export function getTestpenCursorUrl(): string {
  return CUSTOM_CURSOR_URL ?? BUILTIN_TESTPEN_DATA_URI
}

export function getTestpenCursorCss(): string {
  return `url("${getTestpenCursorUrl()}") 2 30, crosshair`
}
