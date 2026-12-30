import { HttpErrorResponse } from '@angular/common/http';

export function getErrorCode(err: unknown): string {
  if (err instanceof HttpErrorResponse && err.error && typeof err.error === 'object') {
    return String((err.error as { code?: string }).code || '');
  }
  return '';
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return fallback;
    if (err.error && typeof err.error === 'object') {
      const msg = (err.error as { message?: string }).message;
      if (msg) return msg;
    }
    if (typeof err.error === 'string' && err.error) return err.error;
  }
  return fallback;
}
