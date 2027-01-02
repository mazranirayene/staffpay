import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBriefcase,
  LucideCalendar,
  LucideCalendarDays,
  LucideCheck,
  LucideCircleAlert,
  LucideCircleCheckBig,
  LucideCircleX,
  LucideClock,
  LucideDownload,
  LucideFileText,
  LucideLoaderCircle,
  LucideRefreshCw,
  LucideThermometer,
  LucideTrash2,
  LucideUser,
} from '@lucide/angular';
import { Report } from '../../core/models';
import { ReportService } from '../../core/report.service';
import { JobService } from '../../core/job.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ConfirmService } from '../../core/confirm.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';
import { formatDate, formatDateTime, weekdayName } from '../../core/format';

@Component({
  selector: 'app-report-detail',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    LucideArrowLeft,
    LucideBriefcase,
    LucideCalendar,
    LucideCalendarDays,
    LucideCheck,
    LucideCircleAlert,
    LucideCircleCheckBig,
    LucideCircleX,
    LucideClock,
    LucideDownload,
    LucideFileText,
    LucideLoaderCircle,
    LucideRefreshCw,
    LucideThermometer,
    LucideTrash2,
    LucideUser,
  ],
  template: `
    <a class="back-link" [routerLink]="report() ? ['/employees', report()!.employee] : ['/dashboard']">
      <svg lucideArrowLeft [size]="16"></svg>
      <span>{{ t().report.backToEmployee }}</span>
    </a>

    @if (loading()) {
      <div class="loading-box"><div class="spinner"></div></div>
    } @else if (notFound()) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideCircleAlert [size]="26"></svg></span>
          <h3>{{ t().report.notFound }}</h3>
          <p>{{ t().report.notFoundText }}</p>
          <a class="btn btn-secondary" style="margin-top: 14px" routerLink="/dashboard">
            <svg lucideArrowLeft [size]="16"></svg>
            <span>{{ t().detail.back }}</span>
          </a>
        </div>
      </div>
    } @else if (report(); as r) {
      <div class="page-head">
        <div>
          <h1>{{ t().report.title }}</h1>
          <p>{{ r.employeeName }} · {{ formatDate(r.startDate) }} – {{ formatDate(r.endDate) }}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" (click)="refreshReport(r)" [disabled]="refreshing()">
            @if (refreshing()) {
              <svg class="spin" lucideLoaderCircle [size]="16"></svg>
            } @else {
              <svg lucideRefreshCw [size]="16"></svg>
            }
            <span>{{ refreshing() ? t().report.refreshing : t().report.refresh }}</span>
          </button>
          <button type="button" class="btn btn-secondary" (click)="openEdit(r)">
            <svg lucideCalendarDays [size]="16"></svg>
            <span>{{ t().report.editPeriod }}</span>
          </button>
          <button type="button" class="btn btn-danger-soft" (click)="removeReport(r)" [disabled]="deleting()">
            @if (deleting()) {
              <svg class="spin" lucideLoaderCircle [size]="17"></svg>
            } @else {
              <svg lucideTrash2 [size]="16"></svg>
            }
            <span>{{ t().report.delete }}</span>
          </button>
          <button type="button" class="btn btn-primary" (click)="exportPdf(r)" [disabled]="exporting()">
            @if (exporting()) {
              <svg class="spin" lucideLoaderCircle [size]="17"></svg>
            } @else {
              <svg lucideDownload [size]="17"></svg>
            }
            <span>{{ exporting() ? t().report.exporting : t().report.exportPdf }}</span>
          </button>
        </div>
      </div>

      <div class="info-grid">
        <div class="card info-card">
          <span class="info-icon"><svg lucideUser [size]="18"></svg></span>
          <div>
            <em>{{ t().report.employee }}</em>
            <strong>{{ r.employeeName }}</strong>
          </div>
        </div>
        <div class="card info-card">
          <span class="info-icon"><svg lucideCalendarDays [size]="18"></svg></span>
          <div>
            <em>{{ t().report.period }}</em>
            <strong>{{ formatDate(r.startDate) }} – {{ formatDate(r.endDate) }}</strong>
          </div>
        </div>
        <div class="card info-card">
          <span class="info-icon"><svg lucideCalendar [size]="18"></svg></span>
          <div>
            <em>{{ t().report.generatedOn }}</em>
            <strong>{{ fmtDateTime(r.generatedAt) }}</strong>
          </div>
        </div>
        <div class="card info-card">
          <span class="info-icon"><svg lucideBriefcase [size]="18"></svg></span>
          <div>
            <em>{{ t().report.job }}</em>
            <strong>{{ jobLabel(r.job || r.employeeInfo?.job) || '—' }}</strong>
          </div>
        </div>
        <div class="card info-card">
          <span class="info-icon"><svg lucideFileText [size]="18"></svg></span>
          <div>
            <em>{{ t().report.type }}</em>
            <strong>
              <span class="badge" [class.b-auto]="r.type === 'auto'" [class.b-manual]="r.type === 'manual'">
                {{ r.type === 'auto' ? t().report.typeAuto : t().report.typeManual }}
              </span>
            </strong>
          </div>
        </div>
      </div>

      <h2 class="section-title">{{ t().report.summary }}</h2>
      <div class="stat-grid">
        <div class="card stat worked">
          <em>{{ t().report.workedDays }}</em>
          <strong>{{ r.workedDays }}</strong>
        </div>
        <div class="card stat sick">
          <em>{{ t().report.sickDays }}</em>
          <strong>{{ r.sickDays }}</strong>
        </div>
        <div class="card stat absent">
          <em>{{ t().report.absentDays }}</em>
          <strong>{{ r.absentDays }}</strong>
        </div>
        <div class="card stat none">
          <em>{{ t().report.unrecordedDays }}</em>
          <strong>{{ r.unrecordedDays }}</strong>
        </div>
        <div class="card stat plain">
          <em>{{ t().report.dailySalary }}</em>
          <strong>{{ r.dailySalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}</strong>
        </div>
        <div class="card stat total">
          <em>{{ t().report.totalSalary }}</em>
          <strong>{{ r.totalSalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}</strong>
        </div>
      </div>
      <p class="hint note">{{ t().report.note }}</p>

      <section class="card days-card">
        <h2 class="section-title inner">{{ t().report.details }}</h2>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>{{ t().report.date }}</th>
                <th>{{ t().report.day }}</th>
                <th>{{ t().report.status }}</th>
                <th class="num">{{ t().report.amount }}</th>
              </tr>
            </thead>
            <tbody>
              @for (d of r.days; track d.date) {
                <tr>
                  <td class="strong">{{ formatDate(d.date) }}</td>
                  <td class="day">{{ weekday(d.date) }}</td>
                  <td class="status">
                    @switch (d.status) {
                      @case ('worked') {
                        <span class="badge b-worked">
                          <svg lucideCircleCheckBig></svg>{{ t().report.worked }}
                        </span>
                      }
                      @case ('sick') {
                        <span class="badge b-sick">
                          <svg lucideThermometer></svg>{{ t().report.sick }}
                        </span>
                      }
                      @case ('absent') {
                        <span class="badge b-absent">
                          <svg lucideCircleX></svg>{{ t().report.absent }}
                        </span>
                      }
                      @default {
                        <span class="badge b-none">
                          <svg lucideClock></svg>{{ t().report.none }}
                        </span>
                      }
                    }
                  </td>
                  <td class="num">
                    @if (d.status === 'worked') {
                      <span class="amt paid">{{ r.dailySalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}</span>
                    } @else {
                      <span class="amt">—</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      @if (editOpen()) {
        <div class="overlay" (click)="closeEdit()">
          <div class="modal edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-period-title" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <span class="modal-icon"><svg lucideCalendarDays [size]="20"></svg></span>
              <h3 id="edit-period-title">{{ t().report.editTitle }}</h3>
            </div>
            <p>{{ t().report.editHint }}</p>
            <form [formGroup]="editForm" (ngSubmit)="saveEdit()" novalidate>
              <div class="edit-row">
                <div class="field">
                  <label class="label" for="editStartDate">
                    {{ t().generate.startDate }}<span class="req">*</span>
                  </label>
                  <div class="input-wrap">
                    <svg lucideCalendarDays [size]="17"></svg>
                    <input
                      id="editStartDate"
                      class="input"
                      [class.invalid]="editForm.controls.startDate.touched && editForm.controls.startDate.invalid"
                      type="date"
                      formControlName="startDate"
                    />
                  </div>
                </div>
                <div class="field">
                  <label class="label" for="editEndDate">
                    {{ t().generate.endDate }}<span class="req">*</span>
                  </label>
                  <div class="input-wrap">
                    <svg lucideCalendarDays [size]="17"></svg>
                    <input
                      id="editEndDate"
                      class="input"
                      [class.invalid]="(editForm.controls.endDate.touched && editForm.controls.endDate.invalid) || !!editError()"
                      type="date"
                      formControlName="endDate"
                    />
                  </div>
                </div>
              </div>
              @if (editError()) {
                <div class="alert alert-error edit-alert">
                  <svg lucideCircleAlert [size]="18"></svg>
                  <span>{{ editError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" (click)="closeEdit()">{{ t().common.cancel }}</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  @if (saving()) {
                    <svg class="spin" lucideLoaderCircle [size]="17"></svg>
                  } @else {
                    <svg lucideCheck [size]="17"></svg>
                  }
                  <span>{{ t().report.save }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    }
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

      .info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 12px;
        margin-bottom: 22px;
      }

      .info-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        min-width: 0;
      }

      .info-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: var(--primary-soft);
        color: var(--primary);
        flex-shrink: 0;
      }

      .info-card div {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .info-card em {
        font-style: normal;
        font-size: 12px;
        color: var(--text-muted);
        font-weight: 600;
      }

      .info-card strong {
        font-size: 14.5px;
        font-weight: 700;
        overflow-wrap: anywhere;
      }

      .section-title {
        font-size: 16px;
        font-weight: 700;
        margin-bottom: 12px;
      }

      .section-title.inner {
        margin-bottom: 14px;
      }

      .stat-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }

      .stat {
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        border-left: 4px solid var(--border-strong);
      }

      .stat em {
        font-style: normal;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--text-muted);
      }

      .stat strong {
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.02em;
      }

      .stat.worked {
        border-left-color: var(--accent);
      }

      .stat.worked strong {
        color: var(--accent);
      }

      .stat.sick {
        border-left-color: var(--warn);
      }

      .stat.sick strong {
        color: var(--warn);
      }

      .stat.absent {
        border-left-color: var(--danger);
      }

      .stat.absent strong {
        color: var(--danger);
      }

      .stat.none {
        border-left-color: var(--text-muted);
      }

      .stat.plain strong {
        font-size: 19px;
      }

      .stat.total {
        grid-column: span 3;
        border-left-color: var(--primary);
        background: linear-gradient(120deg, var(--primary-soft), var(--surface) 70%);
      }

      .stat.total strong {
        font-size: 26px;
        color: var(--primary);
      }

      .note {
        margin: 10px 0 22px;
      }

      .days-card {
        padding: 20px;
      }

      .table td.strong {
        font-weight: 700;
        white-space: nowrap;
      }

      .table td.day {
        color: var(--text-muted);
        text-transform: capitalize;
      }

      .amt {
        font-weight: 700;
        color: var(--text-muted);
      }

      .amt.paid {
        color: var(--accent);
      }

      .edit-modal {
        max-width: 480px;
      }

      .edit-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }

      .edit-row .field {
        min-width: 0;
      }

      .edit-alert {
        margin: 0 0 14px;
      }

      @media (max-width: 520px) {
        .edit-row {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 820px) {
        .stat-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .stat.plain,
        .stat.total {
          grid-column: span 2;
        }
      }

      @media (max-width: 620px) {
        .days-card {
          padding: 14px;
        }

        .table-wrap {
          overflow-x: visible;
        }

        .days-card .table {
          min-width: 0;
          display: block;
        }

        .days-card .table thead {
          display: none;
        }

        .days-card .table tbody {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .days-card .table tr {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-areas:
            'date amount'
            'day status';
          align-items: center;
          gap: 6px 10px;
          padding: 10px 12px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
        }

        .days-card .table td {
          display: block;
          padding: 0;
          border: none;
        }

        .days-card .table tbody tr:last-child td {
          border-bottom: none;
        }

        .days-card .table tbody tr:hover td {
          background: transparent;
        }

        .days-card .table td.strong {
          grid-area: date;
          font-size: 14px;
        }

        .days-card .table td.day {
          grid-area: day;
          font-size: 13px;
        }

        .days-card .table td.status {
          grid-area: status;
          justify-self: end;
        }

        .days-card .table td.num {
          grid-area: amount;
          justify-self: end;
          font-size: 14px;
        }
      }
    `,
  ],
})
export class ReportDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly reportService = inject(ReportService);
  protected readonly jobService = inject(JobService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  private readonly locale = this.i18n.locale;

  protected readonly report = signal<Report | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly exporting = signal(false);
  protected readonly deleting = signal(false);
  protected readonly refreshing = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly editError = signal('');
  protected readonly saving = signal(false);
  protected readonly formatDate = formatDate;

  protected readonly editForm = this.fb.group({
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
  });

  private readonly id = this.route.snapshot.paramMap.get('id') || '';

  ngOnInit(): void {
    // Loads the job names so the job card follows the interface language.
    this.jobService.list().subscribe({ next: () => {}, error: () => {} });
    if (!this.id) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }
    this.reportService.get(this.id).subscribe({
      next: (r) => {
        this.report.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  protected jobLabel(name: string | null | undefined): string {
    return this.jobService.label(name, this.i18n.lang());
  }

  protected weekday(dateStr: string): string {
    return weekdayName(dateStr, this.locale());
  }

  protected fmtDateTime(iso: string | null | undefined): string {
    return formatDateTime(iso, this.locale());
  }

  protected openEdit(r: Report): void {
    this.editForm.reset({ startDate: r.startDate, endDate: r.endDate });
    this.editError.set('');
    this.editOpen.set(true);
  }

  protected closeEdit(): void {
    if (this.saving()) return;
    this.editOpen.set(false);
    this.editError.set('');
  }

  protected saveEdit(): void {
    if (this.saving()) return;
    const r = this.report();
    if (!r) return;
    this.editError.set('');
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const v = this.editForm.getRawValue();
    const startDate = v.startDate || '';
    const endDate = v.endDate || '';
    if (startDate > endDate) {
      this.editError.set(this.t().generate.invalidRange);
      return;
    }

    this.saving.set(true);
    this.reportService.update(r._id, startDate, endDate).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.editOpen.set(false);
        this.report.set(updated);
        this.toast.success(this.t().report.editSaved);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const code = getErrorCode(err);
        if (code === 'NO_WORKED_DAYS') {
          this.editError.set(this.t().report.editNoWorked);
        } else if (code === 'REPORT_EXISTS') {
          this.editError.set(this.t().report.editExists);
        } else if (code === 'INVALID_PERIOD') {
          this.editError.set(this.t().generate.invalidRange);
        } else {
          this.editError.set(getErrorMessage(err, this.t().report.editError));
        }
      },
    });
  }

  protected refreshReport(r: Report): void {
    if (this.refreshing()) return;
    this.refreshing.set(true);
    this.reportService.refresh(r._id).subscribe({
      next: (updated) => {
        this.refreshing.set(false);
        this.report.set(updated);
        this.toast.success(this.t().report.refreshed);
      },
      error: (err: unknown) => {
        this.refreshing.set(false);
        this.toast.error(getErrorMessage(err, this.t().report.refreshError));
      },
    });
  }

  protected async removeReport(r: Report): Promise<void> {
    if (this.deleting()) return;
    const period = `${formatDate(r.startDate)} – ${formatDate(r.endDate)}`;
    const ok = await this.confirm.confirm({
      title: this.t().report.deleteTitle,
      message: this.t().report.deleteMessage.replace('{name}', r.employeeName).replace('{period}', period),
      confirmLabel: this.t().report.delete,
      danger: true,
    });
    if (!ok) return;

    this.deleting.set(true);
    this.reportService.remove(r._id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toast.success(this.t().report.deleted);
        this.router.navigate(['/employees', r.employee]);
      },
      error: (err: unknown) => {
        this.deleting.set(false);
        this.toast.error(getErrorMessage(err, this.t().report.deleteError));
      },
    });
  }

  protected exportPdf(r: Report): void {
    if (this.exporting()) return;
    this.exporting.set(true);

    this.reportService.downloadPdf(r._id, this.i18n.lang()).subscribe({
      next: (res) => {
        this.exporting.set(false);
        const blob = res.body;
        if (!blob) {
          this.toast.error(this.t().report.exportError);
          return;
        }
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        const filename = match && match[1] ? match[1] : `util-building-2006-report-${r.startDate}_${r.endDate}.pdf`;

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.exporting.set(false);
        this.toast.error(this.t().report.exportError);
      },
    });
  }
}
