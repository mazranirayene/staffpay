import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCircleAlert,
  LucideEye,
  LucideEyeOff,
  LucideLoaderCircle,
  LucideLock,
  LucideMail,
  LucideSettings,
} from '@lucide/angular';
import { AuthService, AccountUpdate } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-settings',
  imports: [
    ReactiveFormsModule,
    LucideCircleAlert,
    LucideEye,
    LucideEyeOff,
    LucideLoaderCircle,
    LucideLock,
    LucideMail,
    LucideSettings,
  ],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ t().settings.title }}</h1>
        <p>{{ t().settings.subtitle }}</p>
      </div>
    </div>

    <div class="card settings-card">
      <div class="settings-head">
        <span class="settings-icon"><svg lucideSettings [size]="20"></svg></span>
        <div>
          <h2>{{ t().settings.account }}</h2>
          <p class="muted">{{ auth.user()?.email }}</p>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label class="label" for="accountEmail">{{ t().settings.email }}</label>
          <div class="input-wrap">
            <svg lucideMail [size]="18"></svg>
            <input
              id="accountEmail"
              class="input"
              [class.invalid]="form.controls.email.touched && form.controls.email.invalid"
              type="email"
              formControlName="email"
              [placeholder]="t().settings.emailPlaceholder"
              autocomplete="username"
            />
          </div>
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <p class="error-text">
              {{ form.controls.email.hasError('required') ? t().settings.emailRequired : t().settings.emailInvalid }}
            </p>
          }
        </div>

        <div class="field">
          <label class="label" for="currentPassword">{{ t().settings.currentPassword }}</label>
          <div class="input-wrap">
            <svg lucideLock [size]="18"></svg>
            <input
              id="currentPassword"
              class="input has-trailing"
              [class.invalid]="form.controls.currentPassword.touched && form.controls.currentPassword.invalid"
              [type]="showCurrent() ? 'text' : 'password'"
              formControlName="currentPassword"
              [placeholder]="t().settings.currentPasswordPlaceholder"
              autocomplete="current-password"
            />
            <button
              type="button"
              class="trailing"
              (click)="showCurrent.set(!showCurrent())"
              [attr.aria-label]="showCurrent() ? 'Hide password' : 'Show password'"
            >
              @if (showCurrent()) {
                <svg lucideEyeOff [size]="18"></svg>
              } @else {
                <svg lucideEye [size]="18"></svg>
              }
            </button>
          </div>
          @if (form.controls.currentPassword.touched && form.controls.currentPassword.invalid) {
            <p class="error-text">{{ t().settings.currentPasswordRequired }}</p>
          }
        </div>

        <div class="field">
          <label class="label" for="newPassword">{{ t().settings.newPassword }}</label>
          <div class="input-wrap">
            <svg lucideLock [size]="18"></svg>
            <input
              id="newPassword"
              class="input has-trailing"
              [class.invalid]="form.controls.newPassword.touched && form.controls.newPassword.invalid"
              [type]="showNew() ? 'text' : 'password'"
              formControlName="newPassword"
              [placeholder]="t().settings.newPasswordPlaceholder"
              autocomplete="new-password"
            />
            <button
              type="button"
              class="trailing"
              (click)="showNew.set(!showNew())"
              [attr.aria-label]="showNew() ? 'Hide password' : 'Show password'"
            >
              @if (showNew()) {
                <svg lucideEyeOff [size]="18"></svg>
              } @else {
                <svg lucideEye [size]="18"></svg>
              }
            </button>
          </div>
          @if (form.controls.newPassword.touched && form.controls.newPassword.invalid) {
            <p class="error-text">{{ t().settings.passwordTooShort }}</p>
          }
        </div>

        <div class="field">
          <label class="label" for="confirmPassword">{{ t().settings.confirmPassword }}</label>
          <div class="input-wrap">
            <svg lucideLock [size]="18"></svg>
            <input
              id="confirmPassword"
              class="input"
              [class.invalid]="mismatch()"
              [type]="showNew() ? 'text' : 'password'"
              formControlName="confirmPassword"
              [placeholder]="t().settings.confirmPasswordPlaceholder"
              autocomplete="new-password"
              (input)="mismatch.set(false)"
            />
          </div>
          @if (mismatch()) {
            <p class="error-text">{{ t().settings.passwordMismatch }}</p>
          }
        </div>

        <p class="hint">{{ t().settings.hint }}</p>

        @if (error()) {
          <div class="alert alert-error">
            <svg lucideCircleAlert [size]="18"></svg>
            <span>{{ error() }}</span>
          </div>
        }

        <div class="settings-actions">
          <button class="btn btn-primary" type="submit" [disabled]="loading()">
            @if (loading()) {
              <svg class="spin" lucideLoaderCircle [size]="18"></svg>
            }
            <span>{{ loading() ? t().settings.saving : t().settings.save }}</span>
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [
    `
      .settings-card {
        max-width: 560px;
        padding: 22px;
      }

      .settings-head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-bottom: 16px;
        margin-bottom: 18px;
        border-bottom: 1px solid var(--border);
      }

      .settings-head h2 {
        font-size: 16px;
        font-weight: 700;
      }

      .settings-head p {
        font-size: 13px;
        margin-top: 2px;
        word-break: break-all;
      }

      .settings-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: var(--primary-soft);
        color: var(--primary);
        flex-shrink: 0;
      }

      .hint {
        margin: 2px 0 16px;
      }

      .settings-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 14px;
      }

      @media (max-width: 520px) {
        .settings-card {
          padding: 16px;
        }

        .settings-actions .btn {
          width: 100%;
        }
      }
    `,
  ],
})
export class Settings {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.group({
    email: [this.auth.user()?.email || '', [Validators.required, Validators.email]],
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.minLength(6)]],
    confirmPassword: [''],
  });

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly mismatch = signal(false);
  protected readonly showCurrent = signal(false);
  protected readonly showNew = signal(false);

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, currentPassword, newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword && newPassword !== confirmPassword) {
      this.mismatch.set(true);
      return;
    }
    this.mismatch.set(false);

    const currentEmail = (this.auth.user()?.email || '').toLowerCase();
    const payload: AccountUpdate = { currentPassword: currentPassword || '' };
    if ((email || '').trim().toLowerCase() !== currentEmail) payload.email = (email || '').trim();
    if (newPassword) payload.newPassword = newPassword;

    if (!payload.email && !payload.newPassword) {
      this.error.set(this.t().settings.noChange);
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.auth.updateAccount(payload).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(this.t().settings.saved);
        this.form.patchValue({
          email: res.user.email,
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.showCurrent.set(false);
        this.showNew.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const code = getErrorCode(err);
        if (code === 'INVALID_CURRENT_PASSWORD' || code === 'CURRENT_PASSWORD_REQUIRED') {
          this.error.set(this.t().settings.invalidCurrent);
        } else if (code === 'EMAIL_TAKEN' || code === 'INVALID_EMAIL') {
          this.error.set(this.t().settings.emailTaken);
        } else if (code === 'PASSWORD_TOO_SHORT') {
          this.error.set(this.t().settings.passwordTooShort);
        } else if (code === 'NO_CHANGE') {
          this.error.set(this.t().settings.noChange);
        } else {
          this.error.set(getErrorMessage(err, this.t().errors.generic));
        }
      },
    });
  }
}
