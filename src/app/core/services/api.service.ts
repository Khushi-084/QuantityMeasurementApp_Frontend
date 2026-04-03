import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  ConvertRequestDTO,
  MeasurementCategory,
  QuantityInputDTO,
  QuantityMeasurementDTO
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiBase;

  constructor(private http: HttpClient) {}

  // ── PUBLIC OPERATIONS ─────────────────────────────────────────────────────

  convert(
    value: number, unit: string, category: MeasurementCategory, targetUnit: string
  ): Observable<ApiResponse<QuantityMeasurementDTO>> {
    const body: ConvertRequestDTO = {
      thisQuantityDTO: { value, unitName: unit, category },
      targetUnit
    };
    return this.http.post<ApiResponse<QuantityMeasurementDTO>>(`${this.base}/quantities/convert`, body);
  }

  compare(
    v1: number, u1: string, v2: number, u2: string, category: MeasurementCategory
  ): Observable<ApiResponse<QuantityMeasurementDTO>> {
    return this.http.post<ApiResponse<QuantityMeasurementDTO>>(
      `${this.base}/quantities/compare`, this.twoQty(v1, u1, v2, u2, category));
  }

  add(
    v1: number, u1: string, v2: number, u2: string, category: MeasurementCategory
  ): Observable<ApiResponse<QuantityMeasurementDTO>> {
    return this.http.post<ApiResponse<QuantityMeasurementDTO>>(
      `${this.base}/quantities/add`, this.twoQty(v1, u1, v2, u2, category));
  }

  subtract(
    v1: number, u1: string, v2: number, u2: string, category: MeasurementCategory
  ): Observable<ApiResponse<QuantityMeasurementDTO>> {
    return this.http.post<ApiResponse<QuantityMeasurementDTO>>(
      `${this.base}/quantities/subtract`, this.twoQty(v1, u1, v2, u2, category));
  }

  divide(
    v1: number, u1: string, v2: number, u2: string, category: MeasurementCategory
  ): Observable<ApiResponse<QuantityMeasurementDTO>> {
    return this.http.post<ApiResponse<QuantityMeasurementDTO>>(
      `${this.base}/quantities/divide`, this.twoQty(v1, u1, v2, u2, category));
  }

  // ── PROTECTED HISTORY ─────────────────────────────────────────────────────

  getAllHistory(): Observable<ApiResponse<QuantityMeasurementDTO[]>> {
    return this.http.get<ApiResponse<QuantityMeasurementDTO[]>>(
      `${this.base}/quantities/history/all`);
  }

  getHistoryByOperation(op: string): Observable<ApiResponse<QuantityMeasurementDTO[]>> {
    return this.http.get<ApiResponse<QuantityMeasurementDTO[]>>(
      `${this.base}/quantities/history/operation/${op}`);
  }

  getHistoryByCategory(cat: string): Observable<ApiResponse<QuantityMeasurementDTO[]>> {
    return this.http.get<ApiResponse<QuantityMeasurementDTO[]>>(
      `${this.base}/quantities/history/category/${cat}`);
  }

  getErrorHistory(): Observable<ApiResponse<QuantityMeasurementDTO[]>> {
    return this.http.get<ApiResponse<QuantityMeasurementDTO[]>>(
      `${this.base}/quantities/history/errors`);
  }

  // ── Helper ────────────────────────────────────────────────────────────────

  private twoQty(
    v1: number, u1: string, v2: number, u2: string, category: MeasurementCategory
  ): QuantityInputDTO {
    return {
      thisQuantityDTO: { value: v1, unitName: u1, category },
      thatQuantityDTO: { value: v2, unitName: u2, category }
    };
  }
}
