import { Component, inject } from '@angular/core';
import { LucideCircleCheckBig, LucideTriangleAlert, LucideX } from '@lucide/angular';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-toast',
  imports: [LucideCircleCheckBig, LucideTriangleAlert, LucideX],
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (t of toasts.items(); track t.id) {
        <div class="toast" [class.toast-success]="t.type === 'success'" [class.toast-error]="t.type === 'error'">
          @if (t.type === 'error') {
            <svg lucideTriangleAlert [size]="19"></svg>
          } @else {
            <svg lucideCircleCheckBig [size]="19"></svg>
          }
          <span>{{ t.text }}</span>
          <button type="button" class="toast-x" (click)="toasts.dismiss(t.id)" aria-label="Close">
            <svg lucideX [size]="16"></svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class Toast {
  protected readonly toasts = inject(ToastService);
}
