export type PlugApplianceId =
  | 'none'
  | 'charger'
  | 'fan'
  | 'tv'
  | 'rice-cooker'
  | 'iron'
  | 'kettle'

export interface PlugApplianceSpec {
  id: PlugApplianceId
  nameEn: string
  nameId: string
  watts: number
  requiresGround: boolean
  plugPins: 2 | 3
  emoji: string
  shortLabelEn: string
  shortLabelId: string
}

export const PLUG_APPLIANCES: PlugApplianceSpec[] = [
  {
    id: 'none',
    nameEn: 'Unplugged (Empty)',
    nameId: 'Cabut Steker (Kosong)',
    watts: 0,
    requiresGround: false,
    plugPins: 2,
    emoji: '🔌',
    shortLabelEn: 'Empty',
    shortLabelId: 'Kosong',
  },
  {
    id: 'charger',
    nameEn: 'Phone Fast Charger (25W)',
    nameId: 'Charger HP Fast Charging (25W)',
    watts: 25,
    requiresGround: false,
    plugPins: 2,
    emoji: '📱',
    shortLabelEn: 'Charger',
    shortLabelId: 'Charger HP',
  },
  {
    id: 'fan',
    nameEn: 'Standing Fan (55W)',
    nameId: 'Kipas Angin Berdiri (55W)',
    watts: 55,
    requiresGround: false,
    plugPins: 2,
    emoji: '🌀',
    shortLabelEn: 'Fan',
    shortLabelId: 'Kipas Angin',
  },
  {
    id: 'tv',
    nameEn: 'LED TV / Monitor (90W)',
    nameId: 'TV LED / Monitor (90W)',
    watts: 90,
    requiresGround: false,
    plugPins: 2,
    emoji: '📺',
    shortLabelEn: 'LED TV',
    shortLabelId: 'TV LED',
  },
  {
    id: 'rice-cooker',
    nameEn: 'Rice Cooker (400W · PE)',
    nameId: 'Rice Cooker (400W · Wajib Ground)',
    watts: 400,
    requiresGround: true,
    plugPins: 3,
    emoji: '🍚',
    shortLabelEn: 'Cooker',
    shortLabelId: 'Rice Cooker',
  },
  {
    id: 'iron',
    nameEn: 'Electric Iron (1000W · PE)',
    nameId: 'Setrika Listrik (1000W · Wajib Ground)',
    watts: 1000,
    requiresGround: true,
    plugPins: 3,
    emoji: '👕',
    shortLabelEn: 'Iron',
    shortLabelId: 'Setrika',
  },
  {
    id: 'kettle',
    nameEn: 'Electric Kettle (2200W · Heavy)',
    nameId: 'Teko Listrik (2200W · Beban Besar)',
    watts: 2200,
    requiresGround: true,
    plugPins: 3,
    emoji: '🔥',
    shortLabelEn: 'Kettle',
    shortLabelId: 'Teko Listrik',
  },
]

const APPLIANCE_MAP = new Map<PlugApplianceId, PlugApplianceSpec>(
  PLUG_APPLIANCES.map((a) => [a.id, a]),
)

export function getPlugApplianceSpec(
  id: PlugApplianceId | undefined,
): PlugApplianceSpec {
  return APPLIANCE_MAP.get(id ?? 'none') ?? PLUG_APPLIANCES[0]
}
