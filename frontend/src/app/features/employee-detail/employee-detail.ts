import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBriefcase,
  LucideCalendar,
  LucideCalendarDays,
  LucideChevronLeft,
  LucideChevronRight,
  LucideCircleAlert,
  LucideEye,
  LucideFilePlus2,
  LucideFileText,
  LucideFolderOpen,
  LucideLoaderCircle,
  LucideMail,
  LucidePencil,
  LucidePhone,
  LucideSearch,
  LucideTrash,
  LucideTrash2,
  LucideUpload,
  LucideWallet,
} from '@lucide/angular';
import { DocType, Employee, EmployeeDocument, Report } from '../../core/models';
import { EmployeeService } from '../../core/employee.service';
import { JobService } from '../../core/job.service';
import { ReportService } from '../../core/report.service';
import { I18nService } from '../../core/i18n.service';
import { ConfirmService } from '../../core/confirm.service';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/http-error';
import { formatBytes, formatDate, formatDateTime, initials } from '../../core/format';

const DOC_TYPES: DocType[] = ['contract', 'passport', 'residence_card'];
const ALLOWED_DOC_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_DOC_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE = 5;

@Component({
  selector: 'app-employee-detail',
  imports: [
    FormsModule,
    CurrencyPipe,
    RouterLink,
    LucideArrowLeft,
    LucideBriefcase,
    LucideCalendar,
    LucideCalendarDays,
    LucideChevronLeft,
    LucideChevronRight,
    LucideCircleAlert,
    LucideEye,
    LucideFilePlus2,
    LucideFileText,
    LucideFolderOpen,
    LucideLoaderCircle,
    LucideMail,
    LucidePencil,
    LucidePhone,
    LucideSearch,
    LucideTrash,
    LucideTrash2,
    LucideUpload,
    LucideWallet,
  ],
  template: `
    <a class="back-link" routerLink="/dashboard">
      <svg lucideArrowLeft [size]="16"></svg>
      <span>{{ t().detail.back }}</span>
    </a>

    @if (loading()) {
      <div class="loading-box"><div class="spinner"></div></div>
    } @else if (notFound()) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideCircleAlert [size]="26"></svg></span>
          <h3>{{ t().detail.notFound }}</h3>
          <p>{{ t().detail.notFoundText }}</p>
          <a class="btn btn-secondary" style="margin-top: 14px" routerLink="/dashboard">
            <svg lucideArrowLeft [size]="16"></svg>
            <span>{{ t().detail.back }}</span>
          </a>
        </div>
      </div>
    } @else if (employee(); as emp) {
      <section class="card profile">
        <div class="avatar avatar-xl">
          @if (emp.photo) {
            <img [src]="emp.photo" [alt]="emp.firstName" />
          } @else {
            <span>{{ initials(emp.firstName, emp.lastName) }}</span>
          }
        </div>

        <div class="profile-main">
          <h1>{{ emp.firstName }} {{ emp.lastName }}</h1>
          <div class="profile-tags">
            @if (emp.job) {
              <span class="badge b-auto">
                <svg lucideBriefcase></svg>
                {{ jobLabel(emp.job) }}
              </span>
            }
            <span class="badge b-auto">
              <svg lucideWallet></svg>
              {{ emp.dailySalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }} {{ t().common.perDay }}
            </span>
            @if (emp.createdAt) {
              <span class="badge b-none">
                <svg lucideCalendar></svg>
                {{ t().detail.employeeSince }} {{ formatDate(emp.createdAt) }}
              </span>
            }
          </div>
          <div class="profile-contact">
            <span class="contact-item">
              <svg lucidePhone [size]="16"></svg>
              <span>{{ emp.phone || t().detail.noPhone }}</span>
            </span>
            <span class="contact-item">
              <svg lucideMail [size]="16"></svg>
              <span>{{ emp.email || t().detail.noEmail }}</span>
            </span>
          </div>
        </div>

        <div class="profile-actions">
          <a class="btn btn-primary btn-sm" routerLink="/reports/generate" [queryParams]="{ employee: emp._id }">
            <svg lucideFilePlus2 [size]="16"></svg>
            <span>{{ t().detail.generateReport }}</span>
          </a>
          <a class="btn btn-secondary btn-sm" [routerLink]="['/employees', emp._id, 'edit']">
            <svg lucidePencil [size]="16"></svg>
            <span>{{ t().detail.edit }}</span>
          </a>
          <button type="button" class="btn btn-danger-soft btn-sm" (click)="removeEmployee(emp)">
            <svg lucideTrash2 [size]="16"></svg>
            <span>{{ t().detail.delete }}</span>
          </button>
        </div>
      </section>

      <div class="detail-grid">
        <section class="card docs-card">
          <div class="card-head">
            <div class="card-title">
              <span class="title-icon"><svg lucideFolderOpen [size]="19"></svg></span>
              <div>
                <h2>{{ t().detail.documents }}</h2>
                <p class="hint">{{ t().detail.docHint }}</p>
              </div>
            </div>
          </div>

          @for (type of docTypes; track type) {
            <div
              class="doc-group"
              [class.dragover]="dragType() === type"
              (dragover)="onDocDragOver($event, type)"
              (dragleave)="onDocDragLeave($event, type)"
              (drop)="onDocDrop($event, type)"
            >
              <div class="doc-group-head">
                <span class="doc-type">
                  <svg lucideFileText [size]="17"></svg>
                  <span>{{ t().detail.docTypes[type] }}</span>
                </span>
                <label class="btn btn-secondary btn-sm" [class.busy]="uploadingType() === type">
                  @if (uploadingType() === type) {
                    <svg class="spin" lucideLoaderCircle [size]="15"></svg>
                  } @else {
                    <svg lucideUpload [size]="15"></svg>
                  }
                  <span>{{ t().detail.upload }}</span>
                  <input
                    type="file"
                    hidden
                    accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                    (change)="onDocSelected($event, type)"
                  />
                </label>
              </div>

              @if (docsByType()[type].length === 0) {
                <p class="doc-empty">{{ t().detail.noDocs }}</p>
              } @else {
                @for (doc of docsByType()[type]; track doc._id) {
                  <div class="doc-row">
                    <span class="doc-icon"><svg lucideFileText [size]="17"></svg></span>
                    <div class="doc-meta">
                      <a class="doc-name" [href]="doc.file" target="_blank" rel="noopener">{{ doc.originalName }}</a>
                      <span class="doc-size">{{ formatBytes(doc.size) }} · {{ fmtDateTime(doc.createdAt) }}</span>
                    </div>
                    <a
                      class="btn-icon"
                      [href]="doc.file"
                      target="_blank"
                      rel="noopener"
                      [attr.title]="t().common.open"
                      [attr.aria-label]="t().common.open"
                    >
                      <svg lucideEye [size]="16"></svg>
                    </a>
                    <button
                      type="button"
                      class="btn-icon danger"
                      (click)="removeDoc(doc)"
                      [attr.title]="t().detail.deleteDoc"
                      [attr.aria-label]="t().detail.deleteDoc"
                    >
                      <svg lucideTrash [size]="16"></svg>
                    </button>
                  </div>
                }
              }

              @if (dragType() === type) {
                <div class="drop-overlay">
                  <svg lucideUpload [size]="18"></svg>
                  <span>{{ t().detail.docDropActive }}</span>
                </div>
              }
            </div>
          }
        </section>

        <section class="card reports-card">
          <div class="card-head">
            <div class="card-title">
              <span class="title-icon"><svg lucideCalendarDays [size]="19"></svg></span>
              <div>
                <h2>{{ t().detail.reports }}</h2>
                <p class="hint">{{ total() }} {{ t().detail.reportsCount }}</p>
              </div>
            </div>
          </div>

          <form class="filters" (ngSubmit)="applyFilters()">
            <div class="filter-field">
              <label class="label" for="fromDate">{{ t().detail.filterFrom }}</label>
              <input id="fromDate" class="input" type="date" [value]="from()" (input)="onFrom($event)" />
            </div>
            <div class="filter-field">
              <label class="label" for="toDate">{{ t().detail.filterTo }}</label>
              <input id="toDate" class="input" type="date" [value]="to()" (input)="onTo($event)" />
            </div>
            <div class="filter-actions">
              <button class="btn btn-secondary" type="submit">
                <svg lucideSearch [size]="15"></svg>
                <span>{{ t().detail.filterApply }}</span>
              </button>
              @if (from() || to()) {
                <button class="btn btn-ghost" type="button" (click)="resetFilters()">
                  {{ t().detail.filterReset }}
                </button>
              }
            </div>
          </form>

          @if (filterError()) {
            <div class="alert alert-error">
              <svg lucideCircleAlert [size]="18"></svg>
              <span>{{ filterError() }}</span>
            </div>
          }

          @if (reportsLoading()) {
            <div class="loading-box"><div class="spinner"></div></div>
          } @else if (reports().length === 0) {
            <div class="empty">
              <span class="empty-icon"><svg lucideFileText [size]="26"></svg></span>
              <h3>{{ t().detail.noReports }}</h3>
              <p>{{ t().detail.noReportsText }}</p>
            </div>
          } @else {
            <div class="report-list">
              @for (r of reports(); track r._id) {
                <a class="report-row" [routerLink]="['/reports', r._id]">
                  <div class="report-main">
                    <span class="report-period">
                      <svg lucideCalendarDays [size]="17"></svg>
                      <span>{{ formatDate(r.startDate) }} – {{ formatDate(r.endDate) }}</span>
                    </span>
                    <span class="report-sub">
                      {{ r.workedDays }} {{ t().detail.days }} · {{ t().report.generatedOn }} {{ fmtDateTime(r.generatedAt) }}
                    </span>
                  </div>
                  <div class="report-side">
                    <span class="report-salary">{{ r.totalSalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}</span>
                    <span class="badge" [class.b-auto]="r.type === 'auto'" [class.b-manual]="r.type === 'manual'">
                      {{ r.type === 'auto' ? t().detail.typeAuto : t().detail.typeManual }}
                    </span>
                    <svg class="chev" lucideChevronRight [size]="18"></svg>
                  </div>
                </a>
              }
            </div>

            @if (pages() > 1) {
              <div class="pagination">
                <span>{{ t().common.page }} {{ page() }} {{ t().common.of }} {{ pages() }}</span>
                <div class="pagination-controls">
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="page() <= 1"
                    (click)="goPage(page() - 1)"
                  >
                    <svg lucideChevronLeft [size]="16"></svg>
                    <span class="hide-sm">{{ t().common.previous }}</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="page() >= pages()"
                    (click)="goPage(page() + 1)"
                  >
                    <span class="hide-sm">{{ t().common.next }}</span>
                    <svg lucideChevronRight [size]="16"></svg>
                  </button>
                </div>
              </div>
            }
          }
        </section>
      </div>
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

      .profile {
        display: flex;
        align-items: center;
        gap: 20px;
        padding: 22px;
        margin-bottom: 18px;
        flex-wrap: wrap;
      }

      .profile-main {
        flex: 1;
        min-width: 220px;
      }

      .profile-main h1 {
        font-size: 24px;
        font-weight: 800;
        letter-spacing: -0.02em;
      }

      .profile-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }

      .profile-contact {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 18px;
        margin-top: 10px;
        color: var(--text-muted);
        font-size: 13.5px;
      }

      .contact-item {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        word-break: break-word;
      }

      .profile-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .detail-grid {
        display: grid;
        grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr);
        gap: 18px;
        align-items: start;
      }

      .docs-card,
      .reports-card {
        padding: 20px;
      }

      .card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }

      .card-title {
        display: flex;
        align-items: center;
        gap: 11px;
      }

      .title-icon {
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

      .card-title h2 {
        font-size: 16px;
        font-weight: 700;
      }

      .doc-group {
        position: relative;
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 10px;
        background: var(--surface-2);
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }

      .doc-group.dragover {
        border-color: var(--primary);
        border-style: dashed;
        background: var(--primary-soft);
      }

      .drop-overlay {
        position: absolute;
        inset: 0;
        z-index: 5;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        border-radius: 12px;
        background: var(--primary-soft);
        color: var(--primary);
        font-weight: 700;
        font-size: 13.5px;
        pointer-events: none;
      }

      .doc-group-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }

      .doc-type {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 13.5px;
        color: var(--text);
      }

      .doc-type svg {
        color: var(--primary);
      }

      label.busy {
        opacity: 0.6;
        pointer-events: none;
      }

      .doc-empty {
        color: var(--text-muted);
        font-size: 13px;
        margin-top: 8px;
      }

      .doc-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--surface);
        border: 1px solid var(--border);
      }

      .doc-icon {
        display: inline-flex;
        color: var(--primary);
        flex-shrink: 0;
      }

      .doc-meta {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .doc-name {
        font-weight: 600;
        font-size: 13px;
        color: var(--text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .doc-name:hover {
        color: var(--primary);
        text-decoration: underline;
      }

      .doc-size {
        font-size: 12px;
        color: var(--text-muted);
      }

      .doc-row .btn-icon {
        width: 32px;
        height: 32px;
        border-radius: 8px;
      }

      .filters {
        display: grid;
        grid-template-columns: 1fr 1fr auto;
        gap: 10px;
        align-items: end;
        margin-bottom: 14px;
      }

      .filter-field {
        min-width: 0;
      }

      .filter-actions {
        display: flex;
        gap: 6px;
      }

      .filter-actions .btn {
        height: 42px;
        padding: 0 12px;
      }

      .report-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .report-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 13px 14px;
        border: 1px solid var(--border);
        border-radius: 12px;
        background: var(--surface);
        color: var(--text);
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }

      .report-row:hover {
        border-color: var(--primary);
        background: var(--surface-2);
        box-shadow: var(--shadow-sm);
      }

      .report-main {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }

      .report-period {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 14px;
      }

      .report-period svg {
        color: var(--primary);
      }

      .report-sub {
        font-size: 12.5px;
        color: var(--text-muted);
        padding-left: 25px;
      }

      .report-side {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }

      .report-salary {
        font-weight: 800;
        font-size: 14.5px;
        color: var(--accent);
        white-space: nowrap;
      }

      .chev {
        color: var(--text-muted);
      }

      @media (max-width: 1020px) {
        .detail-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 620px) {
        .profile {
          padding: 18px;
          gap: 14px;
        }

        .profile-actions {
          width: 100%;
        }

        .profile-actions .btn {
          flex: 1;
        }

        .filters {
          grid-template-columns: 1fr 1fr;
        }

        .filter-actions {
          grid-column: 1 / -1;
        }

        .filter-actions .btn {
          flex: 1;
        }

        .report-row {
          flex-direction: column;
          align-items: flex-start;
        }

        .report-side {
          width: 100%;
          justify-content: space-between;
        }

        .report-sub {
          padding-left: 0;
        }
      }
    `,
  ],
})
export class EmployeeDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  protected readonly jobService = inject(JobService);
  private readonly reportService = inject(ReportService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  private readonly locale = this.i18n.locale;

  protected readonly docTypes = DOC_TYPES;
  protected readonly formatDate = formatDate;
  protected readonly formatBytes = formatBytes;
  protected readonly initials = initials;

  private readonly id = this.route.snapshot.paramMap.get('id') || '';

  protected readonly employee = signal<Employee | null>(null);
  protected readonly documents = signal<EmployeeDocument[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly uploadingType = signal<DocType | null>(null);
  protected readonly dragType = signal<DocType | null>(null);

  protected readonly docsByType = computed<Record<DocType, EmployeeDocument[]>>(() => {
    const grouped: Record<DocType, EmployeeDocument[]> = { contract: [], passport: [], residence_card: [] };
    for (const d of this.documents()) {
      grouped[d.type]?.push(d);
    }
    return grouped;
  });

  // Reports history
  protected readonly reports = signal<Report[]>([]);
  protected readonly reportsLoading = signal(true);
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly total = signal(0);
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly filterError = signal('');

  ngOnInit(): void {
    // Loads the job names so the job badge follows the interface language.
    this.jobService.list().subscribe({ next: () => {}, error: () => {} });
    if (!this.id) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }
    this.loadEmployee();
    this.loadReports();
  }

  protected jobLabel(name: string | null | undefined): string {
    return this.jobService.label(name, this.i18n.lang());
  }

  protected fmtDateTime(iso: string | null | undefined): string {
    return formatDateTime(iso, this.locale());
  }

  private loadEmployee(): void {
    this.loading.set(true);
    this.employeeService.get(this.id).subscribe({
      next: ({ employee, documents }) => {
        this.employee.set(employee);
        this.documents.set(documents);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  private loadReports(): void {
    this.reportsLoading.set(true);
    this.reportService
      .list(this.id, { from: this.from() || undefined, to: this.to() || undefined, page: this.page(), limit: PAGE_SIZE })
      .subscribe({
        next: (res) => {
          this.reports.set(res.items);
          this.page.set(res.page);
          this.pages.set(res.pages);
          this.total.set(res.total);
          this.reportsLoading.set(false);
        },
        error: (err: unknown) => {
          this.reportsLoading.set(false);
          this.toast.error(getErrorMessage(err, this.t().errors.generic));
        },
      });
  }

  protected onFrom(event: Event): void {
    this.from.set((event.target as HTMLInputElement).value);
  }

  protected onTo(event: Event): void {
    this.to.set((event.target as HTMLInputElement).value);
  }

  protected applyFilters(): void {
    this.filterError.set('');
    const from = this.from();
    const to = this.to();
    if (from && to && from > to) {
      this.filterError.set(this.t().detail.filterInvalid);
      return;
    }
    this.page.set(1);
    this.loadReports();
  }

  protected resetFilters(): void {
    this.from.set('');
    this.to.set('');
    this.filterError.set('');
    this.page.set(1);
    this.loadReports();
  }

  protected goPage(p: number): void {
    if (p < 1 || p > this.pages() || p === this.page()) return;
    this.page.set(p);
    this.loadReports();
  }

  protected onDocSelected(event: Event, type: DocType): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    input.value = '';
    this.uploadDoc(file, type);
  }

  protected onDocDragOver(event: DragEvent, type: DocType): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    if (this.dragType() !== type) this.dragType.set(type);
  }

  protected onDocDragLeave(event: DragEvent, type: DocType): void {
    event.preventDefault();
    const zone = event.currentTarget as HTMLElement | null;
    const related = event.relatedTarget as Node | null;
    // Ignore dragleave events fired when the pointer moves over a child element
    if (zone && related && zone.contains(related)) return;
    if (this.dragType() === type) this.dragType.set(null);
  }

  protected onDocDrop(event: DragEvent, type: DocType): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragType.set(null);
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    this.uploadDoc(files[0], type);
  }

  private uploadDoc(file: File | null | undefined, type: DocType): void {
    if (!file || !this.id) return;
    if (this.uploadingType()) {
      this.toast.error(this.t().detail.docBusy);
      return;
    }

    if (!ALLOWED_DOC_MIME.includes(file.type)) {
      this.toast.error(this.t().detail.invalidFile);
      return;
    }
    if (file.size > MAX_DOC_SIZE) {
      this.toast.error(this.t().detail.docTooBig);
      return;
    }

    this.uploadingType.set(type);
    this.employeeService.addDocument(this.id, type, file).subscribe({
      next: (doc) => {
        this.documents.update((list) => [doc, ...list]);
        this.uploadingType.set(null);
        this.toast.success(this.t().detail.docUploaded);
      },
      error: (err: unknown) => {
        this.uploadingType.set(null);
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  protected async removeDoc(doc: EmployeeDocument): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.t().detail.docDeleteTitle,
      message: `${doc.originalName} — ${this.t().detail.docDeleteText}`,
      confirmLabel: this.t().common.delete,
      cancelLabel: this.t().common.cancel,
      danger: true,
    });
    if (!ok) return;

    this.employeeService.deleteDocument(this.id, doc._id).subscribe({
      next: () => {
        this.documents.update((list) => list.filter((d) => d._id !== doc._id));
        this.toast.success(this.t().detail.docDeleted);
      },
      error: (err: unknown) => {
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  protected async removeEmployee(emp: Employee): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.t().detail.deleteTitle,
      message: `${emp.firstName} ${emp.lastName} — ${this.t().detail.deleteText}`,
      confirmLabel: this.t().common.delete,
      cancelLabel: this.t().common.cancel,
      danger: true,
    });
    if (!ok) return;

    this.employeeService.remove(emp._id).subscribe({
      next: () => {
        this.toast.success(this.t().detail.deleted);
        this.router.navigate(['/dashboard']);
      },
      error: (err: unknown) => {
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }
}
