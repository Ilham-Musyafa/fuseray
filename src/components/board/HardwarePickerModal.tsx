import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, Plus, RotateCcw, Search, X } from 'lucide-react'
import {
  CATALOG_CATEGORIES,
  LIGHTING_HARDWARE_CATALOG,
  type CatalogCategoryId,
  type HardwareCatalogItem,
} from '../../data/lightingCatalog'
import type { ComponentKind, Locale, PinDef } from '../../types/circuit'

const STUDIO_ASSET_MODULES = import.meta.glob<string>(
  '../../assets/hardware/*.{webp,png,jpg,jpeg}',
  { eager: true, import: 'default' },
)

const STUDIO_PREVIEW_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(STUDIO_ASSET_MODULES).map(([path, url]) => {
    const file = path.split('/').pop() ?? ''
    const stem = file.replace(/\.(webp|png|jpe?g)$/i, '')
    return [stem, url]
  }),
)

function getPinRoleClass(role: PinDef['role']): string {
  if (role === 'neutral') return 'hw-pin-chip hw-pin-neutral'
  if (role === 'earth') return 'hw-pin-chip hw-pin-earth'
  if (role === 'switched' || role === 'traveler') return 'hw-pin-chip hw-pin-switched'
  return 'hw-pin-chip hw-pin-phase'
}

interface HardwarePickerModalProps {
  open: boolean
  mode: 'add' | 'swap'
  swapTargetLabel?: string
  locale: Locale
  isPanel3P?: boolean
  onSelect: (catalogId: string, watts?: number) => void
  onClose: () => void
}

function MiniHardwarePreview({ kind }: { kind: ComponentKind }) {
  return (
    <svg
      viewBox="0 0 96 68"
      className="hw-preview-svg"
      aria-hidden="true"
    >
      {/* A. MECHANICAL SWITCHES (Schneider / Panasonic / Broco style) */}
      {kind === 'switch-single' && (
        <>
          <rect x="22" y="6" width="52" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="26" y="10" width="44" height="48" rx="4" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
          {/* 1-gang beveled rocker */}
          <rect x="33" y="14" width="30" height="40" rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <line x1="33" y1="34" x2="63" y2="34" stroke="#E2E8F0" strokeWidth="1.5" />
          <rect x="44" y="45" width="8" height="2.4" rx="1.2" fill="#16A34A" />
        </>
      )}
      {kind === 'switch-series' && (
        <>
          <rect x="18" y="6" width="60" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="23" y="12" width="23" height="44" rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <rect x="50" y="12" width="23" height="44" rx="3" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.3" />
          <rect x="31" y="46" width="7" height="2.4" rx="1.2" fill="#16A34A" />
          <rect x="58" y="18" width="7" height="2.4" rx="1.2" fill="#94A3B8" />
        </>
      )}
      {kind === 'switch-triple' && (
        <>
          <rect x="12" y="6" width="72" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          {[17, 39, 61].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="12" width="18" height="44" rx="2.8" fill={idx === 0 ? '#FFFFFF' : '#F1F5F9'} stroke="#64748B" strokeWidth="1.2" />
              <rect x={x + 5.5} y={idx === 0 ? 46 : 18} width="7" height="2.2" rx="1" fill={idx === 0 ? '#16A34A' : '#94A3B8'} />
            </g>
          ))}
        </>
      )}
      {kind === 'switch-hotel' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="30" y="12" width="36" height="44" rx="3.5" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.4" />
          {/* Two-way embossed arrow symbol on rocker */}
          <path d="M 41 28 L 55 28 M 51 24 L 55 28 L 51 32" fill="none" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 55 40 L 41 40 M 45 36 L 41 40 L 45 44" fill="none" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'switch-cross' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="29" y="12" width="38" height="44" rx="3.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
          {/* Intermediate X-crossing symbol */}
          <line x1="38" y1="24" x2="58" y2="44" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="38" y1="44" x2="58" y2="24" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="38" cy="24" r="2" fill="#92400E" />
          <circle cx="58" cy="24" r="2" fill="#92400E" />
          <circle cx="38" cy="44" r="2" fill="#92400E" />
          <circle cx="58" cy="44" r="2" fill="#92400E" />
        </>
      )}
      {kind === 'switch-dpst' && (
        <>
          {/* Real 20A Water Heater / AC Double-Pole Switch with red rocker + neon indicator */}
          <rect x="18" y="6" width="60" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="30" y="12" width="36" height="10" rx="2.5" fill="#FEF2F2" stroke="#EF4444" strokeWidth="1" />
          <rect x="35" y="15.5" width="26" height="3" rx="1.5" fill="#EF4444" />
          <rect x="30" y="27" width="36" height="28" rx="3.5" fill="#DC2626" stroke="#991B1B" strokeWidth="1.4" />
          <text x="48" y="44" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">20A DP</text>
        </>
      )}
      {kind === 'switch-pullcord' && (
        <>
          {/* Real Ceiling Pull-Cord Rose + beaded cord + acorn grip */}
          <ellipse cx="48" cy="18" rx="22" ry="11" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <ellipse cx="48" cy="18" rx="11" ry="5.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <line x1="48" y1="24" x2="48" y2="49" stroke="#64748B" strokeWidth="2" strokeDasharray="2.5 2.5" />
          <path d="M 43 49 Q 48 46 53 49 L 51 61 Q 48 64 45 61 Z" fill="#FFFFFF" stroke="#475569" strokeWidth="1.4" />
        </>
      )}
      {kind === 'switch-bell' && (
        <>
          {/* Real Bell Push Switch with vector bell outline embossed on white rocker */}
          <rect x="22" y="6" width="52" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="31" y="13" width="34" height="42" rx="4" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.4" />
          <path d="M 48 23 C 43 23 40 27 40 32 L 40 37 L 37 40 L 59 40 L 56 37 L 56 32 C 56 27 53 23 48 23 Z" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="48" cy="43" r="2.2" fill="#B45309" />
        </>
      )}
      {kind === 'switch-combo' && (
        <>
          {/* Real Indonesian Broco/Schneider Switch + Schuko Socket Combo Frame */}
          <rect x="8" y="10" width="80" height="48" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="15" y="17" width="22" height="34" rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <rect x="22" y="42" width="8" height="2.2" rx="1" fill="#16A34A" />
          <circle cx="64" cy="34" r="16" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
          <circle cx="58" cy="34" r="3" fill="#0F172A" />
          <circle cx="70" cy="34" r="3" fill="#0F172A" />
          <rect x="62.5" y="19" width="3" height="4.5" rx="1" fill="#D97706" />
          <rect x="62.5" y="44.5" width="3" height="4.5" rx="1" fill="#D97706" />
        </>
      )}

      {/* B. SMART, SENSOR & AUTOMATION SWITCHES (Realistic Industrial Models) */}
      {kind === 'switch-dimmer' && (
        <>
          {/* Real Rotary Dimmer Wall Plate with graduated brightness arc + ribbed knob */}
          <rect x="20" y="6" width="56" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <path d="M 32 45 A 19 19 0 1 1 64 45" fill="none" stroke="#CBD5E1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 32 45 A 19 19 0 0 1 56 17" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="48" cy="35" r="13.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.6" />
          <circle cx="48" cy="35" r="9.5" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="48" y1="35" x2="55" y2="27" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {kind === 'ldr' && (
        <>
          {/* Real Photocell Sensor (AS-10 / Selcon style) translucent hood + CdS zigzag cell + bracket */}
          <rect x="33" y="48" width="30" height="12" rx="2" fill="#475569" />
          <rect x="30" y="12" width="36" height="38" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
          <rect x="36" y="18" width="24" height="16" rx="4" fill="#0F172A" />
          {/* CdS photoresistor serpentine trace */}
          <path d="M 40 23 L 56 23 L 40 26 L 56 26 L 40 29 L 56 29" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="40" y1="50" x2="40" y2="63" stroke="#92400E" strokeWidth="2.2" />
          <line x1="48" y1="50" x2="48" y2="63" stroke="#0284C7" strokeWidth="2.2" />
          <line x1="56" y1="50" x2="56" y2="63" stroke="#DC2626" strokeWidth="2.2" />
        </>
      )}
      {kind === 'switch-pir' && (
        <>
          {/* Real PIR Motion Sensor with faceted white Fresnel dome + TIME/LUX dials */}
          <rect x="18" y="6" width="60" height="56" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="48" cy="30" r="18" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
          {/* Faceted Fresnel lens rings & segments */}
          <circle cx="48" cy="30" r="12" fill="none" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="48" cy="30" r="6" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <line x1="30" y1="30" x2="66" y2="30" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="48" y1="12" x2="48" y2="48" stroke="#CBD5E1" strokeWidth="1" />
          {/* Mini LUX & TIME trim pots */}
          <circle cx="34" cy="54" r="3.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <circle cx="62" cy="54" r="3.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <circle cx="48" cy="54" r="2.2" fill="#22C55E" />
        </>
      )}
      {kind === 'switch-timer' && (
        <>
          {/* Real DIN-Rail Digital Time Switch (THC15A / Theben style) with LCD 06:00 + 4 buttons */}
          <rect x="24" y="4" width="48" height="60" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <rect x="30" y="10" width="36" height="20" rx="3" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.3" />
          <text x="48" y="24" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill="#14532D">06:00</text>
          {/* Programming micro-buttons */}
          {[34, 43, 52, 61].map((cx) => (
            <circle key={cx} cx={cx} cy="39" r="2.8" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          ))}
          <rect x="35" y="48" width="26" height="9" rx="2.5" fill="#1E293B" />
          <circle cx="41" cy="52.5" r="2" fill="#22C55E" />
          <text x="53" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#F8FAFC">AUTO</text>
        </>
      )}
      {kind === 'timer-h3cr' && (
        <>
          {/* Real Omron H3CR-A8 8-Pin Analog Time Relay on black PF083A socket */}
          <rect x="14" y="10" width="14" height="48" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
          <rect x="24" y="6" width="56" height="56" rx="5" fill="#F5F1E6" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="56" cy="36" r="19" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2.4" />
          <line x1="56" y1="36" x2="50" y2="21" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="56" cy="36" r="6.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="29" y="12" width="8" height="3.2" rx="1.5" fill="#22C55E" />
          <rect x="29" y="19" width="8" height="3.2" rx="1.5" fill="#F97316" />
          <text x="37" y="57" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#475569">H3CR</text>
        </>
      )}
      {kind === 'switch-touch' && (
        <>
          {/* Real Tempered Glass Capacitive Touch Wall Switch */}
          <rect x="20" y="6" width="56" height="56" rx="8" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <path d="M 22 14 L 54 6 L 74 6 L 22 36 Z" fill="rgba(255,255,255,0.06)" />
          <circle cx="48" cy="34" r="13" fill="rgba(56,189,248,0.14)" stroke="#38BDF8" strokeWidth="2" />
          <path d="M 48 27 L 48 33" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <path d="M 43.5 30 A 6 6 0 1 0 52.5 30" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {kind === 'switch-remote' && (
        <>
          {/* Real RF 433MHz Ceiling Receiver Box + Slim Handheld Remote */}
          <rect x="10" y="16" width="44" height="36" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <rect x="16" y="24" width="32" height="10" rx="2" fill="#E2E8F0" />
          <text x="32" y="31.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#334155">RF RX</text>
          <circle cx="20" cy="43" r="2.2" fill="#22C55E" />
          {/* Handheld Remote */}
          <rect x="61" y="10" width="24" height="48" rx="5" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
          <circle cx="73" cy="21" r="4" fill="#16A34A" />
          <circle cx="73" cy="33" r="4" fill="#DC2626" />
          <rect x="67" y="43" width="12" height="6" rx="2" fill="#475569" />
        </>
      )}
      {kind === 'switch-smart' && (
        <>
          {/* Real Sonoff / Tuya Inline Smart Wi-Fi Relay Module */}
          <rect x="14" y="12" width="68" height="44" rx="9" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
          {/* Terminal covers on ends */}
          <rect x="14" y="18" width="9" height="32" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <rect x="73" y="18" width="9" height="32" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          {/* Wi-Fi arcs + pairing button */}
          <path d="M 38 30 A 14 14 0 0 1 58 30" fill="none" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 42 35 A 8.5 8.5 0 0 1 54 35" fill="none" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="48" cy="40" r="2.2" fill="#2563EB" />
          <circle cx="62" cy="44" r="3" fill="#22C55E" />
        </>
      )}
      {kind === 'switch-keycard' && (
        <>
          {/* Real Hotel Keycard Power Switch with angled RFID card inserted */}
          <rect x="20" y="16" width="56" height="46" rx="6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          {/* Inserted Hotel Keycard */}
          <rect x="32" y="4" width="32" height="28" rx="3" fill="#2563EB" stroke="#1D4ED8" strokeWidth="1.3" />
          <rect x="36" y="10" width="10" height="7" rx="1.5" fill="#FACC15" />
          {/* Card slot lip + glowing indicator */}
          <rect x="27" y="28" width="42" height="6" rx="2" fill="#1E293B" />
          <rect x="36" y="45" width="24" height="3" rx="1.5" fill="#22C55E" />
        </>
      )}

      {/* C. PROTECTION & JUNCTION */}
      {kind === 'mcb' && (
        <>
          <rect x="28" y="5" width="40" height="58" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <rect x="34" y="16" width="28" height="9" rx="2.5" fill="#16A34A" />
          <rect x="35" y="31" width="26" height="12" rx="3" fill="#0F172A" />
          <rect x="39" y="34.5" width="18" height="5" rx="2" fill="#FACC15" />
          <text x="48" y="56" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">C10</text>
        </>
      )}
      {kind === 'elcb' && (
        <>
          <rect x="20" y="5" width="56" height="58" rx="5" fill="#F8FAFC" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="26" y="15" width="44" height="10" rx="2.5" fill="#16A34A" />
          <rect x="28" y="32" width="40" height="16" rx="4" fill="#2563EB" />
          <text x="48" y="43" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">T · 30mA</text>
        </>
      )}
      {kind === 'pe-bus' && (
        <>
          {/* Real DIN-Rail Brass PE Grounding Earth Busbar */}
          <rect x="8" y="18" width="80" height="32" rx="6" fill="#16A34A" stroke="#15803D" strokeWidth="1.5" />
          <rect x="14" y="23" width="68" height="22" rx="3" fill="#EAB308" stroke="#A16207" strokeWidth="1.2" />
          {[24, 40, 56, 72].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="34" r="5" fill="#FEF08A" stroke="#854D0E" strokeWidth="1.2" />
              <line x1={cx - 2.5} y1="34" x2={cx + 2.5} y2="34" stroke="#713F12" strokeWidth="1.2" />
            </g>
          ))}
        </>
      )}
      {kind === 'junction-box' && (
        <>
          {/* Real IP55 T-Dos Junction Box with 4 conduit entries */}
          <rect x="43" y="4" width="10" height="8" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <rect x="43" y="56" width="10" height="8" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <rect x="10" y="29" width="8" height="10" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <rect x="78" y="29" width="8" height="10" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <rect x="18" y="12" width="60" height="44" rx="8" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.6" />
          <line x1="26" y1="24" x2="70" y2="24" stroke="#D97706" strokeWidth="2.4" strokeDasharray="4 3" />
          <line x1="26" y1="44" x2="70" y2="44" stroke="#0284C7" strokeWidth="2.4" strokeDasharray="4 3" />
          <text x="48" y="37" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">T-DOS</text>
        </>
      )}

      {/* D. LOADS & SOCKETS */}
      {kind === 'lamp' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="9" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <circle cx="48" cy="34" r="18" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2" />
          <path d="M 41 40 L 44 27 L 48 34 L 52 27 L 55 40" fill="none" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'lamp-tl' && (
        <>
          <rect x="8" y="14" width="80" height="40" rx="7" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
          <rect x="14" y="26" width="68" height="15" rx="7.5" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.6" />
        </>
      )}
      {kind === 'lamp-downlight' && (
        <>
          {/* Real Flush-Mount Recessed LED Downlight with metallic trim bezel */}
          <circle cx="48" cy="34" r="26" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.8" />
          <circle cx="48" cy="34" r="19" fill="#FEF9C3" stroke="#F59E0B" strokeWidth="1.6" />
          <circle cx="48" cy="34" r="11" fill="#FFFFFF" opacity="0.65" />
        </>
      )}
      {kind === 'lamp-panel' && (
        <>
          {/* Real 60x60 Slim Aluminum Architectural LED Ceiling Panel */}
          <rect x="16" y="8" width="64" height="52" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.6" />
          <rect x="21" y="13" width="54" height="42" rx="2" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1.4" />
          <line x1="21" y1="34" x2="75" y2="34" stroke="#BAE6FD" strokeWidth="1" />
          <line x1="48" y1="13" x2="48" y2="55" stroke="#BAE6FD" strokeWidth="1" />
        </>
      )}
      {kind === 'lamp-spotlight' && (
        <>
          {/* Real Track Rail Accent Spotlight with swivel canister */}
          <rect x="16" y="8" width="64" height="7" rx="2.5" fill="#475569" />
          <rect x="44" y="15" width="8" height="9" rx="2" fill="#94A3B8" />
          <path d="M 35 24 L 61 24 L 57 48 L 39 48 Z" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="48" cy="48" rx="9" ry="3.5" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.3" />
          <polygon points="40,51 56,51 64,63 32,63" fill="rgba(250,204,21,0.3)" />
        </>
      )}
      {kind === 'lamp-sconce' && (
        <>
          {/* Real Architectural Up-Down Wall Sconce */}
          <polygon points="36,24 60,24 70,6 26,6" fill="rgba(250,204,21,0.4)" />
          <polygon points="36,44 60,44 70,62 26,62" fill="rgba(250,204,21,0.4)" />
          <rect x="33" y="23" width="30" height="22" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
        </>
      )}
      {kind === 'lamp-pendant' && (
        <>
          {/* Real Modern Suspended Dome Pendant Lamp */}
          <rect x="38" y="4" width="20" height="5" rx="2" fill="#475569" />
          <line x1="48" y1="9" x2="48" y2="23" stroke="#64748B" strokeWidth="2" />
          <path d="M 22 49 Q 48 14 74 49 Z" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <ellipse cx="48" cy="49" rx="22" ry="5" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.4" />
        </>
      )}
      {kind === 'lamp-strip' && (
        <>
          {/* Real 12V LED Driver Adapter + Glowing SMD Strip */}
          <rect x="8" y="20" width="32" height="28" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1.4" />
          <text x="24" y="37" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#F8FAFC">12V</text>
          <path d="M 40 34 L 48 34" stroke="#D97706" strokeWidth="2.2" />
          <rect x="48" y="27" width="40" height="14" rx="7" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.5" />
          {[56, 66, 76, 84].map((cx) => (
            <rect key={cx} x={cx - 2} y="32" width="4" height="4" rx="0.8" fill="#FFFFFF" stroke="#D97706" strokeWidth="0.7" />
          ))}
        </>
      )}
      {kind === 'lamp-floodlight' && (
        <>
          {/* Real Die-Cast Aluminum IP65 Outdoor Floodlight + U-Bracket */}
          <path d="M 24 58 L 24 38 M 72 58 L 72 38 M 20 58 L 76 58" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <rect x="18" y="10" width="60" height="40" rx="5" fill="#1E293B" stroke="#64748B" strokeWidth="1.8" />
          <rect x="24" y="16" width="48" height="28" rx="3" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx="48" cy="30" r="8" fill="#FEF08A" />
        </>
      )}
      {kind === 'lamp-bollard' && (
        <>
          {/* Real Metal Garden Bollard Pathway Pillar */}
          <rect x="35" y="8" width="26" height="16" rx="4" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.6" />
          <rect x="38" y="24" width="20" height="32" rx="2" fill="#334155" stroke="#64748B" strokeWidth="1.4" />
          <rect x="28" y="55" width="40" height="6" rx="2" fill="#64748B" />
        </>
      )}
      {kind === 'lamp-pju' && (
        <>
          {/* Real Curved Cobra Aluminum PJU Street Light */}
          <path d="M 18 62 L 18 26 Q 18 14 34 14 L 54 14" fill="none" stroke="#64748B" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="48" y="9" width="38" height="13" rx="6" fill="#334155" stroke="#94A3B8" strokeWidth="1.4" />
          <rect x="54" y="19" width="26" height="5" rx="2.5" fill="#FEF08A" />
          <polygon points="56,24 78,24 88,60 44,60" fill="rgba(250,204,21,0.3)" />
        </>
      )}
      {kind === 'lamp-emergency' && (
        <>
          <rect x="12" y="12" width="72" height="44" rx="8" fill="#1E293B" stroke="#22C55E" strokeWidth="1.8" />
          <rect x="19" y="20" width="58" height="24" rx="4" fill="#16A34A" />
          <text x="48" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">EXIT</text>
        </>
      )}
      {kind === 'bell' && (
        <>
          {/* Real Rectangular Doorbell Acoustic Chime Box */}
          <rect x="16" y="10" width="64" height="48" rx="7" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <line x1="26" y1="22" x2="70" y2="22" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="26" y1="30" x2="70" y2="30" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="26" y1="38" x2="70" y2="38" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="48" cy="49" r="3" fill="#F59E0B" />
        </>
      )}
      {kind === 'exhaust-fan' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx="48" cy="34" r="18" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <rect x="45.5" y="19" width="5" height="30" rx="2" fill="#38BDF8" />
          <rect x="33" y="31.5" width="30" height="5" rx="2" fill="#38BDF8" />
          <circle cx="48" cy="34" r="4.5" fill="#E2E8F0" />
        </>
      )}
      {kind === 'socket' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="48" cy="34" r="19" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="41" cy="34" r="3.4" fill="#0F172A" />
          <circle cx="55" cy="34" r="3.4" fill="#0F172A" />
          <rect x="46.5" y="16" width="3" height="5" rx="1" fill="#D97706" />
          <rect x="46.5" y="47" width="3" height="5" rx="1" fill="#D97706" />
        </>
      )}
      {kind === 'fuse-box' && (
        <>
          <rect x="24" y="5" width="48" height="58" rx="6" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="33" y="13" width="30" height="42" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
          <rect x="39" y="16" width="18" height="6" rx="1.5" fill="#CA8A04" />
          <rect x="39" y="46" width="18" height="6" rx="1.5" fill="#CA8A04" />
          <rect x="41" y="23" width="14" height="22" rx="2" fill="#0F172A" />
          <line x1="48" y1="24" x2="48" y2="44" stroke="#F59E0B" strokeWidth="2" />
        </>
      )}
      {kind === 'ballast' && (
        <>
          <rect x="8" y="16" width="80" height="36" rx="5" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
          <rect x="22" y="21" width="52" height="26" rx="3" fill="#334155" />
          <rect x="34" y="23" width="28" height="22" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="1" />
          <line x1="40" y1="24" x2="40" y2="44" stroke="#F59E0B" strokeWidth="1.2" opacity="0.6" />
          <line x1="48" y1="24" x2="48" y2="44" stroke="#F59E0B" strokeWidth="1.2" opacity="0.6" />
          <line x1="56" y1="24" x2="56" y2="44" stroke="#F59E0B" strokeWidth="1.2" opacity="0.6" />
        </>
      )}
      {kind === 'starter-tl' && (
        <>
          <rect x="28" y="6" width="40" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="36" y="11" width="24" height="38" rx="11" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
          <circle cx="48" cy="28" r="6" fill="#FB923C" />
          <rect x="35" y="45" width="26" height="6" rx="1.5" fill="#94A3B8" />
          <rect x="41" y="53" width="4" height="6" rx="1" fill="#64748B" />
          <rect x="51" y="53" width="4" height="6" rx="1" fill="#64748B" />
        </>
      )}
      {kind === 'lamp-exit' && (
        <>
          <rect x="10" y="14" width="76" height="40" rx="5" fill="#1E293B" stroke="#22C55E" strokeWidth="1.5" />
          <rect x="15" y="19" width="66" height="30" rx="3" fill="#16A34A" />
          <rect x="20" y="23" width="12" height="22" rx="1.5" fill="#FFFFFF" />
          <text x="56" y="39" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF" letterSpacing="1">EXIT</text>
        </>
      )}
      {kind === 'socket-double' && (
        <>
          <rect x="6" y="12" width="84" height="44" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          {[30, 66].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="34" r="14" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
              <circle cx={cx - 5.5} cy="34" r="2.6" fill="#0F172A" />
              <circle cx={cx + 5.5} cy="34" r="2.6" fill="#0F172A" />
              <rect x={cx - 1.5} y="21" width="3" height="4" rx="0.8" fill="#D97706" />
              <rect x={cx - 1.5} y="43" width="3" height="4" rx="0.8" fill="#D97706" />
            </g>
          ))}
        </>
      )}
      {kind === 'socket-usb' && (
        <>
          <rect x="10" y="10" width="76" height="48" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="33" cy="34" r="15" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
          <circle cx="27.5" cy="34" r="2.6" fill="#0F172A" />
          <circle cx="38.5" cy="34" r="2.6" fill="#0F172A" />
          <rect x="55" y="18" width="24" height="32" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <rect x="59" y="24" width="16" height="6" rx="1.2" fill="#0F172A" />
          <rect x="61" y="36" width="12" height="5" rx="2.5" fill="#0F172A" />
          <circle cx="74" cy="21" r="2" fill="#22C55E" />
        </>
      )}
      {kind === 'socket-ip66' && (
        <>
          <rect x="18" y="6" width="60" height="56" rx="8" fill="#334155" stroke="#475569" strokeWidth="1.6" />
          <circle cx="48" cy="34" r="17" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.3" />
          <circle cx="41.5" cy="34" r="3" fill="#0F172A" />
          <circle cx="54.5" cy="34" r="3" fill="#0F172A" />
          <rect x="24" y="12" width="48" height="44" rx="5" fill="#CBD5E1" fillOpacity="0.32" stroke="#E2E8F0" strokeWidth="1.1" />
        </>
      )}
      {kind === 'n-bus' && (
        <>
          <rect x="8" y="18" width="80" height="32" rx="6" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" />
          <rect x="14" y="23" width="68" height="22" rx="3" fill="#EAB308" stroke="#A16207" strokeWidth="1.2" />
          {[24, 40, 56, 72].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="34" r="5" fill="#FEF08A" stroke="#854D0E" strokeWidth="1.2" />
              <line x1={cx - 2.5} y1="34" x2={cx + 2.5} y2="34" stroke="#713F12" strokeWidth="1.2" />
            </g>
          ))}
        </>
      )}
      {kind === 'kwh-meter' && (
        <>
          <rect x="20" y="4" width="56" height="60" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1.6" />
          <rect x="26" y="10" width="44" height="18" rx="3" fill="#DCFCE7" stroke="#22C55E" strokeWidth="1.2" />
          <text x="48" y="22.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill="#14532D">180W</text>
          <circle cx="63" cy="33" r="2.6" fill="#EF4444" />
          {[30, 42, 54].map((x) =>
            [39, 48].map((y) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="8" height="6" rx="1.5" fill="#475569" />
            )),
          )}
        </>
      )}
      {kind === 'rcbo' && (
        <>
          <rect x="18" y="5" width="60" height="58" rx="5" fill="#F8FAFC" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="23" y="14" width="23" height="9" rx="2.5" fill="#16A34A" />
          <rect x="24" y="29" width="21" height="12" rx="3" fill="#0F172A" />
          <rect x="52" y="15" width="20" height="16" rx="3.5" fill="#2563EB" />
          <text x="62" y="25.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#FFFFFF">T</text>
          <text x="48" y="55" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#1E40AF">C10 · 30mA</text>
        </>
      )}
      {kind === 'impulse-relay' && (
        <>
          <rect x="26" y="5" width="44" height="58" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="38" cy="18" r="3.5" fill="#F59E0B" />
          <rect x="46" y="14" width="17" height="8" rx="2" fill="#16A34A" />
          <rect x="34" y="30" width="28" height="13" rx="3" fill="#334155" />
          <text x="48" y="55" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#475569">iTL 16A</text>
        </>
      )}
      {kind === 'spd-1p' && (
        <>
          <rect x="20" y="5" width="56" height="58" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <rect x="25" y="11" width="20" height="36" rx="3" fill="#334155" stroke="#475569" strokeWidth="1.2" />
          <rect x="51" y="11" width="20" height="36" rx="3" fill="#334155" stroke="#475569" strokeWidth="1.2" />
          <rect x="30" y="16" width="10" height="6" rx="1.5" fill="#22C55E" />
          <rect x="56" y="16" width="10" height="6" rx="1.5" fill="#22C55E" />
          <text x="48" y="57" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#DC2626">⚡ SPD 20kA</text>
        </>
      )}
      {kind === 'ceiling-fan' && (
        <>
          <circle cx="48" cy="34" r="26" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          {[0, 120, 240].map((deg) => (
            <g key={deg} transform={`translate(48, 34) rotate(${deg})`}>
              <path d="M -3 -4 L -5 -22 Q 0 -25 5 -22 L 3 -4 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.9" />
            </g>
          ))}
          <circle cx="48" cy="34" r="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
        </>
      )}
      {kind === 'contactor' && (
        <>
          <rect x="18" y="5" width="60" height="58" rx="5" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
          <rect x="24" y="13" width="48" height="24" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="36" y="19" width="24" height="12" rx="2.5" fill="#22C55E" />
          <text x="48" y="52" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#F8FAFC">KM · 13-14</text>
        </>
      )}
      {kind === 'tor' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="5" fill="#1E293B" stroke="#D97706" strokeWidth="1.5" />
          <circle cx="38" cy="28" r="10" fill="#334155" stroke="#F59E0B" strokeWidth="1.5" />
          <line x1="38" y1="28" x2="43" y2="23" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
          <rect x="54" y="18" width="14" height="10" rx="2" fill="#2563EB" />
          <rect x="54" y="32" width="14" height="10" rx="2" fill="#DC2626" />
          <text x="48" y="54" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#FDE047">TOR 95-96</text>
        </>
      )}
      {kind === 'pb-stop' && (
        <>
          <rect x="22" y="6" width="52" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="48" cy="32" r="16" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
          <text x="48" y="35.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">STOP</text>
          <text x="48" y="56" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#64748B">NC 1-2</text>
        </>
      )}
      {kind === 'pb-start' && (
        <>
          <rect x="22" y="6" width="52" height="56" rx="7" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="48" cy="32" r="16" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
          <text x="48" y="35.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">START</text>
          <text x="48" y="56" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#64748B">NO 3-4</text>
        </>
      )}
      {kind === 'mcb-3p' && (
        <>
          <rect x="14" y="6" width="68" height="56" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <line x1="36" y1="7" x2="36" y2="61" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="60" y1="7" x2="60" y2="61" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="20" y="24" width="56" height="12" rx="3" fill="#2563EB" />
          <text x="48" y="54" textAnchor="middle" fontSize="7" fontWeight="700" fill="#1E293B">MCB 3P C16</text>
        </>
      )}
      {kind === 'mccb-3p' && (
        <>
          <rect x="14" y="6" width="68" height="56" rx="5" fill="#1E293B" stroke="#475569" strokeWidth="1.6" />
          <rect x="34" y="20" width="28" height="18" rx="3" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1" />
          <text x="48" y="32" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">100A</text>
          <text x="48" y="54" textAnchor="middle" fontSize="7" fontWeight="700" fill="#CBD5E1">MCCB 3P</text>
        </>
      )}
      {kind === 'elcb-4p' && (
        <>
          <rect x="10" y="6" width="76" height="56" rx="5" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <rect x="16" y="18" width="18" height="14" rx="3" fill="#2563EB" />
          <text x="25" y="27.5" textAnchor="middle" fontSize="6" fontWeight="800" fill="#FFFFFF">T</text>
          <rect x="40" y="22" width="40" height="12" rx="3" fill="#16A34A" />
          <text x="48" y="54" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#1E293B">ELCB 4P 30mA</text>
        </>
      )}
      {kind === 'pfr-3p' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="5" fill="#1E293B" stroke="#22C55E" strokeWidth="1.5" />
          <circle cx="34" cy="24" r="5" fill="#EF4444" />
          <circle cx="48" cy="24" r="5" fill="#FACC15" />
          <circle cx="62" cy="24" r="5" fill="#38BDF8" />
          <text x="48" y="49" textAnchor="middle" fontSize="7.4" fontWeight="800" fill="#86EFAC">PFR RST</text>
        </>
      )}
      {kind === 'busbar-3p' && (
        <>
          <rect x="12" y="10" width="72" height="48" rx="6" fill="#0F172A" stroke="#64748B" strokeWidth="1.4" />
          <rect x="20" y="16" width="14" height="36" rx="2.5" fill="#DC2626" />
          <rect x="41" y="16" width="14" height="36" rx="2.5" fill="#EAB308" />
          <rect x="62" y="16" width="14" height="36" rx="2.5" fill="#475569" />
          <text x="27" y="37" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">R</text>
          <text x="48" y="37" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#0F172A">S</text>
          <text x="69" y="37" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">T</text>
        </>
      )}
      {kind === 'estop' && (
        <>
          <rect x="22" y="6" width="52" height="56" rx="7" fill="#FACC15" stroke="#A16207" strokeWidth="1.6" />
          <circle cx="48" cy="34" r="17" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
          <text x="48" y="37" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#FFFFFF">E-STOP</text>
        </>
      )}
      {kind === 'selector-moa' && (
        <>
          <rect x="20" y="6" width="56" height="56" rx="7" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="48" cy="38" r="15" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="45" y="25" width="6" height="24" rx="2.5" fill="#334155" transform="rotate(-35 48 38)" />
          <text x="48" y="17" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#1E293B">M · 0 · A</text>
        </>
      )}
      {kind === 'limit-switch' && (
        <>
          <rect x="22" y="16" width="52" height="44" rx="5" fill="#334155" stroke="#64748B" strokeWidth="1.5" />
          <line x1="48" y1="32" x2="64" y2="12" stroke="#CBD5E1" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="64" cy="12" r="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.8" />
          <text x="48" y="52" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#FDE047">LIMIT SW</text>
        </>
      )}
      {kind === 'pilot-lamp' && (
        <>
          <rect x="24" y="6" width="48" height="56" rx="7" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <circle cx="48" cy="30" r="15" fill="#94A3B8" />
          <circle cx="48" cy="30" r="11.5" fill="#22C55E" stroke="#86EFAC" strokeWidth="1.5" />
          <text x="48" y="55" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#E2E8F0">PILOT 22</text>
        </>
      )}
      {kind === 'pilot-rst' && (
        <>
          <rect x="12" y="12" width="72" height="44" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <circle cx="28" cy="34" r="9" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1.2" />
          <circle cx="48" cy="34" r="9" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="68" cy="34" r="9" fill="#22C55E" stroke="#86EFAC" strokeWidth="1.2" />
        </>
      )}
      {kind === 'buzzer-panel' && (
        <>
          <rect x="24" y="6" width="48" height="56" rx="7" fill="#1E293B" stroke="#EF4444" strokeWidth="1.5" />
          <circle cx="48" cy="30" r="14" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.5" />
          <circle cx="48" cy="30" r="6" fill="#0F172A" />
          <text x="48" y="55" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#FCA5A5">BUZZER</text>
        </>
      )}
      {kind === 'motor3p' && (
        <>
          <rect x="14" y="10" width="68" height="48" rx="8" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx="38" cy="34" r="14" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <text x="65" y="37" textAnchor="middle" fontSize="8" fontWeight="800" fill="#F8FAFC">3Φ</text>
        </>
      )}
      {kind === 'motor3p-yd' && (
        <>
          <rect x="10" y="8" width="76" height="52" rx="8" fill="#1E3A5F" stroke="#22C55E" strokeWidth="1.6" />
          <circle cx="34" cy="34" r="14" fill="#0F172A" stroke="#4ADE80" strokeWidth="1.6" />
          <text x="64" y="31" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#86EFAC">Y-Δ</text>
          <text x="64" y="43" textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#CBD5E1">6-TERM</text>
        </>
      )}
      {kind === 'panel-meter-3p' && (
        <>
          <rect x="14" y="8" width="68" height="52" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <rect x="20" y="14" width="56" height="32" rx="3" fill="#020617" />
          <text x="48" y="29" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#38BDF8">400V</text>
          <text x="48" y="41" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#4ADE80">R · S · T OK</text>
        </>
      )}
    </svg>
  )
}

function HardwarePreviewVisual({
  kind,
  alt,
}: {
  kind: ComponentKind
  alt: string
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const studioSrc = STUDIO_PREVIEW_MAP[kind]

  if (studioSrc && !imgFailed) {
    return (
      <img
        src={studioSrc}
        alt={alt}
        className="hw-preview-img"
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
      />
    )
  }

  return <MiniHardwarePreview kind={kind} />
}

const SEARCH_SYNONYMS: Record<string, string[]> = {
  colokan: ['socket', 'stop kontak', 'steker', 'outlet'],
  steker: ['socket', 'stop kontak', 'colokan'],
  arde: ['pe-bus', 'ground', 'pe', 'earth'],
  ground: ['pe-bus', 'arde', 'pe', 'elcb', 'rcbo'],
  tangga: ['hotel', 'tukar', '2-way', 'cross', 'silang'],
  pengaman: ['mcb', 'mccb', 'elcb', 'rcbo', 'spd', 'tor', 'pfr'],
  kipas: ['fan', 'exhaust', 'ceiling-fan'],
  taman: ['bollard', 'floodlight', 'pju', 'ldr', 'sorot'],
  otomatis: ['pir', 'ldr', 'timer', 'smart', 'sensor', 'selector', 'limit'],
  bel: ['bell', 'chime', 'lonceng', 'buzzer'],
  redup: ['dimmer'],
  motor: ['motor3p', 'motor3p-yd', 'star', 'delta', 'kontaktor', 'tor', '3-fasa'],
  star: ['motor3p-yd', 'delta', 'y-d', '6-terminal'],
  delta: ['motor3p-yd', 'star', 'y-d', '6-terminal'],
  darurat: ['estop', 'emergency', 'jamur'],
  indikator: ['pilot', 'rst', 'buzzer', 'meter'],
}

const QUICK_SEARCH_CHIPS = [
  { id: 'saklar', labelId: 'Saklar', labelEn: 'Switch', queryId: 'saklar', queryEn: 'switch' },
  { id: 'lampu', labelId: 'Lampu', labelEn: 'Lamp', queryId: 'lampu', queryEn: 'lamp' },
  { id: 'socket', labelId: 'Stop Kontak', labelEn: 'Socket', queryId: 'stop kontak', queryEn: 'socket' },
  { id: 'mcb', labelId: 'MCB / Pengaman', labelEn: 'MCB / Safety', queryId: 'pengaman', queryEn: 'mcb' },
  { id: 'timer', labelId: 'Timer & Sensor', labelEn: 'Timer & Sensor', queryId: 'otomatis', queryEn: 'sensor' },
]

export function HardwarePickerModal({
  open,
  mode,
  swapTargetLabel,
  locale,
  isPanel3P = false,
  onSelect,
  onClose,
}: HardwarePickerModalProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | CatalogCategoryId>('all')
  const [query, setQuery] = useState('')
  const [chosenWatts, setChosenWatts] = useState<Record<string, number>>({})
  const [inspectedId, setInspectedId] = useState<string | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches
    const timer = isFinePointer
      ? window.setTimeout(() => {
          searchInputRef.current?.focus({ preventScroll: true })
        }, 120)
      : undefined
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const filteredItems: HardwareCatalogItem[] = useMemo(() => {
    const raw = query.trim().toLowerCase()
    const baseList =
      activeCategory === 'all' || raw.length > 0
        ? LIGHTING_HARDWARE_CATALOG
        : LIGHTING_HARDWARE_CATALOG.filter((item) => item.category === activeCategory)

    if (!raw) return baseList

    const tokens = raw.split(/\s+/).filter(Boolean)
    const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    const scored: { item: HardwareCatalogItem; score: number }[] = []
    for (const item of baseList) {
      const titleText = `${item.nameEn} ${item.nameId} ${item.standardBadge} ${item.standardBadgeEn ?? ''} ${item.kind}`.toLowerCase()
      const descText = `${item.shortDescEn} ${item.shortDescId} ${item.useCaseEn} ${item.useCaseId} ${item.category} ${item.pins.map((p) => p.label).join(' ')}`.toLowerCase()
      const coachText = `${item.coachEn} ${item.coachId}`.toLowerCase()
      const fullHaystack = `${titleText} ${descText} ${coachText}`

      let totalScore = 0
      let allMatched = true
      for (const tok of tokens) {
        const wordRx = new RegExp(`(^|[^a-z0-9])${escapeRx(tok)}($|[^a-z0-9])`, 'i')
        const prefixRx = new RegExp(`(^|[^a-z0-9])${escapeRx(tok)}`, 'i')
        let tokScore = 0

        if (wordRx.test(titleText)) tokScore = 100
        else if (prefixRx.test(titleText)) tokScore = 70
        else if (wordRx.test(descText)) tokScore = 45
        else if (prefixRx.test(descText)) tokScore = 30
        else if (wordRx.test(coachText)) tokScore = 18
        else if (tok.length >= 4 && titleText.includes(tok)) tokScore = 22
        else if (tok.length >= 4 && fullHaystack.includes(tok)) tokScore = 8
        else {
          const expanded = SEARCH_SYNONYMS[tok]
          if (expanded && expanded.some((syn) => wordRx.test(titleText) || titleText.includes(syn))) {
            tokScore = 50
          } else if (expanded && expanded.some((syn) => fullHaystack.includes(syn))) {
            tokScore = 20
          }
        }

        if (tokScore === 0) {
          allMatched = false
          break
        }
        totalScore += tokScore
      }

      if (allMatched) {
        scored.push({ item, score: totalScore })
      }
    }

    scored.sort((a, b) => b.score - a.score)
    return scored.map((s) => s.item)
  }, [activeCategory, query])

  const inspectedItem: HardwareCatalogItem | undefined = useMemo(() => {
    if (inspectedId) {
      const found = filteredItems.find((i) => i.id === inspectedId)
      if (found) return found
    }
    return filteredItems[0]
  }, [filteredItems, inspectedId])

  if (!open) return null

  const inspectedWatts = inspectedItem
    ? (chosenWatts[inspectedItem.id] ?? inspectedItem.defaultWatts)
    : undefined
  const inspectedHasStudio = Boolean(
    inspectedItem && STUDIO_PREVIEW_MAP[inspectedItem.kind],
  )
  const hasQuery = query.trim().length > 0

  return (
    <div
      className="hw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'en' ? 'Electrical Parts Catalog' : 'Katalog Alat Listrik'}
      onClick={onClose}
    >
      <div
        className="hw-modal-card hw-modal-v2"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="hw-modal-header">
          <div className="hw-modal-title-group">
            <span className="hw-modal-icon">
              {mode === 'swap' ? <ArrowLeftRight size={16} /> : <Plus size={16} />}
            </span>
            <div>
              <h2 className="hw-modal-title">
                {mode === 'swap'
                  ? locale === 'en'
                    ? `Swap Part${swapTargetLabel ? `: ${swapTargetLabel}` : ''}`
                    : `Ganti Komponen${swapTargetLabel ? `: ${swapTargetLabel}` : ''}`
                  : locale === 'en'
                    ? `Electrical Parts Catalog`
                    : `Katalog Alat Listrik`}
              </h2>
              <p className="hw-modal-sub">
                {mode === 'swap'
                  ? locale === 'en'
                    ? 'Search or filter to replace the selected part.'
                    : 'Cari atau pilih kategori untuk mengganti komponen terpilih.'
                  : locale === 'en'
                    ? `${LIGHTING_HARDWARE_CATALOG.length} parts ready — search by name, function, or room.`
                    : `${LIGHTING_HARDWARE_CATALOG.length} komponen siap pasang — cari nama alat, fungsi, atau ruangan.`}
              </p>
            </div>
          </div>
          <button
            id="btn-close-catalog"
            type="button"
            className="hw-modal-close"
            onClick={onClose}
            aria-label={locale === 'en' ? 'Close catalog' : 'Tutup katalog'}
          >
            <X size={16} />
          </button>
        </header>

        {isPanel3P && (
          <div className="hw-panel3p-note" role="note">
            <span className="hw-panel3p-dots" aria-hidden="true">
              <i style={{ background: '#92400E' }} />
              <i style={{ background: '#111827' }} />
              <i style={{ background: '#64748B' }} />
            </span>
            <span>
              {locale === 'en'
                ? '3-Phase Panel (PHB) active — all Lighting parts (lamps, switches, sockets, MCB 1P) remain fully available to add inside this panel.'
                : 'Mode Panel 3-Fasa (PHB) aktif — semua komponen Penerangan (lampu, saklar, stop kontak, MCB 1P) tetap bebas ditambahkan ke dalam panel ini.'}
            </span>
          </div>
        )}

        {/* Prominent Search Hero + Quick Filter Chips + Category Tabs */}
        <div className="hw-search-hero">
          <div className="hw-search-bar-row">
            <div className="hw-search-wrap hw-search-wrap-lg">
              <Search size={16} className="hw-search-icon" aria-hidden="true" />
              <input
                ref={searchInputRef}
                id="hw-catalog-search"
                type="text"
                className="hw-search-input hw-search-input-lg"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setInspectedId(null)
                }}
                placeholder={
                  locale === 'en'
                    ? 'Search switch, lamp, socket, MCB, timer, sensor...'
                    : 'Cari saklar, lampu, colokan, MCB, timer, kipas, arde...'
                }
              />
              {hasQuery && (
                <button
                  id="btn-clear-catalog-search"
                  type="button"
                  className="hw-search-clear"
                  onClick={() => {
                    setQuery('')
                    setInspectedId(null)
                    searchInputRef.current?.focus()
                  }}
                  aria-label={locale === 'en' ? 'Clear search' : 'Hapus pencarian'}
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <span className="hw-result-badge" aria-live="polite">
              {locale === 'en'
                ? `${filteredItems.length} parts`
                : `${filteredItems.length} alat`}
            </span>
          </div>

          <div className="hw-quick-chips-row">
            {QUICK_SEARCH_CHIPS.map((chip) => {
              const targetQ = locale === 'en' ? chip.queryEn : chip.queryId
              const isSelected = query.trim().toLowerCase() === targetQ
              return (
                <button
                  key={chip.id}
                  type="button"
                  className={`hw-quick-chip ${isSelected ? 'is-active' : ''}`}
                  onClick={() => {
                    setQuery(isSelected ? '' : targetQ)
                    setInspectedId(null)
                  }}
                >
                  {locale === 'en' ? chip.labelEn : chip.labelId}
                </button>
              )
            })}
          </div>

          <div className="hw-cat-tabs hw-cat-tabs-scroll" role="tablist">
            <button
              id="cat-tab-all"
              type="button"
              role="tab"
              aria-selected={!hasQuery && activeCategory === 'all'}
              className={
                !hasQuery && activeCategory === 'all'
                  ? 'hw-cat-tab hw-cat-tab-active'
                  : 'hw-cat-tab'
              }
              onClick={() => {
                setQuery('')
                setActiveCategory('all')
                setInspectedId(null)
              }}
            >
              <span>{locale === 'en' ? 'All' : 'Semua'}</span>
              <span className="hw-cat-count">{LIGHTING_HARDWARE_CATALOG.length}</span>
            </button>
            {CATALOG_CATEGORIES.map((cat) => {
              const count = LIGHTING_HARDWARE_CATALOG.filter(
                (i) => i.category === cat.id,
              ).length
              return (
                <button
                  key={cat.id}
                  id={`cat-tab-${cat.id}`}
                  type="button"
                  role="tab"
                  aria-selected={!hasQuery && activeCategory === cat.id}
                  className={
                    !hasQuery && activeCategory === cat.id
                      ? 'hw-cat-tab hw-cat-tab-active'
                      : 'hw-cat-tab'
                  }
                  onClick={() => {
                    setQuery('')
                    setActiveCategory(cat.id)
                    setInspectedId(null)
                  }}
                >
                  <span>{locale === 'en' ? cat.labelEn : cat.labelId}</span>
                  <span className="hw-cat-count">{count}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 2-Column Split Workbench: Roomy Parts Grid (Left) + Sticky Inspector (Right) */}
        <div className="hw-catalog-body">
          <div className="hw-grid-pane">
            {/(kipas|fan|steker|colok|plug|charger|setrika|iron|rice|tv|kettle|teko)/i.test(query) && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '9px 12px',
                  marginBlockEnd: 10,
                  borderRadius: 12,
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1e40af',
                  fontSize: 12,
                  lineHeight: 1.45,
                }}
              >
                <span aria-hidden="true">🔌</span>
                <span>
                  {locale === 'en' ? (
                    <>
                      <strong>Looking for a plug-in Standing Fan?</strong> Click any{' '}
                      <strong>Wall Socket</strong> on the board and choose{' '}
                      <strong>Plug-in Appliance → Standing Fan (55W)</strong>. Ceiling &amp;
                      Exhaust fans below are hard-wired (L / N / PE).
                    </>
                  ) : (
                    <>
                      <strong>Mencari Kipas Angin pakai steker (colokan)?</strong> Klik{' '}
                      <strong>Stop Kontak</strong> di papan lalu pilih{' '}
                      <strong>Alat Elektronik → Kipas Angin Berdiri (55W)</strong>. Kipas
                      Plafon &amp; Exhaust di bawah adalah unit tanam kabel (L / N / PE).
                    </>
                  )}
                </span>
              </div>
            )}
            {filteredItems.length === 0 ? (
              <div className="hw-empty-state">
                <Search size={26} className="hw-empty-icon" aria-hidden="true" />
                <strong className="hw-empty-title">
                  {locale === 'en'
                    ? `No parts found for "${query.trim()}"`
                    : `Komponen "${query.trim()}" tidak ditemukan`}
                </strong>
                <p className="hw-empty-desc">
                  {locale === 'en'
                    ? 'Try another keyword like switch, lamp, socket, MCB, timer, or sensor.'
                    : 'Coba kata kunci lain seperti saklar, lampu, stop kontak, MCB, timer, atau kipas.'}
                </p>
                <button
                  type="button"
                  className="hw-empty-reset"
                  onClick={() => {
                    setQuery('')
                    setActiveCategory('all')
                    searchInputRef.current?.focus()
                  }}
                >
                  <RotateCcw size={13} />
                  <span>{locale === 'en' ? 'Reset search' : 'Reset pencarian'}</span>
                </button>
              </div>
            ) : (
              <div className="hw-grid hw-grid-v2">
                {filteredItems.map((item) => {
                  const activeW = chosenWatts[item.id] ?? item.defaultWatts
                  const hasStudio = Boolean(STUDIO_PREVIEW_MAP[item.kind])
                  const isInspected = inspectedItem?.id === item.id
                  return (
                    <div
                      key={item.id}
                      id={`hw-card-${item.id}`}
                      role="button"
                      tabIndex={0}
                      className={isInspected ? 'hw-card hw-card-v2 hw-card-inspected' : 'hw-card hw-card-v2'}
                      onMouseEnter={() => setInspectedId(item.id)}
                      onFocus={() => setInspectedId(item.id)}
                      onClick={() => {
                        onSelect(item.id, activeW)
                        onClose()
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onSelect(item.id, activeW)
                          onClose()
                        }
                      }}
                    >
                      <div
                        className={
                          hasStudio
                            ? 'hw-card-preview hw-card-preview-studio'
                            : 'hw-card-preview'
                        }
                      >
                        <HardwarePreviewVisual
                          kind={item.kind}
                          alt={locale === 'en' ? item.nameEn : item.nameId}
                        />
                        <span className="hw-card-quick-add" aria-hidden="true">
                          <Plus size={13} />
                        </span>
                      </div>
                      <div className="hw-card-body">
                        <strong className="hw-card-name">
                          {locale === 'en' ? item.nameEn : item.nameId}
                        </strong>
                        <span className="hw-card-desc">
                          {locale === 'en' ? item.shortDescEn : item.shortDescId}
                        </span>
                        <div className="hw-card-foot-row">
                          <span className="hw-card-badge">
                            {activeW
                              ? `${activeW}W`
                              : locale === 'en'
                                ? (item.standardBadgeEn ?? item.standardBadge)
                                : item.standardBadge}
                          </span>
                          <span className="hw-card-pin-count">
                            {item.pins.length} {locale === 'en' ? 'pins' : 'pin'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {inspectedItem && (
            <aside
              id="hw-detail-inspector"
              className="hw-inspector-side"
              aria-label={locale === 'en' ? 'Selected Component Inspector' : 'Detail Komponen Terpilih'}
            >
              <div
                className={
                  inspectedHasStudio
                    ? 'hw-inspector-stage-v2 hw-inspector-stage-studio'
                    : 'hw-inspector-stage-v2'
                }
              >
                <HardwarePreviewVisual
                  key={inspectedItem.kind}
                  kind={inspectedItem.kind}
                  alt={locale === 'en' ? inspectedItem.nameEn : inspectedItem.nameId}
                />
              </div>

              <div className="hw-inspector-side-body">
                <div className="hw-inspector-side-head">
                  <strong className="hw-inspector-name">
                    {locale === 'en' ? inspectedItem.nameEn : inspectedItem.nameId}
                  </strong>
                  <span className="hw-inspector-spec-pill">
                    {inspectedWatts
                      ? `${inspectedWatts}W · ${locale === 'en' ? (inspectedItem.standardBadgeEn ?? inspectedItem.standardBadge) : inspectedItem.standardBadge}`
                      : locale === 'en'
                        ? (inspectedItem.standardBadgeEn ?? inspectedItem.standardBadge)
                        : inspectedItem.standardBadge}
                  </span>
                </div>

                {inspectedItem.wattageOptions && inspectedItem.wattageOptions.length > 0 && (
                  <div className="hw-inspector-section">
                    <span className="hw-inspector-label">
                      {locale === 'en' ? 'Select Power (Watt)' : 'Pilih Daya (Watt)'}
                    </span>
                    <div className="hw-watt-row">
                      {inspectedItem.wattageOptions.map((w) => (
                        <button
                          key={w}
                          id={`hw-watt-${inspectedItem.id}-${w}`}
                          type="button"
                          className={
                            inspectedWatts === w
                              ? 'hw-watt-chip hw-watt-chip-active'
                              : 'hw-watt-chip'
                          }
                          onClick={() =>
                            setChosenWatts((prev) => ({ ...prev, [inspectedItem.id]: w }))
                          }
                        >
                          {w}W
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="hw-inspector-section">
                  <span className="hw-inspector-label">
                    {locale === 'en' ? 'Common Use' : 'Penggunaan'}
                  </span>
                  <p className="hw-inspector-meta">
                    {locale === 'en' ? inspectedItem.useCaseEn : inspectedItem.useCaseId}
                  </p>
                </div>

                <div className="hw-inspector-section">
                  <span className="hw-inspector-label">
                    {locale === 'en' ? 'Wiring Tip' : 'Tips Pemasangan'}
                  </span>
                  <p className="hw-inspector-tip">
                    {locale === 'en' ? inspectedItem.coachEn : inspectedItem.coachId}
                  </p>
                </div>

                <div className="hw-inspector-section">
                  <span className="hw-inspector-label">
                    {locale === 'en' ? 'Terminals' : 'Terminal Kabel'}
                  </span>
                  <div className="hw-card-pins">
                    {inspectedItem.pins.map((p) => (
                      <span key={p.id} className={getPinRoleClass(p.role)}>
                        {p.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="hw-inspector-side-footer">
                <button
                  id="btn-inspector-select"
                  type="button"
                  className="hw-inspector-action hw-inspector-action-full"
                  onClick={() => {
                    onSelect(inspectedItem.id, inspectedWatts)
                    onClose()
                  }}
                >
                  {mode === 'swap' ? <ArrowLeftRight size={14} /> : <Plus size={14} />}
                  <span>
                    {mode === 'swap'
                      ? locale === 'en'
                        ? 'Swap Component'
                        : 'Ganti Sekarang'
                      : locale === 'en'
                        ? 'Add to Board'
                        : 'Pasang ke Papan'}
                  </span>
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
