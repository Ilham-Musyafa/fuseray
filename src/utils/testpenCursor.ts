/**
 * Interactive Realistic 52×52 Neon Electrical Testpen Screwdriver Cursor.
 *
 * Modeled after real-world IEC/VDE translucent insulated voltage tester screwdrivers
 * (exposed flathead steel tip, black insulated shaft sleeve, flared finger guard,
 * crystal amber-yellow grip showing internal neon glow bulb, chrome pocket clip,
 * and rear metal touch-electrode cap) with precision hotspot at bottom-left (3, 49).
 */

const BUILTIN_TESTPEN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52">
  <defs>
    <linearGradient id="tp-crystal" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" stop-opacity="0.96"/>
      <stop offset="35%" stop-color="#F59E0B" stop-opacity="0.94"/>
      <stop offset="78%" stop-color="#EA580C" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#9A3412" stop-opacity="0.98"/>
    </linearGradient>
    <linearGradient id="tp-steel" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="48%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="tp-sleeve" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="50%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#020617"/>
    </linearGradient>
    <linearGradient id="tp-neon" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FB923C"/>
      <stop offset="50%" stop-color="#FEF9C3"/>
      <stop offset="100%" stop-color="#F97316"/>
    </linearGradient>
    <filter id="tp-shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1.1" flood-color="#0F172A" flood-opacity="0.34"/>
    </filter>
  </defs>
  <g filter="url(#tp-shadow)" transform="translate(3 49) rotate(-45)">
    <!-- Precision flathead exposed steel tip right at hotspot (0, 0) -> (3, 49) -->
    <polygon points="0,0 5.4,-1.8 5.4,1.8" fill="url(#tp-steel)" stroke="#0F172A" stroke-width="0.9" stroke-linejoin="round"/>
    <!-- Black VDE insulated protective shaft sleeve -->
    <rect x="5.1" y="-2.2" width="13.5" height="4.4" rx="1" fill="url(#tp-sleeve)" stroke="#020617" stroke-width="0.85"/>
    <line x1="6.4" y1="-1" x2="17.2" y2="-1" stroke="#64748B" stroke-opacity="0.55" stroke-width="0.7" stroke-linecap="round"/>

    <!-- Flared safety finger-guard collar -->
    <rect x="18.2" y="-5.2" width="3.8" height="10.4" rx="1.6" fill="#D97706" stroke="#78350F" stroke-width="0.9"/>

    <!-- Chrome pocket clip mounted along upper side of handle -->
    <path d="M 27.5,-5.8 L 46.8,-5.8 Q 48.8,-5.8 48.8,-4.1 L 48.8,-3.1 L 46.5,-3.1 L 46.5,-4.2 L 29,-4.2 Z" fill="url(#tp-steel)" stroke="#334155" stroke-width="0.75" stroke-linejoin="round"/>
    <circle cx="28.6" cy="-5" r="1.05" fill="#F8FAFC" stroke="#334155" stroke-width="0.55"/>

    <!-- Crystal-clear translucent amber/yellow insulated handle -->
    <rect x="21.6" y="-4.7" width="32.4" height="9.4" rx="2.8" fill="url(#tp-crystal)" stroke="#7C2D12" stroke-width="1"/>
    <!-- Top glossy glass reflection along handle -->
    <line x1="23.5" y1="-3.1" x2="51.8" y2="-3.1" stroke="#FEF9C3" stroke-opacity="0.72" stroke-width="1.15" stroke-linecap="round"/>

    <!-- Ergonomic grip flutes near front of handle -->
    <line x1="24.5" y1="-3.8" x2="24.5" y2="3.8" stroke="#9A3412" stroke-opacity="0.5" stroke-width="0.9"/>
    <line x1="27.4" y1="-3.8" x2="27.4" y2="3.8" stroke="#9A3412" stroke-opacity="0.5" stroke-width="0.9"/>
    <line x1="30.3" y1="-3.8" x2="30.3" y2="3.8" stroke="#9A3412" stroke-opacity="0.5" stroke-width="0.9"/>

    <!-- Internal visible neon voltage indicator tube + resistor -->
    <rect x="33.2" y="-2.2" width="12.6" height="4.4" rx="2" fill="url(#tp-neon)" stroke="#FDE047" stroke-width="0.85"/>
    <line x1="35.6" y1="0" x2="43.4" y2="0" stroke="#FFFFFF" stroke-width="1.35" stroke-linecap="round"/>

    <!-- Rear chrome touch-electrode contact cap -->
    <rect x="53.6" y="-3.8" width="5.2" height="7.6" rx="1.8" fill="url(#tp-steel)" stroke="#334155" stroke-width="0.9"/>
    <line x1="55.3" y1="-2.4" x2="55.3" y2="2.4" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="0.85" stroke-linecap="round"/>
  </g>
</svg>`

const BUILTIN_TESTPEN_DATA_URI = `data:image/svg+xml,${encodeURIComponent(BUILTIN_TESTPEN_SVG)}`

export function getTestpenCursorUrl(): string {
  return BUILTIN_TESTPEN_DATA_URI
}

export function getTestpenCursorCss(): string {
  return `url("${getTestpenCursorUrl()}") 3 49, crosshair`
}
