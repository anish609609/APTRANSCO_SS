/**
 * 33/11 kV Distribution Substation (Reference Model) - Provisional Site Configuration
 * Substation ID: REF-01
 * Prepared for APEPDCL · IIT Madras
 *
 * Single source of truth for identity, ratings, transformers, incomers,
 * 11 kV bus sections, feeders, capacitor banks, station transformer,
 * bays, assets, and verification checklist.
 * All values are marked PROVISIONAL pending pilot site field audit.
 */

import { SubstationAsset, SubstationBay, ProvisionalVerificationItem } from '../types/substation';

export const SUBSTATION_INFO = {
  id: 'REF-01',
  name: '33/11 kV Distribution Substation (Reference Model)',
  shortName: '33/11 kV Distribution SS',
  subtitle: 'Prepared for APEPDCL · IIT Madras',
  utility: 'APEPDCL (Eastern Power Distribution Company of Andhra Pradesh Limited)',
  publicIdentifier: 'REF-01',
  substationType: 'Unmanned, monitored from a SCADA control centre',
  region: 'Reference Model · Coordinates & Site Pending Pilot Selection',
  operatingMode: 'SIMULATION & DIGITAL IMAGE MONITORING',
  installedCapacityProvisionalMVA: 16, // 2 x 8 MVA (Provisional)
  transformerRatedMVA: 8,
  voltageClasses: ['33 kV (Incoming & Primary)', '11 kV (Distribution Feeders)', '0.433 kV (Station Service)'],
  nominalFrequencyHz: 50.0,
  nominalHV_KV: 33.0,
  nominalLV_KV: 11.0,
  operatingHV_KV: 33.2,
  operatingLV_KV: 11.05,
  defaultFeederPowerFactor: 0.906,
  normalAmbientTempC: 34.0,
  windingHotSpotAlarmC: 95,
  topOilAlarmC: 85,
  defaultOperator: 'Control Centre Operator (Demo)',
  scadaInterfaceStatus: 'SIMULATED_RTU_LINK',
  provisionalNotice:
    'Reference model with simulated telemetry. All ratings, bay allocations, and feeder loads are provisional until a real APEPDCL pilot substation is mapped.',
};

export interface TransformerConfig {
  id: string;
  name: string;
  shortLabel: string;
  ratedMVA: number;
  hvNominalKV: number;
  lvNominalKV: number;
  vectorGroup: string;
  coolingType: string;
  maxTap: number;
  normalTap: number;
  hvBreakerId: string;
  lvBreakerId: string;
  lvBusSectionId: 'BUS-11A' | 'BUS-11B';
  bayId: string;
  bayName: string;
  position3D: [number, number, number];
  isProvisional: boolean;
}

export const TRANSFORMER_CONFIGS: TransformerConfig[] = [
  {
    id: 'PTR-01',
    name: '8 MVA PTR-1 (33/11 kV)',
    shortLabel: 'PTR-1',
    ratedMVA: 8,
    hvNominalKV: 33,
    lvNominalKV: 11,
    vectorGroup: 'Dyn11',
    coolingType: 'ONAN/ONAF',
    maxTap: 17,
    normalTap: 9,
    hvBreakerId: 'CB-333',
    lvBreakerId: 'CB-111',
    lvBusSectionId: 'BUS-11A',
    bayId: 'BAY-33-PTR1',
    bayName: '33 kV PTR-1 HV Bay',
    position3D: [-8, 0, -0.5],
    isProvisional: true,
  },
  {
    id: 'PTR-02',
    name: '8 MVA PTR-2 (33/11 kV)',
    shortLabel: 'PTR-2',
    ratedMVA: 8,
    hvNominalKV: 33,
    lvNominalKV: 11,
    vectorGroup: 'Dyn11',
    coolingType: 'ONAN/ONAF',
    maxTap: 17,
    normalTap: 9,
    hvBreakerId: 'CB-334',
    lvBreakerId: 'CB-112',
    lvBusSectionId: 'BUS-11B',
    bayId: 'BAY-33-PTR2',
    bayName: '33 kV PTR-2 HV Bay',
    position3D: [8, 0, -0.5],
    isProvisional: true,
  },
];

export interface IncomerConfig {
  id: string;
  name: string;
  shortLabel: string;
  bayId: string;
  bayName: string;
  defaultState: 'CLOSED' | 'OPEN';
  roleLabel: string;
  position3D: [number, number, number];
}

export const INCOMER_CONFIGS: IncomerConfig[] = [
  {
    id: 'CB-331',
    name: 'CB-331 (33 kV Incomer-1)',
    shortLabel: 'Incomer-1',
    bayId: 'BAY-33-INC1',
    bayName: '33 kV Incomer-1 Bay',
    defaultState: 'CLOSED',
    roleLabel: 'In Service (Primary 33 kV Feed)',
    position3D: [-8, 0, -11],
  },
  {
    id: 'CB-332',
    name: 'CB-332 (33 kV Incomer-2)',
    shortLabel: 'Incomer-2',
    bayId: 'BAY-33-INC2',
    bayName: '33 kV Incomer-2 Bay',
    defaultState: 'OPEN',
    roleLabel: 'Standby (Normally Open)',
    position3D: [8, 0, -11],
  },
];

export interface FeederConfig {
  id: string;
  name: string;
  category: string;
  busSectionId: 'BUS-11A' | 'BUS-11B';
  breakerId: string;
  bayId: string;
  bayName: string;
  nominalMW: number;
  powerFactor: number;
  breakerRating: string;
  position3D: [number, number, number];
  isProvisional: boolean;
}

export const FEEDER_CONFIGS: FeederConfig[] = [
  {
    id: 'F1',
    name: 'F1 Residential',
    category: 'Residential',
    busSectionId: 'BUS-11A',
    breakerId: 'CB-F1',
    bayId: 'BAY-11-F1',
    bayName: '11 kV Section A · F1 Residential Bay',
    nominalMW: 1.8,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [-16, 0, 10.5],
    isProvisional: true,
  },
  {
    id: 'F2',
    name: 'F2 Commercial',
    category: 'Commercial',
    busSectionId: 'BUS-11A',
    breakerId: 'CB-F2',
    bayId: 'BAY-11-F2',
    bayName: '11 kV Section A · F2 Commercial Bay',
    nominalMW: 1.6,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [-11, 0, 10.5],
    isProvisional: true,
  },
  {
    id: 'F3',
    name: 'F3 Hospital & Water Works',
    category: 'Hospital & Water Works',
    busSectionId: 'BUS-11A',
    breakerId: 'CB-F3',
    bayId: 'BAY-11-F3',
    bayName: '11 kV Section A · F3 Hospital & Water Works Bay',
    nominalMW: 1.3,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [-6, 0, 10.5],
    isProvisional: true,
  },
  {
    id: 'F4',
    name: 'F4 Industrial',
    category: 'Industrial',
    busSectionId: 'BUS-11B',
    breakerId: 'CB-F4',
    bayId: 'BAY-11-F4',
    bayName: '11 kV Section B · F4 Industrial Bay',
    nominalMW: 2.2,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [6, 0, 10.5],
    isProvisional: true,
  },
  {
    id: 'F5',
    name: 'F5 Agriculture',
    category: 'Agriculture',
    busSectionId: 'BUS-11B',
    breakerId: 'CB-F5',
    bayId: 'BAY-11-F5',
    bayName: '11 kV Section B · F5 Agriculture Bay',
    nominalMW: 1.2,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [11, 0, 10.5],
    isProvisional: true,
  },
  {
    id: 'F6',
    name: 'F6 Semi-urban',
    category: 'Semi-urban',
    busSectionId: 'BUS-11B',
    breakerId: 'CB-F6',
    bayId: 'BAY-11-F6',
    bayName: '11 kV Section B · F6 Semi-urban Bay',
    nominalMW: 1.3,
    powerFactor: 0.906,
    breakerRating: '12 kV, 800 A, 25 kA Outdoor Vacuum Breaker (Provisional)',
    position3D: [16, 0, 10.5],
    isProvisional: true,
  },
];

export interface CapacitorConfig {
  id: string;
  name: string;
  busSectionId: 'BUS-11A' | 'BUS-11B';
  ratedMVAR: number;
  bayId: string;
  bayName: string;
  position3D: [number, number, number];
}

export const CAPACITOR_CONFIGS: CapacitorConfig[] = [
  {
    id: 'CAP-01',
    name: '1 MVAR Capacitor Bank (Section A)',
    busSectionId: 'BUS-11A',
    ratedMVAR: 1.0,
    bayId: 'BAY-11-CAP1',
    bayName: '11 kV Section A Capacitor Bank Bay',
    position3D: [-16, 0, 4.0],
  },
  {
    id: 'CAP-02',
    name: '1 MVAR Capacitor Bank (Section B)',
    busSectionId: 'BUS-11B',
    ratedMVAR: 1.0,
    bayId: 'BAY-11-CAP2',
    bayName: '11 kV Section B Capacitor Bank Bay',
    position3D: [16, 0, 4.0],
  },
];

export const STATION_TRANSFORMER_CONFIG = {
  id: 'ST-01',
  name: '100 kVA Station Transformer (11/0.433 kV)',
  ratedKVA: 100,
  hvNominalKV: 11.0,
  lvNominalV: 433,
  busSectionId: 'BUS-11A' as const,
  bayId: 'BAY-11-ST1',
  bayName: '11 kV Station Service Bay',
  position3D: [-16, 0, -0.5] as [number, number, number],
};

export const BUSBAR_CONFIGS = [
  {
    id: 'BUS-33',
    name: '33 kV Single Main Bus',
    shortLabel: '33 kV Bus',
    voltageLevel: '33kV' as const,
    nominalKV: 33.0,
    operatingKV: 33.2,
    bayId: 'BAY-33-BUS',
    bayName: '33 kV Single Busbar',
  },
  {
    id: 'BUS-11A',
    name: '11 kV Bus Section A',
    shortLabel: '11 kV Bus A',
    voltageLevel: '11kV' as const,
    nominalKV: 11.0,
    operatingKV: 11.05,
    bayId: 'BAY-11-CPL',
    bayName: '11 kV Bus Section A & Coupler',
  },
  {
    id: 'BUS-11B',
    name: '11 kV Bus Section B',
    shortLabel: '11 kV Bus B',
    voltageLevel: '11kV' as const,
    nominalKV: 11.0,
    operatingKV: 11.05,
    bayId: 'BAY-11-CPL',
    bayName: '11 kV Bus Section B & Coupler',
  },
];

export const BUS_COUPLER_CONFIG = {
  id: 'CB-110',
  name: 'CB-110 (11 kV Bus Coupler)',
  bayId: 'BAY-11-CPL',
  bayName: '11 kV Bus Coupler Bay',
  defaultState: 'OPEN' as const,
  position3D: [0, 0, 7.0] as [number, number, number],
};

export const TREND_ASSET_OPTIONS = [
  ...TRANSFORMER_CONFIGS.map((t) => ({
    id: t.id,
    label: `${t.id} (${t.ratedMVA} MVA Power Transformer)`,
    kind: 'TRANSFORMER' as const,
  })),
  ...BUSBAR_CONFIGS.map((b) => ({
    id: b.id,
    label: `${b.id} (${b.name})`,
    kind: 'BUSBAR' as const,
  })),
  ...FEEDER_CONFIGS.map((f) => ({
    id: f.id,
    label: `${f.name} (11 kV Feeder)`,
    kind: 'FEEDER' as const,
  })),
];

export const INITIAL_BAYS: SubstationBay[] = [
  // 33 kV Bays
  {
    id: 'BAY-33-INC1',
    name: '33 kV Incomer-1 Bay',
    voltageLevel: '33kV',
    bayType: 'INCOMER',
    associatedLineOrUnit: '33 kV Incomer-1 (In Service)',
    assetIds: ['CB-331'],
    isProvisional: true,
  },
  {
    id: 'BAY-33-INC2',
    name: '33 kV Incomer-2 Bay',
    voltageLevel: '33kV',
    bayType: 'INCOMER',
    associatedLineOrUnit: '33 kV Incomer-2 (Standby)',
    assetIds: ['CB-332'],
    isProvisional: true,
  },
  {
    id: 'BAY-33-PTR1',
    name: '33 kV PTR-1 HV Bay',
    voltageLevel: '33kV',
    bayType: 'TRANSFORMER',
    associatedLineOrUnit: '8 MVA PTR-1 (33/11 kV)',
    assetIds: ['PTR-01', 'CB-333'],
    isProvisional: true,
  },
  {
    id: 'BAY-33-PTR2',
    name: '33 kV PTR-2 HV Bay',
    voltageLevel: '33kV',
    bayType: 'TRANSFORMER',
    associatedLineOrUnit: '8 MVA PTR-2 (33/11 kV)',
    assetIds: ['PTR-02', 'CB-334'],
    isProvisional: true,
  },
  // 11 kV LV Transformer & Coupler Bays
  {
    id: 'BAY-11-PTR1',
    name: '11 kV PTR-1 LV Bay (Section A)',
    voltageLevel: '11kV',
    bayType: 'TRANSFORMER',
    associatedLineOrUnit: '8 MVA PTR-1 LV Secondary -> BUS-11A',
    assetIds: ['CB-111'],
    isProvisional: true,
  },
  {
    id: 'BAY-11-PTR2',
    name: '11 kV PTR-2 LV Bay (Section B)',
    voltageLevel: '11kV',
    bayType: 'TRANSFORMER',
    associatedLineOrUnit: '8 MVA PTR-2 LV Secondary -> BUS-11B',
    assetIds: ['CB-112'],
    isProvisional: true,
  },
  {
    id: 'BAY-11-CPL',
    name: '11 kV Bus Coupler & Sections',
    voltageLevel: '11kV',
    bayType: 'BUS_COUPLER',
    associatedLineOrUnit: 'BUS-11A / BUS-11B Tie (Normally Open)',
    assetIds: ['CB-110', 'BUS-11A', 'BUS-11B'],
    isProvisional: true,
  },
  // 11 kV Feeders
  ...FEEDER_CONFIGS.map((f) => ({
    id: f.bayId,
    name: f.bayName,
    voltageLevel: '11kV' as const,
    bayType: 'FEEDER' as const,
    associatedLineOrUnit: `${f.name} (${f.nominalMW.toFixed(1)} MW Provisional)`,
    assetIds: [f.breakerId],
    isProvisional: true,
  })),
  // 11 kV Capacitor Banks & Station Service
  ...CAPACITOR_CONFIGS.map((c) => ({
    id: c.bayId,
    name: c.bayName,
    voltageLevel: '11kV' as const,
    bayType: 'CAPACITOR_BANK' as const,
    associatedLineOrUnit: `${c.ratedMVAR} MVAR Switched Capacitor Bank`,
    assetIds: [c.id],
    isProvisional: true,
  })),
  {
    id: STATION_TRANSFORMER_CONFIG.bayId,
    name: STATION_TRANSFORMER_CONFIG.bayName,
    voltageLevel: '11kV',
    bayType: 'STATION_SERVICE',
    associatedLineOrUnit: '100 kVA 11/0.433 kV Auxiliary Supply',
    assetIds: [STATION_TRANSFORMER_CONFIG.id],
    isProvisional: true,
  },
];

export const INITIAL_ASSETS: SubstationAsset[] = [
  // 1. Power Transformers (8 MVA, 33/11 kV, Dyn11, ONAN/ONAF, 17-tap OLTC, no tertiary)
  {
    id: 'PTR-01',
    name: '8 MVA PTR-1 (33/11 kV)',
    bayId: 'BAY-33-PTR1',
    bayName: '33 kV PTR-1 HV Bay',
    voltageLevel: '33kV',
    type: 'POWER_TRANSFORMER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification:
      '8 MVA, 33/11 kV, Dyn11, ONAN/ONAF, 17-Tap OLTC, No Tertiary Winding (Provisional)',
    position3D: [-8, 0, -0.5],
    sldCoordinates: { x: 350, y: 245 },
    telemetryPoints: {},
  },
  {
    id: 'PTR-02',
    name: '8 MVA PTR-2 (33/11 kV)',
    bayId: 'BAY-33-PTR2',
    bayName: '33 kV PTR-2 HV Bay',
    voltageLevel: '33kV',
    type: 'POWER_TRANSFORMER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification:
      '8 MVA, 33/11 kV, Dyn11, ONAN/ONAF, 17-Tap OLTC, No Tertiary Winding (Provisional)',
    position3D: [8, 0, -0.5],
    sldCoordinates: { x: 850, y: 245 },
    telemetryPoints: {},
  },

  // 2. 33 kV Vacuum Circuit Breakers (36 kV, 1250 A, 25 kA)
  {
    id: 'CB-331',
    name: 'CB-331 (33 kV Incomer-1 VCB)',
    bayId: 'BAY-33-INC1',
    bayName: '33 kV Incomer-1 Bay',
    voltageLevel: '33kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '36 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker (Provisional)',
    position3D: [-8, 0, -11],
    sldCoordinates: { x: 350, y: 55 },
    telemetryPoints: {},
  },
  {
    id: 'CB-332',
    name: 'CB-332 (33 kV Incomer-2 VCB)',
    bayId: 'BAY-33-INC2',
    bayName: '33 kV Incomer-2 Bay',
    voltageLevel: '33kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '36 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker, Standby (Provisional)',
    position3D: [8, 0, -11],
    sldCoordinates: { x: 850, y: 55 },
    telemetryPoints: {},
  },
  {
    id: 'CB-333',
    name: 'CB-333 (PTR-1 HV VCB)',
    bayId: 'BAY-33-PTR1',
    bayName: '33 kV PTR-1 HV Bay',
    voltageLevel: '33kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '36 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker (Provisional)',
    position3D: [-8, 0, -5.5],
    sldCoordinates: { x: 350, y: 155 },
    telemetryPoints: {},
  },
  {
    id: 'CB-334',
    name: 'CB-334 (PTR-2 HV VCB)',
    bayId: 'BAY-33-PTR2',
    bayName: '33 kV PTR-2 HV Bay',
    voltageLevel: '33kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '36 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker (Provisional)',
    position3D: [8, 0, -5.5],
    sldCoordinates: { x: 850, y: 155 },
    telemetryPoints: {},
  },

  // 3. 11 kV Transformer LV & Bus Coupler Vacuum Breakers (12 kV, 1250 A, 25 kA)
  {
    id: 'CB-111',
    name: 'CB-111 (PTR-1 LV VCB)',
    bayId: 'BAY-11-PTR1',
    bayName: '11 kV PTR-1 LV Bay (Section A)',
    voltageLevel: '11kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '12 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker (Provisional)',
    position3D: [-8, 0, 4.0],
    sldCoordinates: { x: 350, y: 335 },
    telemetryPoints: {},
  },
  {
    id: 'CB-112',
    name: 'CB-112 (PTR-2 LV VCB)',
    bayId: 'BAY-11-PTR2',
    bayName: '11 kV PTR-2 LV Bay (Section B)',
    voltageLevel: '11kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '12 kV, 1250 A, 25 kA, Outdoor Vacuum Circuit Breaker (Provisional)',
    position3D: [8, 0, 4.0],
    sldCoordinates: { x: 850, y: 335 },
    telemetryPoints: {},
  },
  {
    id: 'CB-110',
    name: 'CB-110 (11 kV Bus Coupler VCB)',
    bayId: 'BAY-11-CPL',
    bayName: '11 kV Bus Coupler & Sections',
    voltageLevel: '11kV',
    type: 'CIRCUIT_BREAKER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '12 kV, 1250 A, 25 kA, Bus Coupler Vacuum Breaker, Normally Open (Provisional)',
    position3D: [0, 0, 7.0],
    sldCoordinates: { x: 600, y: 390 },
    telemetryPoints: {},
  },

  // 4. 11 kV Feeder Vacuum Circuit Breakers (12 kV, 800 A, 25 kA)
  ...FEEDER_CONFIGS.map((f, idx) => ({
    id: f.breakerId,
    name: `${f.breakerId} (${f.name})`,
    bayId: f.bayId,
    bayName: f.bayName,
    voltageLevel: '11kV' as const,
    type: 'CIRCUIT_BREAKER' as const,
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: f.breakerRating,
    position3D: f.position3D,
    sldCoordinates: {
      x: idx < 3 ? 130 + idx * 135 : 700 + (idx - 3) * 135,
      y: 470,
    },
    telemetryPoints: {},
  })),

  // 5. 11 kV Capacitor Banks (1 MVAR per section)
  ...CAPACITOR_CONFIGS.map((c, idx) => ({
    id: c.id,
    name: c.name,
    bayId: c.bayId,
    bayName: c.bayName,
    voltageLevel: '11kV' as const,
    type: 'CAPACITOR_BANK' as const,
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '1 MVAR, 11 kV, Switched Shunt Capacitor Bank with Series Reactor (Provisional)',
    position3D: c.position3D,
    sldCoordinates: { x: idx === 0 ? 500 : 1090, y: 470 },
    telemetryPoints: {},
  })),

  // 6. Station Auxiliary Transformer
  {
    id: STATION_TRANSFORMER_CONFIG.id,
    name: STATION_TRANSFORMER_CONFIG.name,
    bayId: STATION_TRANSFORMER_CONFIG.bayId,
    bayName: STATION_TRANSFORMER_CONFIG.bayName,
    voltageLevel: '11kV',
    type: 'STATION_TRANSFORMER',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '100 kVA, 11/0.433 kV, Dyn11, ONAN Station Auxiliary Transformer (Provisional)',
    position3D: STATION_TRANSFORMER_CONFIG.position3D,
    sldCoordinates: { x: 40, y: 470 },
    telemetryPoints: {},
  },

  // 7. Busbars
  {
    id: 'BUS-33',
    name: '33 kV Single Main Bus',
    bayId: 'BAY-33-INC1',
    bayName: '33 kV Switchyard Main Bus',
    voltageLevel: '33kV',
    type: 'BUSBAR',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '33 kV ACSR / Tubular Busbar, Nominal 33 kV, Continuous 1250 A (Provisional)',
    position3D: [0, 5.5, -8.5],
    sldCoordinates: { x: 600, y: 105 },
    telemetryPoints: {},
  },
  {
    id: 'BUS-11A',
    name: '11 kV Bus Section A',
    bayId: 'BAY-11-CPL',
    bayName: '11 kV Bus Section A',
    voltageLevel: '11kV',
    type: 'BUSBAR',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '11 kV Tubular / Strung Bus Section A, Nominal 11 kV, 1250 A (Provisional)',
    position3D: [-10, 4.2, 7.0],
    sldCoordinates: { x: 300, y: 390 },
    telemetryPoints: {},
  },
  {
    id: 'BUS-11B',
    name: '11 kV Bus Section B',
    bayId: 'BAY-11-CPL',
    bayName: '11 kV Bus Section B',
    voltageLevel: '11kV',
    type: 'BUSBAR',
    isProvisional: true,
    manufacturer: 'Provisional (Unassigned Manufacturer)',
    commissioningYear: 'Provisional',
    ratingSpecification: '11 kV Tubular / Strung Bus Section B, Nominal 11 kV, 1250 A (Provisional)',
    position3D: [10, 4.2, 7.0],
    sldCoordinates: { x: 900, y: 390 },
    telemetryPoints: {},
  },
];

export const INITIAL_VERIFICATION_CHECKLIST: ProvisionalVerificationItem[] = [
  {
    id: 'VER-001',
    category: 'EQUIPMENT_SPEC',
    item: 'Power Transformer Capacity, Vector Group & OLTC (PTR-01, PTR-02)',
    provisionalAssumption: 'Two 8 MVA, 33/11 kV, Dyn11, ONAN/ONAF transformers with 17-tap OLTC and no tertiary winding.',
    fieldVerificationNeeded: 'Verify nameplate MVA, impedance voltage (%Z), tap range, OTI/WTI alarm trip settings, and Buchholz relay contacts at pilot APEPDCL substation.',
    status: 'PENDING_SITE_VERIFICATION',
    updatedAt: '2026-12-30',
  },
  {
    id: 'VER-002',
    category: 'BAY_CONFIGURATION',
    item: '33 kV Incomer & 11 kV Split-Bus Coupler Arrangement',
    provisionalAssumption: '33 kV single bus with CB-331 Incomer-1 (closed) and CB-332 Incomer-2 (open standby); 11 kV split bus (BUS-11A / BUS-11B) with CB-110 normally open.',
    fieldVerificationNeeded: 'Confirm actual 33 kV auto-changeover interlock logic and 11 kV bus-coupler interlocking scheme from APEPDCL single-line drawing.',
    status: 'PENDING_SITE_VERIFICATION',
    updatedAt: '2026-12-30',
  },
  {
    id: 'VER-003',
    category: 'TOPOLOGY',
    item: '11 kV Feeder Designations, Load Mix & Vacuum Breaker Ratings',
    provisionalAssumption: 'Six 11 kV feeders (F1–F3 on Section A, F4–F6 on Section B) with 12 kV, 800 A, 25 kA VCBs; 1250 A VCBs on PTR LV/coupler; 36 kV, 1250 A, 25 kA VCBs on 33 kV.',
    fieldVerificationNeeded: 'Audit exact feeder names, CT ratios, relay pickup settings (50/51, 50N/51N), and feeder categories with APEPDCL field division.',
    status: 'PENDING_SITE_VERIFICATION',
    updatedAt: '2026-12-30',
  },
  {
    id: 'VER-004',
    category: 'EQUIPMENT_SPEC',
    item: 'Capacitor Banks (CAP-01, CAP-02) & 100 kVA Station Transformer',
    provisionalAssumption: 'One 1 MVAR 11 kV capacitor bank per bus section (2 MVAR total) plus one 100 kVA, 11/0.433 kV station service transformer on Section A.',
    fieldVerificationNeeded: 'Verify capacitor bank stage switching, detuning reactor %, and station AC/DC auxiliary distribution panel wiring on site.',
    status: 'PENDING_SITE_VERIFICATION',
    updatedAt: '2026-12-30',
  },
  {
    id: 'VER-005',
    category: 'TELEMETRY_MAP',
    item: 'SCADA RTU (IEC 60870-5-104) & IEC 61850 Point Mapping',
    provisionalAssumption: 'Unmanned RTU reporting over IEC 60870-5-104 to Control Centre; optional future IEC 61850 MMS / GOOSE / SV mappings (YPTR.HPTmp, SIML.Tmp marked to verify).',
    fieldVerificationNeeded: 'Confirm RTU IOA list, IED logical node/data object names from station CID/SCD files, and telemetry scan rates at APEPDCL SCADA control centre.',
    status: 'PENDING_SITE_VERIFICATION',
    updatedAt: '2026-12-30',
  },
];
