import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideGlobe } from '@lucide/angular';
import { I18nService } from '../../core/i18n.service';
import { Lang } from '../../core/translations';

interface LangOption {
  code: Lang;
  label: string;
}

@Component({
  selector: 'app-language-switcher',
  imports: [LucideCheck, LucideChevronDown, LucideGlobe],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  template: `
    <button
      type="button"
      class="lang-btn"
      [class.open]="open()"
      (click)="toggle()"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="i18n.t().lang.label + ' : ' + current().label"
    >
      <svg lucideGlobe [size]="17"></svg>
      <span class="lang-code">{{ current().code }}</span>
      <span class="lang-label">{{ current().label }}</span>
      <svg class="chev" lucideChevronDown [size]="15"></svg>
    </button>

    @if (open()) {
      <div class="lang-menu" role="listbox" [attr.aria-label]="i18n.t().lang.label">
        @for (l of langs; track l.code) {
          <button
            type="button"
            class="lang-opt"
            role="option"
            [class.active]="l.code === i18n.lang()"
            [attr.aria-selected]="l.code === i18n.lang()"
            (click)="select(l.code)"
          >
            <span class="opt-code">{{ l.code }}</span>
            <span class="opt-label">{{ l.label }}</span>
            @if (l.code === i18n.lang()) {
              <svg class="opt-check" lucideCheck [size]="16"></svg>
            }
          </button>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: inline-block;
        position: relative;
      }

      .lang-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 38px;
        padding: 0 9px 0 11px;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }

      .lang-btn:hover {
        border-color: var(--primary);
        background: var(--surface-2);
      }

      .lang-btn.open {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px var(--primary-soft);
      }

      .lang-btn > svg:first-child {
        color: var(--primary);
      }

      .lang-code {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 22px;
        padding: 0 6px;
        border-radius: 6px;
        background: var(--primary-soft);
        color: var(--primary);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
      }

      .lang-label {
        white-space: nowrap;
      }

      .chev {
        color: var(--text-muted);
        transition: transform 0.18s ease;
      }

      .lang-btn.open .chev {
        transform: rotate(180deg);
        color: var(--primary);
      }

      .lang-menu {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        z-index: 200;
        min-width: 200px;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        box-shadow: var(--shadow-lg);
        transform-origin: top right;
        animation: lang-in 0.16s ease;
      }

      .lang-opt {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 8px 10px;
        border: none;
        border-radius: 9px;
        background: transparent;
        color: var(--text);
        font-size: 13.5px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        transition: background-color 0.12s ease, color 0.12s ease;
      }

      .lang-opt:hover {
        background: var(--surface-2);
      }

      .lang-opt.active {
        background: var(--primary-soft);
        color: var(--primary);
      }

      .opt-code {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 24px;
        border-radius: 6px;
        background: var(--surface-2);
        border: 1px solid var(--border);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: var(--text-muted);
        flex-shrink: 0;
      }

      .lang-opt.active .opt-code {
        background: var(--primary);
        border-color: var(--primary);
        color: #ffffff;
      }

      .opt-label {
        flex: 1;
        white-space: nowrap;
      }

      .opt-check {
        color: var(--primary);
      }

      @keyframes lang-in {
        from {
          opacity: 0;
          transform: translateY(-4px) scale(0.97);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }

      @media (max-width: 520px) {
        .lang-label {
          display: none;
        }
      }
    `,
  ],
})
export class LanguageSwitcher {
  protected readonly i18n = inject(I18nService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly open = signal(false);
  protected readonly langs: LangOption[] = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'ro', label: 'Română' },
  ];
  protected readonly current = computed<LangOption>(
    () => this.langs.find((l) => l.code === this.i18n.lang()) ?? this.langs[0]
  );

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected select(code: Lang): void {
    this.i18n.set(code);
    this.open.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
