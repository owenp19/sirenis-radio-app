import { TestBed } from '@angular/core/testing';
import type { UrlTree } from '@angular/router';
import { Router, provideRouter } from '@angular/router';

import { authGuard, guestGuard } from './auth.guard';
import { DeviceAuthService } from './device-auth.service';

describe('auth guards', () => {
  let initialized: boolean;

  beforeEach(() => {
    initialized = false;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: DeviceAuthService,
          useValue: { initialize: () => Promise.resolve(initialized) },
        },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('authGuard permite entrar a /radio con sesión verificada', async () => {
    initialized = true;

    const result = await TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));

    expect(result).toBe(true);
  });

  it('authGuard redirige a /activation sin sesión', async () => {
    const result = (await TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))) as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/activation');
  });

  it('guestGuard redirige a /radio cuando ya hay sesión', async () => {
    initialized = true;

    const result = (await TestBed.runInInjectionContext(() => guestGuard({} as never, {} as never))) as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/radio');
  });
});
