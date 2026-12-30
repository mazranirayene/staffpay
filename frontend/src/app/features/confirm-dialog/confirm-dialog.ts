import { Component, inject } from '@angular/core';
import { LucideTriangleAlert } from '@lucide/angular';
import { ConfirmService } from '../../core/confirm.service';
import { I18nService } from '../../core/i18n.service';

@Component({
  selector: 'app-confirm-dialog',
  imports: [LucideTriangleAlert],
  template: `
    @if (confirm.state(); as s) {
      <div class="overlay" (click)="confirm.respond(false)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span class="modal-icon" [class.danger]="s.danger">
              <svg lucideTriangleAlert [size]="20"></svg>
            </span>
            <h3>{{ s.title }}</h3>
          </div>
          <p>{{ s.message }}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" (click)="confirm.respond(false)">
              {{ s.cancelLabel || i18n.t().common.cancel }}
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="s.danger"
              [class.btn-primary]="!s.danger"
              (click)="confirm.respond(true)"
            >
              {{ s.confirmLabel || i18n.t().common.confirm }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
}
