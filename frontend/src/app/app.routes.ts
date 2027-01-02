import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/layout/layout').then((m) => m.Layout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'StaffPay — Dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'attendance',
        title: 'StaffPay — Attendance',
        loadComponent: () => import('./features/attendance/attendance').then((m) => m.AttendancePage),
      },
      {
        path: 'employees/new',
        title: 'StaffPay — New employee',
        loadComponent: () => import('./features/employee-form/employee-form').then((m) => m.EmployeeForm),
      },
      {
        path: 'employees/:id',
        title: 'StaffPay — Employee',
        loadComponent: () => import('./features/employee-detail/employee-detail').then((m) => m.EmployeeDetail),
      },
      {
        path: 'employees/:id/edit',
        title: 'StaffPay — Edit employee',
        loadComponent: () => import('./features/employee-form/employee-form').then((m) => m.EmployeeForm),
      },
      {
        path: 'reports/generate',
        title: 'StaffPay — Generate report',
        loadComponent: () => import('./features/report-generate/report-generate').then((m) => m.ReportGenerate),
      },
      {
        path: 'reports/:id',
        title: 'StaffPay — Report',
        loadComponent: () => import('./features/report-detail/report-detail').then((m) => m.ReportDetail),
      },
      {
        path: 'jobs',
        title: 'StaffPay — Jobs',
        loadComponent: () => import('./features/jobs/jobs').then((m) => m.JobsPage),
      },
      {
        path: 'settings',
        title: 'StaffPay — Settings',
        loadComponent: () => import('./features/settings/settings').then((m) => m.Settings),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
