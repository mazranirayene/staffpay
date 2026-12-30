import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LucideCalendarCheck,
  LucideCheck,
  LucideChevronLeft,
  LucideChevronRight,
  LucideCircleAlert,
  LucideCircleCheckBig,
  LucideCircleX,
  LucideLoaderCircle,
  LucideSave,
  LucideSearch,
  LucideThermometer,
  LucideUsers,
} from '@lucide/angular';
import { AttendanceDay, AttendanceItem, AttendanceStatus } from '../../core/models';
import { AttendanceEntry, AttendanceService } from '../../core/attendance.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/http-error';
import { addDays, initials, todayStr } from '../../core/format';

@Component({
  selector: 'app-attendance',
  imports: [
    CurrencyPipe,
    RouterLink,
    LucideCalendarCheck,
    LucideCheck,
    LucideChevronLeft,
    LucideChevronRight,
    LucideCircleAlert,
    LucideCircleCheckBig,
    LucideCircleX,
    LucideLoaderCircle,
    LucideSave,
    LucideSearch,
    LucideThermometer,
    LucideUsers,
  ],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ t().attendance.title }}</h1>
        <p>{{ t().attendance.subtitle }}</p>
      </div>
      <div class="date-nav card">
        <button
          type="button"
          class="btn-icon"
          (click)="shiftDay(-1)"
          [attr.title]="t().attendance.previousDay"
          [attr.aria-label]="t().attendance.previousDay"
        >
          <svg lucideChevronLeft [size]="18"></svg>
        </button>
        <input
          class="input date-input"
          type="date"
          [value]="date()"
          (change)="onDate($event)"
          [attr.aria-label]="t().attendance.date"
        />
        <button
          type="button"
          class="btn-icon"
          (click)="shiftDay(1)"
          [attr.title]="t().attendance.nextDay"
          [attr.aria-label]="t().attendance.nextDay"
        >
          <svg lucideChevronRight [size]="18"></svg>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" (click)="goToday()">{{ t().attendance.today }}</button>
      </div>
    </div>

    @if (!loading() && items().length > 0) {
      <div class="summary">
        <span class="chip worked">
          <svg lucideCircleCheckBig [size]="16"></svg>
          {{ t().attendance.summaryWorked }} <b>{{ summary().worked }}</b>
        </span>
        <span class="chip sick">
          <svg lucideThermometer [size]="16"></svg>
          {{ t().attendance.summarySick }} <b>{{ summary().sick }}</b>
        </span>
        <span class="chip absent">
          <svg lucideCircleX [size]="16"></svg>
          {{ t().attendance.summaryAbsent }} <b>{{ summary().absent }}</b>
        </span>
        <span class="chip none">
          <svg lucideCalendarCheck [size]="16"></svg>
          {{ t().attendance.summaryNone }} <b>{{ summary().none }}</b>
        </span>
      </div>
    }

    <div class="card att-card">
      @if (loading()) {
        <div class="loading-box"><div class="spinner"></div></div>
      } @else if (items().length === 0) {
        <div class="empty">
          <span class="empty-icon"><svg lucideUsers [size]="28"></svg></span>
          <h3>{{ t().attendance.noEmployees }}</h3>
          <p>{{ t().attendance.noEmployeesText }}</p>
          <a class="btn btn-primary" style="margin-top: 14px" routerLink="/employees/new">
            {{ t().dashboard.addEmployee }}
          </a>
        </div>
      } @else {
        <div class="att-toolbar">
          <div class="input-wrap search">
            <svg lucideSearch [size]="18"></svg>
            <input
              class="input"
              type="search"
              [value]="query()"
              (input)="onSearch($event)"
              [placeholder]="t().attendance.searchPlaceholder"
              [attr.aria-label]="t().common.search"
            />
          </div>
          <button type="button" class="btn btn-secondary btn-sm" (click)="markAllWorked()">
            <svg lucideCheck [size]="16"></svg>
            <span>{{ t().attendance.markAllWorked }}</span>
          </button>
        </div>

        @if (filtered().length === 0) {
          <div class="empty">
            <span class="empty-icon"><svg lucideSearch [size]="26"></svg></span>
            <h3>{{ t().dashboard.noResultsTitle }}</h3>
            <p>{{ t().dashboard.noResultsText }}</p>
          </div>
        } @else {
          <div class="att-list">
            @for (it of filtered(); track it.employee._id) {
              <div class="att-row" [class.worked]="statuses()[it.employee._id] === 'worked'">
                <div class="att-emp">
                  <div class="avatar avatar-sm">
                    @if (it.employee.photo) {
                      <img [src]="it.employee.photo" [alt]="it.employee.firstName" />
                    } @else {
                      <span>{{ initials(it.employee.firstName, it.employee.lastName) }}</span>
                    }
                  </div>
                  <div class="att-meta">
                    <span class="att-name">{{ it.employee.fullName }}</span>
                    <span class="att-salary">
                      {{ it.employee.dailySalary | currency: 'RON' : 'symbol' : '1.2-2' : 'ro-RO' }}
                      {{ t().common.perDay }}
                    </span>
                  </div>
                </div>

                <div class="seg" role="group" [attr.aria-label]="it.employee.fullName">
                  <button
                    type="button"
                    class="seg-btn worked"
                    [class.active]="statuses()[it.employee._id] === 'worked'"
                    (click)="setStatus(it.employee._id, 'worked')"
                  >
                    <svg lucideCircleCheckBig [size]="16"></svg>
                    <span>{{ t().attendance.worked }}</span>
                  </button>
                  <button
                    type="button"
                    class="seg-btn sick"
                    [class.active]="statuses()[it.employee._id] === 'sick'"
                    (click)="setStatus(it.employee._id, 'sick')"
                  >
                    <svg lucideThermometer [size]="16"></svg>
                    <span>{{ t().attendance.sick }}</span>
                  </button>
                  <button
                    type="button"
                    class="seg-btn absent"
                    [class.active]="statuses()[it.employee._id] === 'absent'"
                    (click)="setStatus(it.employee._id, 'absent')"
                  >
                    <svg lucideCircleX [size]="16"></svg>
                    <span>{{ t().attendance.absent }}</span>
                  </button>
                </div>
              </div>
            }
          </div>
        }
      }
    </div>

    @if (!loading() && items().length > 0) {
      <div class="save-bar card">
        <span class="save-hint" [class.dirty]="dirty()">
          @if (dirty()) {
            <svg lucideCircleAlert [size]="17"></svg>
            <span>{{ t().attendance.unsaved }}</span>
          } @else {
            <svg lucideCircleCheckBig [size]="17"></svg>
            <span>{{ t().attendance.saved }}</span>
          }
        </span>
        <button type="button" class="btn btn-primary" [disabled]="saving() || !dirty()" (click)="save()">
          @if (saving()) {
            <svg class="spin" lucideLoaderCircle [size]="17"></svg>
          } @else {
            <svg lucideSave [size]="17"></svg>
          }
          <span>{{ saving() ? t().attendance.saving : t().attendance.save }}</span>
        </button>
      </div>
    }
  `,
  styles: [
    `
      .date-nav {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px;
      }

      .date-input {
        width: 152px;
        height: 38px;
        border-color: var(--border);
      }

      .summary {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 16px;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 8px 13px;
        border-radius: 999px;
        font-size: 13.5px;
        font-weight: 600;
        background: var(--surface);
        border: 1px solid var(--border);
        color: var(--text-muted);
      }

      .chip b {
        font-weight: 800;
        color: var(--text);
        margin-left: 2px;
      }

      .chip.worked svg {
        color: var(--accent);
      }

      .chip.sick svg {
        color: var(--warn);
      }

      .chip.absent svg {
        color: var(--danger);
      }

      .att-card {
        padding: 18px;
      }

      .att-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }

      .att-toolbar .search {
        flex: 1;
        min-width: 200px;
      }

      .att-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .att-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 11px 13px;
        border: 1px solid var(--border);
        border-radius: 12px;
        background: var(--surface);
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }

      .att-row.worked {
        border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
        background: color-mix(in srgb, var(--accent-soft) 55%, var(--surface));
      }

      .att-emp {
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 170px;
        flex: 1;
      }

      .att-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .att-name {
        font-weight: 700;
        font-size: 14.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .att-salary {
        font-size: 12.5px;
        color: var(--text-muted);
      }

      .save-bar {
        position: sticky;
        bottom: 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 12px 16px;
        margin-top: 16px;
        box-shadow: var(--shadow);
        z-index: 30;
      }

      .save-hint {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13.5px;
        font-weight: 600;
        color: var(--text-muted);
      }

      .save-hint svg {
        color: var(--accent);
      }

      .save-hint.dirty {
        color: var(--warn);
      }

      .save-hint.dirty svg {
        color: var(--warn);
      }

      @media (max-width: 620px) {
        .att-emp {
          min-width: 0;
          flex-basis: 100%;
        }

        .seg {
          width: 100%;
        }

        .seg-btn {
          flex: 1;
          justify-content: center;
          padding: 0 6px;
          font-size: 12.5px;
        }

        .save-bar .btn {
          width: 100%;
        }
      }
    `,
  ],
})
export class AttendancePage implements OnInit {
  private readonly service = inject(AttendanceService);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly initials = initials;

  protected readonly date = signal(todayStr());
  protected readonly items = signal<AttendanceItem[]>([]);
  protected readonly saved = signal<Record<string, AttendanceStatus | null>>({});
  protected readonly statuses = signal<Record<string, AttendanceStatus | null>>({});
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly query = signal('');

  protected readonly filtered = computed<AttendanceItem[]>(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.items();
    if (!q) return list;
    return list.filter((i) => i.employee.fullName.toLowerCase().includes(q));
  });

  protected readonly summary = computed(() => {
    const s = this.statuses();
    let worked = 0;
    let sick = 0;
    let absent = 0;
    let none = 0;
    for (const it of this.items()) {
      const st = s[it.employee._id] ?? null;
      if (st === 'worked') worked += 1;
      else if (st === 'sick') sick += 1;
      else if (st === 'absent') absent += 1;
      else none += 1;
    }
    return { worked, sick, absent, none };
  });

  protected readonly dirty = computed(() => {
    const s = this.statuses();
    const o = this.saved();
    return this.items().some((it) => (s[it.employee._id] ?? null) !== (o[it.employee._id] ?? null));
  });

  ngOnInit(): void {
    this.load();
  }

  private apply(res: AttendanceDay): void {
    const map: Record<string, AttendanceStatus | null> = {};
    for (const it of res.items) map[it.employee._id] = it.status;
    this.items.set(res.items);
    this.saved.set({ ...map });
    this.statuses.set({ ...map });
  }

  protected load(): void {
    this.loading.set(true);
    this.service.getByDate(this.date()).subscribe({
      next: (res) => {
        this.apply(res);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  protected setStatus(employeeId: string, status: AttendanceStatus): void {
    this.statuses.update((s) => ({ ...s, [employeeId]: status }));
  }

  protected markAllWorked(): void {
    const q = this.query().trim().toLowerCase();
    this.statuses.update((s) => {
      const next = { ...s };
      for (const it of this.items()) {
        if (!q || it.employee.fullName.toLowerCase().includes(q)) {
          next[it.employee._id] = 'worked';
        }
      }
      return next;
    });
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected shiftDay(n: number): void {
    this.date.set(addDays(this.date(), n));
    this.load();
  }

  protected goToday(): void {
    const today = todayStr();
    if (this.date() === today) return;
    this.date.set(today);
    this.load();
  }

  protected onDate(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!value || value === this.date()) return;
    this.date.set(value);
    this.load();
  }

  protected save(): void {
    if (this.saving()) return;
    const s = this.statuses();
    const o = this.saved();
    const entries: AttendanceEntry[] = [];
    for (const it of this.items()) {
      const id = it.employee._id;
      const st = s[id] ?? null;
      if (st && st !== (o[id] ?? null)) {
        entries.push({ employee: id, status: st });
      }
    }
    if (entries.length === 0) return;

    this.saving.set(true);
    this.service.save(this.date(), entries).subscribe({
      next: (res) => {
        this.apply(res);
        this.saving.set(false);
        this.toast.success(this.t().attendance.saved);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }
}
