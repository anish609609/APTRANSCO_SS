/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Overview Dashboard — reads all names, ratings, transformers, buses,
 * feeders, capacitors, and station transformer from src/config/siteData.ts.
 */

import React from 'react';
import { TelemetryState, FAULT_SCENARIOS } from '../services/telemetryEngine';
import { SubstationAsset, SubstationAlarm } from '../types/substation';
import {
  SUBSTATION_INFO,
  TRANSFORMER_CONFIGS,
  INCOMER_CONFIGS,
  FEEDER_CONFIGS,
  CAPACITOR_CONFIGS,
  STATION_TRANSFORMER_CONFIG,
  BUS_COUPLER_CONFIG,
} from '../config/siteData';
import {
  Activity,
  Zap,
  ShieldAlert,
  Layers,
  ArrowRight,
  Radio,
  Clock,
  Cpu,
} from 'lucide-react';

interface OverviewDashboardProps {
  telemetry: TelemetryState;
  assets: SubstationAsset[];
  alarms: SubstationAlarm[];
  onSelectAsset: (assetId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  telemetry,
  alarms,
  onSelectAsset,
  onNavigateTab,
}) => {
  const activeAlarms = alarms.filter((a) => a.status === 'ACTIVE');
  const bus33 = telemetry.busbars['BUS-33'];
  const bus11A = telemetry.busbars['BUS-11A'];
  const bus11B = telemetry.busbars['BUS-11B'];
  const couplerState = telemetry.breakers[BUS_COUPLER_CONFIG.id]?.state || 'OPEN';
  const activeScenario = FAULT_SCENARIOS.find((s) => s.id === telemetry.activeScenarioId);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-950 text-slate-100">
      {/* Scenario Context Strip */}
      {telemetry.activeScenarioId !== 'NORMAL' && (
        <div className="bg-amber-950/30 border border-amber-500/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-amber-200">{activeScenario?.title}:</span>
            <span className="text-slate-200">{telemetry.scenarioStatusNote}</span>
          </div>
          {activeScenario?.timeCompressed && (
            <span className="text-[10px] font-mono bg-cyan-950 border border-cyan-600/60 text-cyan-300 px-2 py-0.5 rounded">
              Time compressed for demo
            </span>
          )}
        </div>
      )}

      {/* 1. Top High-Level Operational Metrics Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Load */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold">Total Load</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-bold text-white">
            {telemetry.totalThroughputMW.toFixed(1)}{' '}
            <span className="text-sm font-normal text-slate-400">MW</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Net Transformer Reactive:{' '}
            <span className="text-cyan-400 font-mono">{telemetry.totalReactivePowerMVAR.toFixed(1)} MVAR</span>
          </div>
        </div>

        {/* 33 kV Bus */}
        <div
          onClick={() => onSelectAsset('BUS-33')}
          className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl p-4 shadow-sm cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold">33 kV Single Bus</span>
            <Activity className={`w-4 h-4 ${bus33?.energized ? 'text-amber-400' : 'text-slate-500'}`} />
          </div>
          <div
            className={`mt-2 text-2xl sm:text-3xl font-mono font-bold ${
              bus33?.energized ? 'text-amber-400' : 'text-rose-400'
            }`}
          >
            {bus33?.energized ? bus33.phaseVoltageR_KV.toFixed(1) : '0.0'}{' '}
            <span className="text-sm font-normal text-slate-400">kV</span>
          </div>
          <div className="mt-1 text-xs text-slate-400 font-mono">
            {bus33?.energized ? 'Nominal 33.0 kV (Energized)' : 'DEAD BUS (No 33 kV Incomer)'}
          </div>
        </div>

        {/* 11 kV Split Bus */}
        <div
          onClick={() => onSelectAsset('BUS-11A')}
          className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl p-4 shadow-sm cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold">11 kV Bus (A / B)</span>
            <Activity className={`w-4 h-4 ${bus11A?.energized || bus11B?.energized ? 'text-cyan-400' : 'text-slate-500'}`} />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-mono font-bold text-cyan-400">
            {bus11A?.energized ? bus11A.phaseVoltageR_KV.toFixed(2) : '0.00'}{' '}
            <span className="text-slate-500">/</span>{' '}
            {bus11B?.energized ? bus11B.phaseVoltageR_KV.toFixed(2) : '0.00'}{' '}
            <span className="text-sm font-normal text-slate-400">kV</span>
          </div>
          <div className="mt-1 text-xs text-slate-400 font-mono">
            Coupler {BUS_COUPLER_CONFIG.id}:{' '}
            <span className={couplerState === 'CLOSED' ? 'text-rose-400' : 'text-emerald-400'}>{couplerState}</span>
          </div>
        </div>

        {/* Grid Frequency */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold">Grid Frequency</span>
            <Radio className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-bold text-emerald-400">
            {telemetry.gridFrequencyHz.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-400">Hz</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {SUBSTATION_INFO.substationType}
          </div>
        </div>
      </div>

      {/* 2. Two 8 MVA Power Transformer Cards (PTR-01 & PTR-02) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            Power Transformers ({TRANSFORMER_CONFIGS.length} × {SUBSTATION_INFO.transformerRatedMVA} MVA, 33/11 kV · Provisional)
          </h3>
          <button
            onClick={() => onNavigateTab('3d')}
            className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium transition-colors"
          >
            <span>View 3D Switchyard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRANSFORMER_CONFIGS.map((tx) => {
            const data = telemetry.transformers[tx.id];
            const loadPercent = data ? Math.round((data.apparentPowerMVA / tx.ratedMVA) * 100) : 0;
            const isHot = data && data.windingHotSpotTempC > SUBSTATION_INFO.windingHotSpotAlarmC;
            const isOffline = !data || !data.energized || data.apparentPowerMVA === 0;

            return (
              <div
                key={tx.id}
                onClick={() => onSelectAsset(tx.id)}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 cursor-pointer transition-all hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white font-mono text-sm">{tx.id}</span>
                    <span className="text-xs text-slate-400 font-mono">
                      ({tx.ratedMVA} MVA · {tx.vectorGroup} · Provisional)
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded shrink-0 ${
                      isOffline
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : loadPercent > 100
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {isOffline ? 'OFFLINE / TRIPPED' : loadPercent > 100 ? 'OVERLOAD' : 'NORMAL'}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">
                      Loading: {data ? data.apparentPowerMVA.toFixed(2) : '0.00'} MVA (Feed {tx.lvBusSectionId})
                    </span>
                    <span className="text-white font-bold">{loadPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOffline ? 'bg-slate-600' : loadPercent > 100 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(loadPercent, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Telemetry specs grid */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px]">ACTIVE / REAC</span>
                    <span className="text-slate-200">
                      {data ? data.activePowerMW.toFixed(1) : '0.0'} MW /{' '}
                      {data ? data.reactivePowerMVAR.toFixed(1) : '0.0'} MVAR
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">CURRENTS (33 / 11 kV)</span>
                    <span className="text-slate-200">
                      {data ? data.hvCurrentA.toFixed(0) : '0'} A / {data ? data.lvCurrentA.toFixed(0) : '0'} A
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">WINDING HOT-SPOT (WTI)</span>
                    <span className={isHot ? 'text-rose-400 font-bold' : 'text-amber-400'}>
                      {data ? data.windingHotSpotTempC.toFixed(1) : '0.0'} °C
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">TOP OIL TEMP (OTI)</span>
                    <span className="text-slate-200">{data ? data.topOilTempC.toFixed(1) : '0.0'} °C</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">COOLING / OLTC</span>
                    <span className="text-cyan-400">
                      {data?.coolingStage || 'ONAN'} · Tap #{data?.tapPosition || tx.normalTap}/{tx.maxTap}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">HEALTH / DGA</span>
                    <span className={data && data.healthIndexScore < 75 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                      {data?.healthIndexScore || 0}/100 ({data?.dga.duvalZone || 'Normal'})
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Six 11 kV Outgoing Feeders Table (Live Breaker Status from Telemetry) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
        <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-cyan-500 rounded-sm"></span>
            11 kV Outgoing Feeders ({FEEDER_CONFIGS.length} Feeders · 12 kV, 800 A, 25 kA VCBs · Provisional)
          </h4>
          <button
            onClick={() => onNavigateTab('sld')}
            className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors"
          >
            <span>View Single-Line Diagram</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-full overflow-x-auto touch-scroll">
          <table className="w-full text-left border-collapse text-xs min-w-[680px]">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="p-3">Feeder</th>
                <th className="p-3">Bus Section</th>
                <th className="p-3">Breaker</th>
                <th className="p-3">Breaker Status</th>
                <th className="p-3 text-right">Active Load (MW)</th>
                <th className="p-3 text-right">Current (A)</th>
                <th className="p-3 text-right">Power Factor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {FEEDER_CONFIGS.map((cfg) => {
                const fTelemetry = telemetry.feeders[cfg.id];
                const brkState = telemetry.breakers[cfg.breakerId]?.state || 'UNKNOWN';
                const isClosed = brkState === 'CLOSED';
                return (
                  <tr
                    key={cfg.id}
                    onClick={() => onSelectAsset(cfg.breakerId)}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="p-3 font-sans">
                      <div className="font-semibold text-white">{cfg.name}</div>
                      <div className="text-[11px] text-slate-400">{cfg.category}</div>
                    </td>
                    <td className="p-3 text-cyan-300">{cfg.busSectionId}</td>
                    <td className="p-3 text-slate-300">{cfg.breakerId}</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isClosed
                            ? 'bg-rose-950/70 border-rose-700 text-rose-300'
                            : 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                        }`}
                      >
                        {brkState}
                      </span>
                      {isClosed && !fTelemetry?.energized && (
                        <span className="ml-1.5 text-[10px] text-slate-400">(Dead Bus)</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-bold text-white">
                      {fTelemetry ? fTelemetry.activePowerMW.toFixed(2) : '0.00'} MW
                    </td>
                    <td className="p-3 text-right text-cyan-300">
                      {fTelemetry ? fTelemetry.currentA.toFixed(1) : '0.0'} A
                    </td>
                    <td className="p-3 text-right text-slate-300">
                      {fTelemetry && fTelemetry.energized ? fTelemetry.powerFactor.toFixed(3) : '--'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. 33 kV Incomers, Capacitor Banks & Station Auxiliary Transformer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 33 kV Incoming & Bus Coupling */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm"></span>
              33 kV Incomers &amp; 11 kV Coupler (Provisional)
            </h4>
            <span className="text-xs font-mono text-slate-400">36 kV / 12 kV Vacuum Breakers</span>
          </div>

          <div className="space-y-2 text-xs">
            {INCOMER_CONFIGS.map((inc) => {
              const brk = telemetry.breakers[inc.id];
              const state = brk?.state || 'UNKNOWN';
              return (
                <div
                  key={inc.id}
                  onClick={() => onSelectAsset(inc.id)}
                  className="p-2.5 bg-slate-950/80 rounded border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="font-semibold text-white">{inc.name}</div>
                    <div className="text-[11px] text-slate-400">{inc.roleLabel}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className={state === 'CLOSED' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {state}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {brk ? brk.currentA.toFixed(1) : '0.0'} A · Wear {brk?.contactWearPercent.toFixed(1)}%
                    </div>
                  </div>
                </div>
              );
            })}

            <div
              onClick={() => onSelectAsset(BUS_COUPLER_CONFIG.id)}
              className="p-2.5 bg-slate-950/80 rounded border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
            >
              <div>
                <div className="font-semibold text-white">{BUS_COUPLER_CONFIG.name}</div>
                <div className="text-[11px] text-slate-400">11 kV Section A — Section B Tie (Normally Open)</div>
              </div>
              <div className="text-right font-mono">
                <div
                  className={
                    couplerState === 'CLOSED' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'
                  }
                >
                  {couplerState}
                </div>
                <div className="text-[11px] text-slate-400">
                  {(telemetry.breakers[BUS_COUPLER_CONFIG.id]?.currentA || 0).toFixed(1)} A
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Capacitor Banks & Station Auxiliary Transformer */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Capacitor Banks &amp; Station Auxiliary (Provisional)
            </h4>
            <span className="text-xs font-mono text-slate-400">11 kV Shunt Compensation</span>
          </div>

          <div className="space-y-2 text-xs">
            {CAPACITOR_CONFIGS.map((cap) => {
              const capData = telemetry.capacitors[cap.id];
              return (
                <div
                  key={cap.id}
                  onClick={() => onSelectAsset(cap.id)}
                  className="p-2.5 bg-slate-950/80 rounded border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="font-semibold text-white">{cap.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Connected to {cap.busSectionId} · Rated {cap.ratedMVAR.toFixed(1)} MVAR
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className={capData?.energized ? 'text-cyan-400 font-bold' : 'text-slate-500'}>
                      {capData?.energized ? `+${capData.reactivePowerMVAR.toFixed(2)} MVAR` : 'OFFLINE'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {capData ? capData.currentA.toFixed(1) : '0.0'} A
                    </div>
                  </div>
                </div>
              );
            })}

            <div
              onClick={() => onSelectAsset(STATION_TRANSFORMER_CONFIG.id)}
              className="p-2.5 bg-slate-950/80 rounded border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
            >
              <div>
                <div className="font-semibold text-white">{STATION_TRANSFORMER_CONFIG.name}</div>
                <div className="text-[11px] text-slate-400">
                  Connected to {STATION_TRANSFORMER_CONFIG.busSectionId} · Unmanned RTU &amp; Yard Aux
                </div>
              </div>
              <div className="text-right font-mono">
                <div
                  className={
                    telemetry.stationTransformer.energized ? 'text-emerald-400 font-bold' : 'text-rose-400'
                  }
                >
                  {telemetry.stationTransformer.energized
                    ? `${telemetry.stationTransformer.lvVoltageV} V AC`
                    : 'DEAD'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {telemetry.stationTransformer.apparentPowerKVA.toFixed(1)} kVA / {STATION_TRANSFORMER_CONFIG.ratedKVA} kVA
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Active Alarms Strip */}
      {activeAlarms.length > 0 && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Active Alarms ({activeAlarms.length})
              </h4>
            </div>
            <button
              onClick={() => onNavigateTab('alarms')}
              className="text-xs text-rose-300 hover:underline flex items-center gap-1 font-medium"
            >
              <span>Go to Alarm Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            {activeAlarms.slice(0, 4).map((alarm) => (
              <div
                key={alarm.id}
                className="bg-slate-900/90 p-2.5 rounded border border-rose-900/60 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-bold text-rose-400 font-mono mr-2">[{alarm.severity}]</span>
                  <span className="text-slate-200">{alarm.message}</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {new Date(alarm.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
