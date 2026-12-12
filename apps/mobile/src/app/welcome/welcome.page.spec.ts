import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function createPage(): Promise<ComponentFixture<WelcomePage>> {
    const fixture = TestBed.createComponent(WelcomePage);
    fixture.detectChanges();
    await fixture.whenStable();

    return fixture;
  }

  it('muestra la marca y el llamado a la acción', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Sirenis Radio');
    expect(element.textContent).toContain('Comunicación que nos conecta');
    expect(element.querySelector('button')?.textContent).toContain('COMENZAR');
  });

  it('navega a la activación al comenzar', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    element.querySelector<HTMLButtonElement>('button')?.click();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/activation');
  });
});
