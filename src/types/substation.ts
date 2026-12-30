/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Domain types prepared for APEPDCL · IIT Madras (Provisional Reference Model)
 */

export type VoltageLevel = '33kV' | '11kV';

export type AssetType =
  | 'POWER_TRANSFORMER'
  | 'STATION_TRANSFORMER'
  | 'CIRCUIT_BREAKER'
  | 'DISCONNECTOR'
  | 'EARTHING_SWITCH'
  | 'BUSBAR'
  | 'CAPACITOR_BANK'
  | 'CURRENT_TRANSFORMER'
  | 'VOLTAGE_TRANSFORMER'
  | 'SURGE_ARRESTER';

export type BreakerState = 'CLOSED' | 'OPEN' | 'INTERMEDIATE' | 'UNKNOWN';
export type DisconnectorState = 'CLOSED' | 'OPEN' | 'MOTOR_OPERATING';
export type EarthSwitchState = 'OPEN' | 'CLOSED';

export type QualityState = 'GOOD' | 'STALE' | 'SUSPECT' | 'COMM_FAIL' | 'ESTIMATED';
export type DataProvenance = 'SIMULATED_PHYSICS' | 'DERIVED_MODEL' | 'PROVISIONAL_DEFAULT' | 'SCADA_IMPORT_MOCK';

export type AlarmSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR' | 'WARNING' | 'INFO';
export type AlarmStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'CLEARED';

export interface MeasurementReading {
  pointId: string;
  name: string;
  value: number;
  unit: string;
  quality: QualityState;
  provenance: DataProvenance;
  timestamp: string; // ISO string
  warningHigh?: number;
  criticalHigh?: number;
  warningLow?: number;
  criticalLow?: number;
}

export interface TransformerTelemetry {
  hvVoltageKV: number;
  lvVoltageKV: number;
  hvCurrentA: number;
  lvCurrentA: number;
  activePowerMW: number;
  reactivePowerMVAR: number;
  apparentPowerMVA: number;
  powerFactor: number;
  topOilTempC: number;
  windingHotSpotTempC: number;
  ambientTempC: number;
  tapPosition: number;
  maxTap: number;
  coolingStage: 'ONAN' | 'ONAF';
  oilLevelPercent: number;
  energized: boolean;
  dga: {
    hydrogenH2: number;      // ppm
    methaneCH4: number;       // ppm
    acetyleneC2H2: number;    // ppm
    ethyleneC2H4: number;     // ppm
    ethaneC2H6: number;       // ppm
    carbonMonoxideCO: number; // ppm
    carbonDioxideCO2: number; // ppm
    totalCombustibleGas: number; // ppm
    duvalDiagnosis: string;
    duvalZone: string;
  };
  healthIndexScore: number; // 0-100
}

export interface BreakerTelemetry {
  state: BreakerState;
  contactWearPercent: number; // Vacuum interrupter contact erosion % (0-100)
  springCharged: boolean;
  tripCoilHealthy: boolean;
  operatingCounter: number;
  currentA: number;
  accumulatedDutyKA2s: number;
  closingTimeMs: number;
  openingTimeMs: number;
}

export interface DisconnectorTelemetry {
  state: DisconnectorState;
  interlockSatisfied: boolean;
  motorCurrentA: number;
  auxiliarySwitchContactGood: boolean;
}

export interface BusbarTelemetry {
  phaseVoltageR_KV: number;
  phaseVoltageY_KV: number;
  phaseVoltageB_KV: number;
  frequencyHz: number;
  differentialCurrentA: number;
  energized: boolean;
}

export interface CapacitorBankTelemetry {
  ratedMVAR: number;
  reactivePowerMVAR: number;
  voltageKV: number;
  currentA: number;
  energized: boolean;
  stagesOnline: number;
}

export interface FeederTelemetry {
  feederId: string;
  name: string;
  category: string;
  breakerId: string;
  busSectionId: string;
  activePowerMW: number;
  reactivePowerMVAR: number;
  apparentPowerMVA: number;
  currentA: number;
  powerFactor: number;
  energized: boolean;
}

export interface StationTransformerTelemetry {
  hvVoltageKV: number;
  lvVoltageV: number;
  apparentPowerKVA: number;
  activePowerKW: number;
  oilTempC: number;
  energized: boolean;
}

export interface SubstationAsset {
  id: string; // e.g. "PTR-01", "CB-331", "CAP-01"
  name: string;
  bayId: string;
  bayName: string;
  voltageLevel: VoltageLevel;
  type: AssetType;
  isProvisional: boolean;
  manufacturer?: string;
  commissioningYear?: string;
  ratingSpecification: string;
  position3D: [number, number, number]; // [x, y, z] in switchyard 3D coordinate space
  rotation3D?: [number, number, number];
  sldCoordinates: { x: number; y: number }; // Relative position on Single-Line Diagram
  telemetryPoints: Record<string, MeasurementReading>;
}

export interface SubstationBay {
  id: string;
  name: string;
  voltageLevel: VoltageLevel;
  bayType: 'INCOMER' | 'TRANSFORMER' | 'FEEDER' | 'BUS_COUPLER' | 'CAPACITOR_BANK' | 'STATION_SERVICE';
  associatedLineOrUnit: string;
  assetIds: string[];
  isProvisional: boolean;
}

export interface SubstationAlarm {
  id: string;
  timestamp: string;
  assetId: string;
  assetName: string;
  bayName: string;
  severity: AlarmSeverity;
  status: AlarmStatus;
  message: string;
  readingValue?: number;
  readingUnit?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export interface TelemetryHistoryRecord {
  timestamp: string;
  assetId: string;
  metric: string;
  value: number;
  quality: QualityState;
}

export interface SimulationFaultScenario {
  id: string;
  title: string;
  description: string;
  category: 'THERMAL' | 'ELECTRICAL' | 'DGA' | 'COMMUNICATION' | 'NORMAL';
  timeCompressed?: boolean;
  active: boolean;
}

export interface ProvisionalVerificationItem {
  id: string;
  category: 'EQUIPMENT_SPEC' | 'BAY_CONFIGURATION' | 'TOPOLOGY' | 'TELEMETRY_MAP' | 'SINGLE_LINE';
  item: string;
  provisionalAssumption: string;
  fieldVerificationNeeded: string;
  status: 'PENDING_SITE_VERIFICATION' | 'CONFIRMED' | 'DISCREPANCY_FLAGGED';
  updatedAt: string;
}
