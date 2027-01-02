import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  LucideCalendarCheck,
  LucideCircleAlert,
  LucideEye,
  LucideEyeOff,
  LucideFileText,
  LucideLoaderCircle,
  LucideMail,
  LucideLock,
  LucideShieldCheck,
} from '@lucide/angular';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { getErrorCode, getErrorMessage } from '../../core/http-error';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    LanguageSwitcher,
    ThemeToggle,
    LucideCalendarCheck,
    LucideCircleAlert,
    LucideEye,
    LucideEyeOff,
    LucideFileText,
    LucideLoaderCircle,
    LucideMail,
    LucideLock,
    LucideShieldCheck,
  ],
  template: `
    <div class="login-page">
      <div class="login-topbar">
        <app-language-switcher />
        <app-theme-toggle />
      </div>

      <div class="login-card">
        <section class="login-brand">
          <img src="/logo.webp" alt="Util Building 2006 SRL" class="login-logo" />
          <div>
            <h1>Util Building 2006 SRL</h1>
            <p class="login-tagline">{{ t().login.tagline }}</p>
          </div>
          <ul class="login-features">
            <li>
              <svg lucideCalendarCheck [size]="18"></svg>
              <span>{{ t().login.feature1 }}</span>
            </li>
            <li>
              <svg lucideFileText [size]="18"></svg>
              <span>{{ t().login.feature2 }}</span>
            </li>
            <li>
              <svg lucideShieldCheck [size]="18"></svg>
              <span>{{ t().login.feature3 }}</span>
            </li>
          </ul>
        </section>

        <section class="login-form-wrap">
          <h2>{{ t().login.welcome }}</h2>
          <p>{{ t().login.subtitle }}</p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label class="label" for="email">{{ t().login.email }}</label>
              <div class="input-wrap">
                <svg lucideMail [size]="18"></svg>
                <input
                  id="email"
                  class="input"
                  [class.invalid]="form.controls.email.touched && form.controls.email.invalid"
                  type="email"
                  formControlName="email"
                  [placeholder]="t().login.emailPlaceholder"
                  autocomplete="username"
                />
              </div>
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="error-text">
                  {{ form.controls.email.hasError('required') ? t().login.emailRequired : t().login.emailInvalid }}
                </p>
              }
            </div>

            <div class="field">
              <label class="label" for="password">{{ t().login.password }}</label>
              <div class="input-wrap">
                <svg lucideLock [size]="18"></svg>
                <input
                  id="password"
                  class="input has-trailing"
                  [class.invalid]="form.controls.password.touched && form.controls.password.invalid"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  [placeholder]="t().login.passwordPlaceholder"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="trailing"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                >
                  @if (showPassword()) {
                    <svg lucideEyeOff [size]="18"></svg>
                  } @else {
                    <svg lucideEye [size]="18"></svg>
                  }
                </button>
              </div>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="error-text">{{ t().login.passwordRequired }}</p>
              }
            </div>

            @if (error()) {
              <div class="alert alert-error">
                <svg lucideCircleAlert [size]="18"></svg>
                <span>{{ error() }}</span>
              </div>
            }

            <button class="btn btn-primary btn-block" type="submit" [disabled]="loading()">
              @if (loading()) {
                <svg class="spin" lucideLoaderCircle [size]="18"></svg>
              }
              <span>{{ loading() ? t().login.submitting : t().login.submit }}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      .login-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 72px 18px 32px;
        position: relative;
        background:
          radial-gradient(1100px 560px at 8% -10%, var(--primary-soft), transparent 60%),
          radial-gradient(900px 500px at 110% 110%, var(--accent-soft), transparent 55%), var(--bg);
      }

      .login-topbar {
        position: absolute;
        top: 16px;
        right: 18px;
        display: flex;
        gap: 10px;
        align-items: center;
      }

      .login-card {
        width: 100%;
        max-width: 940px;
        display: grid;
        grid-template-columns: 1.05fr 1fr;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 22px;
        box-shadow: var(--shadow-lg);
        overflow: hidden;
      }

      .login-brand {
        padding: 46px 38px;
        background: linear-gradient(150deg, #0d74c4 0%, #0a5ea0 48%, #12805a 100%);
        color: #ffffff;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }

      .login-logo {
        width: 98px;
        height: 98px;
        border-radius: 24px;
        background: #ffffff;
        padding: 8px;
        object-fit: contain;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        margin-bottom: 22px;
      }

      .login-brand h1 {
        font-size: 27px;
        font-weight: 800;
        letter-spacing: -0.02em;
        line-height: 1.15;
      }

      .login-tagline {
        opacity: 0.92;
        margin-top: 8px;
        font-size: 15px;
      }

      .login-features {
        list-style: none;
        padding: 0;
        margin: 28px 0 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .login-features li {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 14px;
        font-weight: 500;
        background: rgba(255, 255, 255, 0.13);
        padding: 11px 13px;
        border-radius: 12px;
      }

      .login-form-wrap {
        padding: 46px 38px;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }

      .login-form-wrap h2 {
        font-size: 24px;
        font-weight: 800;
        letter-spacing: -0.02em;
      }

      .login-form-wrap > p {
        margin: 6px 0 24px;
        color: var(--text-muted);
      }

      @media (max-width: 820px) {
        .login-card {
          grid-template-columns: 1fr;
          max-width: 460px;
        }

        .login-brand {
          padding: 24px 22px;
          flex-direction: row;
          align-items: center;
          gap: 14px;
        }

        .login-logo {
          width: 56px;
          height: 56px;
          border-radius: 16px;
          margin: 0;
        }

        .login-brand h1 {
          font-size: 18px;
        }

        .login-tagline {
          display: none;
        }

        .login-features {
          display: none;
        }

        .login-form-wrap {
          padding: 26px 22px 30px;
        }
      }
    `,
  ],
})
export class Login {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');
    this.auth.login((email || '').trim(), password || '').subscribe({
      next: () => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/dashboard');
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const code = getErrorCode(err);
        this.error.set(
          code === 'INVALID_CREDENTIALS' ? this.t().login.invalid : getErrorMessage(err, this.t().errors.generic)
        );
      },
    });
  }
}
