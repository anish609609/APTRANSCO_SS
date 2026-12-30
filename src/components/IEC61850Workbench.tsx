/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * SCADA & IEC 61850 Integration Workbench
 * Documents IEC 60870-5-104 (RTU to Control Centre) and optional IEC 61850 profiles.
 */

import React, { useState } from 'react';
import {
  IEC61850_POINT_MAPPINGS,
  CONNECTOR_SPECS,
  generateSubstationSCL,
} from '../services/iec61850Adapter';
import { SUBSTATION_INFO } from '../config/siteData';
import { Cpu, ShieldCheck, FileCode, Copy, Download, Network } from 'lucide-react';

export const IEC61850Workbench: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'CONNECTORS' | 'POINT_MAP' | 'SCL_VIEW' | 'CYBERSECURITY'>('CONNECTORS');
  const [copied, setCopied] = useState(false);
  const sclXml = generateSubstationSCL();

  const handleCopyScl = () => {
    navigator.clipboard.writeText(sclXml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadScl = () => {
    const element = document.createElement('a');
    const file = new Blob([sclXml], { type: 'application/xml' });
    element.href = URL.createObjectURL(file);
    element.download = `APEPDCL_${SUBSTATION_INFO.publicIdentifier}_Provisional.scd`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-950 text-slate-100">
      {/* Top Banner Notice */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-950/80 border border-emerald-600/50 text-emerald-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">
              SCADA &amp; IEC 61850 Integration Architecture
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              IEC 60870-5-104 control-centre RTU link, station bus MMS/GOOSE point mapping, and optional future process bus for {SUBSTATION_INFO.name} ({SUBSTATION_INFO.publicIdentifier}).
            </p>
          </div>
        </div>
      </div>

      {/* Tabs (Touch-scrollable on mobile) */}
      <div className="flex border-b border-slate-800 gap-2 sm:gap-4 text-xs font-medium overflow-x-auto scrollbar-none whitespace-nowrap touch-scroll pb-1">
        <button
          onClick={() => setActiveTab('CONNECTORS')}
          className={`min-h-[44px] py-2.5 px-3 border-b-2 transition-colors shrink-0 flex items-center gap-1.5 ${
            activeTab === 'CONNECTORS'
              ? 'border-emerald-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Protocol Connectors (IEC 104 / MMS / GOOSE / SV)
        </button>

        <button
          onClick={() => setActiveTab('POINT_MAP')}
          className={`min-h-[44px] py-2.5 px-3 border-b-2 transition-colors shrink-0 flex items-center gap-1.5 ${
            activeTab === 'POINT_MAP'
              ? 'border-emerald-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Point Mapping ({IEC61850_POINT_MAPPINGS.length} Points)
        </button>

        <button
          onClick={() => setActiveTab('CYBERSECURITY')}
          className={`min-h-[44px] py-2.5 px-3 border-b-2 transition-colors shrink-0 flex items-center gap-1.5 ${
            activeTab === 'CYBERSECURITY'
              ? 'border-emerald-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Network Segmentation &amp; Security
        </button>

        <button
          onClick={() => setActiveTab('SCL_VIEW')}
          className={`min-h-[44px] py-2.5 px-3 border-b-2 transition-colors shrink-0 flex items-center gap-1.5 ${
            activeTab === 'SCL_VIEW'
              ? 'border-emerald-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          SCL / SCD XML Generator
        </button>
      </div>

      {/* 1. Protocol Connectors Specs (IEC 60870-5-104 first) */}
      {activeTab === 'CONNECTORS' && (
        <div className="space-y-4">
          {CONNECTOR_SPECS.map((spec, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Network className="w-4 h-4 text-emerald-400" />
                    {spec.protocolName}
                  </h4>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      spec.deploymentStatus.includes('optional')
                        ? 'text-amber-300 bg-amber-950/70 border-amber-700'
                        : 'text-emerald-300 bg-emerald-950/70 border-emerald-700'
                    }`}
                  >
                    {spec.deploymentStatus}
                  </span>
                </div>
                <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800 px-2 py-0.5 rounded">
                  {spec.networkSegment}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold mb-1">Source Device / Gateway:</span>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-slate-200">
                    {spec.sourceDevice}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block font-semibold mb-1">Standard Profile:</span>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-slate-200 font-mono">
                    {spec.profileStandard}
                  </div>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-slate-400 block font-semibold mb-1">Cybersecurity Controls (IEC 62351):</span>
                <ul className="list-disc list-inside space-y-1 text-slate-300 bg-slate-950 p-3 rounded border border-slate-800">
                  {spec.securityControls.map((sec, sIdx) => (
                    <li key={sIdx}>{sec}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold mb-1">Failure &amp; Recovery Behavior:</span>
                  <div className="text-slate-300 bg-slate-950 p-2.5 rounded border border-slate-800">
                    {spec.failureBehavior}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block font-semibold mb-1">Site Acceptance Test (SAT) Criteria:</span>
                  <div className="text-emerald-300 bg-slate-950 p-2.5 rounded border border-slate-800">
                    {spec.acceptanceTestCriteria}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. Point Mapping Table */}
      {activeTab === 'POINT_MAP' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="w-full overflow-x-auto touch-scroll">
            <table className="w-full text-left border-collapse text-xs min-w-[820px]">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="p-3">Logical Device / IED</th>
                  <th className="p-3">Logical Node</th>
                  <th className="p-3">Data Object / Attrib</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Image Asset</th>
                  <th className="p-3">Protocol Profile</th>
                  <th className="p-3">Quality Bit Handling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {IEC61850_POINT_MAPPINGS.map((p, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-3 text-cyan-400">{p.logicalDevice}</td>
                    <td className="p-3 text-amber-300 font-bold">{p.logicalNode}</td>
                    <td className="p-3 text-emerald-400">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{`${p.dataObject}.${p.dataAttribute}`}</span>
                        {p.verificationNote && (
                          <span className="text-[10px] font-sans uppercase bg-amber-950/80 border border-amber-700 text-amber-300 px-1.5 py-0.2 rounded">
                            {p.verificationNote}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 font-sans text-slate-300">{p.iecDescription}</td>
                    <td className="p-3 text-white font-bold">{p.digitalImageAssetId}</td>
                    <td className="p-3">
                      <span className="bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-[10px] text-slate-300">
                        {p.protocolProfile}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 font-sans text-[11px]">{p.qualityMapping}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Cybersecurity & Network Segmentation */}
      {activeTab === 'CYBERSECURITY' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-xs text-slate-300">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Utility Security Perimeter &amp; Network Segmentation Policy
          </div>

          <p>
            In accordance with CEA (Central Electricity Authority) Cybersecurity Guidelines for Power Sector and APEPDCL OT security practices, the {SUBSTATION_INFO.publicIdentifier} Digital Image platform is strictly partitioned from live substation protection and RTU control circuits:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
              <div className="font-bold text-rose-400 uppercase text-[11px]">ZONE 1: Protection &amp; RTU Field</div>
              <p className="text-[11px] text-slate-400">
                33 kV and 11 kV feeder/transformer relays (50/51, 50N/51N, Buchholz, OTI/WTI) and hardwired trip circuits. Air-gapped from the Digital Image; zero outbound control commands permitted.
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
              <div className="font-bold text-amber-400 uppercase text-[11px]">ZONE 2: RTU / IEC 104 &amp; SAS DMZ</div>
              <p className="text-[11px] text-slate-400">
                Unmanned substation RTU reporting via IEC 60870-5-104 (and optional station bus MMS) to the SCADA control centre, mirrored via unidirectional data diode / read-only gateway to the Digital Image ingestion node.
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
              <div className="font-bold text-emerald-400 uppercase text-[11px]">ZONE 3: Digital Image Server</div>
              <p className="text-[11px] text-slate-400">
                Hosts calculated loading, thermal models, DGA Duval diagnostics, 3D switchyard, and alarm audit logs under Read-Only Mode with TLS 1.3 and role-based access control.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. SCL View */}
      {activeTab === 'SCL_VIEW' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Provisional Substation Configuration Description (SCL XML)
              </h4>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleCopyScl}
                className="min-h-[44px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Copy className="w-4 h-4" />
                <span>{copied ? 'Copied XML!' : 'Copy SCL'}</span>
              </button>
              <button
                onClick={handleDownloadScl}
                className="min-h-[44px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors font-medium shadow"
              >
                <Download className="w-4 h-4" />
                <span>Download .SCD File</span>
              </button>
            </div>
          </div>

          <pre className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-96">
            {sclXml}
          </pre>
        </div>
      )}
    </div>
  );
};
