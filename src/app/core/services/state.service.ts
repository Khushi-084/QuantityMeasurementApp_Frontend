import { Injectable, signal, computed } from '@angular/core';
import { Activity, MeasurementCategory, QuantityMeasurementDTO } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AppStateService {
  // session counters
  private _sessionConversions = signal(0);
  private _sessionOperations  = signal(0);
  private _activityLog        = signal<Activity[]>([]);
  private _allRecords         = signal<QuantityMeasurementDTO[]>([]);

  readonly sessionConversions = computed(() => this._sessionConversions());
  readonly sessionOperations  = computed(() => this._sessionOperations());
  readonly activityLog        = computed(() => this._activityLog());
  readonly allRecords         = computed(() => this._allRecords());
  readonly recordCount        = computed(() => this._allRecords().length);

  incrementConversions(): void { this._sessionConversions.update(v => v + 1); }
  incrementOperations():  void { this._sessionOperations.update(v => v + 1); }

  addActivity(text: string, cat: MeasurementCategory): void {
    const updated = [{ text, cat, time: new Date() }, ...this._activityLog()].slice(0, 6);
    this._activityLog.set(updated);
  }

  setRecords(records: QuantityMeasurementDTO[]): void {
    this._allRecords.set(records);
  }

  clearRecords(): void { this._allRecords.set([]); }
}
