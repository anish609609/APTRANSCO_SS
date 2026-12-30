/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Real-time Telemetry Simulator & Physics Engine
 *
 * Calculates feeder and transformer loads dynamically from siteData.ts:
 * - Transformer load = sum of connected feeder loads minus section capacitor MVAR
 * - Feeder power factor ~ 0.906
 * - Current = S / (sqrt(3) * V)
 * - Full-precision thermal storage (rounded only for display) with 8 MVA rating
 */

import {
  TransformerTelemetry,
  BreakerTelemetry,
  DisconnectorTelemetry,
  BusbarTelemetry,
  CapacitorBankTelemetry,
  FeederTelemetry,
  StationTransformerTelemetry,
  QualityState,
  SimulationFaultScenario,
  SubstationAlarm,
  TelemetryHistoryRecord,
} from '../types/substation';
import {
  SUBSTATION_INFO,
  TRANSFORMER_CONFIGS,
  INCOMER_CONFIGS,
  FEEDER_CONFIGS,
  CAPACITOR_CONFIGS,
  STATION_TRANSFORMER_CONFIG,
  BUSBAR_CONFIGS,
  BUS_COUPLER_CONFIG,
} from '../config/siteData';

export interface TelemetryState {
  timestamp: string;
  gridFrequencyHz: number;
  totalThroughputMW: number;
  totalReactivePowerMVAR: number;
  ambientTempC: number;
  quality: QualityState;
  transformers: Record<string, TransformerTelemetry>;
  breakers: Record<string, BreakerTelemetry>;
  disconnectors: Record<string, DisconnectorTelemetry>;
  busbars: Record<string, BusbarTelemetry>;
  capacitors: Record<string, CapacitorBankTelemetry>;
  feeders: Record<string, FeederTelemetry>;
  stationTransformer: StationTransformerTelemetry;
  activeScenarioId: string;
  scenarioStep: number;
  scenarioStatusNote: string;
}

export const FAULT_SCENARIOS: SimulationFaultScenario[] = [
  {
    id: 'NORMAL',
    title: 'a) Normal Operation',
    description: 'Balanced 33/11 kV operation: ~9.4 MW / 2.4 MVAR total, ~4.85 MVA (61%) per PTR.',
    category: 'NORMAL',
    active: true,
  },
  {
    id: 'COASTAL_SUMMER',
    title: 'b) Coastal Summer Peak (42.5°C Ambient)',
    description: '42.5 °C coastal ambient elevates PTR top-oil and winding hot-spot temperatures (~78 °C).',
    category: 'THERMAL',
    active: false,
  },
  {
    id: 'OVERLOAD_PTR1',
    title: 'c) PTR-1 Overload (9.0 MVA, 113%)',
    description: 'Heavy Section A feeder demand loads PTR-01 to ~9.0 MVA (113%), hot-spot ~102 °C with WTI alarm.',
    category: 'THERMAL',
    active: false,
  },
  {
    id: 'INCOMER1_FAIL',
    title: 'd) 33 kV Incomer-1 Failure',
    description: 'CB-331 opens, substation goes dead, then standby CB-332 closes after 8 steps (Time compressed for demo).',
    category: 'ELECTRICAL',
    timeCompressed: true,
    active: false,
  },
  {
    id: 'PTR1_TRIP',
    title: 'e) PTR-1 Trip & Bus Coupler Transfer',
    description: 'CB-333 & CB-111 trip open, CB-110 closes after 5 steps; PTR-2 carries ~9.7 MVA (121%, ~108 °C).',
    category: 'ELECTRICAL',
    timeCompressed: true,
    active: false,
  },
  {
    id: 'FEEDER_F5_TRIP',
    title: 'f) Feeder F5 Earth-Fault Trip',
    description: '11 kV Feeder F5 (Agriculture) trips on earth fault; F5 drops to 0 MW and total falls to ~8.2 MW.',
    category: 'ELECTRICAL',
    active: false,
  },
  {
    id: 'PTR2_DGA_RISE',
    title: 'g) PTR-2 Oil Gas Rise (Duval Zone T2)',
    description: 'CH4 -> 120, C2H4 -> 90, C2H2 -> 2 ppm; Duval Triangle 1 Zone T2 (300–700 °C), lower health & alarm.',
    category: 'DGA',
    timeCompressed: true,
    active: false,
  },
  {
    id: 'RTU_COMM_LOSS',
    title: 'h) RTU Communication Loss',
    description: 'Simulated IEC 60870-5-104 RTU link dropout; telemetry quality transitions to STALE / COMM_FAIL.',
    category: 'COMMUNICATION',
    active: false,
  },
];

export function classifyDuvalTriangle1(
  ch4: number,
  c2h4: number,
  c2h2: number
): { pctCH4: number; pctC2H4: number; pctC2H2: number; zone: string; diagnosis: string } {
  const sum = ch4 + c2h4 + c2h2;
  if (sum <= 0) {
    return { pctCH4: 0, pctC2H4: 0, pctC2H2: 0, zone: 'Normal', diagnosis: 'Normal / Healthy' };
  }
  const pctCH4 = (ch4 / sum) * 100;
  const pctC2H4 = (c2h4 / sum) * 100;
  const pctC2H2 = (c2h2 / sum) * 100;

  let zone = 'DT';
  let diagnosis = 'Zone DT (Mixed Thermal & Electrical Fault)';

  if (pctCH4 >= 98) {
    zone = 'PD';
    diagnosis = 'Zone PD (Partial Discharge)';
  } else if (pctC2H2 < 4 && pctC2H4 < 20) {
    zone = 'T1';
    diagnosis = 'Zone T1 (Thermal Fault < 300 °C)';
  } else if (pctC2H2 < 4 && pctC2H4 >= 20 && pctC2H4 < 50) {
    zone = 'T2';
    diagnosis = 'Zone T2 (Thermal Fault 300–700 °C)';
  } else if (pctC2H2 < 15 && pctC2H4 >= 50) {
    zone = 'T3';
    diagnosis = 'Zone T3 (Thermal Fault > 700 °C)';
  } else if (pctC2H4 < 23 && pctC2H2 >= 13) {
    zone = 'D1';
    diagnosis = 'Zone D1 (Low-Energy Discharge)';
  } else if ((pctC2H4 >= 23 && pctC2H4 < 40 && pctC2H2 >= 13) || (pctC2H4 >= 40 && pctC2H2 >= 29)) {
    zone = 'D2';
    diagnosis = 'Zone D2 (High-Energy Discharge / Arcing)';
  }

  return { pctCH4, pctC2H4, pctC2H2, zone, diagnosis };
}

class TelemetryEngine {
  private state: TelemetryState;
  private history: TelemetryHistoryRecord[] = [];
  private maxHistoryPerMetric = 60;
  private listeners: Array<(state: TelemetryState) => void> = [];
  private alarmListeners: Array<(alarm: SubstationAlarm) => void> = [];
  private resetAlarmListeners: Array<() => void> = [];
  private timer: number | null = null;
  private simulationSpeed = 1; // 1x, 2x, 5x
  private isPaused = false;
  private simStep = 0;
  private emittedAlarms = new Set<string>();

  constructor() {
    this.state = this.buildInitialNominalState();
    this.recomputeNetwork(false, true);
    this.seedInitialHistory();
  }

  private createNominalBreaker(state: 'CLOSED' | 'OPEN', counter: number, wearPct: number): BreakerTelemetry {
    return {
      state,
      contactWearPercent: wearPct,
      springCharged: true,
      tripCoilHealthy: true,
      operatingCounter: counter,
      currentA: 0,
      accumulatedDutyKA2s: Math.round(wearPct * 12),
      closingTimeMs: 42,
      openingTimeMs: 28,
    };
  }

  private buildInitialNominalState(): TelemetryState {
    const now = new Date().toISOString();
    const ambient = SUBSTATION_INFO.normalAmbientTempC;

    const breakers: Record<string, BreakerTelemetry> = {};
    INCOMER_CONFIGS.forEach((inc, idx) => {
      breakers[inc.id] = this.createNominalBreaker(inc.defaultState, idx === 0 ? 112 : 24, idx === 0 ? 6.2 : 2.1);
    });
    TRANSFORMER_CONFIGS.forEach((tx, idx) => {
      breakers[tx.hvBreakerId] = this.createNominalBreaker('CLOSED', 74 + idx * 11, 4.8 + idx * 0.7);
      breakers[tx.lvBreakerId] = this.createNominalBreaker('CLOSED', 92 + idx * 14, 5.4 + idx * 0.8);
    });
    breakers[BUS_COUPLER_CONFIG.id] = this.createNominalBreaker(BUS_COUPLER_CONFIG.defaultState, 31, 3.0);
    FEEDER_CONFIGS.forEach((f, idx) => {
      breakers[f.breakerId] = this.createNominalBreaker('CLOSED', 180 + idx * 27, 7.1 + idx * 0.9);
    });

    const busbars: Record<string, BusbarTelemetry> = {};
    BUSBAR_CONFIGS.forEach((b) => {
      busbars[b.id] = {
        phaseVoltageR_KV: b.operatingKV,
        phaseVoltageY_KV: b.operatingKV - 0.03,
        phaseVoltageB_KV: b.operatingKV + 0.02,
        frequencyHz: SUBSTATION_INFO.nominalFrequencyHz,
        differentialCurrentA: 0.4,
        energized: true,
      };
    });

    const transformers: Record<string, TransformerTelemetry> = {};
    TRANSFORMER_CONFIGS.forEach((tx, idx) => {
      const h2 = idx === 0 ? 21 : 24;
      const ch4 = idx === 0 ? 16 : 18;
      const c2h2 = idx === 0 ? 0.1 : 0.2;
      const c2h4 = idx === 0 ? 4 : 4;
      const c2h6 = idx === 0 ? 10 : 12;
      const co = idx === 0 ? 185 : 195;
      const co2 = idx === 0 ? 1540 : 1680;
      const tcg = h2 + ch4 + c2h2 + c2h4 + c2h6 + co;

      transformers[tx.id] = {
        hvVoltageKV: SUBSTATION_INFO.operatingHV_KV,
        lvVoltageKV: SUBSTATION_INFO.operatingLV_KV,
        hvCurrentA: 0,
        lvCurrentA: 0,
        activePowerMW: 0,
        reactivePowerMVAR: 0,
        apparentPowerMVA: 0,
        powerFactor: 0.97,
        topOilTempC: ambient + 25.4,
        windingHotSpotTempC: ambient + 35.3,
        ambientTempC: ambient,
        tapPosition: tx.normalTap,
        maxTap: tx.maxTap,
        coolingStage: 'ONAN',
        oilLevelPercent: idx === 0 ? 89 : 87,
        energized: true,
        dga: {
          hydrogenH2: h2,
          methaneCH4: ch4,
          acetyleneC2H2: c2h2,
          ethyleneC2H4: c2h4,
          ethaneC2H6: c2h6,
          carbonMonoxideCO: co,
          carbonDioxideCO2: co2,
          totalCombustibleGas: tcg,
          duvalDiagnosis: 'Normal / Healthy (Condition 1)',
          duvalZone: 'Normal',
        },
        healthIndexScore: idx === 0 ? 93 : 91,
      };
    });

    const capacitors: Record<string, CapacitorBankTelemetry> = {};
    CAPACITOR_CONFIGS.forEach((c) => {
      capacitors[c.id] = {
        ratedMVAR: c.ratedMVAR,
        reactivePowerMVAR: c.ratedMVAR,
        voltageKV: SUBSTATION_INFO.operatingLV_KV,
        currentA: (c.ratedMVAR * 1000) / (Math.sqrt(3) * SUBSTATION_INFO.operatingLV_KV),
        energized: true,
        stagesOnline: 1,
      };
    });

    const feeders: Record<string, FeederTelemetry> = {};
    FEEDER_CONFIGS.forEach((f) => {
      feeders[f.id] = {
        feederId: f.id,
        name: f.name,
        category: f.category,
        breakerId: f.breakerId,
        busSectionId: f.busSectionId,
        activePowerMW: f.nominalMW,
        reactivePowerMVAR: 0,
        apparentPowerMVA: f.nominalMW / f.powerFactor,
        currentA: 0,
        powerFactor: f.powerFactor,
        energized: true,
      };
    });

    return {
      timestamp: now,
      gridFrequencyHz: 50.0,
      totalThroughputMW: 0,
      totalReactivePowerMVAR: 0,
      ambientTempC: ambient,
      quality: 'GOOD',
      transformers,
      breakers,
      disconnectors: {},
      busbars,
      capacitors,
      feeders,
      stationTransformer: {
        hvVoltageKV: SUBSTATION_INFO.operatingLV_KV,
        lvVoltageV: STATION_TRANSFORMER_CONFIG.lvNominalV,
        apparentPowerKVA: 24.5,
        activePowerKW: 22.0,
        oilTempC: ambient + 11.5,
        energized: true,
      },
      activeScenarioId: 'NORMAL',
      scenarioStep: 0,
      scenarioStatusNote: 'Balanced 33/11 kV reference operation.',
    };
  }

  private recomputeNetwork(applyVariation: boolean, instantThermal = false) {
    const scenarioId = this.state.activeScenarioId;
    const step = this.state.scenarioStep;

    // 1. Small random variation (zero on initial seed if applyVariation=false)
    const randFactor = (spread: number) => (applyVariation ? 1 + (Math.random() - 0.5) * 2 * spread : 1);

    // 2. Determine 33 kV bus energization from CB-331 / CB-332
    const inc1Closed = this.state.breakers['CB-331']?.state === 'CLOSED';
    const inc2Closed = this.state.breakers['CB-332']?.state === 'CLOSED';
    const bus33Energized = inc1Closed || inc2Closed;
    const bus33KV = bus33Energized ? SUBSTATION_INFO.operatingHV_KV * randFactor(0.0015) : 0;

    const bus33 = this.state.busbars['BUS-33'];
    if (bus33) {
      bus33.energized = bus33Energized;
      bus33.phaseVoltageR_KV = bus33KV;
      bus33.phaseVoltageY_KV = bus33Energized ? bus33KV - 0.04 : 0;
      bus33.phaseVoltageB_KV = bus33Energized ? bus33KV + 0.03 : 0;
      bus33.frequencyHz = bus33Energized ? this.state.gridFrequencyHz : 0;
      bus33.differentialCurrentA = bus33Energized ? 0.35 : 0;
    }

    // 3. Transformer energization & LV feeding status
    const ptrFeedingSection: Record<string, boolean> = {};
    TRANSFORMER_CONFIGS.forEach((tx) => {
      const hvClosed = this.state.breakers[tx.hvBreakerId]?.state === 'CLOSED';
      const lvClosed = this.state.breakers[tx.lvBreakerId]?.state === 'CLOSED';
      const txEnergized = bus33Energized && hvClosed;
      this.state.transformers[tx.id].energized = txEnergized;
      this.state.transformers[tx.id].hvVoltageKV = txEnergized ? bus33KV : 0;
      ptrFeedingSection[tx.id] = txEnergized && lvClosed;
    });

    const couplerClosed = this.state.breakers[BUS_COUPLER_CONFIG.id]?.state === 'CLOSED';
    const bus11A_FedByPtr1 = ptrFeedingSection['PTR-01'];
    const bus11B_FedByPtr2 = ptrFeedingSection['PTR-02'];
    const bus11A_Energized = bus11A_FedByPtr1 || (couplerClosed && bus11B_FedByPtr2);
    const bus11B_Energized = bus11B_FedByPtr2 || (couplerClosed && bus11A_FedByPtr1);

    const bus11EnergizedMap: Record<'BUS-11A' | 'BUS-11B', boolean> = {
      'BUS-11A': bus11A_Energized,
      'BUS-11B': bus11B_Energized,
    };

    const bus11KVMap: Record<'BUS-11A' | 'BUS-11B', number> = {
      'BUS-11A': bus11A_Energized ? SUBSTATION_INFO.operatingLV_KV * randFactor(0.0018) : 0,
      'BUS-11B': bus11B_Energized ? SUBSTATION_INFO.operatingLV_KV * randFactor(0.0018) : 0,
    };

    (['BUS-11A', 'BUS-11B'] as const).forEach((bId) => {
      const bus = this.state.busbars[bId];
      const v = bus11KVMap[bId];
      const en = bus11EnergizedMap[bId];
      if (bus) {
        bus.energized = en;
        bus.phaseVoltageR_KV = v;
        bus.phaseVoltageY_KV = en ? v - 0.02 : 0;
        bus.phaseVoltageB_KV = en ? v + 0.02 : 0;
        bus.frequencyHz = en ? this.state.gridFrequencyHz : 0;
        bus.differentialCurrentA = en ? 0.25 : 0;
      }
    });

    // 4. Calculate 11 kV Feeder loads & currents (I = S / (sqrt(3) * V), PF ~ 0.906)
    const sectionP: Record<'BUS-11A' | 'BUS-11B', number> = { 'BUS-11A': 0, 'BUS-11B': 0 };
    const sectionQFeeders: Record<'BUS-11A' | 'BUS-11B', number> = { 'BUS-11A': 0, 'BUS-11B': 0 };

    FEEDER_CONFIGS.forEach((cfg) => {
      const brk = this.state.breakers[cfg.breakerId];
      const busEn = bus11EnergizedMap[cfg.busSectionId];
      const busV = bus11KVMap[cfg.busSectionId];
      const feederOnline = busEn && brk?.state === 'CLOSED';
      const feederState = this.state.feeders[cfg.id];

      if (!feederOnline) {
        feederState.energized = false;
        feederState.activePowerMW = 0;
        feederState.reactivePowerMVAR = 0;
        feederState.apparentPowerMVA = 0;
        feederState.currentA = 0;
        feederState.powerFactor = cfg.powerFactor;
        if (brk) brk.currentA = 0;
        return;
      }

      // Scenario c: PTR-1 overload -> Section A feeder demand surges (~1.81x => ~9.0 MVA, 113%)
      const overloadScale = scenarioId === 'OVERLOAD_PTR1' && cfg.busSectionId === 'BUS-11A' ? 1.81 : 1.0;
      const pf = cfg.powerFactor * randFactor(0.002);
      const activeMW = cfg.nominalMW * overloadScale * randFactor(0.012);
      const tanPhi = Math.tan(Math.acos(Math.min(0.999, pf)));
      const reactiveMVAR = activeMW * tanPhi;
      const apparentMVA = Math.sqrt(activeMW ** 2 + reactiveMVAR ** 2);
      const currentA = (apparentMVA * 1000) / (Math.sqrt(3) * busV);

      feederState.energized = true;
      feederState.activePowerMW = activeMW;
      feederState.reactivePowerMVAR = reactiveMVAR;
      feederState.apparentPowerMVA = apparentMVA;
      feederState.powerFactor = pf;
      feederState.currentA = currentA;

      if (brk) brk.currentA = currentA;

      sectionP[cfg.busSectionId] += activeMW;
      sectionQFeeders[cfg.busSectionId] += reactiveMVAR;
    });

    // 5. Calculate Capacitor Banks (1 MVAR per section when section energized)
    const sectionQCap: Record<'BUS-11A' | 'BUS-11B', number> = { 'BUS-11A': 0, 'BUS-11B': 0 };
    CAPACITOR_CONFIGS.forEach((capCfg) => {
      const capState = this.state.capacitors[capCfg.id];
      const busEn = bus11EnergizedMap[capCfg.busSectionId];
      const busV = bus11KVMap[capCfg.busSectionId];
      if (busEn && busV > 0) {
        const mvar = capCfg.ratedMVAR * randFactor(0.005);
        capState.energized = true;
        capState.reactivePowerMVAR = mvar;
        capState.voltageKV = busV;
        capState.currentA = (mvar * 1000) / (Math.sqrt(3) * busV);
        capState.stagesOnline = 1;
        sectionQCap[capCfg.busSectionId] += mvar;
      } else {
        capState.energized = false;
        capState.reactivePowerMVAR = 0;
        capState.voltageKV = 0;
        capState.currentA = 0;
        capState.stagesOnline = 0;
      }
    });

    // 6. Station Auxiliary Transformer (100 kVA, 11/0.433 kV on Section A)
    const stBusEn = bus11EnergizedMap[STATION_TRANSFORMER_CONFIG.busSectionId];
    const stBusV = bus11KVMap[STATION_TRANSFORMER_CONFIG.busSectionId];
    if (stBusEn) {
      const kw = 22.0 * randFactor(0.02);
      const kva = kw / 0.9;
      this.state.stationTransformer = {
        hvVoltageKV: stBusV,
        lvVoltageV: STATION_TRANSFORMER_CONFIG.lvNominalV,
        apparentPowerKVA: kva,
        activePowerKW: kw,
        oilTempC: this.state.ambientTempC + 11.5,
        energized: true,
      };
    } else {
      this.state.stationTransformer = {
        hvVoltageKV: 0,
        lvVoltageV: 0,
        apparentPowerKVA: 0,
        activePowerKW: 0,
        oilTempC: this.state.ambientTempC + 1.5,
        energized: false,
      };
    }

    // 7. Transformer loading = sum of connected feeders minus capacitor MVAR
    const sectionNetQ: Record<'BUS-11A' | 'BUS-11B', number> = {
      'BUS-11A': sectionQFeeders['BUS-11A'] - sectionQCap['BUS-11A'],
      'BUS-11B': sectionQFeeders['BUS-11B'] - sectionQCap['BUS-11B'],
    };

    const ptrAssignedLoad: Record<string, { P: number; Q: number; lvV: number }> = {
      'PTR-01': { P: 0, Q: 0, lvV: 0 },
      'PTR-02': { P: 0, Q: 0, lvV: 0 },
    };

    if (bus11A_FedByPtr1 && bus11B_FedByPtr2) {
      if (couplerClosed) {
        const totP = sectionP['BUS-11A'] + sectionP['BUS-11B'];
        const totQ = sectionNetQ['BUS-11A'] + sectionNetQ['BUS-11B'];
        ptrAssignedLoad['PTR-01'] = { P: totP / 2, Q: totQ / 2, lvV: bus11KVMap['BUS-11A'] };
        ptrAssignedLoad['PTR-02'] = { P: totP / 2, Q: totQ / 2, lvV: bus11KVMap['BUS-11B'] };
      } else {
        ptrAssignedLoad['PTR-01'] = { P: sectionP['BUS-11A'], Q: sectionNetQ['BUS-11A'], lvV: bus11KVMap['BUS-11A'] };
        ptrAssignedLoad['PTR-02'] = { P: sectionP['BUS-11B'], Q: sectionNetQ['BUS-11B'], lvV: bus11KVMap['BUS-11B'] };
      }
    } else if (bus11A_FedByPtr1 && !bus11B_FedByPtr2) {
      if (couplerClosed) {
        ptrAssignedLoad['PTR-01'] = {
          P: sectionP['BUS-11A'] + sectionP['BUS-11B'],
          Q: sectionNetQ['BUS-11A'] + sectionNetQ['BUS-11B'],
          lvV: bus11KVMap['BUS-11A'],
        };
      } else {
        ptrAssignedLoad['PTR-01'] = { P: sectionP['BUS-11A'], Q: sectionNetQ['BUS-11A'], lvV: bus11KVMap['BUS-11A'] };
      }
    } else if (!bus11A_FedByPtr1 && bus11B_FedByPtr2) {
      if (couplerClosed) {
        ptrAssignedLoad['PTR-02'] = {
          P: sectionP['BUS-11A'] + sectionP['BUS-11B'],
          Q: sectionNetQ['BUS-11A'] + sectionNetQ['BUS-11B'],
          lvV: bus11KVMap['BUS-11B'],
        };
      } else {
        ptrAssignedLoad['PTR-02'] = { P: sectionP['BUS-11B'], Q: sectionNetQ['BUS-11B'], lvV: bus11KVMap['BUS-11B'] };
      }
    }

    // Update each transformer's electrical & thermal quantities (store full precision!)
    TRANSFORMER_CONFIGS.forEach((txCfg) => {
      const ptr = this.state.transformers[txCfg.id];
      const assigned = ptrAssignedLoad[txCfg.id];
      ptr.ambientTempC = this.state.ambientTempC;

      if (!ptr.energized || !ptrFeedingSection[txCfg.id]) {
        ptr.lvVoltageKV = ptr.energized ? SUBSTATION_INFO.operatingLV_KV : 0;
        ptr.activePowerMW = 0;
        ptr.reactivePowerMVAR = 0;
        ptr.apparentPowerMVA = 0;
        ptr.hvCurrentA = 0;
        ptr.lvCurrentA = 0;
        ptr.powerFactor = 1.0;

        // Cool down slowly at full precision
        if (!instantThermal) {
          ptr.topOilTempC = Math.max(ptr.ambientTempC + 2, ptr.topOilTempC - 0.15);
          ptr.windingHotSpotTempC = Math.max(ptr.ambientTempC + 4, ptr.windingHotSpotTempC - 0.35);
        }
        ptr.coolingStage = 'ONAN';
      } else {
        ptr.lvVoltageKV = assigned.lvV;
        ptr.activePowerMW = assigned.P;
        ptr.reactivePowerMVAR = assigned.Q;
        ptr.apparentPowerMVA = Math.sqrt(assigned.P ** 2 + assigned.Q ** 2);
        ptr.powerFactor = ptr.apparentPowerMVA > 0 ? assigned.P / ptr.apparentPowerMVA : 1.0;
        ptr.hvCurrentA = bus33KV > 0 ? (ptr.apparentPowerMVA * 1000) / (Math.sqrt(3) * bus33KV) : 0;
        ptr.lvCurrentA = assigned.lvV > 0 ? (ptr.apparentPowerMVA * 1000) / (Math.sqrt(3) * assigned.lvV) : 0;

        // Thermal model (8 MVA base rating, full precision without step rounding!)
        const loadRatio = ptr.apparentPowerMVA / txCfg.ratedMVA;
        const targetTopOil = ptr.ambientTempC + 38 * Math.pow(loadRatio, 0.8);

        if (instantThermal) {
          ptr.topOilTempC = targetTopOil;
        } else {
          ptr.topOilTempC = ptr.topOilTempC + (targetTopOil - ptr.topOilTempC) * 0.10;
        }

        const targetHotSpot = ptr.topOilTempC + 22 * Math.pow(loadRatio, 1.6);
        if (instantThermal) {
          ptr.windingHotSpotTempC = targetHotSpot;
        } else {
          ptr.windingHotSpotTempC = ptr.windingHotSpotTempC + (targetHotSpot - ptr.windingHotSpotTempC) * 0.18;
        }

        // Cooling stages: only ONAN and ONAF
        if (ptr.topOilTempC > 64 || ptr.windingHotSpotTempC > 82 || loadRatio > 0.75) {
          ptr.coolingStage = 'ONAF';
        } else {
          ptr.coolingStage = 'ONAN';
        }

        // Raise winding alarm above 95 °C (consistent threshold in message)
        if (ptr.windingHotSpotTempC > SUBSTATION_INFO.windingHotSpotAlarmC) {
          const alarmKey = `WTI-${txCfg.id}`;
          if (!this.emittedAlarms.has(alarmKey)) {
            this.emittedAlarms.add(alarmKey);
            this.emitAlarm({
              id: `ALM-WTI-${Date.now()}-${txCfg.id}`,
              timestamp: this.state.timestamp,
              assetId: txCfg.id,
              assetName: txCfg.name,
              bayName: txCfg.bayName,
              severity: 'CRITICAL',
              status: 'ACTIVE',
              message: `WTI HIGH WINDING TEMPERATURE: ${txCfg.id} hot-spot ${ptr.windingHotSpotTempC.toFixed(1)} °C exceeds ${SUBSTATION_INFO.windingHotSpotAlarmC} °C alarm threshold. ONAF fans active.`,
              readingValue: Number(ptr.windingHotSpotTempC.toFixed(1)),
              readingUnit: '°C',
            });
          }
        }
      }

      // Update HV and LV breaker currents
      const hvBrk = this.state.breakers[txCfg.hvBreakerId];
      if (hvBrk) hvBrk.currentA = hvBrk.state === 'CLOSED' ? ptr.hvCurrentA : 0;
      const lvBrk = this.state.breakers[txCfg.lvBreakerId];
      if (lvBrk) lvBrk.currentA = lvBrk.state === 'CLOSED' ? ptr.lvCurrentA : 0;
    });

    // 8. Incomer and Bus Coupler breaker currents
    const totalHvCurrentA = TRANSFORMER_CONFIGS.reduce(
      (sum, tx) => sum + (this.state.transformers[tx.id]?.hvCurrentA || 0),
      0
    );
    const cb331 = this.state.breakers['CB-331'];
    const cb332 = this.state.breakers['CB-332'];
    if (cb331) cb331.currentA = inc1Closed ? (inc2Closed ? totalHvCurrentA / 2 : totalHvCurrentA) : 0;
    if (cb332) cb332.currentA = inc2Closed ? (inc1Closed ? totalHvCurrentA / 2 : totalHvCurrentA) : 0;

    const cb110 = this.state.breakers[BUS_COUPLER_CONFIG.id];
    if (cb110) {
      if (couplerClosed && bus11A_Energized && bus11B_Energized) {
        if (!bus11A_FedByPtr1 && bus11B_FedByPtr2) {
          const sA = Math.sqrt(sectionP['BUS-11A'] ** 2 + sectionNetQ['BUS-11A'] ** 2);
          cb110.currentA = (sA * 1000) / (Math.sqrt(3) * bus11KVMap['BUS-11A']);
        } else if (bus11A_FedByPtr1 && !bus11B_FedByPtr2) {
          const sB = Math.sqrt(sectionP['BUS-11B'] ** 2 + sectionNetQ['BUS-11B'] ** 2);
          cb110.currentA = (sB * 1000) / (Math.sqrt(3) * bus11KVMap['BUS-11B']);
        } else {
          cb110.currentA = 0;
        }
      } else {
        cb110.currentA = 0;
      }
    }

    // 9. Total throughput through transformers
    const totalMW = Object.values(this.state.transformers).reduce((sum, t) => sum + t.activePowerMW, 0);
    const totalMVAR = Object.values(this.state.transformers).reduce((sum, t) => sum + t.reactivePowerMVAR, 0);
    this.state.totalThroughputMW = totalMW;
    this.state.totalReactivePowerMVAR = totalMVAR;

    // 10. Scenario status note
    if (scenarioId === 'INCOMER1_FAIL') {
      if (step < 8) {
        this.state.scenarioStatusNote = `BUS-33 DEAD — Auto-changeover to CB-332 in ${8 - step} steps (Time compressed for demo)`;
      } else {
        this.state.scenarioStatusNote = 'Standby Incomer-2 (CB-332) closed; load restored (Time compressed for demo)';
      }
    } else if (scenarioId === 'PTR1_TRIP') {
      if (step < 5) {
        this.state.scenarioStatusNote = `PTR-1 tripped — Bus Coupler CB-110 closing in ${5 - step} steps (Time compressed for demo)`;
      } else {
        this.state.scenarioStatusNote = 'CB-110 closed; PTR-2 carrying combined load (~9.7 MVA, 121%) (Time compressed for demo)';
      }
    } else if (scenarioId === 'PTR2_DGA_RISE') {
      const ptr2Dga = this.state.transformers['PTR-02']?.dga;
      this.state.scenarioStatusNote = `PTR-2 DGA rising: CH4 ${ptr2Dga.methaneCH4.toFixed(0)}, C2H4 ${ptr2Dga.ethyleneC2H4.toFixed(0)}, C2H2 ${ptr2Dga.acetyleneC2H2.toFixed(1)} ppm (${ptr2Dga.duvalZone}) (Time compressed for demo)`;
    } else {
      const activeSc = FAULT_SCENARIOS.find((s) => s.id === scenarioId);
      this.state.scenarioStatusNote = activeSc?.description || 'Simulated 33/11 kV telemetry active.';
    }
  }

  private seedInitialHistory() {
    const now = Date.now();
    for (let i = 40; i >= 0; i--) {
      const time = new Date(now - i * 15000).toISOString();
      const variance = Math.sin(i * 0.3) * 1.4;
      TRANSFORMER_CONFIGS.forEach((tx, idx) => {
        const ptr = this.state.transformers[tx.id];
        this.history.push({
          timestamp: time,
          assetId: tx.id,
          metric: 'windingHotSpotTempC',
          value: ptr.windingHotSpotTempC + variance * (idx === 0 ? 1 : 0.85),
          quality: 'GOOD',
        });
        this.history.push({
          timestamp: time,
          assetId: tx.id,
          metric: 'topOilTempC',
          value: ptr.topOilTempC + variance * 0.6,
          quality: 'GOOD',
        });
        this.history.push({
          timestamp: time,
          assetId: tx.id,
          metric: 'activePowerMW',
          value: ptr.activePowerMW + Math.cos(i * 0.4 + idx) * 0.15,
          quality: 'GOOD',
        });
      });

      this.history.push({
        timestamp: time,
        assetId: 'BUS-33',
        metric: 'frequencyHz',
        value: 50.0 + Math.sin(i * 0.5) * 0.02,
        quality: 'GOOD',
      });
      this.history.push({
        timestamp: time,
        assetId: 'BUS-33',
        metric: 'phaseVoltageR_KV',
        value: 33.2 + Math.cos(i * 0.3) * 0.05,
        quality: 'GOOD',
      });
      this.history.push({
        timestamp: time,
        assetId: 'BUS-11A',
        metric: 'phaseVoltageR_KV',
        value: 11.05 + Math.sin(i * 0.3) * 0.03,
        quality: 'GOOD',
      });
      this.history.push({
        timestamp: time,
        assetId: 'BUS-11B',
        metric: 'phaseVoltageR_KV',
        value: 11.05 + Math.cos(i * 0.3) * 0.03,
        quality: 'GOOD',
      });
      FEEDER_CONFIGS.forEach((f, idx) => {
        const fState = this.state.feeders[f.id];
        this.history.push({
          timestamp: time,
          assetId: f.id,
          metric: 'currentA',
          value: fState.currentA + Math.sin(i * 0.4 + idx) * 2.5,
          quality: 'GOOD',
        });
      });
    }
  }

  public start() {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      if (!this.isPaused) {
        this.stepSimulation();
      }
    }, 1000 / this.simulationSpeed);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public setSpeed(speed: number) {
    this.simulationSpeed = speed;
    if (this.timer) {
      this.stop();
      this.start();
    }
  }

  public togglePause(): boolean {
    this.isPaused = !this.isPaused;
    return this.isPaused;
  }

  public getPaused(): boolean {
    return this.isPaused;
  }

  public setScenario(scenarioId: string) {
    // Every scenario change must first reset everything to normal
    this.emittedAlarms.clear();
    this.resetAlarmListeners.forEach((fn) => fn());

    const fresh = this.buildInitialNominalState();
    fresh.activeScenarioId = scenarioId;
    fresh.scenarioStep = 0;
    this.state = fresh;

    FAULT_SCENARIOS.forEach((sc) => {
      sc.active = sc.id === scenarioId;
    });

    const now = this.state.timestamp;

    if (scenarioId === 'COASTAL_SUMMER') {
      this.state.ambientTempC = 42.5;
      this.recomputeNetwork(false);
      this.emitAlarm({
        id: `ALM-AMB-${Date.now()}`,
        timestamp: now,
        assetId: 'PTR-01',
        assetName: '8 MVA PTR-1 & PTR-2 (33/11 kV)',
        bayName: 'Substation Yard Weather',
        severity: 'WARNING',
        status: 'ACTIVE',
        message: 'HIGH COASTAL AMBIENT: Yard temperature at 42.5 °C. ONAF cooling fans staged for PTR-1 and PTR-2.',
        readingValue: 42.5,
        readingUnit: '°C',
      });
    } else if (scenarioId === 'OVERLOAD_PTR1') {
      this.recomputeNetwork(false);
    } else if (scenarioId === 'INCOMER1_FAIL') {
      const cb331 = this.state.breakers['CB-331'];
      if (cb331) {
        cb331.state = 'OPEN';
        cb331.operatingCounter += 1;
      }
      this.recomputeNetwork(false);
      this.emitAlarm({
        id: `ALM-INC1-${Date.now()}`,
        timestamp: now,
        assetId: 'CB-331',
        assetName: 'CB-331 (33 kV Incomer-1 VCB)',
        bayName: '33 kV Incomer-1 Bay',
        severity: 'CRITICAL',
        status: 'ACTIVE',
        message:
          '33 kV INCOMER-1 TRIP: Overcurrent / Earth Fault relay operated. CB-331 opened, BUS-33 dead. Standby CB-332 changeover armed (Time compressed for demo).',
      });
    } else if (scenarioId === 'PTR1_TRIP') {
      const cb333 = this.state.breakers['CB-333'];
      const cb111 = this.state.breakers['CB-111'];
      if (cb333) {
        cb333.state = 'OPEN';
        cb333.operatingCounter += 1;
      }
      if (cb111) {
        cb111.state = 'OPEN';
        cb111.operatingCounter += 1;
      }
      this.recomputeNetwork(false);
      this.emitAlarm({
        id: `ALM-PTR1-${Date.now()}`,
        timestamp: now,
        assetId: 'PTR-01',
        assetName: '8 MVA PTR-1 (33/11 kV)',
        bayName: '33 kV PTR-1 HV Bay',
        severity: 'CRITICAL',
        status: 'ACTIVE',
        message:
          'PROTECTION TRIP: PTR-01 Buchholz / Overcurrent relay operated. CB-333 and CB-111 tripped open. Bus Coupler CB-110 auto-transfer pending (Time compressed for demo).',
      });
    } else if (scenarioId === 'FEEDER_F5_TRIP') {
      const cbF5 = this.state.breakers['CB-F5'];
      if (cbF5) {
        cbF5.state = 'OPEN';
        cbF5.operatingCounter += 1;
      }
      this.recomputeNetwork(false);
      this.emitAlarm({
        id: `ALM-F5-${Date.now()}`,
        timestamp: now,
        assetId: 'CB-F5',
        assetName: 'CB-F5 (F5 Agriculture)',
        bayName: '11 kV Section B · F5 Agriculture Bay',
        severity: 'MAJOR',
        status: 'ACTIVE',
        message:
          'EARTH FAULT TRIP: 11 kV Feeder F5 (Agriculture) Earth Fault (50N/51N) relay operated. CB-F5 tripped open; feeder load dropped to 0 MW.',
      });
    } else if (scenarioId === 'PTR2_DGA_RISE') {
      this.recomputeNetwork(false);
    } else if (scenarioId === 'RTU_COMM_LOSS') {
      this.state.quality = 'COMM_FAIL';
      this.recomputeNetwork(false);
      this.emitAlarm({
        id: `ALM-RTU-${Date.now()}`,
        timestamp: now,
        assetId: 'BUS-33',
        assetName: 'Unmanned Substation RTU (REF-01)',
        bayName: 'SCADA Telemetry Interface',
        severity: 'CRITICAL',
        status: 'ACTIVE',
        message:
          'RTU COMMUNICATION LOSS: IEC 60870-5-104 SCADA telemetry link to Control Centre dropped. Points flagged COMM_FAIL / STALE.',
      });
    } else {
      // NORMAL
      this.recomputeNetwork(false);
    }

    this.notify();
  }

  private stepSimulation() {
    this.simStep++;
    this.state.scenarioStep++;
    const now = new Date().toISOString();
    this.state.timestamp = now;

    // Grid frequency around 50.00 Hz
    const freqNoise = (Math.random() - 0.5) * 0.015;
    this.state.gridFrequencyHz = 50.0 + Math.sin(this.simStep * 0.1) * 0.02 + freqNoise;

    // Ambient temperature
    if (this.state.activeScenarioId === 'COASTAL_SUMMER') {
      this.state.ambientTempC = 42.5 + Math.sin(this.simStep * 0.08) * 0.3;
    } else {
      this.state.ambientTempC = SUBSTATION_INFO.normalAmbientTempC + Math.sin(this.simStep * 0.05) * 0.25;
    }

    // RTU communication loss quality cycling
    if (this.state.activeScenarioId === 'RTU_COMM_LOSS') {
      this.state.quality = this.simStep % 4 === 0 ? 'STALE' : 'COMM_FAIL';
    } else {
      this.state.quality = 'GOOD';
    }

    // Scenario d: 33 kV Incomer-1 failure -> CB-332 closes after 8 steps
    if (this.state.activeScenarioId === 'INCOMER1_FAIL' && this.state.scenarioStep === 8) {
      const cb332 = this.state.breakers['CB-332'];
      if (cb332 && cb332.state === 'OPEN') {
        cb332.state = 'CLOSED';
        cb332.operatingCounter += 1;
        this.emitAlarm({
          id: `ALM-INC2-${Date.now()}`,
          timestamp: now,
          assetId: 'CB-332',
          assetName: 'CB-332 (33 kV Incomer-2 VCB)',
          bayName: '33 kV Incomer-2 Bay',
          severity: 'INFO',
          status: 'ACTIVE',
          message:
            'AUTO-CHANGEOVER COMPLETE: Standby 33 kV Incomer-2 (CB-332) closed after outage sequence; substation load restored (Time compressed for demo).',
        });
      }
    }

    // Scenario e: PTR-1 trip -> CB-110 closes after 5 steps
    if (this.state.activeScenarioId === 'PTR1_TRIP' && this.state.scenarioStep === 5) {
      const cb110 = this.state.breakers[BUS_COUPLER_CONFIG.id];
      if (cb110 && cb110.state === 'OPEN') {
        cb110.state = 'CLOSED';
        cb110.operatingCounter += 1;
        this.emitAlarm({
          id: `ALM-CPL-${Date.now()}`,
          timestamp: now,
          assetId: 'CB-110',
          assetName: 'CB-110 (11 kV Bus Coupler VCB)',
          bayName: '11 kV Bus Coupler & Sections',
          severity: 'WARNING',
          status: 'ACTIVE',
          message:
            'BUS COUPLER CLOSED: CB-110 closed to feed Section A from PTR-02. PTR-02 loading ~9.7 MVA (121% overload) (Time compressed for demo).',
        });
      }
    }

    // Scenario g: PTR-2 oil gas rise (CH4 -> 120, C2H4 -> 90, C2H2 -> 2 ppm)
    if (this.state.activeScenarioId === 'PTR2_DGA_RISE') {
      const ptr2 = this.state.transformers['PTR-02'];
      if (ptr2) {
        const dga = ptr2.dga;
        dga.methaneCH4 = Math.min(120, dga.methaneCH4 + 5.1);
        dga.ethyleneC2H4 = Math.min(90, dga.ethyleneC2H4 + 4.3);
        dga.acetyleneC2H2 = Math.min(2.0, dga.acetyleneC2H2 + 0.09);
        dga.hydrogenH2 = Math.min(82, dga.hydrogenH2 + 2.9);
        dga.ethaneC2H6 = Math.min(44, dga.ethaneC2H6 + 1.6);
        dga.totalCombustibleGas =
          dga.hydrogenH2 +
          dga.methaneCH4 +
          dga.acetyleneC2H2 +
          dga.ethyleneC2H4 +
          dga.ethaneC2H6 +
          dga.carbonMonoxideCO;

        const progress = Math.min(1, (dga.ethyleneC2H4 - 4) / (90 - 4));
        ptr2.healthIndexScore = Math.round(91 - progress * 39); // Drops from 91 down to 52

        if (dga.ethyleneC2H4 >= 35 || dga.methaneCH4 >= 75) {
          const duval = classifyDuvalTriangle1(dga.methaneCH4, dga.ethyleneC2H4, dga.acetyleneC2H2);
          dga.duvalZone = duval.zone;
          dga.duvalDiagnosis = duval.diagnosis;
        }

        if (dga.methaneCH4 >= 100 || dga.ethyleneC2H4 >= 70) {
          const alarmKey = 'DGA-PTR-02';
          if (!this.emittedAlarms.has(alarmKey)) {
            this.emittedAlarms.add(alarmKey);
            this.emitAlarm({
              id: `ALM-DGA-${Date.now()}`,
              timestamp: now,
              assetId: 'PTR-02',
              assetName: '8 MVA PTR-2 (33/11 kV)',
              bayName: '33 kV PTR-2 HV Bay',
              severity: 'MAJOR',
              status: 'ACTIVE',
              message: `DGA GAS RISE ALARM (PTR-02): CH4=${dga.methaneCH4.toFixed(0)} ppm, C2H4=${dga.ethyleneC2H4.toFixed(0)} ppm, C2H2=${dga.acetyleneC2H2.toFixed(1)} ppm. Duval Triangle 1 ${dga.duvalDiagnosis}; Health Index ${ptr2.healthIndexScore}/100.`,
              readingValue: Number(dga.ethyleneC2H4.toFixed(1)),
              readingUnit: 'ppm',
            });
          }
        }
      }
    }

    // Recompute electrical network & thermal evolution
    this.recomputeNetwork(true);

    // Record history buffers
    TRANSFORMER_CONFIGS.forEach((tx) => {
      const ptr = this.state.transformers[tx.id];
      this.recordHistory(now, tx.id, 'windingHotSpotTempC', ptr.windingHotSpotTempC);
      this.recordHistory(now, tx.id, 'topOilTempC', ptr.topOilTempC);
      this.recordHistory(now, tx.id, 'activePowerMW', ptr.activePowerMW);
    });
    this.recordHistory(now, 'BUS-33', 'frequencyHz', this.state.gridFrequencyHz);
    BUSBAR_CONFIGS.forEach((b) => {
      const bus = this.state.busbars[b.id];
      this.recordHistory(now, b.id, 'phaseVoltageR_KV', bus.phaseVoltageR_KV);
    });
    FEEDER_CONFIGS.forEach((f) => {
      const fState = this.state.feeders[f.id];
      this.recordHistory(now, f.id, 'currentA', fState.currentA);
    });

    this.notify();
  }

  private recordHistory(timestamp: string, assetId: string, metric: string, value: number) {
    this.history.push({
      timestamp,
      assetId,
      metric,
      value,
      quality: this.state.quality,
    });

    const filteredCount = this.history.filter((h) => h.assetId === assetId && h.metric === metric).length;
    if (filteredCount > this.maxHistoryPerMetric) {
      const firstIdx = this.history.findIndex((h) => h.assetId === assetId && h.metric === metric);
      if (firstIdx !== -1) {
        this.history.splice(firstIdx, 1);
      }
    }
  }

  public getHistory(assetId?: string, metric?: string): TelemetryHistoryRecord[] {
    return this.history.filter((h) => {
      if (assetId && h.assetId !== assetId) return false;
      if (metric && h.metric !== metric) return false;
      return true;
    });
  }

  public getState(): TelemetryState {
    return this.state;
  }

  public subscribe(fn: (state: TelemetryState) => void): () => void {
    this.listeners.push(fn);
    fn(this.state);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  public onAlarm(fn: (alarm: SubstationAlarm) => void): () => void {
    this.alarmListeners.push(fn);
    return () => {
      this.alarmListeners = this.alarmListeners.filter((l) => l !== fn);
    };
  }

  public onResetAlarms(fn: () => void): () => void {
    this.resetAlarmListeners.push(fn);
    return () => {
      this.resetAlarmListeners = this.resetAlarmListeners.filter((l) => l !== fn);
    };
  }

  private emitAlarm(alarm: SubstationAlarm) {
    this.alarmListeners.forEach((fn) => fn(alarm));
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.state));
  }
}

export const telemetryService = new TelemetryEngine();
