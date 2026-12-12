import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { DeviceAuthService } from '../core/auth/device-auth.service';

import { ActivationPage } from './activation.page';

describe('ActivationPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActivationPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function createPage(): Promise<ComponentFixture<ActivationPage>> {
    const fixture = TestBed.createComponent(ActivationPage);
    fixture.detectChanges();
    await fixture.whenStable();

    return fixture;
  }

  it('crea la pantalla con un único campo de código', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;
    const inputs = element.querySelectorAll('input');
    const button = element.querySelector('button[type="submit"]');

    expect(inputs.length).toBe(1);
    expect(inputs[0]?.id).toBe('activation-code');
    expect(button?.textContent).toContain('ACTIVAR DISPOSITIVO');
  });

  it('formatea el código mientras se escribe', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#activation-code');

    if (!input) {
      throw new Error('No se encontró el campo de activación');
    }

    input.value = 'abcd efgh jkmn';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(input.value).toBe('ABCD-EFGH-JKMN');
  });

  it('muestra un error si el código está incompleto', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#activation-code');
    const form = element.querySelector('form');

    if (!input || !form) {
      throw new Error('No se encontró el formulario de activación');
    }

    input.value = 'ABCD';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const error = element.querySelector('[role="alert"]');
    expect(error?.textContent).toContain('12 caracteres');
  });

  it('muestra la confirmación y entra al radio tras activar', async () => {
    const fixture = await createPage();
    const element = fixture.nativeElement as HTMLElement;
    const auth = TestBed.inject(DeviceAuthService);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const activate = vi.spyOn(auth, 'activate').mockResolvedValue();
    const input = element.querySelector<HTMLInputElement>('#activation-code');
    const form = element.querySelector('form');

    if (!input || !form) {
      throw new Error('No se encontró el formulario de activación');
    }

    vi.useFakeTimers();

    try {
      input.value = 'ABCDEFGHJKMN';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      form.dispatchEvent(new Event('submit'));
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();

      expect(activate).toHaveBeenCalledWith('ABCD-EFGH-JKMN');
      expect(element.querySelector('.sr-success-panel')?.textContent).toContain('Dispositivo activado');

      await vi.advanceTimersByTimeAsync(800);

      expect(navigate).toHaveBeenCalledWith('/radio', { replaceUrl: true });
    } finally {
      vi.useRealTimers();
    }
  });
});
