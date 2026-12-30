/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Interactive Vector Single-Line Diagram (SLD)
 * Mobile & Touch Optimized, IEC 60617 symbology.
 * Displays 33 kV single bus (top) and 11 kV split bus A/B with coupler (bottom),
 * dead sections in grey, and explicit filterUnits="userSpaceOnUse" busbar glow.
 */

import React, { useState, useRef } from 'react';
import { TelemetryState } from '../services/telemetryEngine';
import { SubstationAsset } from '../types/substation';
import {
  TRANSFORMER_CONFIGS,
  INCOMER_CONFIGS,
  FEEDER_CONFIGS,
  CAPACITOR_CONFIGS,
  STATION_TRANSFORMER_CONFIG,
  BUS_COUPLER_CONFIG,
  SUBSTATION_INFO,
} from '../config/siteData';
import { ZoomIn, ZoomOut, RotateCcw, Info } from 'lucide-react';

interface SLDProps {
  telemetry: TelemetryState;
  onSelectAsset: (assetId: string) => void;
  selectedAssetId: string | null;
  assets: SubstationAsset[];
}

export const SingleLineDiagram: React.FC<SLDProps> = ({
  telemetry,
  onSelectAsset,
  selectedAssetId,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const hasMovedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const touchState = useRef({
    isTracking: false,
    isPinching: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    initialDistance: 0,
    initialZoom: 1,
    initialPan: { x: 0, y: 0 },
  });

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    hasMovedRef.current = false;
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const newX = e.clientX - dragStart.current.x;
    const newY = e.clientY - dragStart.current.y;
    if (Math.hypot(newX - pan.x, newY - pan.y) > 4) {
      hasMovedRef.current = true;
    }
    setPan({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setTimeout(() => {
      hasMovedRef.current = false;
    }, 50);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const ts = touchState.current;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      ts.isTracking = true;
      ts.isPinching = false;
      ts.startX = t.clientX;
      ts.startY = t.clientY;
      ts.lastX = t.clientX;
      ts.lastY = t.clientY;
      ts.initialPan = { ...pan };
      hasMovedRef.current = false;
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      ts.isTracking = false;
      ts.isPinching = true;
      ts.initialDistance = dist;
      ts.initialZoom = zoom;
      ts.initialPan = { ...pan };
      ts.lastX = (t1.clientX + t2.clientX) / 2;
      ts.lastY = (t1.clientY + t2.clientY) / 2;
      hasMovedRef.current = true;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const ts = touchState.current;
    if (!ts.isTracking && !ts.isPinching) return;

    if (e.touches.length === 1 && ts.isTracking) {
      const t = e.touches[0];
      const dx = t.clientX - ts.lastX;
      const dy = t.clientY - ts.lastY;
      if (Math.hypot(t.clientX - ts.startX, t.clientY - ts.startY) > 6) {
        hasMovedRef.current = true;
      }
      ts.lastX = t.clientX;
      ts.lastY = t.clientY;
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    } else if (e.touches.length === 2 && ts.isPinching) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      hasMovedRef.current = true;

      if (ts.initialDistance > 0 && currentDist > 0) {
        const factor = currentDist / ts.initialDistance;
        setZoom(Math.max(0.5, Math.min(2.5, ts.initialZoom * factor)));
      }
      const panDx = midX - ts.lastX;
      const panDy = midY - ts.lastY;
      ts.lastX = midX;
      ts.lastY = midY;
      setPan((prev) => ({ x: prev.x + panDx, y: prev.y + panDy }));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      touchState.current.isTracking = false;
      touchState.current.isPinching = false;
      setTimeout(() => {
        hasMovedRef.current = false;
      }, 80);
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      touchState.current.isTracking = true;
      touchState.current.isPinching = false;
      touchState.current.lastX = t.clientX;
      touchState.current.lastY = t.clientY;
    }
  };

  const handleAssetClick = (assetId: string) => {
    if (hasMovedRef.current) return;
    onSelectAsset(assetId);
  };

  const COLOR_33KV = '#f97316';
  const COLOR_11KV = '#06b6d4';
  const COLOR_DEAD = '#64748b';

  const getCbColor = (state: string) => {
    if (state === 'CLOSED') return '#ef4444';
    if (state === 'OPEN') return '#10b981';
    return '#eab308';
  };

  const bus33 = telemetry.busbars['BUS-33'];
  const bus11A = telemetry.busbars['BUS-11A'];
  const bus11B = telemetry.busbars['BUS-11B'];
  const bus33En = Boolean(bus33?.energized);
  const bus11AEn = Boolean(bus11A?.energized);
  const bus11BEn = Boolean(bus11B?.energized);
  const cb110State = telemetry.breakers[BUS_COUPLER_CONFIG.id]?.state || 'OPEN';

  const incomerX = [360, 840];
  const ptrX = [360, 840];
  const sectionAFeederX = [195, 295, 395];
  const sectionBFeederX = [705, 825, 945];
  const capX = [505, 1075];

  return (
    <div
      className="flex flex-col h-full bg-slate-950 text-slate-100 select-none overflow-hidden relative"
      style={{ touchAction: 'none' }}
    >
      {/* Top SLD Legend & Tooling */}
      <div className="bg-slate-900/95 border-b border-slate-800 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 z-10 text-xs shadow-md">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="font-semibold text-slate-200 text-xs sm:text-sm">
            Single-Line Diagram ({SUBSTATION_INFO.publicIdentifier})
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3 font-mono text-[10px] sm:text-[11px] overflow-x-auto py-0.5">
            <span className="flex items-center gap-1 shrink-0">
              <span className="w-2.5 sm:w-3 h-1 bg-[#f97316] rounded-sm"></span> 33 kV Live
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="w-2.5 sm:w-3 h-1 bg-[#06b6d4] rounded-sm"></span> 11 kV Live
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="w-2.5 sm:w-3 h-1 bg-[#64748b] rounded-sm"></span> Dead
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="w-2 sm:w-2.5 h-2 sm:h-2.5 bg-[#ef4444] border border-white/40"></span> Closed
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="w-2 sm:w-2.5 h-2 sm:h-2.5 bg-[#10b981] border border-white/40"></span> Open
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => setZoom((z) => Math.min(z + 0.2, 2.5))}
            className="min-h-[44px] min-w-[44px] p-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 flex items-center justify-center transition-colors"
            title="Zoom In"
            aria-label="Zoom in single line diagram"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z - 0.2, 0.5))}
            className="min-h-[44px] min-w-[44px] p-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 flex items-center justify-center transition-colors"
            title="Zoom Out"
            aria-label="Zoom out single line diagram"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="min-h-[44px] min-w-[44px] p-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 flex items-center justify-center transition-colors"
            title="Reset View"
            aria-label="Reset single line diagram view"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono text-cyan-400 bg-slate-950 px-2 py-1 rounded border border-slate-800 shrink-0">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>

      {/* Main SVG Canvas */}
      <div
        ref={containerRef}
        className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing overflow-hidden bg-radial from-slate-900 to-slate-950"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{ touchAction: 'none' }}
      >
        <svg
          viewBox="0 0 1200 660"
          className="w-full h-full origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.12s ease-out',
            touchAction: 'none',
          }}
        >
          <defs>
            <pattern id="sld-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
            </pattern>
            {/* Explicit userSpaceOnUse bounds prevent zero-height bounding box clipping on horizontal busbars */}
            <filter id="glow-bus" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="660">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <rect width="1200" height="660" fill="url(#sld-grid)" />

          {/* ==================================================== */}
          {/* 33 kV SECTION (TOP)                                  */}
          {/* ==================================================== */}
          <text x="50" y="26" fill={bus33En ? COLOR_33KV : COLOR_DEAD} fontSize="13" fontWeight="bold" fontFamily="monospace">
            33 kV INCOMING &amp; SINGLE BUSBAR (PROVISIONAL)
          </text>

          {/* 33 kV Incomers (CB-331, CB-332) */}
          {INCOMER_CONFIGS.map((inc, idx) => {
            const x = incomerX[idx];
            const brk = telemetry.breakers[inc.id];
            const state = brk?.state || inc.defaultState;
            const isClosed = state === 'CLOSED';
            const lowerStroke = isClosed && bus33En ? COLOR_33KV : COLOR_DEAD;

            return (
              <g key={inc.id} className="cursor-pointer" onClick={() => handleAssetClick(inc.id)}>
                <rect x={x - 30} y="30" width="170" height="88" fill="transparent" pointerEvents="all" />
                {/* Incoming 33 kV supply arrow */}
                <line x1={x} y1="36" x2={x} y2="66" stroke={COLOR_33KV} strokeWidth="2.5" />
                <polygon points={`${x},50 ${x - 5},39 ${x + 5},39`} fill={COLOR_33KV} />
                <line x1={x} y1="84" x2={x} y2="125" stroke={lowerStroke} strokeWidth="2.5" />

                {/* VCB Square */}
                <rect
                  x={x - 9}
                  y="66"
                  width="18"
                  height="18"
                  fill={getCbColor(state)}
                  stroke="#fff"
                  strokeWidth={selectedAssetId === inc.id ? '2.5' : '1.5'}
                />

                {/* Non-overlapping right-side labels */}
                <text x={x + 16} y="46" fill="#fdba74" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
                  33 kV {inc.shortLabel}
                </text>
                <text x={x + 16} y="73" fill="#e2e8f0" fontSize="10" fontFamily="monospace" fontWeight="bold">
                  {inc.id} · {state}
                </text>
                <text x={x + 16} y="87" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  {brk ? brk.currentA.toFixed(0) : '0'} A (36 kV 1250 A)
                </text>
              </g>
            );
          })}

          {/* 33 kV Single Main Bus (BUS-33) */}
          <g className="cursor-pointer" onClick={() => handleAssetClick('BUS-33')}>
            <line x1="90" y1="125" x2="1110" y2="125" stroke="transparent" strokeWidth="28" pointerEvents="stroke" />
            <line
              x1="90"
              y1="125"
              x2="1110"
              y2="125"
              stroke={bus33En ? COLOR_33KV : COLOR_DEAD}
              strokeWidth={selectedAssetId === 'BUS-33' ? '6' : '4.5'}
              filter={bus33En ? 'url(#glow-bus)' : undefined}
            />
            <text
              x="95"
              y="112"
              fill={bus33En ? COLOR_33KV : COLOR_DEAD}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              BUS-33: {bus33En ? `${bus33.phaseVoltageR_KV.toFixed(1)} kV` : 'DEAD'} ·{' '}
              {bus33En ? `${telemetry.gridFrequencyHz.toFixed(2)} Hz` : '0.00 Hz'}
            </text>
          </g>

          {/* ==================================================== */}
          {/* 2 x 8 MVA POWER TRANSFORMERS (PTR-01 & PTR-02)       */}
          {/* ==================================================== */}
          {TRANSFORMER_CONFIGS.map((tx, idx) => {
            const x = ptrX[idx];
            const ptr = telemetry.transformers[tx.id];
            const cbHv = telemetry.breakers[tx.hvBreakerId];
            const cbLv = telemetry.breakers[tx.lvBreakerId];
            const hvState = cbHv?.state || 'CLOSED';
            const lvState = cbLv?.state || 'CLOSED';
            const ptrEnergized = Boolean(ptr?.energized);
            const secEnergized = tx.lvBusSectionId === 'BUS-11A' ? bus11AEn : bus11BEn;
            const loadPct = ptr ? Math.round((ptr.apparentPowerMVA / tx.ratedMVA) * 100) : 0;
            const isSelected = selectedAssetId === tx.id;

            return (
              <g key={tx.id}>
                {/* 33 kV drop from BUS-33 to HV VCB */}
                <line
                  x1={x}
                  y1="125"
                  x2={x}
                  y2="165"
                  stroke={bus33En ? COLOR_33KV : COLOR_DEAD}
                  strokeWidth="2.5"
                />

                {/* HV Isolator */}
                <circle cx={x} cy="146" r="2.5" fill="#cbd5e1" />
                <line x1={x - 4} y1="143" x2={x + 5} y2="149" stroke="#cbd5e1" strokeWidth="1.8" />

                {/* HV Vacuum Breaker (CB-333 / CB-334) */}
                <g className="cursor-pointer" onClick={() => handleAssetClick(tx.hvBreakerId)}>
                  <rect x={x - 22} y="152" width="120" height="44" fill="transparent" pointerEvents="all" />
                  <rect
                    x={x - 9}
                    y="165"
                    width="18"
                    height="18"
                    fill={getCbColor(hvState)}
                    stroke="#fff"
                    strokeWidth={selectedAssetId === tx.hvBreakerId ? '2.5' : '1.5'}
                  />
                  <text x={x + 15} y="177" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                    {tx.hvBreakerId} ({hvState})
                  </text>
                </g>

                {/* Wire HV VCB -> Transformer Primary */}
                <line
                  x1={x}
                  y1="183"
                  x2={x}
                  y2="213"
                  stroke={ptrEnergized ? COLOR_33KV : COLOR_DEAD}
                  strokeWidth="2.5"
                />

                {/* Transformer Dual-Winding Symbol (No Tertiary) */}
                <g className="cursor-pointer" onClick={() => handleAssetClick(tx.id)}>
                  <rect x={x - 30} y="208" width="245" height="75" fill="transparent" pointerEvents="all" />
                  {isSelected && (
                    <circle cx={x} cy="244" r="34" fill="rgba(16, 185, 129, 0.18)" stroke="#10b981" strokeWidth="2" />
                  )}

                  {/* HV Winding (33 kV) */}
                  <circle
                    cx={x}
                    cy="232"
                    r="19"
                    fill="#1e293b"
                    stroke={ptrEnergized ? COLOR_33KV : COLOR_DEAD}
                    strokeWidth="3"
                  />
                  {/* LV Winding (11 kV) */}
                  <circle
                    cx={x}
                    cy="256"
                    r="19"
                    fill="#1e293b"
                    stroke={ptrEnergized ? COLOR_11KV : COLOR_DEAD}
                    strokeWidth="3"
                  />

                  {/* Telemetry card placed neatly to the RIGHT so no wire crosses text */}
                  <rect
                    x={x + 28}
                    y="212"
                    width="202"
                    height="64"
                    rx="5"
                    fill="#0f172a"
                    stroke={isSelected ? '#10b981' : ptr && ptr.windingHotSpotTempC > SUBSTATION_INFO.windingHotSpotAlarmC ? '#f43f5e' : '#334155'}
                    strokeWidth="1.5"
                  />
                  <text x={x + 38} y="228" fill="#ffffff" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
                    {tx.id} ({tx.ratedMVA} MVA {tx.vectorGroup})
                  </text>
                  <text x={x + 38} y="243" fill="#38bdf8" fontSize="9.5" fontFamily="monospace">
                    {ptr ? `${ptr.activePowerMW.toFixed(1)} MW · ${ptr.apparentPowerMVA.toFixed(2)} MVA (${loadPct}%)` : '0 MW'}
                  </text>
                  <text
                    x={x + 38}
                    y="258"
                    fill={ptr && ptr.windingHotSpotTempC > SUBSTATION_INFO.windingHotSpotAlarmC ? '#fb7185' : '#fbbf24'}
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {ptr
                      ? `WTI ${ptr.windingHotSpotTempC.toFixed(1)}°C · ${ptr.coolingStage} · Tap #${ptr.tapPosition}`
                      : '--'}
                  </text>
                  <text x={x + 38} y="270" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    {ptr ? `${ptr.hvCurrentA.toFixed(0)} A (33kV) / ${ptr.lvCurrentA.toFixed(0)} A (11kV)` : '--'}
                  </text>
                </g>

                {/* Wire Transformer Secondary -> LV VCB */}
                <line
                  x1={x}
                  y1="275"
                  x2={x}
                  y2="316"
                  stroke={ptrEnergized ? COLOR_11KV : COLOR_DEAD}
                  strokeWidth="2.5"
                />

                {/* LV Vacuum Breaker (CB-111 / CB-112) */}
                <g className="cursor-pointer" onClick={() => handleAssetClick(tx.lvBreakerId)}>
                  <rect x={x - 22} y="303" width="120" height="44" fill="transparent" pointerEvents="all" />
                  <rect
                    x={x - 9}
                    y="316"
                    width="18"
                    height="18"
                    fill={getCbColor(lvState)}
                    stroke="#fff"
                    strokeWidth={selectedAssetId === tx.lvBreakerId ? '2.5' : '1.5'}
                  />
                  <text x={x + 15} y="328" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                    {tx.lvBreakerId} ({lvState})
                  </text>
                </g>

                {/* Wire LV VCB -> 11 kV Bus Section */}
                <line
                  x1={x}
                  y1="334"
                  x2={x}
                  y2="385"
                  stroke={secEnergized ? COLOR_11KV : COLOR_DEAD}
                  strokeWidth="2.5"
                />
              </g>
            );
          })}

          {/* ==================================================== */}
          {/* 11 kV SPLIT BUS (BUS-11A, CB-110 COUPLER, BUS-11B)   */}
          {/* ==================================================== */}
          {/* Section A: BUS-11A */}
          <g className="cursor-pointer" onClick={() => handleAssetClick('BUS-11A')}>
            <line x1="60" y1="385" x2="555" y2="385" stroke="transparent" strokeWidth="28" pointerEvents="stroke" />
            <line
              x1="60"
              y1="385"
              x2="555"
              y2="385"
              stroke={bus11AEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth={selectedAssetId === 'BUS-11A' ? '6' : '4.5'}
              filter={bus11AEn ? 'url(#glow-bus)' : undefined}
            />
            <text
              x="65"
              y="371"
              fill={bus11AEn ? COLOR_11KV : COLOR_DEAD}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              BUS-11A: {bus11AEn ? `${bus11A.phaseVoltageR_KV.toFixed(2)} kV` : 'DEAD'}
            </text>
          </g>

          {/* 11 kV Bus Coupler CB-110 */}
          <g className="cursor-pointer" onClick={() => handleAssetClick(BUS_COUPLER_CONFIG.id)}>
            <rect x="555" y="348" width="90" height="58" fill="transparent" pointerEvents="all" />
            <line
              x1="555"
              y1="385"
              x2="591"
              y2="385"
              stroke={bus11AEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth="3"
            />
            <line
              x1="609"
              y1="385"
              x2="645"
              y2="385"
              stroke={bus11BEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth="3"
            />
            <rect
              x="591"
              y="376"
              width="18"
              height="18"
              fill={getCbColor(cb110State)}
              stroke="#fff"
              strokeWidth={selectedAssetId === BUS_COUPLER_CONFIG.id ? '2.5' : '1.5'}
            />
            <text x="600" y="386" fill="#fff" fontSize="8" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">
              BC
            </text>
            <text x="600" y="365" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
              {BUS_COUPLER_CONFIG.id} ({cb110State})
            </text>
          </g>

          {/* Section B: BUS-11B */}
          <g className="cursor-pointer" onClick={() => handleAssetClick('BUS-11B')}>
            <line x1="645" y1="385" x2="1140" y2="385" stroke="transparent" strokeWidth="28" pointerEvents="stroke" />
            <line
              x1="645"
              y1="385"
              x2="1140"
              y2="385"
              stroke={bus11BEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth={selectedAssetId === 'BUS-11B' ? '6' : '4.5'}
              filter={bus11BEn ? 'url(#glow-bus)' : undefined}
            />
            <text
              x="1135"
              y="371"
              fill={bus11BEn ? COLOR_11KV : COLOR_DEAD}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
              textAnchor="end"
            >
              BUS-11B: {bus11BEn ? `${bus11B.phaseVoltageR_KV.toFixed(2)} kV` : 'DEAD'}
            </text>
          </g>

          {/* ==================================================== */}
          {/* STATION AUXILIARY TRANSFORMER (100 kVA, 11/0.433 kV) */}
          {/* ==================================================== */}
          <g
            className="cursor-pointer"
            onClick={() => handleAssetClick(STATION_TRANSFORMER_CONFIG.id)}
          >
            <rect x="45" y="385" width="90" height="190" fill="transparent" pointerEvents="all" />
            <line
              x1="90"
              y1="385"
              x2="90"
              y2="452"
              stroke={bus11AEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth="2"
            />
            <circle
              cx="90"
              cy="463"
              r="11"
              fill="#1e293b"
              stroke={bus11AEn ? COLOR_11KV : COLOR_DEAD}
              strokeWidth="2"
            />
            <circle
              cx="90"
              cy="478"
              r="11"
              fill="#1e293b"
              stroke={bus11AEn ? '#10b981' : COLOR_DEAD}
              strokeWidth="2"
            />
            <line
              x1="90"
              y1="489"
              x2="90"
              y2="512"
              stroke={bus11AEn ? '#10b981' : COLOR_DEAD}
              strokeWidth="2"
            />
            <text x="90" y="528" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
              {STATION_TRANSFORMER_CONFIG.id}
            </text>
            <text x="90" y="542" fill="#94a3b8" fontSize="8.5" fontFamily="monospace" textAnchor="middle">
              100 kVA
            </text>
            <text x="90" y="555" fill={bus11AEn ? '#34d399' : COLOR_DEAD} fontSize="8.5" fontFamily="monospace" textAnchor="middle">
              {bus11AEn ? '433 V AC' : 'DEAD'}
            </text>
          </g>

          {/* ==================================================== */}
          {/* 11 kV OUTGOING FEEDERS (F1 - F6)                     */}
          {/* ==================================================== */}
          {FEEDER_CONFIGS.map((cfg, idx) => {
            const x = idx < 3 ? sectionAFeederX[idx] : sectionBFeederX[idx - 3];
            const busEn = cfg.busSectionId === 'BUS-11A' ? bus11AEn : bus11BEn;
            const brkState = telemetry.breakers[cfg.breakerId]?.state || 'CLOSED';
            const fData = telemetry.feeders[cfg.id];
            const lineLive = Boolean(fData?.energized);
            const shortTitle = cfg.category === 'Hospital & Water Works' ? 'Hospital & Water' : cfg.category;

            return (
              <g
                key={cfg.id}
                className="cursor-pointer"
                onClick={() => handleAssetClick(cfg.breakerId)}
              >
                <rect x={x - 42} y="385" width="84" height="220" fill="transparent" pointerEvents="all" />
                {/* Upper line bus -> VCB */}
                <line
                  x1={x}
                  y1="385"
                  x2={x}
                  y2="435"
                  stroke={busEn ? COLOR_11KV : COLOR_DEAD}
                  strokeWidth="2.2"
                />
                {/* VCB Square */}
                <rect
                  x={x - 9}
                  y="435"
                  width="18"
                  height="18"
                  fill={getCbColor(brkState)}
                  stroke="#fff"
                  strokeWidth={selectedAssetId === cfg.breakerId ? '2.5' : '1.5'}
                />
                <text x={x + 13} y="447" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
                  {cfg.breakerId}
                </text>

                {/* Lower line VCB -> Outgoing Arrow */}
                <line
                  x1={x}
                  y1="453"
                  x2={x}
                  y2="526"
                  stroke={lineLive ? COLOR_11KV : COLOR_DEAD}
                  strokeWidth="2.2"
                />
                <polygon
                  points={`${x},538 ${x - 5},525 ${x + 5},525`}
                  fill={lineLive ? COLOR_11KV : COLOR_DEAD}
                />

                {/* Feeder Labels (clean vertical spacing) */}
                <text
                  x={x}
                  y="556"
                  fill={lineLive ? '#e2e8f0' : '#94a3b8'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {cfg.id}
                </text>
                <text x={x} y="570" fill="#a5f3fc" fontSize="9" fontFamily="sans-serif" textAnchor="middle">
                  {shortTitle}
                </text>
                <text
                  x={x}
                  y="586"
                  fill={lineLive ? '#38bdf8' : '#64748b'}
                  fontSize="9.5"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {fData ? `${fData.activePowerMW.toFixed(1)} MW` : '0.0 MW'}
                </text>
                <text
                  x={x}
                  y="600"
                  fill={lineLive ? '#94a3b8' : '#64748b'}
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {fData ? `${fData.currentA.toFixed(0)} A` : '0 A'}
                </text>
              </g>
            );
          })}

          {/* ==================================================== */}
          {/* 11 kV CAPACITOR BANKS (CAP-01, CAP-02)               */}
          {/* ==================================================== */}
          {CAPACITOR_CONFIGS.map((cap, idx) => {
            const x = capX[idx];
            const busEn = cap.busSectionId === 'BUS-11A' ? bus11AEn : bus11BEn;
            const capData = telemetry.capacitors[cap.id];
            const strokeCol = busEn ? COLOR_11KV : COLOR_DEAD;

            return (
              <g
                key={cap.id}
                className="cursor-pointer"
                onClick={() => handleAssetClick(cap.id)}
              >
                <rect x={x - 38} y="385" width="76" height="190" fill="transparent" pointerEvents="all" />
                <line x1={x} y1="385" x2={x} y2="462" stroke={strokeCol} strokeWidth="2.2" />
                {/* IEC Capacitor Plates Symbol */}
                <line x1={x - 14} y1="462" x2={x + 14} y2="462" stroke={strokeCol} strokeWidth="2.5" />
                <line x1={x - 14} y1="471" x2={x + 14} y2="471" stroke={strokeCol} strokeWidth="2.5" />
                <line x1={x} y1="471" x2={x} y2="492" stroke={strokeCol} strokeWidth="2" />
                {/* Earth Symbol */}
                <line x1={x - 10} y1="492" x2={x + 10} y2="492" stroke="#94a3b8" strokeWidth="2" />
                <line x1={x - 6} y1="496" x2={x + 6} y2="496" stroke="#94a3b8" strokeWidth="1.5" />
                <line x1={x - 3} y1="500" x2={x + 3} y2="500" stroke="#94a3b8" strokeWidth="1" />

                <text x={x} y="520" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                  {cap.id}
                </text>
                <text x={x} y="534" fill="#94a3b8" fontSize="8.5" fontFamily="monospace" textAnchor="middle">
                  {cap.ratedMVAR} MVAR
                </text>
                <text
                  x={x}
                  y="548"
                  fill={capData?.energized ? '#38bdf8' : COLOR_DEAD}
                  fontSize="8.5"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {capData?.energized ? `${capData.reactivePowerMVAR.toFixed(2)} MVAR` : 'DEAD'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Instructions Bottom Pill */}
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-slate-900/95 border border-slate-700/80 px-3 py-2 rounded-lg text-[11px] text-slate-300 flex items-center gap-2 pointer-events-none shadow-xl max-w-md">
        <Info className="w-4 h-4 text-cyan-400 shrink-0" />
        <span className="hidden sm:inline">Click any Transformer, Breaker, Busbar, or Capacitor Bank to inspect</span>
        <span className="sm:hidden">1-finger drag · 2-finger pinch zoom · Tap element to inspect</span>
      </div>
    </div>
  );
};
