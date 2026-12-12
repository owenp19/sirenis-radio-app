import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <i
      [class]="iconClass()"
      [style.fontSize.px]="size()"
      [attr.aria-hidden]="decorative() ? 'true' : null"
      [attr.aria-label]="decorative() ? null : label()"
      [attr.role]="decorative() ? null : 'img'"
    ></i>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      vertical-align: middle;
      color: inherit;
      flex-shrink: 0;
    }

    i {
      display: block;
      line-height: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppIconComponent {
  /** Remix Icon base name without the `ri-` prefix, e.g. "home-5", "mic", or "radio". A `-line`/`-fill` suffix is accepted and takes precedence over `variant`. */
  readonly name = input.required<string>();
  /** "line" or "fill". Defaults to "line". */
  readonly variant = input<'line' | 'fill'>('line');
  /** Icon size in pixels. */
  readonly size = input<number>(24);
  /** Extra CSS classes appended to the icon element. */
  readonly extraClass = input('');
  /** Accessible label for meaningful icons. Required when decorative is false. */
  readonly label = input('');
  /** Decorative icons are hidden from assistive tech. */
  readonly decorative = input(true);

  protected readonly iconClass = computed(() => {
    const raw = this.name().trim();
    const suffix = raw.endsWith('-fill') ? 'fill' : raw.endsWith('-line') ? 'line' : null;
    const base = suffix ? raw.slice(0, -(suffix.length + 1)) : raw;
    const variant = suffix ?? this.variant();
    const extra = this.extraClass().trim();
    const icon = `ri-${base}-${variant}`;

    return extra ? `${icon} ${extra}` : icon;
  });
}
