/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Asset Telemetry Inspection & Condition Monitoring Modal
 * Supports 8 MVA PTRs (DGA + Duval Triangle 1), Vacuum Circuit Breakers,
 * 11 kV Capacitor Banks, 100 kVA Station Transformer, and Busbars.
 */

import React, { useState } from 'react';
import { SubstationAsset, QualityState } from '../types/substation';
import { TelemetryState, telemetryService, classifyDuvalTriangle1 } from '../services/telemetryEngine';
import { SUBSTATION_INFO, TRANSFORMER_CONFIGS, STATION_TRANSFORMER_CONFIG } from '../config/siteData';
import {
  X,
  Thermometer,
  Gauge,
  Activity,
  FileText,
  Sparkles,
} from 'lucide-react';

interface AssetDetailModalProps {
  asset: SubstationAsset;
  telemetry: TelemetryState;
  onClose: () => void;
}

export const AssetDetailModal: React.FC<AssetDetailModalProps> = ({
  asset,
  telemetry,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'TELEMETRY' | 'DGA' | 'CONDITION' | 'SPEC'>('TELEMETRY');

  const transformerData = asset.type === 'POWER_TRANSFORMER' ? telemetry.transformers[asset.id] : null;
  const txConfig = TRANSFORMER_CONFIGS.find((t) => t.id === asset.id);
  const ratedMVA = txConfig?.ratedMVA || SUBSTATION_INFO.transformerRatedMVA;
  const breakerData = asset.type === 'CIRCUIT_BREAKER' ? telemetry.breakers[asset.id] : null;
  const busbarData = asset.type === 'BUSBAR' ? telemetry.busbars[asset.id] : null;
  const capacitorData = asset.type === 'CAPACITOR_BANK' ? telemetry.capacitors[asset.id] : null;
  const stationTxData = asset.type === 'STATION_TRANSFORMER' ? telemetry.stationTransformer : null;

  const quality: QualityState = telemetry.quality;

  const handleSimulateTrip = () => {
    if (asset.id === 'CB-331') {
      telemetryService.setScenario('INCOMER1_FAIL');
    } else if (asset.id === 'CB-333' || asset.id === 'CB-111') {
      telemetryService.setScenario('PTR1_TRIP');
    } else {
      telemetryService.setScenario('FEEDER_F5_TRIP');
    }
  };

  const handleResetNominal = () => {
    telemetryService.setScenario('NORMAL');
  };

  const dgaDuval = transformerData
    ? classifyDuvalTriangle1(
        transformerData.dga.methaneCH4,
        transformerData.dga.ethyleneC2H4,
        transformerData.dga.acetyleneC2H2
      )
    : null;

  const breakerDoublePoint =
    breakerData?.state === 'CLOSED'
      ? '10 (Closed)'
      : breakerData?.state === 'OPEN'
      ? '01 (Open)'
      : breakerData?.state === 'INTERMEDIATE'
      ? '00 (Intermediate)'
      : '11 (Bad)';

  const breakerHealthScore = breakerData
    ? Math.max(
        10,
        Math.round(
          100 -
            breakerData.contactWearPercent * 0.7 -
            (breakerData.springCharged ? 0 : 25) -
            (breakerData.tripCoilHealthy ? 0 : 35)
        )
      )
    : 92;

  const activeHealthScore = transformerData
    ? transformerData.healthIndexScore
    : breakerData
    ? breakerHealthScore
    : 94;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border-t sm:border border-slate-700 rounded-t-2xl sm:rounded-xl w-full max-w-4xl h-[92vh] sm:h-auto sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-200">
        {/* Mobile Pull Handle Pill */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-slate-950">
          <div className="w-12 h-1.5 bg-slate-700 rounded-full" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 rounded bg-emerald-950/60 border border-emerald-600/50 text-emerald-400 font-mono font-bold text-xs sm:text-sm shrink-0">
              {asset.id}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">{asset.name}</h2>
                {asset.isProvisional && (
                  <span className="text-[9px] sm:text-[10px] font-mono uppercase bg-amber-950/80 border border-amber-600 text-amber-300 px-1.5 py-0.2 rounded shrink-0">
                    PROVISIONAL
                  </span>
                )}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-400 truncate">
                <span>{asset.bayName}</span>
                <span className="mx-1.5">·</span>
                <span>{asset.voltageLevel}</span>
                <span className="mx-1.5">·</span>
                <span className="font-mono text-cyan-400">Quality: {quality} (Simulated)</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 active:bg-slate-700 flex items-center justify-center transition-colors shrink-0"
            aria-label="Close asset detail modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="border-b border-slate-800 bg-slate-950/60 px-3 sm:px-5 flex gap-2 sm:gap-4 text-xs font-medium overflow-x-auto scrollbar-none whitespace-nowrap touch-scroll">
          <button
            onClick={() => setActiveTab('TELEMETRY')}
            className={`min-h-[44px] py-2.5 px-2 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'TELEMETRY'
                ? 'border-emerald-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Live Telemetry
          </button>

          {asset.type === 'POWER_TRANSFORMER' && (
            <button
              onClick={() => setActiveTab('DGA')}
              className={`min-h-[44px] py-2.5 px-2 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 ${
                activeTab === 'DGA'
                  ? 'border-emerald-400 text-white font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> DGA &amp; Oil Diagnostics
            </button>
          )}

          <button
            onClick={() => setActiveTab('CONDITION')}
            className={`min-h-[44px] py-2.5 px-2 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'CONDITION'
                ? 'border-emerald-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" /> Health &amp; Condition
          </button>

          <button
            onClick={() => setActiveTab('SPEC')}
            className={`min-h-[44px] py-2.5 px-2 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'SPEC'
                ? 'border-emerald-400 text-white font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Nameplate &amp; Specs
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 sm:space-y-5 bg-slate-900/60 touch-scroll overscroll-contain">
          {/* TAB 1: LIVE TELEMETRY */}
          {activeTab === 'TELEMETRY' && (
            <div className="space-y-4">
              {/* POWER TRANSFORMER TELEMETRY */}
              {transformerData && (
                <div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase tracking-wide">Active Power</div>
                      <div className="text-xl font-mono font-bold text-white mt-1">
                        {transformerData.activePowerMW.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">MW</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">MMXU1.TotW · Calculated</div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase tracking-wide">Reactive Power</div>
                      <div className="text-xl font-mono font-bold text-cyan-400 mt-1">
                        {transformerData.reactivePowerMVAR.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">MVAR</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Feeders minus Cap Bank</div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase tracking-wide">Apparent Power</div>
                      <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
                        {transformerData.apparentPowerMVA.toFixed(2)}{' '}
                        <span className="text-xs text-slate-400 font-normal">MVA</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Rating: {ratedMVA} MVA ({Math.round((transformerData.apparentPowerMVA / ratedMVA) * 100)}% Load)
                      </div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase tracking-wide">Power Factor</div>
                      <div className="text-xl font-mono font-bold text-white mt-1">
                        {transformerData.powerFactor.toFixed(3)}
                      </div>
                      <div className="text-[10px] text-emerald-400 mt-0.5">With 1 MVAR Cap Comp.</div>
                    </div>
                  </div>

                  {/* Voltages & Currents */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-xs font-bold text-slate-200 mb-2">Primary &amp; Secondary Voltages</div>
                      <div className="space-y-1.5 text-xs font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-400">HV Voltage (33 kV Side):</span>
                          <span className="text-white font-bold">{transformerData.hvVoltageKV.toFixed(1)} kV</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">LV Voltage (11 kV Side):</span>
                          <span className="text-cyan-400 font-bold">{transformerData.lvVoltageKV.toFixed(2)} kV</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Vector Group:</span>
                          <span className="text-slate-300">{txConfig?.vectorGroup || 'Dyn11'} (No Tertiary)</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-xs font-bold text-slate-200 mb-2">Phase Currents &amp; Tap Changer</div>
                      <div className="space-y-1.5 text-xs font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-400">33 kV HV Current:</span>
                          <span className="text-white font-bold">{transformerData.hvCurrentA.toFixed(1)} A</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">11 kV LV Current:</span>
                          <span className="text-cyan-400 font-bold">{transformerData.lvCurrentA.toFixed(1)} A</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">OLTC Tap Position:</span>
                          <span className="text-amber-400 font-bold">
                            Tap #{transformerData.tapPosition} of {transformerData.maxTap}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Thermal Dynamics */}
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Thermometer className="w-4 h-4 text-amber-400" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                          Transformer Thermal Model ({ratedMVA} MVA Base · Provisional)
                        </h4>
                      </div>
                      <span className="text-xs font-mono bg-slate-900 border border-slate-700 text-slate-300 px-2 py-0.5 rounded">
                        Cooling: {transformerData.coolingStage}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-900/80 p-3 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400 uppercase">Top Oil Temp (OTI)</div>
                        <div className="text-xl font-mono font-bold text-amber-400 mt-1">
                          {transformerData.topOilTempC.toFixed(1)} °C
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          SIML.Tmp (to verify) · Alarm: {SUBSTATION_INFO.topOilAlarmC} °C
                        </div>
                      </div>

                      <div className="bg-slate-900/80 p-3 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400 uppercase">Winding Hot-Spot (WTI)</div>
                        <div
                          className={`text-xl font-mono font-bold mt-1 ${
                            transformerData.windingHotSpotTempC > SUBSTATION_INFO.windingHotSpotAlarmC
                              ? 'text-rose-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {transformerData.windingHotSpotTempC.toFixed(1)} °C
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          YPTR.HPTmp (to verify) · Alarm: {SUBSTATION_INFO.windingHotSpotAlarmC} °C
                        </div>
                      </div>

                      <div className="bg-slate-900/80 p-3 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400 uppercase">Ambient Temperature</div>
                        <div className="text-xl font-mono font-bold text-slate-200 mt-1">
                          {transformerData.ambientTempC.toFixed(1)} °C
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">Substation Yard Ambient (Simulated)</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VACUUM CIRCUIT BREAKER TELEMETRY */}
              {breakerData && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase">Operating State</div>
                      <div
                        className={`text-xl font-mono font-bold mt-1 ${
                          breakerData.state === 'CLOSED' ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {breakerData.state}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">XCBR1.Pos.stVal = {breakerDoublePoint}</div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase">Vacuum Contact Wear</div>
                      <div
                        className={`text-xl font-mono font-bold mt-1 ${
                          breakerData.contactWearPercent > 70 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {breakerData.contactWearPercent.toFixed(1)}{' '}
                        <span className="text-xs text-slate-400 font-normal">%</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Vacuum interrupter erosion (Limit: 80%)</div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase">Operation Count</div>
                      <div className="text-xl font-mono font-bold text-white mt-1">
                        {breakerData.operatingCounter}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Total trip / close cycles</div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div className="text-[11px] text-slate-400 uppercase">Spring Mechanism</div>
                      <div
                        className={`text-xl font-mono font-bold mt-1 ${
                          breakerData.springCharged ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {breakerData.springCharged ? 'CHARGED' : 'UNCHARGED'}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Motor-charged VCB spring</div>
                    </div>
                  </div>

                  {/* Trip Coil Health & Timing */}
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <div className="text-xs font-bold text-slate-200 mb-2">
                      Trip Coil Health &amp; Mechanism Timing
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        Trip Coil Health:{' '}
                        <span className={breakerData.tripCoilHealthy ? 'text-emerald-400' : 'text-rose-400'}>
                          {breakerData.tripCoilHealthy ? 'HEALTHY' : 'FAULT'}
                        </span>
                      </div>
                      <div>
                        Live Current: <span className="text-cyan-300">{breakerData.currentA.toFixed(1)} A</span>
                      </div>
                      <div>
                        Opening Time: <span className="text-white">{breakerData.openingTimeMs} ms</span>
                      </div>
                      <div>
                        Closing Time: <span className="text-white">{breakerData.closingTimeMs} ms</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="text-xs text-slate-400">
                        Accumulated Interruption Duty:{' '}
                        <span className="text-white font-mono">{breakerData.accumulatedDutyKA2s} kA²s</span>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        {breakerData.state === 'CLOSED' ? (
                          <button
                            onClick={handleSimulateTrip}
                            className="min-h-[44px] px-3.5 py-2 w-full sm:w-auto bg-rose-600/30 hover:bg-rose-600/50 active:bg-rose-600/70 border border-rose-500 text-rose-200 rounded-lg text-xs font-medium transition-colors flex items-center justify-center"
                          >
                            Simulate Protection Trip (Demo)
                          </button>
                        ) : (
                          <button
                            onClick={handleResetNominal}
                            className="min-h-[44px] px-3.5 py-2 w-full sm:w-auto bg-emerald-600/30 hover:bg-emerald-600/50 active:bg-emerald-600/70 border border-emerald-500 text-emerald-200 rounded-lg text-xs font-medium transition-colors flex items-center justify-center"
                          >
                            Reset Scenario to Normal
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* BUSBAR TELEMETRY */}
              {busbarData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Phase R Voltage</div>
                    <div className="text-xl font-mono font-bold text-amber-400 mt-1">
                      {busbarData.phaseVoltageR_KV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Phase Y Voltage</div>
                    <div className="text-xl font-mono font-bold text-amber-400 mt-1">
                      {busbarData.phaseVoltageY_KV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Phase B Voltage</div>
                    <div className="text-xl font-mono font-bold text-amber-400 mt-1">
                      {busbarData.phaseVoltageB_KV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Bus Status</div>
                    <div
                      className={`text-xl font-mono font-bold mt-1 ${
                        busbarData.energized ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {busbarData.energized ? 'ENERGIZED' : 'DEAD'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Freq: {busbarData.frequencyHz.toFixed(2)} Hz
                    </div>
                  </div>
                </div>
              )}

              {/* CAPACITOR BANK TELEMETRY */}
              {capacitorData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Reactive Output</div>
                    <div className="text-xl font-mono font-bold text-cyan-400 mt-1">
                      {capacitorData.energized ? `+${capacitorData.reactivePowerMVAR.toFixed(2)}` : '0.00'} MVAR
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Rated: {capacitorData.ratedMVAR} MVAR</div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Bus Voltage</div>
                    <div className="text-xl font-mono font-bold text-white mt-1">
                      {capacitorData.voltageKV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Line Current</div>
                    <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
                      {capacitorData.currentA.toFixed(1)} A
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Bank State</div>
                    <div
                      className={`text-xl font-mono font-bold mt-1 ${
                        capacitorData.energized ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      {capacitorData.energized ? 'ONLINE' : 'DEAD BUS'}
                    </div>
                  </div>
                </div>
              )}

              {/* STATION AUXILIARY TRANSFORMER TELEMETRY */}
              {stationTxData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Primary (11 kV)</div>
                    <div className="text-xl font-mono font-bold text-cyan-400 mt-1">
                      {stationTxData.hvVoltageKV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Secondary (LT)</div>
                    <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
                      {stationTxData.lvVoltageV} V
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Auxiliary Load</div>
                    <div className="text-xl font-mono font-bold text-white mt-1">
                      {stationTxData.apparentPowerKVA.toFixed(1)} kVA
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Rated: {STATION_TRANSFORMER_CONFIG.ratedKVA} kVA
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[11px] text-slate-400 uppercase">Oil Temp</div>
                    <div className="text-xl font-mono font-bold text-amber-400 mt-1">
                      {stationTxData.oilTempC.toFixed(1)} °C
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DGA DIAGNOSTICS */}
          {activeTab === 'DGA' && transformerData && dgaDuval && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                      Dissolved Gas Analysis (IEEE C57.104 / IEC 60599 · Simulated)
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded border ${
                      transformerData.dga.duvalZone === 'Normal'
                        ? 'text-emerald-400 bg-emerald-950/80 border-emerald-700'
                        : 'text-rose-300 bg-rose-950/80 border-rose-600 font-bold'
                    }`}
                  >
                    Diagnosis: {transformerData.dga.duvalDiagnosis}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Hydrogen (H₂)</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {transformerData.dga.hydrogenH2.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Limit: 100 ppm</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Methane (CH₄)</div>
                    <div
                      className={`text-base font-bold mt-0.5 ${
                        transformerData.dga.methaneCH4 >= 100 ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      {transformerData.dga.methaneCH4.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Limit: 120 ppm</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Acetylene (C₂H₂)</div>
                    <div
                      className={`text-base font-bold mt-0.5 ${
                        transformerData.dga.acetyleneC2H2 >= 1.8 ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {transformerData.dga.acetyleneC2H2.toFixed(1)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Limit: 2 ppm</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Ethylene (C₂H₄)</div>
                    <div
                      className={`text-base font-bold mt-0.5 ${
                        transformerData.dga.ethyleneC2H4 >= 50 ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      {transformerData.dga.ethyleneC2H4.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Limit: 50 ppm</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Ethane (C₂H₆)</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {transformerData.dga.ethaneC2H6.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Limit: 65 ppm</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Carbon Monoxide (CO)</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {transformerData.dga.carbonMonoxideCO.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Paper ageing indicator</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Carbon Dioxide (CO₂)</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {transformerData.dga.carbonDioxideCO2.toFixed(0)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">Normal aging by-product</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Total Combustible Gas</div>
                    <div className="text-base font-bold text-cyan-400 mt-0.5">
                      {transformerData.dga.totalCombustibleGas.toFixed(1)} ppm
                    </div>
                    <div className="text-[9px] text-slate-500">
                      {transformerData.dga.duvalZone === 'Normal' ? 'Condition 1 (Normal)' : 'Elevated Gas — Inspect'}
                    </div>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-slate-900/60 rounded border border-slate-800 text-xs text-slate-300">
                  <div className="font-semibold text-slate-200 mb-1">Duval Triangle 1 Coordinates:</div>
                  <div className="font-mono">
                    %CH₄ = {dgaDuval.pctCH4.toFixed(1)}% · %C₂H₄ = {dgaDuval.pctC2H4.toFixed(1)}% · %C₂H₂ ={' '}
                    {dgaDuval.pctC2H2.toFixed(1)}% →{' '}
                    <span
                      className={
                        transformerData.dga.duvalZone === 'Normal' ? 'text-emerald-400' : 'text-rose-400 font-bold'
                      }
                    >
                      {transformerData.dga.duvalZone === 'Normal'
                        ? 'Concentrations within normal IEEE C57.104 Condition 1 limits'
                        : dgaDuval.diagnosis}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HEALTH & CONDITION */}
          {activeTab === 'CONDITION' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                    Condition Based Monitoring (CBM) Health Index
                  </h4>
                  <span
                    className={`text-sm font-mono font-bold ${
                      activeHealthScore >= 80
                        ? 'text-emerald-400'
                        : activeHealthScore >= 60
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {activeHealthScore} / 100 ({activeHealthScore >= 80 ? 'GOOD' : activeHealthScore >= 60 ? 'WATCH' : 'DEGRADED'})
                  </span>
                </div>

                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mb-4">
                  <div
                    className={`h-full rounded-full transition-all ${
                      activeHealthScore >= 80 ? 'bg-emerald-500' : activeHealthScore >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${activeHealthScore}%` }}
                  />
                </div>

                {breakerData ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-400">Vacuum Interrupter Contact Wear:</span>
                      <span className="text-slate-200 font-mono font-medium">
                        {breakerData.contactWearPercent.toFixed(1)}% (Limit &lt; 80%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-400">Operating Mechanism Spring:</span>
                      <span className="text-emerald-400 font-mono font-medium">
                        {breakerData.springCharged ? 'Charged & Ready' : 'Discharged'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-400">Trip Coil Supervision:</span>
                      <span className="text-emerald-400 font-mono font-medium">
                        {breakerData.tripCoilHealthy ? 'Healthy' : 'Open / Fault'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-slate-400">Mechanical Timing (Open / Close):</span>
                      <span className="text-slate-200 font-mono font-medium">
                        {breakerData.openingTimeMs} ms / {breakerData.closingTimeMs} ms
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-400">Oil Dielectric Strength (BDV, Provisional):</span>
                      <span className="text-slate-200 font-mono font-medium">58 kV (IS 335 / IEC 60156 nominal)</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-400">Moisture in Oil (Simulated):</span>
                      <span className="text-slate-200 font-mono font-medium">14 ppm (Acceptable)</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-slate-400">Buchholz &amp; OTI/WTI Trip Circuit:</span>
                      <span className="text-emerald-400 font-mono font-medium">Healthy (Simulated)</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: NAMEPLATE & PROVISIONAL SPECS */}
          {activeTab === 'SPEC' && (
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 gap-4">
                <span className="text-slate-400">Rating Specification:</span>
                <span className="text-slate-200 font-medium text-right max-w-md">{asset.ratingSpecification}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Manufacturer (Provisional):</span>
                <span className="text-slate-200 font-medium">
                  {asset.manufacturer || 'Provisional (Unassigned Manufacturer)'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Commissioning / Serial Status:</span>
                <span className="text-slate-200 font-medium">{asset.commissioningYear || 'Provisional'}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Verification Status:</span>
                <span className="text-amber-400 font-mono font-medium">
                  {asset.isProvisional ? 'Provisional - Pending Pilot Site Audit' : 'Verified'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Spatial Coordinates (3D switchyard):</span>
                <span className="text-slate-300 font-mono">[{asset.position3D.join(', ')}]</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <div className="w-full sm:w-auto text-center sm:text-left">
            Simulated Timestamp:{' '}
            <span className="font-mono text-slate-300">{new Date(telemetry.timestamp).toLocaleTimeString()}</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white rounded-lg text-xs font-medium transition-colors flex items-center justify-center"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
