import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { AppPlatformService } from '../platform/app-platform.service';
import { SecureStorageService } from '../services/secure-storage.service';

import { authTokenInterceptor } from './auth-token.interceptor';
import { AuthTokenStore } from './auth-token.store';
import { DeviceAuthService } from './device-auth.service';

const webPlatform = {
  isNative: () => false,
  nativePlatform: () => 'web' as const,
};

const activationPayload = {
  message: 'Dispositivo activado correctamente.',
  token: 'plain-text-token',
  token_type: 'Bearer',
  user: {
    id: 'user-1',
    name: 'Ana Pérez',
    employee_code: 'EMP-00001',
    role: 'employee',
    is_active: true,
    department: { id: 'dept-1', name: 'Recepción', code: 'RECEPCION' },
  },
  device: {
    id: 'device-1',
    platform: 'web',
    name: 'Sirenis Radio Web',
    is_active: true,
    last_seen_at: '2026-12-09T10:00:00Z',
    revoked_at: null,
  },
};

async function flushAsyncWork(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve));
}

describe('DeviceAuthService', () => {
  let service: DeviceAuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting(),
        { provide: AppPlatformService, useValue: webPlatform },
      ],
    });

    service = TestBed.inject(DeviceAuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('no restaura sesión en navegador sin token en memoria', async () => {
    await expect(service.initialize()).resolves.toBe(false);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('activa el dispositivo, guarda el token en memoria y consulta /me', async () => {
    const activation = service.activate('abcd-efgh-jkmn');

    const post = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/device-activation`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      activation_code: 'abcd-efgh-jkmn',
      platform: 'web',
      device_name: 'Sirenis Radio Web',
    });
    post.flush(activationPayload);
    await flushAsyncWork();

    const me = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/me`);
    expect(me.request.headers.get('Authorization')).toBe('Bearer plain-text-token');
    me.flush({ data: { user: activationPayload.user, device: activationPayload.device } });

    await activation;

    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.employee_code).toBe('EMP-00001');
    expect(service.device()?.id).toBe('device-1');
  });

  it('limpia la sesión cuando el backend rechaza el token', async () => {
    const activation = service.activate('abcd-efgh-jkmn');
    httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/device-activation`).flush(activationPayload);
    await flushAsyncWork();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/me`)
      .flush({ message: 'Unauthenticated.' }, { status: 401, statusText: 'Unauthorized' });

    await activation.catch(() => undefined);

    expect(service.isAuthenticated()).toBe(false);
    expect(TestBed.inject(AuthTokenStore).current()).toBeNull();
  });

  it('desvincula el dispositivo y limpia la sesión', async () => {
    const activation = service.activate('abcd-efgh-jkmn');
    httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/device-activation`).flush(activationPayload);
    await flushAsyncWork();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/me`)
      .flush({ data: { user: activationPayload.user, device: activationPayload.device } });
    await activation;

    const revocation = service.revokeCurrentDevice();
    const request = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/devices/device-1`);
    expect(request.request.method).toBe('DELETE');
    request.flush({ message: 'Dispositivo revocado correctamente.' });

    await revocation;

    expect(service.isAuthenticated()).toBe(false);
    expect(service.user()).toBeNull();
  });
});

describe('DeviceAuthService en plataforma nativa', () => {
  let service: DeviceAuthService;
  let httpMock: HttpTestingController;
  let storage: {
    isPlatformNative: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    storage = {
      isPlatformNative: vi.fn(() => true),
      get: vi.fn(),
      set: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting(),
        { provide: AppPlatformService, useValue: { isNative: () => true, nativePlatform: () => 'android' } },
        { provide: SecureStorageService, useValue: storage },
      ],
    });

    service = TestBed.inject(DeviceAuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('guarda el token en almacenamiento seguro tras activar', async () => {
    const activation = service.activate('abcd-efgh-jkmn');
    httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/device-activation`).flush(activationPayload);
    await flushAsyncWork();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/api/v1/me`)
      .flush({ data: { user: activationPayload.user, device: activationPayload.device } });
    await activation;

    expect(storage.set).toHaveBeenCalledWith('sirenis.device.token', 'plain-text-token');
  });

  it('restaura la sesión desde el almacenamiento seguro', async () => {
    storage.get.mockResolvedValue('stored-token');

    const initialization = service.initialize();
    await flushAsyncWork();

    const me = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/me`);
    expect(me.request.headers.get('Authorization')).toBe('Bearer stored-token');
    me.flush({ data: { user: activationPayload.user, device: activationPayload.device } });

    await expect(initialization).resolves.toBe(true);
    expect(service.isAuthenticated()).toBe(true);
  });
});
