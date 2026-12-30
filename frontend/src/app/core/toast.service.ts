import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  text: string;
  type: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly items = signal<ToastItem[]>([]);
  private seq = 0;

  show(text: string, type: ToastItem['type'] = 'success'): void {
    const id = ++this.seq;
    this.items.update((list) => [...list, { id, text, type }]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  success(text: string): void {
    this.show(text, 'success');
  }

  error(text: string): void {
    this.show(text, 'error');
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((t) => t.id !== id));
  }
}
