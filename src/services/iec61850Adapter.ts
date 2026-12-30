/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * SCADA (IEC 60870-5-104) & IEC 61850 Utility Integration Adapter
 * Prepared for APEPDCL · IIT Madras (Provisional Reference Model)
 *
 * Covers:
 * - Control Centre Telecontrol: IEC 60870-5-104 (RTU -> SCADA Control Centre)
 * - Station Bus (Optional / Substation SAS): IEC 61850-8-1 MMS & GOOSE
 * - Process Bus: IEC 61850-9-2 LE Sampled Values (optional, future)
 * - Substation Configuration Language (SCL / SCD) generator
 */

import {
  SUBSTATION_INFO,
  TRANSFORMER_CONFIGS,
  INCOMER_CONFIGS,
  FEEDER_CONFIGS,
  CAPACITOR_CONFIGS,
  BUS_COUPLER_CONFIG,
} from '../config/siteData';

export interface IEC61850PointMap {
  logicalDevice: string;
  logicalNode: string;
  dataObject: string;
  dataAttribute: string;
  iecDescription: string;
  digitalImageAssetId: string;
  metricKey: string;
  unit: string;
  protocolProfile: 'IEC_104_RTU' | 'MMS_REPORT' | 'GOOSE_MULTICAST' | 'SAMPLED_VALUES_9_2 (optional, future)';
  qualityMapping: string;
  verificationNote?: string;
}

const ID_PREFIX = SUBSTATION_INFO.publicIdentifier.replace(/[^A-Za-z0-9]/g, '');

export const IEC61850_POINT_MAPPINGS: IEC61850PointMap[] = [
  // Transformer PTR-01 (MMXU, YPTR, SIML, YLTC)
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'MMXU1',
    dataObject: 'TotW',
    dataAttribute: 'mag.f',
    iecDescription: 'Three-phase total active power through PTR-01 (MW)',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'activePowerMW',
    unit: 'MW',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'IEC 104 QDS / IEC 61850 q-bit validity (00=Good, 01=Invalid, 11=Questionable)',
  },
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'MMXU1',
    dataObject: 'TotVAr',
    dataAttribute: 'mag.f',
    iecDescription: 'Three-phase net reactive power through PTR-01 (MVAR)',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'reactivePowerMVAR',
    unit: 'MVAR',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'IEC 104 QDS / IEC 61850 q-bit validity',
  },
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'MMXU1',
    dataObject: 'PhV.phsA',
    dataAttribute: 'cVal.mag.f',
    iecDescription: 'Phase A voltage magnitude (33 kV primary side)',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'hvVoltageKV',
    unit: 'kV',
    protocolProfile: 'MMS_REPORT',
    qualityMapping: 'IEC 61850 q-bit validity',
  },
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'YPTR1',
    dataObject: 'HPTmp',
    dataAttribute: 'mag.f',
    iecDescription: 'Winding hot-spot temperature (WTI / thermal model) [to verify]',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'windingHotSpotTempC',
    unit: '°C',
    protocolProfile: 'MMS_REPORT',
    qualityMapping: 'q.detailQual.overflow / failure',
    verificationNote: 'to verify',
  },
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'SIML1',
    dataObject: 'Tmp',
    dataAttribute: 'mag.f',
    iecDescription: 'Transformer top-oil temperature reading (OTI / RTD) [to verify]',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'topOilTempC',
    unit: '°C',
    protocolProfile: 'MMS_REPORT',
    qualityMapping: 'q.detailQual.badReference',
    verificationNote: 'to verify',
  },
  {
    logicalDevice: `${ID_PREFIX}_PTR01_IED`,
    logicalNode: 'YLTC1',
    dataObject: 'TapPos',
    dataAttribute: 'valW.f',
    iecDescription: 'OLTC tap position indicator (17-tap provisional) [to verify]',
    digitalImageAssetId: 'PTR-01',
    metricKey: 'tapPosition',
    unit: 'step (1-17)',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'q.validity / IEC 104 Step Position',
    verificationNote: 'to verify',
  },
  // Circuit Breakers (XCBR)
  {
    logicalDevice: `${ID_PREFIX}_BAY33_INC1_BCU`,
    logicalNode: 'XCBR1',
    dataObject: 'Pos',
    dataAttribute: 'stVal',
    iecDescription: 'Vacuum breaker double-point position (00=Intermediate, 01=Open, 10=Closed, 11=Bad)',
    digitalImageAssetId: 'CB-331',
    metricKey: 'state',
    unit: 'Dbpos',
    protocolProfile: 'GOOSE_MULTICAST',
    qualityMapping: 'IEC 61850 Double-point status / IEC 104 M_DP_TB_1',
  },
  {
    logicalDevice: `${ID_PREFIX}_BAY33_INC1_BCU`,
    logicalNode: 'XCBR1',
    dataObject: 'OpCnt',
    dataAttribute: 'stVal',
    iecDescription: 'Vacuum circuit breaker mechanical operation counter',
    digitalImageAssetId: 'CB-331',
    metricKey: 'operatingCounter',
    unit: 'operations',
    protocolProfile: 'MMS_REPORT',
    qualityMapping: 'q.validity',
  },
  {
    logicalDevice: `${ID_PREFIX}_BAY11_F5_BCU`,
    logicalNode: 'XCBR1',
    dataObject: 'Pos',
    dataAttribute: 'stVal',
    iecDescription: '11 kV Feeder F5 VCB position (00=Intermediate, 01=Open, 10=Closed, 11=Bad)',
    digitalImageAssetId: 'CB-F5',
    metricKey: 'state',
    unit: 'Dbpos',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'IEC 104 M_DP_TB_1 / GOOSE fallback',
  },
  // 11 kV Capacitor Bank (MMXU)
  {
    logicalDevice: `${ID_PREFIX}_CAP01_IED`,
    logicalNode: 'MMXU1',
    dataObject: 'TotVAr',
    dataAttribute: 'mag.f',
    iecDescription: '1 MVAR Section A capacitor bank reactive compensation',
    digitalImageAssetId: 'CAP-01',
    metricKey: 'reactivePowerMVAR',
    unit: 'MVAR',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'q.validity',
  },
  // 33 kV Bus Frequency (MMXU)
  {
    logicalDevice: `${ID_PREFIX}_BUS33_BCU`,
    logicalNode: 'MMXU1',
    dataObject: 'Hz',
    dataAttribute: 'mag.f',
    iecDescription: '33 kV Single Main Busbar system frequency',
    digitalImageAssetId: 'BUS-33',
    metricKey: 'frequencyHz',
    unit: 'Hz',
    protocolProfile: 'IEC_104_RTU',
    qualityMapping: 'q.validity',
  },
];

export interface ProtocolConnectorSpec {
  protocolName: string;
  deploymentStatus: string;
  sourceDevice: string;
  profileStandard: string;
  networkSegment: string;
  securityControls: string[];
  failureBehavior: string;
  acceptanceTestCriteria: string;
}

export const CONNECTOR_SPECS: ProtocolConnectorSpec[] = [
  {
    protocolName: 'IEC 60870-5-104 (RTU to SCADA Control Centre)',
    deploymentStatus: 'Primary Control Centre Link',
    sourceDevice: 'Unmanned Substation RTU / Bay Concentrator -> APEPDCL SCADA Control Centre',
    profileStandard: 'TCP/IP Port 2404 (IEC 60870-5-104 APCI/ASDU, M_ME_NC_1, M_DP_TB_1, M_SP_TB_1)',
    networkSegment: 'SCADA WAN / MPLS-VPN Telemetry Link (Read-only mirror / gateway to Digital Image)',
    securityControls: [
      'IEC 62351-3 TLS 1.3 tunnel between Substation RTU and Control Centre SCADA front-end',
      'Strict read-only telemetry ingestion in Digital Image (control commands ASDU C_DC_NA_1 / C_SC_NA_1 blocked)',
      'Firewall & unidirectional telemetry broker isolating utility OT network from Digital Image host',
    ],
    failureBehavior:
      'IEC 104 T1/T2/T3 link watchdog flags telemetry STALE after missed keepalive and COMM_FAIL when TCP session drops.',
    acceptanceTestCriteria:
      'Verify 100% IOA map alignment with Control Centre SCADA database; verify timestamp sync < 10 ms via GPS/NTP.',
  },
  {
    protocolName: 'IEC 61850-8-1 MMS (Manufacturing Message Specification)',
    deploymentStatus: 'Station Bus (SAS-equipped substations)',
    sourceDevice: 'Substation Numerical Relays & SAS Gateway / RTU Local Concentrator',
    profileStandard: 'TCP/IP Port 102 (ISO COTP over RFC 1006) with MMS Buffered/Unbuffered Reporting',
    networkSegment: 'Station Bus (Isolated Substation OT LAN, Data Diode / Firewall to Digital Image)',
    securityControls: [
      'IEC 62351-4 TLS 1.3 transport security with certificate authentication',
      'Read-only monitoring client profile (zero control / setting-group write privileges)',
      'Unidirectional optical tap or DMZ ingestion service',
    ],
    failureBehavior:
      'Automatic TCP reconnect with 5 s exponential backoff, buffered report replay, and quality flagging after 10 s silence.',
    acceptanceTestCriteria:
      'Verify continuous report dataset delivery without loss over 72 hours; verify timestamp skew < 10 ms.',
  },
  {
    protocolName: 'IEC 61850-8-1 GOOSE (Generic Object Oriented Substation Events)',
    deploymentStatus: 'Station / Inter-bay Protection Bus',
    sourceDevice: '33 kV / 11 kV Feeder & Transformer Protection Relays and Bay Control Units',
    profileStandard: 'Ethernet Layer 2 Multicast (Ethertype 0x88B8), IEEE 802.1Q priority-tagged',
    networkSegment: 'Inter-bay VLAN (Passive read-only SPAN mirror to Digital Image edge listener)',
    securityControls: [
      'IEC 62351-6 GOOSE frame authentication (where supported by site IEDs)',
      'Physically disabled TX on passive fiber tap / SPAN mirror port',
    ],
    failureBehavior:
      'Stale quality asserted if timeAllowedToLive expires before retransmission; sequence/state number audit.',
    acceptanceTestCriteria:
      'End-to-end trip state update captured in Digital Image within < 12 ms of breaker trip event.',
  },
  {
    protocolName: 'IEC 61850-9-2 LE Sampled Values & Process Bus (optional, future)',
    deploymentStatus: 'optional, future',
    sourceDevice: 'Electronic Instrument Transformers & Merging Units (optional, future retrofit)',
    profileStandard: 'Ethernet Layer 2 Process Bus (Ethertype 0x88BA), 4000 samples/sec at 50 Hz (optional, future)',
    networkSegment: 'Process Bus (optional, future dedicated fiber ring synchronized via IEEE 1588 PTP)',
    securityControls: [
      'Isolated Layer 2 process bus (optional, future); no IP routing; passive optical tap only',
    ],
    failureBehavior:
      'Clock sync unlock invalidates SV stream and automatically falls back to RTU IEC 104 / MMS RMS telemetry.',
    acceptanceTestCriteria:
      'Optional future phase: verify PTP sync lock and waveform harmonic fidelity against calibrated reference.',
  },
];

export function generateSubstationSCL(): string {
  const txXml = TRANSFORMER_CONFIGS.map(
    (tx) => `    <PowerTransformer name="${tx.id}" type="PTR" desc="${tx.name} - ${tx.ratedMVA} MVA ${tx.vectorGroup} ${tx.coolingType} (Provisional)">
      <TransformerWinding name="HV" type="PTW">
        <Terminal connectivityNode="${SUBSTATION_INFO.publicIdentifier}/V_33kV/BUS_33" substationName="${SUBSTATION_INFO.publicIdentifier}" voltageLevelName="V_33kV" bayName="${tx.bayId}" cNodeName="BUS_33"/>
      </TransformerWinding>
      <TransformerWinding name="LV" type="PTW">
        <Terminal connectivityNode="${SUBSTATION_INFO.publicIdentifier}/V_11kV/${tx.lvBusSectionId}" substationName="${SUBSTATION_INFO.publicIdentifier}" voltageLevelName="V_11kV" bayName="BAY_11_${tx.shortLabel.replace('-', '')}" cNodeName="${tx.lvBusSectionId}"/>
      </TransformerWinding>
    </PowerTransformer>`
  ).join('\n');

  const incomerXml = INCOMER_CONFIGS.map(
    (inc) => `      <Bay name="${inc.bayId}" desc="${inc.bayName} (${inc.roleLabel})">
        <ConductingEquipment name="${inc.id}" type="CBR" desc="36 kV 1250 A 25 kA Vacuum Circuit Breaker (Provisional)">
          <LNode iedName="${ID_PREFIX}_BAY33_IED" ldInst="CTRL" lnClass="XCBR" lnInst="1"/>
        </ConductingEquipment>
      </Bay>`
  ).join('\n');

  const feederXml = FEEDER_CONFIGS.map(
    (f) => `      <Bay name="${f.bayId}" desc="${f.bayName} (${f.nominalMW.toFixed(1)} MW Provisional)">
        <ConductingEquipment name="${f.breakerId}" type="CBR" desc="${f.breakerRating}">
          <LNode iedName="${ID_PREFIX}_${f.id}_IED" ldInst="PROT" lnClass="XCBR" lnInst="1"/>
        </ConductingEquipment>
      </Bay>`
  ).join('\n');

  const capXml = CAPACITOR_CONFIGS.map(
    (c) => `      <Bay name="${c.bayId}" desc="${c.bayName}">
        <ConductingEquipment name="${c.id}" type="CAP" desc="${c.ratedMVAR} MVAR 11 kV Switched Capacitor Bank (Provisional)"/>
      </Bay>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<SCL xmlns="http://www.iec.ch/61850/2003/SCL" version="2007" revision="B" release="4">
  <Header id="${ID_PREFIX}_SCL" version="1.0" revision="0" toolID="REF01-DIGITAL-IMAGE-SCL">
    <History>
      <Hitem version="1.0" revision="0" when="2026-12-30T00:00:00Z" who="APEPDCL / IIT Madras Reference Model" what="Provisional SCL template for ${SUBSTATION_INFO.name} (${SUBSTATION_INFO.publicIdentifier})"/>
    </History>
  </Header>
  <Substation name="${SUBSTATION_INFO.publicIdentifier}" desc="${SUBSTATION_INFO.name} - ${SUBSTATION_INFO.subtitle}">
${txXml}
    <VoltageLevel name="V_33kV" desc="33 kV Single Bus Switchyard" nomFreq="${SUBSTATION_INFO.nominalFrequencyHz}" numPhases="3">
      <Voltage unit="V" multiplier="k">33</Voltage>
      <Bay name="BAY_33_BUS" desc="33 kV Single Main Bus">
        <ConnectivityNode name="BUS_33" pathName="${SUBSTATION_INFO.publicIdentifier}/V_33kV/BAY_33_BUS/BUS_33"/>
      </Bay>
${incomerXml}
    </VoltageLevel>
    <VoltageLevel name="V_11kV" desc="11 kV Split Bus Switchyard (Sections A &amp; B)" nomFreq="${SUBSTATION_INFO.nominalFrequencyHz}" numPhases="3">
      <Voltage unit="V" multiplier="k">11</Voltage>
      <Bay name="${BUS_COUPLER_CONFIG.bayId}" desc="${BUS_COUPLER_CONFIG.bayName}">
        <ConductingEquipment name="${BUS_COUPLER_CONFIG.id}" type="CBR" desc="12 kV 1250 A 25 kA Bus Coupler VCB (Normally Open, Provisional)"/>
      </Bay>
${feederXml}
${capXml}
    </VoltageLevel>
  </Substation>
  <Communication>
    <SubNetwork name="SCADA_RTU_104" type="IEC60870-5-104">
      <ConnectedAP iedName="${ID_PREFIX}_RTU_GW" apName="S1">
        <Address>
          <P type="IP">10.104.1.10</P>
          <P type="IP-SUBNET">255.255.255.0</P>
          <P type="IP-GATEWAY">10.104.1.1</P>
        </Address>
      </ConnectedAP>
    </SubNetwork>
    <SubNetwork name="STATION_BUS" type="8-MMS">
      <ConnectedAP iedName="${ID_PREFIX}_PTR01_IED" apName="S1">
        <Address>
          <P type="IP">192.168.33.11</P>
          <P type="IP-SUBNET">255.255.255.0</P>
          <P type="IP-GATEWAY">192.168.33.1</P>
          <P type="OSI-TSEL">0001</P>
        </Address>
      </ConnectedAP>
    </SubNetwork>
  </Communication>
</SCL>`;
}
