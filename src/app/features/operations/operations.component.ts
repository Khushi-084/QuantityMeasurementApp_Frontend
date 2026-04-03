import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService }      from '../../core/services/api.service';
import { AuthService }     from '../../core/services/auth.service';
import { AppStateService } from '../../core/services/state.service';
import { UNITS, MeasurementCategory, UnitDef } from '../../core/models/models';

type OpType = 'compare' | 'add' | 'subtract' | 'divide';

@Component({
  selector: 'app-operations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="page-card">
  <h2 class="section-heading"><i class="fas fa-bolt"></i> Quantity Operations</h2>
  <p class="section-sub">Compare, add, subtract or divide quantities — no login needed</p>

  <div class="pill-row">
    <button class="pill" *ngFor="let cat of categories"
            [class.active]="selectedCat() === cat.key"
            (click)="setCat(cat.key)">
      <i class="fas" [ngClass]="cat.icon"></i> {{ cat.label }}
    </button>
  </div>

  <div class="op-tabs">
    <button class="op-tab" *ngFor="let op of ops"
            [class.active]="currentOp() === op.key"
            (click)="setOp(op.key)">
      <i class="fas" [ngClass]="op.icon"></i> {{ op.label }}
    </button>
  </div>

  <div class="ops-row">
    <div class="operand-block">
      <label>Value 1</label>
      <input class="pink-input" type="number" placeholder="0.00"
             step="any" [(ngModel)]="val1" />
      <select class="pink-select mt-6" [(ngModel)]="unit1">
        <option *ngFor="let u of currentUnits()" [value]="u.name">
          {{ u.label }} ({{ u.abbr }})
        </option>
      </select>
    </div>

    <div class="op-symbol">{{ opSymbol() }}</div>

    <div class="operand-block">
      <label>Value 2</label>
      <input class="pink-input" type="number" placeholder="0.00"
             step="any" [(ngModel)]="val2" />
      <select class="pink-select mt-6" [(ngModel)]="unit2">
        <option *ngFor="let u of currentUnits()" [value]="u.name">
          {{ u.label }} ({{ u.abbr }})
        </option>
      </select>
    </div>
  </div>

  <div class="login-hint" *ngIf="!auth.isLoggedIn()">
    <i class="fas fa-info-circle"></i>
    <span>You're not logged in.
      <a href="#" (click)="openAuth($event)">Login</a>
      to save this operation to your history.
    </span>
  </div>

  <button class="btn-pink" [disabled]="loading()" (click)="doOperation()">
    <i class="fas fa-calculator"></i>
    {{ loading() ? 'Calculating...' : 'Calculate' }}
  </button>

  <div class="result-pill" *ngIf="result()">
    <div class="res-label">Result</div>
    <div class="res-value">{{ result()!.label }}</div>
    <div class="res-meta">{{ result()!.meta }}</div>
  </div>

  <div class="err-pill" *ngIf="errorMsg()">
    <i class="fas fa-exclamation-circle"></i> {{ errorMsg() }}
  </div>
</div>
  `
})
export class OperationsComponent {
  private api   = inject(ApiService);
  readonly auth = inject(AuthService);
  private state = inject(AppStateService);

  categories = [
    { key: 'LENGTH'      as MeasurementCategory, label: 'Length',      icon: 'fa-ruler'            },
    { key: 'WEIGHT'      as MeasurementCategory, label: 'Weight',      icon: 'fa-weight-hanging'   },
    { key: 'VOLUME'      as MeasurementCategory, label: 'Volume',      icon: 'fa-flask'            },
    { key: 'TEMPERATURE' as MeasurementCategory, label: 'Temperature', icon: 'fa-thermometer-half' },
  ];

  ops = [
    { key: 'compare'  as OpType, label: 'Compare',  icon: 'fa-equals' },
    { key: 'add'      as OpType, label: 'Add',       icon: 'fa-plus'   },
    { key: 'subtract' as OpType, label: 'Subtract',  icon: 'fa-minus'  },
    { key: 'divide'   as OpType, label: 'Divide',    icon: 'fa-divide' },
  ];

  selectedCat  = signal<MeasurementCategory>('LENGTH');
  currentUnits = signal<UnitDef[]>(UNITS['LENGTH']);
  currentOp    = signal<OpType>('compare');
  loading      = signal(false);
  result       = signal<{ label: string; meta: string } | null>(null);
  errorMsg     = signal('');

  val1  = '';  unit1 = UNITS['LENGTH'][0].name;
  val2  = '';  unit2 = UNITS['LENGTH'][0].name;

  opSymbol(): string {
    return ({ compare: '=', add: '+', subtract: '-', divide: '÷' } as Record<OpType, string>)[this.currentOp()];
  }

  setCat(cat: MeasurementCategory): void {
    this.selectedCat.set(cat);
    this.currentUnits.set(UNITS[cat]);
    this.unit1 = UNITS[cat][0].name;
    this.unit2 = UNITS[cat][0].name;
    this.clear();
  }

  setOp(op: OpType): void { this.currentOp.set(op); this.clear(); }

  doOperation(): void {
    this.clear();
    const v1 = parseFloat(this.val1);
    const v2 = parseFloat(this.val2);
    if (isNaN(v1)) { this.errorMsg.set('Please enter Value 1.'); return; }
    if (isNaN(v2)) { this.errorMsg.set('Please enter Value 2.'); return; }
    if (this.currentOp() === 'divide' && v2 === 0) {
      this.errorMsg.set('Cannot divide by zero.'); return;
    }

    const cat = this.selectedCat();
    const op  = this.currentOp();

    if (this.auth.isLoggedIn()) {
      // Try API first (saves history). On any error, fall back to local calculation.
      const call$ =
        op === 'compare'  ? this.api.compare(v1, this.unit1, v2, this.unit2, cat) :
        op === 'add'      ? this.api.add(v1, this.unit1, v2, this.unit2, cat)     :
        op === 'subtract' ? this.api.subtract(v1, this.unit1, v2, this.unit2, cat):
                            this.api.divide(v1, this.unit1, v2, this.unit2, cat);

      this.loading.set(true);
      call$.subscribe({
        next: res => {
          const d = res.data;
          const { label, meta } = this.buildResult(op, v1, v2, d.resultValue, d.resultUnit);
          this.result.set({ label, meta });
          this.state.incrementOperations();
          this.state.addActivity(`${this.opLabel(op)}: ${meta}`, cat);
          this.loading.set(false);
        },
        error: () => {
          // API failed — silently fall back to local calculation
          this.runLocalOperation(op, v1, v2, cat);
          this.loading.set(false);
        }
      });
    } else {
      this.runLocalOperation(op, v1, v2, cat);
    }
  }

  private runLocalOperation(op: OpType, v1: number, v2: number, cat: MeasurementCategory): void {
    const localResult = this.calculateLocally(op, v1, this.unit1, v2, this.unit2, cat);
    if (localResult === null) {
      this.errorMsg.set('Operation not supported for these units.');
      return;
    }
    const { label, meta } = this.buildResult(op, v1, v2, localResult.value, localResult.unit);
    this.result.set({ label, meta });
    this.state.incrementOperations();
    this.state.addActivity(`${this.opLabel(op)}: ${meta}`, cat);
  }

  private buildResult(
    op: OpType, v1: number, v2: number,
    resultValue?: number | null, resultUnit?: string | null
  ): { label: string; meta: string } {
    let label = '', meta = '';
    if (op === 'compare') {
      label = resultValue === 1 ? 'EQUAL' : 'NOT EQUAL';
      meta  = `${this.fmt(v1)} ${this.unit1}  vs  ${this.fmt(v2)} ${this.unit2}`;
    } else if (op === 'divide') {
      label = `${this.fmt(resultValue)} (dimensionless ratio)`;
      meta  = `${this.fmt(v1)} ${this.unit1} ÷ ${this.fmt(v2)} ${this.unit2}`;
    } else {
      const sign = op === 'add' ? '+' : '−';
      label = `${this.fmt(resultValue)} ${resultUnit ?? this.unit1}`;
      meta  = `${this.fmt(v1)} ${this.unit1} ${sign} ${this.fmt(v2)} ${this.unit2}`;
    }
    return { label, meta };
  }

  openAuth(e: Event): void { e.preventDefault(); this.auth.requestOpenModal(); }

  private clear(): void { this.result.set(null); this.errorMsg.set(''); }

  private opLabel(op: OpType): string {
    return op.charAt(0).toUpperCase() + op.slice(1);
  }

  // ── Local calculation logic ───────────────────────────────────────────────

  private calculateLocally(
    op: OpType, v1: number, u1: string, v2: number, u2: string, cat: MeasurementCategory
  ): { value: number; unit: string } | null {
    if (op === 'compare') {
      const b1 = this.toBaseUnit(v1, u1, cat);
      const b2 = this.toBaseUnit(v2, u2, cat);
      if (b1 === null || b2 === null) return null;
      return { value: Math.abs(b1 - b2) < 1e-9 ? 1 : 0, unit: '' };
    }

    if (op === 'divide') {
      const b1 = this.toBaseUnit(v1, u1, cat);
      const b2 = this.toBaseUnit(v2, u2, cat);
      if (b1 === null || b2 === null || b2 === 0) return null;
      return { value: b1 / b2, unit: '' };
    }

    // add / subtract — operate in base unit, convert result back to u1
    const b1 = this.toBaseUnit(v1, u1, cat);
    const b2 = this.toBaseUnit(v2, u2, cat);
    if (b1 === null || b2 === null) return null;
    const baseResult = op === 'add' ? b1 + b2 : b1 - b2;
    const finalVal   = this.fromBaseUnit(baseResult, u1, cat);
    if (finalVal === null) return null;
    return { value: finalVal, unit: u1 };
  }

  private toBaseUnit(val: number, unit: string, cat: MeasurementCategory): number | null {
    const L: Record<string, number> = { FEET: 0.3048, INCHES: 0.0254, YARD: 0.9144, CENTIMETERS: 0.01, METERS: 1 };
    const W: Record<string, number> = { KILOGRAM: 1, GRAM: 0.001, POUND: 0.453592 };
    const V: Record<string, number> = { LITRE: 1, MILLILITRE: 0.001, GALLON: 3.78541 };

    if (cat === 'LENGTH')      return L[unit] != null ? val * L[unit] : null;
    if (cat === 'WEIGHT')      return W[unit] != null ? val * W[unit] : null;
    if (cat === 'VOLUME')      return V[unit] != null ? val * V[unit] : null;
    if (cat === 'TEMPERATURE') {
      if (unit === 'CELSIUS')    return val;
      if (unit === 'FAHRENHEIT') return (val - 32) * 5 / 9;
      if (unit === 'KELVIN')     return val - 273.15;
    }
    return null;
  }

  private fromBaseUnit(base: number, unit: string, cat: MeasurementCategory): number | null {
    const L: Record<string, number> = { FEET: 0.3048, INCHES: 0.0254, YARD: 0.9144, CENTIMETERS: 0.01, METERS: 1 };
    const W: Record<string, number> = { KILOGRAM: 1, GRAM: 0.001, POUND: 0.453592 };
    const V: Record<string, number> = { LITRE: 1, MILLILITRE: 0.001, GALLON: 3.78541 };

    if (cat === 'LENGTH')      return L[unit] != null ? base / L[unit] : null;
    if (cat === 'WEIGHT')      return W[unit] != null ? base / W[unit] : null;
    if (cat === 'VOLUME')      return V[unit] != null ? base / V[unit] : null;
    if (cat === 'TEMPERATURE') {
      if (unit === 'CELSIUS')    return base;
      if (unit === 'FAHRENHEIT') return base * 9 / 5 + 32;
      if (unit === 'KELVIN')     return base + 273.15;
    }
    return null;
  }

  private fmt(v?: number | null): string {
    if (v == null) return '—';
    return parseFloat(Number(v).toFixed(8)).toString();
  }
}
