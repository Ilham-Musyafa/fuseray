import type { WireType } from '../types/circuit'

export type RegionalStandardId = 'iec-puil' | 'nec-us' | 'bs-uk' | 'jis-jp'

export type SocketVisualType = 'type-f' | 'type-b' | 'type-g' | 'type-a'

export interface RegionalStandardSpec {
  id: RegionalStandardId
  shortLabel: string
  countrySummary: string
  voltage: number
  frequencyHz: string
  supplyTag: string
  supplySubtitle: string
  socketType: SocketVisualType
  socketRating: string
  wireColors: Record<WireType, string>
  usePeStripe: boolean
  switchTermsEn: string
  switchTermsId: string
}

export const REGIONAL_STANDARDS: Record<RegionalStandardId, RegionalStandardSpec> = {
  'iec-puil': {
    id: 'iec-puil',
    shortLabel: 'IEC / PUIL (230V)',
    countrySummary: 'Indonesia, Europe, ASEAN, Australia',
    voltage: 230,
    frequencyHz: '50Hz',
    supplyTag: 'PLN 230V',
    supplySubtitle: '50Hz · 1Φ MAINS',
    socketType: 'type-f',
    socketRating: '16A',
    wireColors: {
      L1: '#D97706',
      L2: '#374151',
      L3: '#94A3B8',
      N: '#38BDF8',
      PE: '#84CC16',
    },
    usePeStripe: true,
    switchTermsEn: 'Single-Pole · Series · Two-Way (Hotel) · Intermediate',
    switchTermsId: 'Tunggal · Seri · Tukar (Hotel) · Silang',
  },
  'nec-us': {
    id: 'nec-us',
    shortLabel: 'NEC / US (120V)',
    countrySummary: 'United States, Canada, Mexico',
    voltage: 120,
    frequencyHz: '60Hz',
    supplyTag: 'NEC 120V',
    supplySubtitle: '60Hz · 1Φ SPLIT',
    socketType: 'type-b',
    socketRating: '15A',
    wireColors: {
      L1: '#1E293B', // Black Hot
      L2: '#DC2626', // Red Hot 2
      L3: '#2563EB', // Blue Hot 3
      N: '#CBD5E1', // White Neutral
      PE: '#16A34A', // Green Ground
    },
    usePeStripe: false,
    switchTermsEn: 'Single-Pole · 3-Way (SPDT) · 4-Way (Cross)',
    switchTermsId: 'Single-Pole · 3-Way (Tukar) · 4-Way (Silang)',
  },
  'bs-uk': {
    id: 'bs-uk',
    shortLabel: 'BS 7671 / UK (230V)',
    countrySummary: 'United Kingdom, Singapore, Malaysia, HK',
    voltage: 230,
    frequencyHz: '50Hz',
    supplyTag: 'UK 230V',
    supplySubtitle: '50Hz · BS 7671',
    socketType: 'type-g',
    socketRating: '13A',
    wireColors: {
      L1: '#D97706', // Brown Live
      L2: '#1E293B', // Black
      L3: '#64748B', // Grey
      N: '#38BDF8', // Blue Neutral
      PE: '#84CC16', // Green-Yellow CPC
    },
    usePeStripe: true,
    switchTermsEn: '1-Way · 2-Way (COM/L1/L2) · Intermediate',
    switchTermsId: '1-Way · 2-Way (COM/L1/L2) · Intermediate',
  },
  'jis-jp': {
    id: 'jis-jp',
    shortLabel: 'JIS / JP (100V)',
    countrySummary: 'Japan (JIS C 8303)',
    voltage: 100,
    frequencyHz: '50/60Hz',
    supplyTag: 'JIS 100V',
    supplySubtitle: '50/60Hz · 100V',
    socketType: 'type-a',
    socketRating: '15A',
    wireColors: {
      L1: '#1E293B', // Black Live
      L2: '#DC2626', // Red
      L3: '#38BDF8', // Blue
      N: '#CBD5E1', // White Neutral
      PE: '#16A34A', // Green Earth
    },
    usePeStripe: false,
    switchTermsEn: 'Katagiri (1-Way) · 3-Ro (0/1/3) · 4-Ro (Cross)',
    switchTermsId: 'Katagiri · 3-Ro (Tukar 0/1/3) · 4-Ro (Silang)',
  },
}

export const REGIONAL_STANDARD_LIST: RegionalStandardSpec[] = Object.values(
  REGIONAL_STANDARDS,
)
