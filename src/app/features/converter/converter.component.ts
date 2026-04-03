import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService }      from '../../core/services/api.service';
import { AuthService }     from '../../core/services/auth.service';
import { AppStateService } from '../../core/services/state.service';
import { UNITS, MeasurementCategory, UnitDef } from '../../core/models/models';
import { FmtNumPipe } from '../../shared/pipes/fmt-num.pipe';

@Component({
  selector: 'app-converter',
  standalone: true,
  imports: [CommonModule, FormsModule, FmtNumPipe],
  template: `
<div class="page-card">
  <h2 class="section-heading"><i class="fas fa-ruler-combined"></i> Unit Converter</h2>
  <p class="section-sub">Convert between units — no login needed</p>

  <div class="pill-row">
    <button class="pill" *ngFor="let cat of categories"
            [class.active]="selectedCat() === cat.key"
            (click)="setCat(cat.key)">
      <i class="fas" [ngClass]="cat.icon"></i> {{ cat.label }}
    </button>
  </div>

  <div class="conv-row">
    <div class="input-group">
      <label>Value</label>
      <input class="pink-input" type="number" placeholder="Enter value"
             step="any" [(ngModel)]="convVal" />
    </div>
    <div class="input-group">
      <label>From Unit</label>
      <select class="pink-select" [(ngModel)]="fromUnit">
        <option *ngFor="let u of currentUnits()" [value]="u.name">
          {{ u.label }} ({{ u.abbr }})
        </option>
      </select>
    </div>
    <div class="arrow-mid"><i class="fas fa-arrow-right"></i></div>
    <div class="input-group">
      <label>To Unit</label>
      <select class="pink-select" [(ngModel)]="toUnit">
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

  <button class="btn-pink" [disabled]="loading()" (click)="doConvert()">
    <i class="fas fa-exchange-alt"></i>
    {{ loading() ? 'Converting...' : 'Convert' }}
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
export class ConverterComponent {
  private api    = inject(ApiService);
  readonly auth  = inject(AuthService);
  private state  = inject(AppStateService);

  categories = [
    { key: 'LENGTH'      as MeasurementCategory, label: 'Length',      icon: 'fa-ruler'            },
    { key: 'WEIGHT'      as MeasurementCategory, label: 'Weight',      icon: 'fa-weight-hanging'   },
    { key: 'VOLUME'      as MeasurementCategory, label: 'Volume',      icon: 'fa-flask'            },
    { key: 'TEMPERATURE' as MeasurementCategory, label: 'Temperature', icon: 'fa-thermometer-half' },
  ];

  selectedCat  = signal<MeasurementCategory>('LENGTH');
  currentUnits = signal<UnitDef[]>(UNITS['LENGTH']);
  loading      = signal(false);
  result       = signal<{ label: string; meta: string } | null>(null);
  errorMsg     = signal('');

  convVal  = '';
  fromUnit = UNITS['LENGTH'][0].name;
  toUnit   = UNITS['LENGTH'][1].name;

  setCat(cat: MeasurementCategory): void {
    this.selectedCat.set(cat);
    this.currentUnits.set(UNITS[cat]);
    this.fromUnit = UNITS[cat][0].name;
    this.toUnit   = UNITS[cat][1]?.name ?? UNITS[cat][0].name;
    this.result.set(null);
    this.errorMsg.set('');
  }

  doConvert(): void {
    this.result.set(null);
    this.errorMsg.set('');
    const val = parseFloat(this.convVal);
    if (isNaN(val))                    { this.errorMsg.set('Please enter a number.'); return; }
    if (this.fromUnit === this.toUnit) { this.errorMsg.set('Select two different units.'); return; }

    if (this.auth.isLoggedIn()) {
      // Try API first (saves history). On any error, fall back to local calculation.
      this.loading.set(true);
      this.api.convert(val, this.fromUnit, this.selectedCat(), this.toUnit).subscribe({
        next: res => {
          const d          = res.data;
          const resultUnit = d.resultUnit ?? this.toUnit;
          this.showResult(this.fmt(d.resultValue), resultUnit, val);
          this.loading.set(false);
        },
        error: () => {
          // API failed — silently fall back to local calculation
          this.runLocalConvert(val);
          this.loading.set(false);
        }
      });
    } else {
      this.runLocalConvert(val);
    }
  }

  private runLocalConvert(val: number): void {
    const converted = this.convertLocally(val, this.fromUnit, this.toUnit, this.selectedCat());
    if (converted === null) {
      this.errorMsg.set('Conversion between these units is not supported.');
      return;
    }
    this.showResult(this.fmt(converted), this.toUnit, val);
  }

  private showResult(resultStr: string, resultUnit: string, inputVal: number): void {
    this.result.set({
      label: `${resultStr} ${resultUnit}`,
      meta:  `${this.fmt(inputVal)} ${this.fromUnit} → ${resultUnit}`
    });
    this.state.incrementConversions();
    this.state.addActivity(
      `Converted ${this.fmt(inputVal)} ${this.fromUnit} to ${resultStr} ${resultUnit}`,
      this.selectedCat()
    );
  }

  openAuth(e: Event): void {
    e.preventDefault();
    this.auth.requestOpenModal();
  }

  // ── Local conversion logic ────────────────────────────────────────────────

  private convertLocally(val: number, from: string, to: string, cat: MeasurementCategory): number | null {
    const base = this.toBaseUnit(val, from, cat);
    if (base === null) return null;
    return this.fromBaseUnit(base, to, cat);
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
