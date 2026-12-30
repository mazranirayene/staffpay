import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';
import { I18nService } from './core/i18n.service';
import { Toast } from './features/toast/toast';
import { ConfirmDialog } from './features/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast, ConfirmDialog],
  template: `<router-outlet /><app-toast /><app-confirm-dialog />`,
})
export class App {
  constructor() {
    inject(ThemeService);
    inject(I18nService);
  }
}
