import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;

  private readonly toastsSignal = signal<Toast[]>([]);
  readonly toasts = this.toastsSignal.asReadonly();

  success(message: string): void {
    this.push('success', message);
  }

  error(message: string): void {
    this.push('error', message);
  }

  info(message: string): void {
    this.push('info', message);
  }

  /**
   * The API answers with `{ success, message, errors? }`, so prefer its own
   * wording over Angular's generic "Http failure response" text.
   */
  fromHttpError(error: unknown, fallback = 'Something went wrong'): void {
    this.error(readApiError(error, fallback));
  }

  dismiss(id: number): void {
    this.toastsSignal.update((all) => all.filter((toast) => toast.id !== id));
  }

  private push(kind: ToastKind, message: string): void {
    const id = this.nextId++;

    this.toastsSignal.update((all) => [...all, { id, kind, message }]);

    setTimeout(() => this.dismiss(id), 5000);
  }
}

export function readApiError(error: unknown, fallback = 'Something went wrong'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (error.status === 0) {
    return 'Cannot reach the server';
  }

  const body = error.error as
    | { message?: string; errors?: Record<string, string[]> }
    | undefined;

  const fieldError = body?.errors
    ? Object.values(body.errors).flat().find(Boolean)
    : undefined;

  return fieldError ?? body?.message ?? fallback;
}
