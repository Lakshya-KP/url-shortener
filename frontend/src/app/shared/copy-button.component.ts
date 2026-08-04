import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="btn btn--ghost btn--sm"
      (click)="copy()"
      [attr.aria-label]="'Copy ' + value()"
    >
      {{ copied() ? 'Copied' : label() }}
    </button>
  `,
})
export class CopyButtonComponent {
  readonly value = input.required<string>();
  readonly label = input('Copy');

  protected readonly copied = signal(false);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.value());
    } catch {
      // The Clipboard API needs a secure context; fall back to a selectable
      // prompt rather than failing silently.
      window.prompt('Copy this link', this.value());
      return;
    }

    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}
