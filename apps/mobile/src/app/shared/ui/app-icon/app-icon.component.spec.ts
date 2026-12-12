import { TestBed } from '@angular/core/testing';

import { AppIconComponent } from './app-icon.component';

describe('AppIconComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AppIconComponent] }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function render(name: string, variant?: 'line' | 'fill', extraClass?: string): string {
    const fixture = TestBed.createComponent(AppIconComponent);
    fixture.componentRef.setInput('name', name);

    if (variant) {
      fixture.componentRef.setInput('variant', variant);
    }

    if (extraClass) {
      fixture.componentRef.setInput('extraClass', extraClass);
    }

    fixture.detectChanges();

    return (fixture.nativeElement as HTMLElement).querySelector('i')?.className ?? '';
  }

  it('genera la clase de Remix Icon con el nombre base', () => {
    expect(render('radio')).toBe('ri-radio-line');
    expect(render('mic', 'fill')).toBe('ri-mic-fill');
  });

  it('acepta nombres con sufijo -line o -fill sin duplicarlo', () => {
    expect(render('radio-line')).toBe('ri-radio-line');
    expect(render('checkbox-circle-fill', 'fill')).toBe('ri-checkbox-circle-fill');
    expect(render('shield-check-line', 'line', 'secure')).toBe('ri-shield-check-line secure');
  });
});
