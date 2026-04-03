import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'fmtNum', standalone: true })
export class FmtNumPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '—';
    return parseFloat(Number(value).toFixed(8)).toString();
  }
}
