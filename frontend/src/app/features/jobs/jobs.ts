import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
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
import { JobLang, JobService, JobTranslations } from '../../core/job.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ConfirmService } from '../../core/confirm.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';

const EMPTY: JobTranslations = { fr: '', en: '', ro: '' };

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
      <form class="add-form" (ngSubmit)="add()">
        <div class="lang-grid">
          @for (l of langs; track l.code) {
            <div class="field">
              <label class="label" [for]="'new-job-' + l.code">{{ l.label }}</label>
              <div class="input-wrap">
                <input
                  class="input"
                  [class.invalid]="!!addError()"
                  type="text"
                  [id]="'new-job-' + l.code"
                  [value]="newTr()[l.code]"
                  (input)="onNewInput(l.code, $event)"
                  [placeholder]="t().jobs.namePlaceholder"
                  maxlength="40"
                  autocomplete="off"
                />
              </div>
            </div>
          }
        </div>

        <div class="add-foot">
          <p class="hint add-hint">
            @if (translating()) {
              <svg class="spin" lucideLoaderCircle [size]="14"></svg>
              <span>{{ t().jobs.translating }}</span>
            } @else {
              <span>{{ t().jobs.langHint }}</span>
            }
          </p>
          <button class="btn btn-primary" type="submit" [disabled]="adding()">
            @if (adding()) {
              <svg class="spin" lucideLoaderCircle [size]="17"></svg>
            } @else {
              <svg lucidePlus [size]="17"></svg>
            }
            <span>{{ t().jobs.add }}</span>
          </button>
        </div>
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
            <li class="job-row" [class.editing]="editingId() === job._id">
              @if (editingId() === job._id) {
                <div class="edit-head">
                  <span class="job-icon"><svg lucideBriefcase [size]="17"></svg></span>
                  <div class="lang-grid grow">
                    @for (l of langs; track l.code) {
                      <div class="field">
                        <label class="label" [for]="'edit-job-' + l.code + job._id">{{ l.label }}</label>
                        <div class="input-wrap">
                          <input
                            class="input"
                            [class.invalid]="!!editError()"
                            type="text"
                            [id]="'edit-job-' + l.code + job._id"
                            [value]="editTr()[l.code]"
                            (input)="onEditInput(l.code, $event)"
                            (keydown.escape)="cancelEdit()"
                            maxlength="40"
                            autocomplete="off"
                          />
                        </div>
                      </div>
                    }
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
                </div>
              } @else {
                <span class="job-icon"><svg lucideBriefcase [size]="17"></svg></span>
                <span class="job-name">{{ jobLabel(job) }}</span>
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
        max-width: 680px;
        padding: 22px;
      }

      .add-form {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .lang-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }

      .lang-grid .field {
        min-width: 0;
      }

      .add-foot {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .add-hint {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 180px;
        margin: 0;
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

      .job-row.editing {
        align-items: flex-start;
        padding: 12px 4px;
      }

      .job-row:last-child {
        border-bottom: none;
      }

      .edit-head {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        width: 100%;
      }

      .edit-head .job-icon {
        margin-bottom: 4px;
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

      @media (max-width: 640px) {
        .jobs-card {
          padding: 16px;
        }

        .lang-grid {
          grid-template-columns: 1fr;
        }

        .add-foot .btn {
          width: 100%;
        }

        .edit-head {
          flex-wrap: wrap;
        }

        .edit-head .lang-grid {
          flex-basis: 100%;
          order: 3;
        }
      }
    `,
  ],
})
export class JobsPage implements OnInit, OnDestroy {
  private readonly jobService = inject(JobService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly langs: { code: JobLang; label: string }[] = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'ro', label: 'Română' },
  ];

  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');

  protected readonly newTr = signal<JobTranslations>({ ...EMPTY });
  protected readonly translating = signal(false);
  protected readonly addError = signal('');
  protected readonly adding = signal(false);

  protected readonly editingId = signal<string | null>(null);
  protected readonly editTr = signal<JobTranslations>({ ...EMPTY });
  protected readonly editError = signal('');
  protected readonly savingEdit = signal(false);

  private translateTimer: ReturnType<typeof setTimeout> | null = null;
  private translateSeq = 0;

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    if (this.translateTimer) clearTimeout(this.translateTimer);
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

  protected jobLabel(job: Job): string {
    return this.jobService.labelOf(job, this.i18n.lang());
  }

  private clean(text: string): string {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  // Builds the three names from the form: empty fields take the value of the filled one.
  private buildTranslations(raw: JobTranslations): JobTranslations | null {
    const active = this.i18n.lang();
    const order: JobLang[] = [active, 'fr', 'en', 'ro'];
    const source = order.map((l) => this.clean(raw[l])).find(Boolean) || '';
    if (!source) return null;
    const fill = (v: string) => this.clean(v) || source;
    return { fr: fill(raw.fr), en: fill(raw.en), ro: fill(raw.ro) };
  }

  protected onNewInput(code: JobLang, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.newTr.update((tr) => ({ ...tr, [code]: value }));
    if (this.addError()) this.addError.set('');
    this.scheduleTranslate(code, value);
  }

  // When the admin types the name in one language, the two other languages are filled automatically.
  private scheduleTranslate(code: JobLang, text: string): void {
    if (this.translateTimer) clearTimeout(this.translateTimer);
    const seq = ++this.translateSeq;
    const source = this.clean(text);
    if (!source) {
      this.translating.set(false);
      return;
    }
    this.translating.set(true);
    this.translateTimer = setTimeout(() => {
      this.jobService.translate(source, code).subscribe({
        next: (res) => {
          if (seq !== this.translateSeq) return;
          this.translating.set(false);
          this.newTr.update((tr) => ({
            ...tr,
            fr: code === 'fr' ? tr.fr : res.fr || tr.fr,
            en: code === 'en' ? tr.en : res.en || tr.en,
            ro: code === 'ro' ? tr.ro : res.ro || tr.ro,
          }));
        },
        error: () => {
          if (seq === this.translateSeq) this.translating.set(false);
        },
      });
    }, 600);
  }

  protected add(): void {
    if (this.adding()) return;
    const tr = this.buildTranslations(this.newTr());
    if (!tr) {
      this.addError.set(this.t().jobs.nameRequired);
      return;
    }
    this.adding.set(true);
    this.addError.set('');
    this.jobService.create(tr).subscribe({
      next: (job) => {
        this.adding.set(false);
        this.newTr.set({ ...EMPTY });
        this.translating.set(false);
        this.translateSeq += 1;
        this.jobs.update((list) => [...list, job]);
        this.toast.success(this.t().jobs.created);
      },
      error: (err: unknown) => {
        this.adding.set(false);
        this.addError.set(this.errorText(err, this.t().errors.generic));
      },
    });
  }

  private normalize(job: Job): JobTranslations {
    const tr = job.translations;
    return {
      fr: (tr && tr.fr) || job.name,
      en: (tr && tr.en) || job.name,
      ro: (tr && tr.ro) || job.name,
    };
  }

  protected startEdit(job: Job): void {
    this.editingId.set(job._id);
    this.editTr.set(this.normalize(job));
    this.editError.set('');
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.editTr.set({ ...EMPTY });
    this.editError.set('');
  }

  protected onEditInput(code: JobLang, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.editTr.update((tr) => ({ ...tr, [code]: value }));
    if (this.editError()) this.editError.set('');
  }

  protected saveEdit(job: Job): void {
    if (this.savingEdit()) return;
    const tr = this.buildTranslations(this.editTr());
    if (!tr) {
      this.editError.set(this.t().jobs.nameRequired);
      return;
    }
    const old = this.normalize(job);
    if (tr.fr === old.fr && tr.en === old.en && tr.ro === old.ro) {
      this.cancelEdit();
      return;
    }
    this.savingEdit.set(true);
    this.editError.set('');
    this.jobService.update(job._id, tr).subscribe({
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
      message: this.t().jobs.deleteMessage.replace('{name}', this.jobLabel(job)),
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
