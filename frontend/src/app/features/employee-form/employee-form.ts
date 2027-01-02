import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideCamera,
  LucideCircleAlert,
  LucideLoaderCircle,
  LucideSave,
  LucideUserPlus,
} from '@lucide/angular';
import { EmployeeService } from '../../core/employee.service';
import { JobService } from '../../core/job.service';
import { Job } from '../../core/models';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/http-error';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_PHOTO_SIZE = 2 * 1024 * 1024;

@Component({
  selector: 'app-employee-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideArrowLeft,
    LucideCamera,
    LucideCircleAlert,
    LucideLoaderCircle,
    LucideSave,
    LucideUserPlus,
  ],
  template: `
    <a class="back-link" [routerLink]="cancelLink()">
      <svg lucideArrowLeft [size]="16"></svg>
      <span>{{ t().detail.back }}</span>
    </a>

    <div class="page-head">
      <div>
        <h1>{{ isEdit() ? t().employee.editTitle : t().employee.addTitle }}</h1>
        <p>{{ t().employee.subtitle }}</p>
      </div>
    </div>

    @if (loading()) {
      <div class="loading-box"><div class="spinner"></div></div>
    } @else if (loadError()) {
      <div class="card">
        <div class="empty">
          <span class="empty-icon"><svg lucideCircleAlert [size]="26"></svg></span>
          <h3>{{ t().employee.notFound }}</h3>
          <p>{{ loadError() }}</p>
        </div>
      </div>
    } @else {
      <form class="card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <div class="photo-col">
            <div
              class="photo-drop"
              [class.dragover]="dragOver()"
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onDrop($event)"
              (click)="photoInput.click()"
              (keydown.enter)="photoInput.click()"
              (keydown.space)="photoInput.click()"
              role="button"
              tabindex="0"
              [attr.aria-label]="t().employee.dropHint"
            >
              <div class="photo-preview">
                @if (photoPreview()) {
                  <img [src]="photoPreview()" alt="" />
                } @else {
                  <svg lucideCamera [size]="30"></svg>
                }
              </div>
              <p class="drop-text" [class.active]="dragOver()">
                {{ dragOver() ? t().employee.dropActive : t().employee.dropHint }}
              </p>
            </div>
            <label class="btn btn-secondary btn-sm" for="photoInput">
              <svg lucideCamera [size]="15"></svg>
              <span>{{ photoPreview() ? t().employee.changePhoto : t().employee.choosePhoto }}</span>
            </label>
            <input
              id="photoInput"
              #photoInput
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              (change)="onPhotoSelected($event)"
            />
            <p class="hint">{{ t().employee.photoHint }}</p>
          </div>

          <div class="fields-col">
            <div class="form-row">
              <div class="field">
                <label class="label" for="firstName">
                  {{ t().employee.firstName }}<span class="req">*</span>
                </label>
                <input
                  id="firstName"
                  class="input"
                  [class.invalid]="form.controls.firstName.touched && form.controls.firstName.invalid"
                  formControlName="firstName"
                  [placeholder]="t().employee.firstNamePlaceholder"
                  autocomplete="off"
                />
                @if (form.controls.firstName.touched && form.controls.firstName.invalid) {
                  <p class="error-text">{{ t().employee.firstNameRequired }}</p>
                }
              </div>

              <div class="field">
                <label class="label" for="lastName">
                  {{ t().employee.lastName }}<span class="req">*</span>
                </label>
                <input
                  id="lastName"
                  class="input"
                  [class.invalid]="form.controls.lastName.touched && form.controls.lastName.invalid"
                  formControlName="lastName"
                  [placeholder]="t().employee.lastNamePlaceholder"
                  autocomplete="off"
                />
                @if (form.controls.lastName.touched && form.controls.lastName.invalid) {
                  <p class="error-text">{{ t().employee.lastNameRequired }}</p>
                }
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label class="label" for="dailySalary">
                  {{ t().employee.dailySalary }}<span class="req">*</span>
                </label>
                <input
                  id="dailySalary"
                  class="input"
                  [class.invalid]="form.controls.dailySalary.touched && form.controls.dailySalary.invalid"
                  type="number"
                  min="0"
                  step="0.01"
                  formControlName="dailySalary"
                  [placeholder]="t().employee.salaryPlaceholder"
                />
                @if (form.controls.dailySalary.touched && form.controls.dailySalary.invalid) {
                  <p class="error-text">
                    {{
                      form.controls.dailySalary.hasError('required')
                        ? t().employee.salaryRequired
                        : t().employee.salaryInvalid
                    }}
                  </p>
                }
              </div>

              <div class="field">
                <label class="label" for="phone">
                  {{ t().employee.phone }} <span class="opt">({{ t().common.optional }})</span>
                </label>
                <input
                  id="phone"
                  class="input"
                  formControlName="phone"
                  [placeholder]="t().employee.phonePlaceholder"
                  autocomplete="off"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label class="label" for="job">
                  {{ t().employee.job }}<span class="req">*</span>
                </label>
                <select
                  id="job"
                  class="select"
                  [class.invalid]="form.controls.job.touched && form.controls.job.invalid"
                  formControlName="job"
                >
                  <option value="">{{ t().employee.jobPlaceholder }}</option>
                  @for (j of jobs(); track j._id) {
                    <option [value]="j.name">{{ jobLabel(j) }}</option>
                  }
                </select>
                @if (form.controls.job.touched && form.controls.job.invalid) {
                  <p class="error-text">{{ t().employee.jobRequired }}</p>
                }
                @if (!jobsLoading() && jobs().length === 0) {
                  <p class="hint">{{ t().employee.noJobs }}</p>
                }
              </div>

              <div class="field">
                <label class="label" for="email"> {{ t().employee.email }} <span class="opt">({{ t().common.optional }})</span> </label>
                <input
                  id="email"
                  class="input"
                  [class.invalid]="form.controls.email.touched && form.controls.email.invalid"
                  type="email"
                  formControlName="email"
                  [placeholder]="t().employee.emailPlaceholder"
                  autocomplete="off"
                />
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <p class="error-text">{{ t().employee.emailInvalid }}</p>
                }
              </div>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <a class="btn btn-secondary" [routerLink]="cancelLink()">{{ t().common.cancel }}</a>
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            @if (saving()) {
              <svg class="spin" lucideLoaderCircle [size]="17"></svg>
            } @else if (isEdit()) {
              <svg lucideSave [size]="17"></svg>
            } @else {
              <svg lucideUserPlus [size]="17"></svg>
            }
            <span>{{ saving() ? t().employee.saving : t().employee.save }}</span>
          </button>
        </div>
      </form>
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

      .form-card {
        padding: 26px;
        max-width: 920px;
      }

      .form-grid {
        display: grid;
        grid-template-columns: 200px 1fr;
        gap: 28px;
        align-items: start;
      }

      .photo-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        text-align: center;
      }

      .photo-drop {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 16px 12px 14px;
        border-radius: 16px;
        border: 2px dashed var(--border-strong);
        background: var(--surface-2);
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
      }

      .photo-drop:hover {
        border-color: var(--primary);
      }

      .photo-drop.dragover {
        border-color: var(--primary);
        background: var(--primary-soft);
        transform: scale(1.03);
      }

      .photo-drop.dragover .photo-preview {
        border-color: var(--primary);
        color: var(--primary);
      }

      .drop-text {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--text-muted);
        text-align: center;
        line-height: 1.35;
      }

      .drop-text.active {
        color: var(--primary);
      }

      .photo-preview {
        width: 130px;
        height: 130px;
        border-radius: 50%;
        background: var(--surface);
        border: 2px dashed var(--border-strong);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-muted);
        overflow: hidden;
        pointer-events: none;
        transition: border-color 0.15s ease, color 0.15s ease;
      }

      .photo-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .fields-col {
        min-width: 0;
      }

      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .form-row .field {
        min-width: 0;
      }

      .opt {
        color: var(--text-muted);
        font-weight: 400;
        font-size: 12px;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 10px;
        padding-top: 18px;
        border-top: 1px solid var(--border);
        flex-wrap: wrap;
      }

      @media (max-width: 760px) {
        .form-card {
          padding: 18px;
        }

        .form-grid {
          grid-template-columns: 1fr;
          gap: 18px;
        }

        .form-row {
          grid-template-columns: 1fr;
          gap: 0;
        }
      }
    `,
  ],
})
export class EmployeeForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly jobService = inject(JobService);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly id = signal<string | null>(null);
  protected readonly isEdit = computed(() => this.id() !== null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly loadError = signal('');
  protected readonly photoPreview = signal<string | null>(null);
  protected readonly dragOver = signal(false);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly jobsLoading = signal(true);

  private photoFile: File | null = null;
  private previewUrl: string | null = null;

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    job: ['', [Validators.required]],
    dailySalary: [null as number | null, [Validators.required, Validators.min(0)]],
    phone: [''],
    email: ['', [Validators.email]],
  });

  protected readonly cancelLink = computed<string[]>(() => {
    const id = this.id();
    return id ? ['/employees', id] : ['/dashboard'];
  });

  ngOnInit(): void {
    this.loadJobs();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.id.set(id);
      this.loadEmployee(id);
    }
  }

  protected jobLabel(job: Job): string {
    return this.jobService.labelOf(job, this.i18n.lang());
  }

  private loadJobs(): void {
    this.jobsLoading.set(true);
    this.jobService.list().subscribe({
      next: (list) => {
        this.jobs.set(list);
        this.jobsLoading.set(false);
      },
      error: () => {
        this.jobsLoading.set(false);
      },
    });
  }

  private loadEmployee(id: string): void {
    this.loading.set(true);
    this.loadError.set('');
    this.employeeService.get(id).subscribe({
      next: ({ employee }) => {
        this.form.patchValue({
          firstName: employee.firstName,
          lastName: employee.lastName,
          job: employee.job || '',
          dailySalary: employee.dailySalary,
          phone: employee.phone || '',
          email: employee.email || '',
        });
        if (employee.photo) this.photoPreview.set(employee.photo);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }

  protected onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    input.value = '';
    this.applyPhotoFile(file);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    if (!this.dragOver()) this.dragOver.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    const zone = event.currentTarget as HTMLElement | null;
    const related = event.relatedTarget as Node | null;
    // Ignore dragleave events fired when the pointer moves over a child element
    if (zone && related && zone.contains(related)) return;
    this.dragOver.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver.set(false);
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    this.applyPhotoFile(files[0]);
  }

  private applyPhotoFile(file: File | null | undefined): void {
    if (!file) return;

    if (!PHOTO_TYPES.includes(file.type)) {
      this.toast.error(this.t().employee.invalidFile);
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      this.toast.error(this.t().employee.photoTooBig);
      return;
    }

    this.photoFile = file;
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = URL.createObjectURL(file);
    this.photoPreview.set(this.previewUrl);
  }

  protected submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const fd = new FormData();
    fd.append('firstName', (v.firstName || '').trim());
    fd.append('lastName', (v.lastName || '').trim());
    fd.append('job', (v.job || '').trim());
    fd.append('dailySalary', String(v.dailySalary));
    fd.append('phone', (v.phone || '').trim());
    fd.append('email', (v.email || '').trim());
    if (this.photoFile) fd.append('photo', this.photoFile, this.photoFile.name);

    this.saving.set(true);
    const id = this.id();
    const request = id ? this.employeeService.update(id, fd) : this.employeeService.create(fd);
    request.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.toast.success(id ? this.t().employee.updated : this.t().employee.created);
        this.router.navigate(['/employees', res.employee._id]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.toast.error(getErrorMessage(err, this.t().errors.generic));
      },
    });
  }
}
