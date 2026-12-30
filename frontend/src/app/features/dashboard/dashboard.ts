import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LucideCircleCheckBig,
  LucideCircleX,
  LucideClock,
  LucideFileText,
  LucideMail,
  LucidePencil,
  LucidePhone,
  LucideSearch,
  LucideThermometer,
  LucideTrash2,
  LucideTriangleAlert,
  LucideUserPlus,
  LucideUsers,
  LucideWallet,
  LucideChevronRight,
} from '@lucide/angular';
import { Employee } from '../../core/models';
import { EmployeeService } from '../../core/employee.service';
import { I18nService } from '../../core/i18n.service';
import { ConfirmService } from '../../core/confirm.service';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/http-error';
import { initials } from '../../core/format';

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe,
    RouterLink,
    LucideCircleCheckBig,
    LucideCircleX,
    LucideClock,
    LucideFileText,
    LucideMail,
    LucidePencil,
    LucidePhone,
    LucideSearch,
    LucideThermometer,
    LucideTrash2,
    LucideTriangleAlert,
    LucideUserPlus,
    LucideUsers,
    LucideWallet,
    LucideChevronRight,
  ],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ t().dashboard.title }}</h1>
        <p>{{ t().dashboard.subtitle }}</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-secondary" routerLink="/reports/generate">
          <svg lucideFileText [size]="17"></svg>
          <span>{{ t().dashboard.generateReport }}</span>
        </a>
        <a class="btn btn-primary" routerLink="/employees/new">
          <svg lucideUserPlus [size]="17"></svg>
          <span>{{ t().dashboard.addEmployee }}</span>
        </a>
      </div>
    </div>

    <div class="toolbar card">
      <div class="input-wrap search">
        <svg lucideSearch [size]="18"></svg>
        <input
          class="input"
          type="search"
          [value]="query()"
          (input)="onSearch($event)"
          [placeholder]="t().dashboard.searchPlaceholder"
          [attr.aria-label]="t().common.search"
        />
      </div>
      <span class="count">{{ filtered().length }} {{ t().dashboard.count }}</span>
    </div>

    @if (loading()) {
      <div class="loading-box"><div class="spinner"></div></div>
    } @else if (error()) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideTriangleAlert [size]="26"></svg></span>
          <h3>{{ t().errors.generic }}</h3>
          <p>{{ error() }}</p>
          <button type="button" class="btn btn-secondary" style="margin-top: 14px" (click)="load()">
            {{ t().common.reset }}
          </button>
        </div>
      </div>
    } @else if (employees().length === 0) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideUsers [size]="28"></svg></span>
          <h3>{{ t().dashboard.emptyTitle }}</h3>
          <p>{{ t().dashboard.emptyText }}</p>
          <a class="btn btn-primary" style="margin-top: 16px" routerLink="/employees/new">
            <svg lucideUserPlus [size]="17"></svg>
            <span>{{ t().dashboard.addEmployee }}</span>
          </a>
        </div>
      </div>
    } @else if (filtered().length === 0) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideSearch [size]="26"></svg></span>
          <h3>{{ t().dashboard.noResultsTitle }}</h3>
          <p>{{ t().dashboard.noResultsText }}</p>
        </div>
      </div>
    } @else {
      <div class="emp-grid">
        @for (e of filtered(); track e._id) {
          <article class="emp-card card">
            <div class="emp-top">
              <div class="avatar avatar-lg">
                @if (e.photo) {
                  <img [src]="e.photo" [alt]="e.firstName" />
                } @else {
                  <span>{{ initials(e.firstName, e.lastName) }}</span>
                }
              </div>
              <div class="emp-title">
                <h3>{{ e.firstName }} {{ e.lastName }}</h3>
                <span class="emp-salary">
                  <svg lucideWallet [size]="14"></svg>
                  <strong>{{ e.dailySalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}</strong>
                  <em>{{ t().common.perDay }}</em>
                </span>
              </div>
            </div>

            <div class="emp-status">
              @switch (e.todayStatus) {
                @case ('worked') {
                  <span class="badge b-worked">
                    <svg lucideCircleCheckBig></svg>{{ t().dashboard.worked }}
                  </span>
                }
                @case ('sick') {
                  <span class="badge b-sick">
                    <svg lucideThermometer></svg>{{ t().dashboard.sick }}
                  </span>
                }
                @case ('absent') {
                  <span class="badge b-absent">
                    <svg lucideCircleX></svg>{{ t().dashboard.absent }}
                  </span>
                }
                @default {
                  <span class="badge b-none">
                    <svg lucideClock></svg>{{ t().dashboard.none }}
                  </span>
                }
              }
            </div>

            <div class="emp-info">
              <span class="info-line">
                <svg lucidePhone [size]="15"></svg>
                <span>{{ e.phone || '—' }}</span>
              </span>
              <span class="info-line">
                <svg lucideMail [size]="15"></svg>
                <span>{{ e.email || '—' }}</span>
              </span>
            </div>

            <div class="emp-actions">
              <a class="btn btn-secondary btn-sm grow" [routerLink]="['/employees', e._id]">
                <span>{{ t().dashboard.view }}</span>
                <svg lucideChevronRight [size]="15"></svg>
              </a>
              <a
                class="btn-icon"
                [routerLink]="['/employees', e._id, 'edit']"
                [attr.title]="t().dashboard.edit"
                [attr.aria-label]="t().dashboard.edit"
              >
                <svg lucidePencil [size]="16"></svg>
              </a>
              <button
                type="button"
                class="btn-icon danger"
                (click)="remove(e)"
                [attr.title]="t().dashboard.delete"
                [attr.aria-label]="t().dashboard.delete"
              >
                <svg lucideTrash2 [size]="16"></svg>
              </button>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 14px;
        margin-bottom: 18px;
      }

      .search {
        flex: 1;
        min-width: 0;
      }

      .count {
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
      }

      .emp-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(285px, 1fr));
        gap: 16px;
      }

      .emp-card {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
      }

      .emp-card:hover {
        box-shadow: var(--shadow);
        border-color: var(--border-strong);
      }

      .emp-top {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      .emp-title {
        min-width: 0;
      }

      .emp-title h3 {
        font-size: 16px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .emp-salary {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 13px;
        color: var(--accent);
        margin-top: 2px;
        white-space: nowrap;
      }

      .emp-salary em {
        font-style: normal;
        color: var(--text-muted);
        font-weight: 500;
      }

      .emp-status {
        display: flex;
      }

      .emp-info {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 11px 12px;
        background: var(--surface-2);
        border-radius: 10px;
        font-size: 13px;
        color: var(--text-muted);
      }

      .info-line {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .info-line span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .emp-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: auto;
      }

      .grow {
        flex: 1;
      }
    `,
  ],
})
export class Dashboard implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly initials = initials;

  protected readonly employees = signal<Employee[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');

  protected readonly filtered = computed<Employee[]>(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.employees();
    if (!q) return list;
    return list.filter((e) => {
      const name = `${e.firstName} ${e.lastName}`.toLowerCase();
      return (
        name.includes(q) || (e.phone || '').toLowerCase().includes(q) || (e.email || '').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.employeeService.list().subscribe({
      next: (list) => {
        this.employees.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(getErrorMessage(err, this.t().errors.network));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected async remove(emp: Employee): Promise<void> {
    const name = `${emp.firstName} ${emp.lastName}`;
    const ok = await this.confirm.confirm({
      title: this.t().dashboard.deleteTitle,
      message: `${name} — ${this.t().dashboard.deleteText}`,
      confirmLabel: this.t().common.delete,
      cancelLabel: this.t().common.cancel,
      danger: true,
    });
    if (!ok) return;

    this.employeeService.remove(emp._id).subscribe({
      next: () => {
        this.employees.update((list) => list.filter((e) => e._id !== emp._id));
        this.toast.success(this.t().dashboard.deleted);
      },
      error: (err: unknown) => {
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }
}
