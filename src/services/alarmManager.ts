/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Alarm Lifecycle & Operator Audit Manager
 * Handles SCADA alarm states: ACTIVE -> ACKNOWLEDGED -> CLEARED
 * with Control Centre Operator (Demo) audit attribution.
 */

import { SubstationAlarm } from '../types/substation';
import { telemetryService } from './telemetryEngine';
import { SUBSTATION_INFO } from '../config/siteData';

export interface AlarmAuditEntry {
  id: string;
  timestamp: string;
  alarmId: string;
  action: 'ACKNOWLEDGE' | 'CLEAR' | 'MANUAL_INJECT';
  engineer: string;
  notes: string;
}

class AlarmManager {
  private alarms: SubstationAlarm[] = [];
  private auditLog: AlarmAuditEntry[] = [];
  private listeners: Array<(alarms: SubstationAlarm[]) => void> = [];

  constructor() {
    this.seedInitialAlarms();
    telemetryService.onAlarm((alarm) => {
      this.addAlarm(alarm);
    });
    telemetryService.onResetAlarms(() => {
      this.clearActiveScenarioAlarms();
    });
  }

  private seedInitialAlarms() {
    const now = Date.now();
    this.alarms = [
      {
        id: 'ALM-INIT-001',
        timestamp: new Date(now - 1000 * 60 * 14).toISOString(),
        assetId: 'PTR-01',
        assetName: '8 MVA PTR-1 (33/11 kV)',
        bayName: '33 kV PTR-1 HV Bay',
        severity: 'INFO',
        status: 'ACKNOWLEDGED',
        message: 'OLTC AVR STEP: PTR-01 tap moved from Tap #8 to Tap #9 to regulate 11 kV Bus Section A at 11.05 kV.',
        acknowledgedBy: SUBSTATION_INFO.defaultOperator,
        acknowledgedAt: new Date(now - 1000 * 60 * 12).toISOString(),
      },
      {
        id: 'ALM-INIT-002',
        timestamp: new Date(now - 1000 * 60 * 32).toISOString(),
        assetId: 'CAP-01',
        assetName: '1 MVAR Capacitor Bank (Section A)',
        bayName: '11 kV Section A Capacitor Bank Bay',
        severity: 'INFO',
        status: 'CLEARED',
        message: 'CAPACITOR BANK SWITCHED IN: CAP-01 (1 MVAR) online on BUS-11A for power factor correction.',
        acknowledgedBy: SUBSTATION_INFO.defaultOperator,
        acknowledgedAt: new Date(now - 1000 * 60 * 30).toISOString(),
      },
      {
        id: 'ALM-INIT-003',
        timestamp: new Date(now - 1000 * 60 * 48).toISOString(),
        assetId: 'PTR-02',
        assetName: '8 MVA PTR-2 (33/11 kV)',
        bayName: '33 kV PTR-2 HV Bay',
        severity: 'INFO',
        status: 'CLEARED',
        message: 'OTI / WTI & BUCHHOLZ SUPERVISION: Protection and cooling interlock checks healthy.',
        acknowledgedBy: SUBSTATION_INFO.defaultOperator,
        acknowledgedAt: new Date(now - 1000 * 60 * 45).toISOString(),
      },
    ];

    this.auditLog = [
      {
        id: 'AUD-001',
        timestamp: new Date(now - 1000 * 60 * 12).toISOString(),
        alarmId: 'ALM-INIT-001',
        action: 'ACKNOWLEDGE',
        engineer: SUBSTATION_INFO.defaultOperator,
        notes: 'Confirmed 11 kV Bus Section A voltage within nominal band via remote SCADA telemetry.',
      },
      {
        id: 'AUD-002',
        timestamp: new Date(now - 1000 * 60 * 30).toISOString(),
        alarmId: 'ALM-INIT-002',
        action: 'CLEAR',
        engineer: SUBSTATION_INFO.defaultOperator,
        notes: 'Confirmed reactive compensation active; transformer HV/LV power factor nominal.',
      },
    ];
  }

  private clearActiveScenarioAlarms() {
    let changed = false;
    this.alarms.forEach((alarm) => {
      if (alarm.status === 'ACTIVE' && !alarm.id.startsWith('ALM-INIT-')) {
        alarm.status = 'CLEARED';
        changed = true;
      }
    });
    if (changed) {
      this.notify();
    }
  }

  public getAlarms(): SubstationAlarm[] {
    return [...this.alarms];
  }

  public getAuditLog(): AlarmAuditEntry[] {
    return [...this.auditLog];
  }

  public addAlarm(alarm: SubstationAlarm) {
    const existing = this.alarms.find(
      (a) => a.assetId === alarm.assetId && a.message === alarm.message && a.status === 'ACTIVE'
    );
    if (existing) return;

    this.alarms.unshift(alarm);
    this.notify();
  }

  public acknowledgeAlarm(
    alarmId: string,
    engineer = SUBSTATION_INFO.defaultOperator,
    notes = 'Acknowledged in digital image SCADA console'
  ) {
    const alarm = this.alarms.find((a) => a.id === alarmId);
    if (!alarm || alarm.status !== 'ACTIVE') return;

    alarm.status = 'ACKNOWLEDGED';
    alarm.acknowledgedBy = engineer;
    alarm.acknowledgedAt = new Date().toISOString();

    this.auditLog.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      alarmId,
      action: 'ACKNOWLEDGE',
      engineer,
      notes,
    });

    this.notify();
  }

  public clearAlarm(
    alarmId: string,
    engineer = SUBSTATION_INFO.defaultOperator,
    notes = 'Cleared by Control Centre Operator (Demo)'
  ) {
    const alarm = this.alarms.find((a) => a.id === alarmId);
    if (!alarm) return;

    alarm.status = 'CLEARED';

    this.auditLog.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      alarmId,
      action: 'CLEAR',
      engineer,
      notes,
    });

    this.notify();
  }

  public acknowledgeAll(engineer = SUBSTATION_INFO.defaultOperator) {
    const actives = this.alarms.filter((a) => a.status === 'ACTIVE');
    if (actives.length === 0) return;
    const now = new Date().toISOString();
    actives.forEach((alarm) => {
      alarm.status = 'ACKNOWLEDGED';
      alarm.acknowledgedBy = engineer;
      alarm.acknowledgedAt = now;
      this.auditLog.unshift({
        id: `AUD-${Date.now()}-${alarm.id}`,
        timestamp: now,
        alarmId: alarm.id,
        action: 'ACKNOWLEDGE',
        engineer,
        notes: 'Batch acknowledge all active alarms',
      });
    });
    this.notify();
  }

  public subscribe(fn: (alarms: SubstationAlarm[]) => void): () => void {
    this.listeners.push(fn);
    fn(this.alarms);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.alarms));
  }
}

export const alarmManager = new AlarmManager();
