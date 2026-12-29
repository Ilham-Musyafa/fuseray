export type Locale = 'en' | 'id'

export type SkillTier = 'beginner' | 'student' | 'technician'

export type ThemeMode = 'light' | 'dark'

export type ModuleId = 'lighting' | 'motor3p'

export type ExerciseId =
  | 'lighting-single'
  | 'lighting-series'
  | 'lighting-hotel'
  | 'lighting-intermediate'
  | 'lighting-dual-group'
  | 'lighting-sandbox'
  | 'lighting-elcb'
  | 'lighting-ldr'
  | 'motor-phb-3p'
  | 'motor-dol'
  | 'motor-fwd-rev'

export type WireType = 'L1' | 'N' | 'PE' | 'L2' | 'L3'

export type MentorTabId = 'inspector' | 'troubleshooter' | 'coach' | 'trace'

export type PresetKind = 'correct' | 'short' | 'neutral-switch'

export type ComponentKind =
  | 'supply'
  | 'supply-3p'
  | 'mcb'
  | 'mcb-3p'
  | 'elcb'
  | 'rcbo'
  | 'kwh-meter'
  | 'impulse-relay'
  | 'spd-1p'
  | 'ldr'
  | 'switch-single'
  | 'switch-series'
  | 'switch-triple'
  | 'switch-hotel'
  | 'switch-cross'
  | 'switch-dpst'
  | 'switch-pullcord'
  | 'switch-bell'
  | 'switch-combo'
  | 'switch-dimmer'
  | 'switch-pir'
  | 'switch-timer'
  | 'timer-h3cr'
  | 'switch-touch'
  | 'switch-remote'
  | 'switch-smart'
  | 'switch-keycard'
  | 'junction-box'
  | 'splice-node'
  | 'pe-bus'
  | 'n-bus'
  | 'lamp'
  | 'lamp-tl'
  | 'lamp-downlight'
  | 'lamp-panel'
  | 'lamp-spotlight'
  | 'lamp-sconce'
  | 'lamp-pendant'
  | 'lamp-strip'
  | 'lamp-floodlight'
  | 'lamp-bollard'
  | 'lamp-pju'
  | 'lamp-emergency'
  | 'lamp-exit'
  | 'fuse-box'
  | 'ballast'
  | 'starter-tl'
  | 'bell'
  | 'exhaust-fan'
  | 'ceiling-fan'
  | 'socket'
  | 'socket-double'
  | 'socket-usb'
  | 'socket-ip66'
  | 'tor'
  | 'pb-stop'
  | 'pb-start'
  | 'contactor'
  | 'motor3p'
  | 'mccb-3p'
  | 'elcb-4p'
  | 'pfr-3p'
  | 'busbar-3p'
  | 'estop'
  | 'selector-moa'
  | 'limit-switch'
  | 'pilot-lamp'
  | 'pilot-rst'
  | 'buzzer-panel'
  | 'motor3p-yd'
  | 'panel-meter-3p'

export type PilotLampColor = 'green' | 'red' | 'amber'

export type SpliceType = 't-joint' | 'pig-tail' | 'western-union' | 'wago'

export type SpliceCover = 'tape' | 'lasdop' | 'bare'

export type TdosStyle = 'pig-tail' | 'wago'

export type PinRole = 'phase' | 'neutral' | 'earth' | 'common' | 'switched' | 'traveler'

export interface PinDef {
  id: string
  label: string
  dx: number
  dy: number
  role: PinRole
}

export interface BoardComponentDef {
  id: string
  kind: ComponentKind
  tag: string
  labelEn: string
  labelId: string
  x: number
  y: number
  width: number
  height: number
  watts?: number
  ratingAmps?: number
  pilotColor?: PilotLampColor
  pins: PinDef[]
  coachEn: string
  coachId: string
  spliceType?: SpliceType
  spliceCover?: SpliceCover
  spliceWireType?: WireType
  tdosStyle?: TdosStyle
  tdosXray?: boolean
}

export interface PinRef {
  componentId: string
  pinId: string
}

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

export type WireRoutingStyle = 'duct90' | 'curved'

export interface WirePoint {
  x: number
  y: number
}

export interface WireConnection {
  id: string
  fromComponentId: string
  fromPinId: string
  toComponentId: string
  toPinId: string
  wireType: WireType
  customColor?: string
  waypoints?: WirePoint[]
}

export interface ExerciseLayout {
  exerciseId: ExerciseId
  components: BoardComponentDef[]
  presets: Record<PresetKind, Omit<WireConnection, 'id'>[]>
}

export type ViolationSeverity = 'error' | 'warning'

export type ViolationCode =
  | 'SHORT_CIRCUIT'
  | 'MCB_BYPASS'
  | 'MCB_OVERLOAD_TRIP'
  | 'NEUTRAL_SWITCH_VIOLATION'
  | 'MISSING_EARTH_PE'
  | 'NEUTRAL_EARTH_BRIDGE'
  | 'WIRE_COLOR_MISMATCH'
  | 'MISSING_SELF_HOLDING'
  | 'MISSING_INTERLOCK'
  | 'SINGLE_PHASING_FAULT'
  | 'TOR_TRIPPED'
  | 'ELCB_TRIPPED'
  | 'SERIES_LOAD_WARNING'
  | 'PHASE_IMBALANCE_WARNING'
  | 'SOCKET_SWITCHED_SERIES'
  | 'UNINSULATED_SPLICE'
  | 'STAR_DELTA_WIRING_ERROR'
  | 'PFR_PHASE_LOSS'

export interface CircuitViolation {
  code: ViolationCode
  severity: ViolationSeverity
  titleEn: string
  titleId: string
  detailEn: string
  detailId: string
  affectedPins: string[]
}

export type DiagnosticCode =
  | 'MCB_OFF'
  | 'OPEN_NEUTRAL'
  | 'SWITCH_IS_OFF'
  | 'OPEN_PHASE'
  | 'UNWIRED_LOAD'
  | 'SAME_POTENTIAL_PHASE'
  | 'SAME_POTENTIAL_NEUTRAL'
  | 'SENSOR_STANDBY'
  | 'SOCKET_UNGROUNDED'
  | 'STAR_DELTA_OPEN_WINDING'
  | 'ESTOP_LATCHED'

export interface SimulationDiagnostic {
  code: DiagnosticCode
  severity: 'info' | 'warning'
  componentId: string
  titleEn: string
  titleId: string
  detailEn: string
  detailId: string
}

export interface SolveCircuitOptions {
  mcbStates?: Record<string, boolean>
  prevLatchedContactorIds?: string[]
  impulseStates?: Record<string, boolean>
  supplyVoltage?: number
  dimmerLevels?: Record<string, number>
  socketAppliances?: Record<string, string>
  blownFuseIds?: string[]
}

export type MotorStarDeltaMode = 'off' | 'star' | 'delta' | 'fault'

export interface SimulationResult {
  shortCircuit: boolean
  mcbTripped: boolean
  trippedMcbIds: string[]
  torTripped: boolean
  elcbTripped: boolean
  contactorLatched: boolean
  latchedContactorIds: string[]
  impulseCoilEnergizedIds: string[]
  kwhTamperAlert: boolean
  motorRunning: boolean
  motorDirection: 'off' | 'cw' | 'ccw'
  motorPhaseLoss: boolean
  motorStarDeltaMode?: MotorStarDeltaMode
  energizedLampIds: string[]
  dimLampIds: string[]
  dimmerBrightnessMap: Record<string, number>
  energizedSocketIds: string[]
  groundedSocketIds: string[]
  activeWireIds: string[]
  livePhaseNodes: string[]
  phaseL1Nodes: string[]
  phaseL2Nodes: string[]
  phaseL3Nodes: string[]
  liveNeutralNodes: string[]
  liveEarthNodes: string[]
  openNeutralLiveNodes: string[]
  loadWatts: number
  loadAmps: number
  phaseLoads: { L1: number; L2: number; L3: number }
  phaseImbalancePct: number
  violations: CircuitViolation[]
  diagnostics: SimulationDiagnostic[]
  isSafePass: boolean
}

export interface CircuitLoadoutJson {
  schemaVersion: 'fuseray-loadout/v1'
  exportedAt: string
  exerciseId: ExerciseId
  title?: string
  mcbClosed: boolean
  wires: Omit<WireConnection, 'id'>[]
  positionOverrides?: Record<string, WirePoint>
  customComponents?: BoardComponentDef[]
}


