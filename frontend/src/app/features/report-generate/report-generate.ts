import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucideCircleAlert,
  LucideFileText,
  LucideLoaderCircle,
} from '@lucide/angular';
import { Employee } from '../../core/models';
import { EmployeeService } from '../../core/employee.service';
import { ReportService } from '../../core/report.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';
import { todayStr } from '../../core/format';

@Component({
  selector: 'app-report-generate',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideArrowLeft,
    LucideCalendarDays,
    LucideCircleAlert,
    LucideFileText,
    LucideLoaderCircle,
  ],
  template: `
    <a class="back-link" routerLink="/dashboard">
      <svg lucideArrowLeft [size]="16"></svg>
      <span>{{ t().detail.back }}</span>
    </a>

    <div class="page-head">
      <div>
        <h1>{{ t().generate.title }}</h1>
        <p>{{ t().generate.subtitle }}</p>
      </div>
    </div>

    <form class="card gen-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="field">
        <label class="label" for="employee">
          {{ t().generate.employee }}<span class="req">*</span>
        </label>
        <select
          id="employee"
          class="select"
          [class.invalid]="form.controls.employee.touched && form.controls.employee.invalid"
          formControlName="employee"
          [disabled]="loadingEmployees()"
        >
          <option value="">{{ t().generate.selectEmployee }}</option>
          @for (e of employees(); track e._id) {
            <option [value]="e._id">{{ e.firstName }} {{ e.lastName }}</option>
          }
        </select>
        @if (form.controls.employee.touched && form.controls.employee.invalid) {
          <p class="error-text">{{ t().generate.employeeRequired }}</p>
        }
      </div>

      <div class="presets">
        <span class="label">{{ t().generate.presets }}</span>
        <div class="preset-buttons">
          <button type="button" class="btn btn-secondary btn-sm" (click)="setPreset(0, 1)">
            {{ t().generate.presetFirst }}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="setPreset(0, 2)">
            {{ t().generate.presetSecond }}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="setPreset(-1, 1)">
            {{ t().generate.presetPrevFirst }}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="setPreset(-1, 2)">
            {{ t().generate.presetPrevSecond }}
          </button>
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label class="label" for="startDate">
            {{ t().generate.startDate }}<span class="req">*</span>
          </label>
          <div class="input-wrap">
            <svg lucideCalendarDays [size]="17"></svg>
            <input
              id="startDate"
              class="input"
              [class.invalid]="
                (form.controls.startDate.touched && form.controls.startDate.invalid) || !!rangeError()
              "
              type="date"
              formControlName="startDate"
            />
          </div>
          @if (form.controls.startDate.touched && form.controls.startDate.invalid) {
            <p class="error-text">{{ t().generate.datesRequired }}</p>
          }
        </div>

        <div class="field">
          <label class="label" for="endDate">
            {{ t().generate.endDate }}<span class="req">*</span>
          </label>
          <div class="input-wrap">
            <svg lucideCalendarDays [size]="17"></svg>
            <input
              id="endDate"
              class="input"
              [class.invalid]="(form.controls.endDate.touched && form.controls.endDate.invalid) || !!rangeError()"
              type="date"
              formControlName="endDate"
            />
          </div>
          @if (form.controls.endDate.touched && form.controls.endDate.invalid) {
            <p class="error-text">{{ t().generate.datesRequired }}</p>
          }
        </div>
      </div>

      @if (rangeError()) {
        <div class="alert alert-error">
          <svg lucideCircleAlert [size]="18"></svg>
          <span>{{ rangeError() }}</span>
        </div>
      }

      <div class="alert alert-info">
        <svg lucideCircleAlert [size]="18"></svg>
        <span>{{ t().generate.hint }}</span>
      </div>

      <div class="form-actions">
        <a class="btn btn-secondary" routerLink="/dashboard">{{ t().common.cancel }}</a>
        <button class="btn btn-primary" type="submit" [disabled]="loading() || loadingEmployees()">
          @if (loading()) {
            <svg class="spin" lucideLoaderCircle [size]="17"></svg>
          } @else {
            <svg lucideFileText [size]="17"></svg>
          }
          <span>{{ loading() ? t().generate.generating : t().generate.submit }}</span>
        </button>
      </div>
    </form>
  `,
  styles: [
    `
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--text-muted);
        font-weight: 600;
        font-size: 13.5px;
        margin-bottom: 14px;
      }

      .back-link:hover {
        color: var(--primary);
      }

      .gen-card {
        padding: 26px;
        max-width: 720px;
      }

      .presets {
        margin-bottom: 16px;
      }

      .preset-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 7px;
      }

      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .form-row .field {
        min-width: 0;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
        padding-top: 18px;
        border-top: 1px solid var(--border);
        flex-wrap: wrap;
      }

      @media (max-width: 620px) {
        .gen-card {
          padding: 18px;
        }

        .form-row {
          grid-template-columns: 1fr;
          gap: 0;
        }

        .form-actions .btn {
          flex: 1;
        }
      }
    `,
  ],
})
export class ReportGenerate implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly reportService = inject(ReportService);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly employees = signal<Employee[]>([]);
  protected readonly loadingEmployees = signal(true);
  protected readonly loading = signal(false);
  protected readonly rangeError = signal('');

  protected readonly form = this.fb.group({
    employee: ['', [Validators.required]],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
  });

  ngOnInit(): void {
    // Default period: current half-month, from its first day until today
    const now = new Date();
    const today = todayStr();
    const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getDate() <= 15 ? '01' : '16'}`;
    this.form.patchValue({ startDate: start, endDate: today });

    this.loadEmployees();
  }

  private loadEmployees(): void {
    this.loadingEmployees.set(true);
    this.employeeService.list().subscribe({
      next: (list) => {
        this.employees.set(list);
        this.loadingEmployees.set(false);
        const preselect = this.route.snapshot.queryParamMap.get('employee');
        if (preselect && list.some((e) => e._id === preselect)) {
          this.form.patchValue({ employee: preselect });
        }
      },
      error: (err: unknown) => {
        this.loadingEmployees.set(false);
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  protected setPreset(monthsBack: number, half: 1 | 2): void {
    const base = new Date();
    base.setDate(1);
    base.setMonth(base.getMonth() + monthsBack);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    let start: string;
    let end: string;
    if (half === 1) {
      start = `${y}-${m}-01`;
      end = `${y}-${m}-15`;
    } else {
      const lastDay = new Date(y, base.getMonth() + 1, 0).getDate();
      start = `${y}-${m}-16`;
      end = `${y}-${m}-${String(lastDay).padStart(2, '0')}`;
    }
    this.rangeError.set('');
    this.form.patchValue({ startDate: start, endDate: end });
  }

  protected submit(): void {
    if (this.loading()) return;
    this.rangeError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const employeeId = v.employee || '';
    const startDate = v.startDate || '';
    const endDate = v.endDate || '';
    if (!employeeId) {
      this.form.controls.employee.markAsTouched();
      return;
    }
    if (startDate > endDate) {
      this.rangeError.set(this.t().generate.invalidRange);
      return;
    }

    this.loading.set(true);
    this.reportService.generate(employeeId, startDate, endDate).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(res.existed ? this.t().generate.existed : this.t().generate.created);
        this.router.navigate(['/reports', res.report._id]);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const code = getErrorCode(err);
        if (code === 'NO_WORKED_DAYS') {
          this.toast.error(this.t().generate.noWorkedDays);
        } else if (code === 'INVALID_PERIOD') {
          this.rangeError.set(this.t().generate.invalidRange);
        } else {
          this.toast.error(getErrorMessage(err, this.t().errors.generic));
        }
      },
    });
  }
}
