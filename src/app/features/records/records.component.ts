import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ApiService }      from '../../core/services/api.service';
import { AuthService }     from '../../core/services/auth.service';
import { AppStateService } from '../../core/services/state.service';
import { QuantityMeasurementDTO } from '../../core/models/models';
import { FmtNumPipe } from '../../shared/pipes/fmt-num.pipe';

type RecordFilter = 'all' | 'CONVERT' | 'COMPARE' | 'ADD' | 'SUBTRACT' | 'DIVIDE' | 'errors';

@Component({
  selector: 'app-records',
  standalone: true,
  imports: [CommonModule, DatePipe, FmtNumPipe],
  template: `
<div class="page-card" style="max-width:100%">
  <h2 class="section-heading"><i class="fas fa-clipboard-list"></i> Records</h2>
  <p class="section-sub">Your full operation history</p>

  <!-- Filter Pills -->
  <div class="pill-row">
    <button class="pill" *ngFor="let f of filters"
            [class.active]="currentFilter() === f.key"
            (click)="applyFilter(f.key)">
      {{ f.label }}
    </button>
  </div>

  <!-- Stats bar -->
  <div class="rec-stats" *ngIf="state.allRecords().length">
    <span class="rstat">Total: <strong>{{ state.allRecords().length }}</strong></span>
    <span class="rstat">Successful: <strong>{{ successCount() }}</strong></span>
    <span class="rstat" style="color:#c62828" *ngIf="errorCount()">
      Errors: <strong>{{ errorCount() }}</strong>
    </span>
    <span class="rstat" *ngFor="let op of opCounts()">
      {{ op.label }}: <strong>{{ op.count }}</strong>
    </span>
  </div>

  <!-- Refresh -->
  <button class="btn-outline-pink" style="margin-bottom:1rem" (click)="loadRecords()">
    <i class="fas fa-sync-alt"></i> Refresh
  </button>

  <!-- Loading -->
  <div class="loading" *ngIf="loading()">
    <i class="fas fa-spinner fa-spin"></i> Loading…
  </div>

  <!-- API Error -->
  <div *ngIf="apiError()" style="background:#fff0f0;border:1px solid #e57373;border-radius:8px;padding:1rem;margin-bottom:1rem;color:#c62828">
    <strong><i class="fas fa-exclamation-triangle"></i> API Error:</strong> {{ apiError() }}
  </div>

  <!-- No data -->
  <div class="no-data" *ngIf="!loading() && !apiError() && !filteredRows().length">
    <i class="fas fa-inbox"></i>
    <p>{{ noDataMsg() }}</p>
  </div>

  <!-- Table -->
  <div class="table-wrap" *ngIf="!loading() && filteredRows().length">
    <table class="pink-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Operation</th>
          <th>Category</th>
          <th>Operand 1</th>
          <th>Operand 2</th>
          <th>Result</th>
          <th>Status</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let r of filteredRows(); let i = index">
          <td>{{ filteredRows().length - i }}</td>
          <td>
            <span class="op-badge" [ngClass]="'op-' + r.operationType">
              {{ r.operationType }}
            </span>
          </td>
          <td>{{ r.measurementCategory || '—' }}</td>
          <td>{{ r.operand1Value != null ? (r.operand1Value | fmtNum) + ' ' + (r.operand1Unit ?? '') : '—' }}</td>
          <td>{{ r.operand2Value != null ? (r.operand2Value | fmtNum) + ' ' + (r.operand2Unit ?? '') : '—' }}</td>
          <td>
            <ng-container *ngIf="r.hasError; else resultOk">
              <span class="status-err">
                <i class="fas fa-times-circle"></i> {{ r.errorMessage ?? 'Error' }}
              </span>
            </ng-container>
            <ng-template #resultOk>
              <ng-container *ngIf="r.operationType === 'COMPARE'">
                <span [class]="r.resultValue === 1 ? 'status-ok' : ''">
                  <i class="fas" [class.fa-equals]="r.resultValue===1"
                                 [class.fa-not-equal]="r.resultValue!==1"></i>
                  {{ r.resultValue === 1 ? 'EQUAL' : 'NOT EQUAL' }}
                </span>
              </ng-container>
              <ng-container *ngIf="r.operationType !== 'COMPARE'">
                <strong *ngIf="r.resultValue != null">
                  {{ r.resultValue | fmtNum }}{{ r.resultUnit ? ' ' + r.resultUnit : '' }}
                </strong>
                <span *ngIf="r.resultValue == null">—</span>
              </ng-container>
            </ng-template>
          </td>
          <td>
            <span *ngIf="!r.hasError" class="status-ok">
              <i class="fas fa-check-circle"></i> OK
            </span>
            <span *ngIf="r.hasError" class="status-err">
              <i class="fas fa-times-circle"></i> Error
            </span>
          </td>
          <td>{{ r.createdAt ? (r.createdAt | date:'short') : '—' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
  `
})
export class RecordsComponent implements OnInit {
  private api    = inject(ApiService);
  readonly auth  = inject(AuthService);
  readonly state = inject(AppStateService);

  filters: { key: RecordFilter; label: string }[] = [
    { key: 'all',      label: 'All'      },
    { key: 'CONVERT',  label: 'Convert'  },
    { key: 'COMPARE',  label: 'Compare'  },
    { key: 'ADD',      label: 'Add'      },
    { key: 'SUBTRACT', label: 'Subtract' },
    { key: 'DIVIDE',   label: 'Divide'   },
    { key: 'errors',   label: '⚠ Errors' },
  ];

  currentFilter = signal<RecordFilter>('all');
  loading       = signal(false);
  apiError      = signal<string | null>(null);

  filteredRows = computed<QuantityMeasurementDTO[]>(() => {
    const all = this.state.allRecords();
    const f   = this.currentFilter();
    if (f === 'errors') return all.filter(r => r.hasError);
    if (f === 'all')    return all;
    return all.filter(r => r.operationType === f);
  });

  successCount = computed(() => this.state.allRecords().filter(r => !r.hasError).length);
  errorCount   = computed(() => this.state.allRecords().filter(r =>  r.hasError).length);

  opCounts = computed(() =>
    (['COMPARE','CONVERT','ADD','SUBTRACT','DIVIDE'] as const)
      .map(op => ({
        label: op,
        count: this.state.allRecords().filter(r => r.operationType === op && !r.hasError).length
      }))
      .filter(x => x.count > 0)
  );

  noDataMsg = computed(() => {
    const f = this.currentFilter();
    if (f === 'errors') return 'No error records found.';
    if (f === 'all') return 'No operations recorded yet. Perform operations while logged in to see your history here.';
    return `No ${f} records found.`;
  });

  ngOnInit(): void {
    this.loadRecords();
  }

  loadRecords(): void {
    this.loading.set(true);
    this.apiError.set(null);
    this.api.getAllHistory().subscribe({
      next: res => {
        console.log('[Records] API response:', res);
        // Handle both res.data and res directly being an array
        const records = Array.isArray(res) ? res
                      : Array.isArray((res as any).data) ? (res as any).data
                      : (res as any).data ?? [];
        console.log('[Records] Parsed records:', records);
        this.state.setRecords(records);
        this.loading.set(false);
      },
      error: (err: Error) => {
        console.error('[Records] API error:', err);
        this.apiError.set(err.message || 'Failed to load history. Please try again.');
        this.loading.set(false);
      }
    });
  }

  applyFilter(f: RecordFilter): void { this.currentFilter.set(f); }
}
