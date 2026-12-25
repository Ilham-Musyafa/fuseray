export type Locale = 'en' | 'id'

export type ModuleId = 'lighting' | 'motor3p'

export type ExerciseId =
  | 'lighting-single'
  | 'lighting-series'
  | 'lighting-hotel'
  | 'motor-dol'

export type WireType = 'L1' | 'N' | 'PE' | 'L2' | 'L3'

export type MentorTabId = 'inspector' | 'troubleshooter' | 'coach' | 'trace'

export interface WireSpec {
  id: WireType
  labelEn: string
  labelId: string
  iecCode: string
  colorHex: string
  stripeHex?: string
  availableInLighting: boolean
}

export interface ExerciseMeta {
  id: ExerciseId
  moduleId: ModuleId
  level: number
  titleEn: string
  titleId: string
  summaryEn: string
  summaryId: string
  standardRef: string
  ready: boolean
}

export interface WireConnection {
  id: string
  fromComponentId: string
  fromPinId: string
  toComponentId: string
  toPinId: string
  wireType: WireType
}
