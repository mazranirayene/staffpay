import { Component, inject } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { ThemeService } from '../../core/theme.service';
import { I18nService } from '../../core/i18n.service';

@Component({
  selector: 'app-theme-toggle',
  imports: [LucideMoon, LucideSun],
  template: `
    <button
      type="button"
      class="btn-icon"
      (click)="theme.toggle()"
      [attr.title]="theme.theme() === 'dark' ? i18n.t().theme.toLight : i18n.t().theme.toDark"
      [attr.aria-label]="theme.theme() === 'dark' ? i18n.t().theme.toLight : i18n.t().theme.toDark"
    >
      @if (theme.theme() === 'dark') {
        <svg lucideSun [size]="18"></svg>
      } @else {
        <svg lucideMoon [size]="18"></svg>
      }
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);
  protected readonly i18n = inject(I18nService);
}
