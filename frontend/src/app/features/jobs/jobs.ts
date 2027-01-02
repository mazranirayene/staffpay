import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideBriefcase,
  LucideCheck,
  LucideCircleAlert,
  LucideLoaderCircle,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import { Job } from '../../core/models';
import { JobService } from '../../core/job.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ConfirmService } from '../../core/confirm.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';

@Component({
  selector: 'app-jobs',
  imports: [
    FormsModule,
    LucideBriefcase,
    LucideCheck,
    LucideCircleAlert,
    LucideLoaderCircle,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
    LucideX,
  ],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ t().jobs.title }}</h1>
        <p>{{ t().jobs.subtitle }}</p>
      </div>
    </div>

    <div class="card jobs-card">
      <form class="add-row" (ngSubmit)="add()">
        <div class="input-wrap grow">
          <svg lucideBriefcase [size]="17"></svg>
          <input
            class="input"
            [class.invalid]="!!addError()"
            type="text"
            [value]="newName()"
            (input)="onNewName($event)"
            [placeholder]="t().jobs.namePlaceholder"
            maxlength="40"
            [attr.aria-label]="t().jobs.namePlaceholder"
          />
        </div>
        <button class="btn btn-primary" type="submit" [disabled]="adding()">
          @if (adding()) {
            <svg class="spin" lucideLoaderCircle [size]="17"></svg>
          } @else {
            <svg lucidePlus [size]="17"></svg>
          }
          <span>{{ t().jobs.add }}</span>
        </button>
      </form>
      @if (addError()) {
        <p class="error-text">{{ addError() }}</p>
      }

      <div class="jobs-head">
        <h2>{{ t().jobs.listTitle }}</h2>
        <span class="count">{{ jobs().length }}</span>
      </div>

      @if (loading()) {
        <div class="loading-box"><div class="spinner"></div></div>
      } @else if (loadError()) {
        <div class="alert alert-error">
          <svg lucideCircleAlert [size]="18"></svg>
          <span>{{ loadError() }}</span>
        </div>
      } @else if (jobs().length === 0) {
        <div class="empty">
          <span class="empty-icon"><svg lucideBriefcase [size]="26"></svg></span>
          <h3>{{ t().jobs.emptyTitle }}</h3>
          <p>{{ t().jobs.emptyText }}</p>
        </div>
      } @else {
        <ul class="job-list">
          @for (job of jobs(); track job._id) {
            <li class="job-row">
              @if (editingId() === job._id) {
                <span class="job-icon"><svg lucideBriefcase [size]="17"></svg></span>
                <div class="input-wrap grow">
                  <input
                    class="input"
                    [class.invalid]="!!editError()"
                    type="text"
                    [value]="editName()"
                    (input)="onEditName($event)"
                    (keydown.escape)="cancelEdit()"
                    maxlength="40"
                    [attr.aria-label]="t().jobs.editTitle"
                  />
                </div>
                <button
                  type="button"
                  class="btn-icon primary"
                  (click)="saveEdit(job)"
                  [disabled]="savingEdit()"
                  [attr.title]="t().common.save"
                  [attr.aria-label]="t().common.save"
                >
                  @if (savingEdit()) {
                    <svg class="spin" lucideLoaderCircle [size]="17"></svg>
                  } @else {
                    <svg lucideCheck [size]="17"></svg>
                  }
                </button>
                <button
                  type="button"
                  class="btn-icon"
                  (click)="cancelEdit()"
                  [attr.title]="t().common.cancel"
                  [attr.aria-label]="t().common.cancel"
                >
                  <svg lucideX [size]="17"></svg>
                </button>
              } @else {
                <span class="job-icon"><svg lucideBriefcase [size]="17"></svg></span>
                <span class="job-name">{{ job.name }}</span>
                <button
                  type="button"
                  class="btn-icon"
                  (click)="startEdit(job)"
                  [attr.title]="t().common.edit"
                  [attr.aria-label]="t().common.edit"
                >
                  <svg lucidePencil [size]="16"></svg>
                </button>
                <button
                  type="button"
                  class="btn-icon danger"
                  (click)="remove(job)"
                  [attr.title]="t().common.delete"
                  [attr.aria-label]="t().common.delete"
                >
                  <svg lucideTrash2 [size]="16"></svg>
                </button>
              }
            </li>
            @if (editingId() === job._id && editError()) {
              <li class="edit-error-row">
                <p class="error-text">{{ editError() }}</p>
              </li>
            }
          }
        </ul>
      }
    </div>
  `,
  styles: [
    `
      .jobs-card {
        max-width: 640px;
        padding: 22px;
      }

      .add-row {
        display: flex;
        gap: 10px;
        align-items: center;
      }

      .grow {
        flex: 1;
        min-width: 0;
      }

      .jobs-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 20px 0 10px;
        padding-top: 16px;
        border-top: 1px solid var(--border);
      }

      .jobs-head h2 {
        font-size: 15px;
        font-weight: 700;
      }

      .count {
        font-size: 12px;
        font-weight: 700;
        color: var(--text-muted);
        background: var(--surface-2);
        border: 1px solid var(--border);
        border-radius: 999px;
        padding: 1px 8px;
      }

      .job-list {
        list-style: none;
        display: flex;
        flex-direction: column;
      }

      .job-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 4px;
        border-bottom: 1px solid var(--border);
      }

      .job-row:last-child {
        border-bottom: none;
      }

      .job-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: var(--primary-soft);
        color: var(--primary);
        flex-shrink: 0;
      }

      .job-name {
        flex: 1;
        min-width: 0;
        font-weight: 600;
        font-size: 14px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .btn-icon.primary {
        color: var(--primary);
      }

      .edit-error-row {
        padding: 0 4px 8px 46px;
      }

      @media (max-width: 520px) {
        .jobs-card {
          padding: 16px;
        }

        .add-row {
          flex-direction: column;
          align-items: stretch;
        }

        .add-row .btn {
          width: 100%;
        }
      }
    `,
  ],
})
export class JobsPage implements OnInit {
  private readonly jobService = inject(JobService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');

  protected readonly newName = signal('');
  protected readonly addError = signal('');
  protected readonly adding = signal(false);

  protected readonly editingId = signal<string | null>(null);
  protected readonly editName = signal('');
  protected readonly editError = signal('');
  protected readonly savingEdit = signal(false);

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.jobService.list().subscribe({
      next: (list) => {
        this.jobs.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  private errorText(err: unknown, fallback: string): string {
    const code = getErrorCode(err);
    if (code === 'JOB_EXISTS') return this.t().jobs.exists;
    if (code === 'JOB_NAME_REQUIRED') return this.t().jobs.nameRequired;
    if (code === 'JOB_NAME_TOO_LONG') return this.t().jobs.nameTooLong;
    if (code === 'JOB_IN_USE') return this.t().jobs.inUse;
    if (code === 'JOB_NOT_FOUND') return this.t().jobs.notFound;
    return getErrorMessage(err, fallback);
  }

  protected onNewName(event: Event): void {
    this.newName.set((event.target as HTMLInputElement).value);
    if (this.addError()) this.addError.set('');
  }

  protected add(): void {
    if (this.adding()) return;
    const name = this.newName().replace(/\s+/g, ' ').trim();
    if (!name) {
      this.addError.set(this.t().jobs.nameRequired);
      return;
    }
    this.adding.set(true);
    this.addError.set('');
    this.jobService.create(name).subscribe({
      next: (job) => {
        this.adding.set(false);
        this.newName.set('');
        this.jobs.update((list) => [...list, job]);
        this.toast.success(this.t().jobs.created);
      },
      error: (err: unknown) => {
        this.adding.set(false);
        this.addError.set(this.errorText(err, this.t().errors.generic));
      },
    });
  }

  protected startEdit(job: Job): void {
    this.editingId.set(job._id);
    this.editName.set(job.name);
    this.editError.set('');
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.editName.set('');
    this.editError.set('');
  }

  protected onEditName(event: Event): void {
    this.editName.set((event.target as HTMLInputElement).value);
    if (this.editError()) this.editError.set('');
  }

  protected saveEdit(job: Job): void {
    if (this.savingEdit()) return;
    const name = this.editName().replace(/\s+/g, ' ').trim();
    if (!name) {
      this.editError.set(this.t().jobs.nameRequired);
      return;
    }
    if (name === job.name) {
      this.cancelEdit();
      return;
    }
    this.savingEdit.set(true);
    this.editError.set('');
    this.jobService.update(job._id, name).subscribe({
      next: (updated) => {
        this.savingEdit.set(false);
        this.jobs.update((list) => list.map((j) => (j._id === updated._id ? updated : j)));
        this.cancelEdit();
        this.toast.success(this.t().jobs.updated);
      },
      error: (err: unknown) => {
        this.savingEdit.set(false);
        this.editError.set(this.errorText(err, this.t().errors.generic));
      },
    });
  }

  protected async remove(job: Job): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.t().jobs.deleteTitle,
      message: this.t().jobs.deleteMessage.replace('{name}', job.name),
      confirmLabel: this.t().common.delete,
      cancelLabel: this.t().common.cancel,
      danger: true,
    });
    if (!ok) return;

    this.jobService.remove(job._id).subscribe({
      next: () => {
        this.jobs.update((list) => list.filter((j) => j._id !== job._id));
        this.toast.success(this.t().jobs.deleted);
      },
      error: (err: unknown) => {
        this.toast.error(this.errorText(err, this.t().errors.generic));
      },
    });
  }
}
