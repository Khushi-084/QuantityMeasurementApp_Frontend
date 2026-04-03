import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/overview/overview.component').then(m => m.OverviewComponent),
    title: 'MeasureMate — Overview'
  },
  {
    path: 'converter',
    loadComponent: () =>
      import('./features/converter/converter.component').then(m => m.ConverterComponent),
    title: 'MeasureMate — Unit Converter'
  },
  {
    path: 'operations',
    loadComponent: () =>
      import('./features/operations/operations.component').then(m => m.OperationsComponent),
    title: 'MeasureMate — Qty Operations'
  },
  {
    path: 'records',
    canActivate: [authGuard],
    runGuardsAndResolvers: 'always',
    loadComponent: () =>
      import('./features/records/records.component').then(m => m.RecordsComponent),
    title: 'MeasureMate — Records'
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/profile.component').then(m => m.ProfileComponent),
    title: 'MeasureMate — Profile'
  },
  { path: '**', redirectTo: '' }
];
